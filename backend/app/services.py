from typing import Any

from fastapi import HTTPException
from sqlalchemy.orm import Session

from .ai import explain_risk_with_ai
from .config import get_settings
from .models import AuditLog, Deal, Payment, Report, Trader
from .risk import analyze_risk, ensure_entity, ensure_link, normalize_iban, normalize_phone
from .schemas import DealCreateRequest, DealOut, InjectReportRequest, VerifySellerResponse


def verify_seller(
    db: Session,
    seller_phone: str,
    seller_iban: str | None,
    car_title: str,
    price_jod: float,
    include_ai: bool = True,
) -> VerifySellerResponse:
    risk_result = analyze_risk(db, seller_phone, seller_iban, car_title, price_jod)
    explanation = explain_risk_with_ai(risk_result) if include_ai else explain_risk_with_ai(risk_result)
    return VerifySellerResponse(
        seller_phone=risk_result["seller_phone"],
        seller_iban=risk_result["seller_iban"],
        car_title=risk_result["car_title"],
        price_jod=risk_result["price_jod"],
        risk_score=risk_result["risk_score"],
        risk_level=risk_result["risk_level"],
        signals=risk_result["signals"],
        explanation=explanation,
        graph_summary=risk_result["graph_summary"],
    )


def _latest_payment(db: Session, deal_id: int) -> Payment | None:
    return db.query(Payment).filter(Payment.deal_id == deal_id).order_by(Payment.created_at.desc(), Payment.id.desc()).first()


def _links_for_deal(deal_id: int) -> tuple[str, str]:
    frontend_url = get_settings().frontend_url.rstrip("/")
    return f"{frontend_url}/buyer/deal/{deal_id}", f"{frontend_url}/seller/deal/{deal_id}"


def deal_to_response(db: Session, deal: Deal) -> DealOut:
    buyer_link, seller_link = _links_for_deal(deal.id)
    logs = db.query(AuditLog).filter(AuditLog.deal_id == deal.id).order_by(AuditLog.created_at.asc(), AuditLog.id.asc()).all()
    return DealOut(
        id=deal.id,
        buyer_name=deal.buyer_name,
        buyer_phone=deal.buyer_phone,
        seller_phone=deal.seller_phone,
        seller_iban=deal.seller_iban,
        car_title=deal.car_title,
        amount_jod=float(deal.amount_jod),
        status=deal.status,
        risk_score=deal.risk_score,
        risk_level=deal.risk_level,
        buyer_confirmed=deal.buyer_confirmed,
        seller_confirmed=deal.seller_confirmed,
        created_at=deal.created_at,
        updated_at=deal.updated_at,
        payment=_latest_payment(db, deal.id),
        audit_logs=logs,
        buyer_link=buyer_link,
        seller_link=seller_link,
    )


def create_deal(db: Session, payload: DealCreateRequest) -> DealOut:
    seller_phone = normalize_phone(payload.seller_phone) or payload.seller_phone
    seller_iban = normalize_iban(payload.seller_iban)
    risk = verify_seller(db, seller_phone, seller_iban, payload.car_title, payload.amount_jod)

    deal = Deal(
        buyer_name=payload.buyer_name.strip(),
        buyer_phone=normalize_phone(payload.buyer_phone) or payload.buyer_phone,
        seller_phone=seller_phone,
        seller_iban=seller_iban,
        car_title=payload.car_title.strip(),
        amount_jod=payload.amount_jod,
        status="escrowed",
        risk_score=risk.risk_score,
        risk_level=risk.risk_level,
    )
    db.add(deal)
    db.flush()

    payment = Payment(deal_id=deal.id, amount_jod=payload.amount_jod, status="simulated_escrowed", provider="demo_ledger")
    db.add(payment)
    db.add(
        AuditLog(
            deal_id=deal.id,
            actor="buyer",
            action="protected_funds_reserved",
            details={
                "provider": "demo_ledger",
                "amount_jod": payload.amount_jod,
                "risk_score": risk.risk_score,
                "risk_level": risk.risk_level,
                "simulated_money_only": True,
            },
        )
    )
    db.commit()
    db.refresh(deal)
    return deal_to_response(db, deal)


def get_deal_or_404(db: Session, deal_id: int) -> Deal:
    deal = db.get(Deal, deal_id)
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    return deal


def seller_confirm(db: Session, deal_id: int) -> DealOut:
    deal = get_deal_or_404(db, deal_id)
    if deal.status == "frozen":
        raise HTTPException(status_code=409, detail="Frozen deals cannot be confirmed by the seller")
    deal.seller_confirmed = True
    db.add(AuditLog(deal_id=deal.id, actor="seller", action="seller_confirmed_delivery", details={"status": deal.status}))
    db.commit()
    db.refresh(deal)
    return deal_to_response(db, deal)


def buyer_confirm(db: Session, deal_id: int) -> DealOut:
    deal = get_deal_or_404(db, deal_id)
    if deal.status == "frozen":
        raise HTTPException(status_code=409, detail="Deal is frozen; refund is available instead of release")
    deal.buyer_confirmed = True
    db.add(AuditLog(deal_id=deal.id, actor="buyer", action="buyer_confirmed_receipt", details={"status": deal.status}))
    if deal.seller_confirmed and deal.status == "escrowed":
        deal.status = "released"
        payment = _latest_payment(db, deal.id)
        if payment:
            payment.status = "simulated_released"
        db.add(AuditLog(deal_id=deal.id, actor="demo_ledger", action="funds_released", details={"simulated_money_only": True}))
    db.commit()
    db.refresh(deal)
    return deal_to_response(db, deal)


def inject_report(db: Session, payload: InjectReportRequest) -> Report:
    phone = normalize_phone(payload.reported_phone)
    iban = normalize_iban(payload.reported_iban)
    if phone:
        phone_entity = ensure_entity(db, "phone", phone)
    else:
        phone_entity = None
    if iban:
        iban_entity = ensure_entity(db, "iban", iban)
    else:
        iban_entity = None
    if phone_entity and iban_entity:
        ensure_link(db, phone_entity, iban_entity, "LINKED_TO")

    report = Report(
        reported_phone=phone,
        reported_iban=iban,
        report_text=payload.report_text,
        source=payload.source,
        confidence=payload.confidence,
    )
    db.add(report)
    db.add(
        AuditLog(
            deal_id=None,
            actor="admin_demo",
            action="fraud_report_injected",
            details={"reported_phone": phone, "reported_iban": iban, "confidence": payload.confidence},
        )
    )
    db.commit()
    db.refresh(report)
    return report


def run_fraud_monitor(db: Session) -> dict[str, Any]:
    escrowed_deals = db.query(Deal).filter(Deal.status == "escrowed").order_by(Deal.created_at.asc()).all()
    frozen_ids: list[int] = []
    checked_ids: list[int] = []
    results: list[dict[str, Any]] = []

    for deal in escrowed_deals:
        checked_ids.append(deal.id)
        risk = verify_seller(db, deal.seller_phone, deal.seller_iban, deal.car_title, float(deal.amount_jod))
        deal.risk_score = risk.risk_score
        deal.risk_level = risk.risk_level
        result = {
            "deal_id": deal.id,
            "risk_score": risk.risk_score,
            "risk_level": risk.risk_level,
            "ai_summary": risk.explanation.summary,
            "signals": [signal.model_dump() for signal in risk.signals],
            "status_before": deal.status,
        }
        if risk.risk_score >= 70:
            deal.status = "frozen"
            payment = _latest_payment(db, deal.id)
            if payment:
                payment.status = "frozen"
            frozen_ids.append(deal.id)
            db.add(
                AuditLog(
                    deal_id=deal.id,
                    actor="ai_fraud_monitor",
                    action="deal_frozen_after_risk_recheck",
                    details={
                        "risk_score": risk.risk_score,
                        "risk_level": risk.risk_level,
                        "ai_summary": risk.explanation.summary,
                        "refund_available": True,
                    },
                )
            )
            result["status_after"] = "frozen"
        else:
            result["status_after"] = deal.status
        results.append(result)

    db.commit()
    return {"checked_deal_ids": checked_ids, "frozen_deal_ids": frozen_ids, "results": results}


def trader_dashboard(db: Session, trader_id: int) -> dict[str, Any]:
    trader = db.get(Trader, trader_id)
    if not trader:
        raise HTTPException(status_code=404, detail="Trader not found")
    buyer_trust_rate = 0.0
    if trader.completed_deals:
        buyer_trust_rate = round(((trader.completed_deals - trader.disputes) / trader.completed_deals) * 100, 1)
    return {
        "id": trader.id,
        "trader_name": trader.trader_name,
        "phone": trader.phone,
        "trust_score": trader.trust_score,
        "completed_deals": trader.completed_deals,
        "disputes": trader.disputes,
        "average_confirmation_hours": trader.average_confirmation_hours,
        "verified": trader.verified,
        "buyer_trust_rate": buyer_trust_rate,
        "positioning": "Thiqa helps verified traders prove credibility without becoming a marketplace, bank, or lender.",
    }
