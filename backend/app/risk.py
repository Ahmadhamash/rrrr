from decimal import Decimal
from typing import Any

from sqlalchemy import or_
from sqlalchemy.orm import Session

from .models import Entity, EntityLink, Report
from .schemas import RiskSignal

MARKET_BASELINES_JOD = {
    "toyota corolla 2019": 9500,
    "hyundai elantra 2018": 8500,
    "kia sportage 2020": 16000,
    "nissan sunny 2020": 10200,
}


def normalize_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    return "".join(phone.split())


def normalize_iban(iban: str | None) -> str | None:
    if not iban:
        return None
    return "".join(iban.split()).upper()


def ensure_entity(db: Session, entity_type: str, value: str) -> Entity:
    value = normalize_iban(value) if entity_type == "iban" else normalize_phone(value) if entity_type == "phone" else value.strip()
    entity = db.query(Entity).filter(Entity.type == entity_type, Entity.value == value).first()
    if entity:
        return entity
    entity = Entity(type=entity_type, value=value)
    db.add(entity)
    db.flush()
    return entity


def ensure_link(db: Session, from_entity: Entity, to_entity: Entity, relation_type: str) -> EntityLink:
    link = (
        db.query(EntityLink)
        .filter(
            EntityLink.from_entity_id == from_entity.id,
            EntityLink.to_entity_id == to_entity.id,
            EntityLink.relation_type == relation_type,
        )
        .first()
    )
    if link:
        return link
    link = EntityLink(from_entity_id=from_entity.id, to_entity_id=to_entity.id, relation_type=relation_type)
    db.add(link)
    db.flush()
    return link


def find_market_baseline(car_title: str) -> int | None:
    normalized = car_title.strip().lower()
    if normalized in MARKET_BASELINES_JOD:
        return MARKET_BASELINES_JOD[normalized]
    for known_title, baseline in MARKET_BASELINES_JOD.items():
        if known_title in normalized or normalized in known_title:
            return baseline
    return None


def risk_level(score: int) -> str:
    if score >= 70:
        return "red"
    if score >= 35:
        return "yellow"
    return "green"


def _reports_for_phone(db: Session, phone: str) -> list[Report]:
    return db.query(Report).filter(Report.reported_phone == phone).order_by(Report.created_at.desc()).all()


def _reports_for_iban(db: Session, iban: str) -> list[Report]:
    return db.query(Report).filter(Report.reported_iban == iban).order_by(Report.created_at.desc()).all()


def _linked_phone_values_for_iban(db: Session, iban: str) -> list[str]:
    iban_entity = db.query(Entity).filter(Entity.type == "iban", Entity.value == iban).first()
    if not iban_entity:
        return []

    links = (
        db.query(EntityLink)
        .filter(or_(EntityLink.from_entity_id == iban_entity.id, EntityLink.to_entity_id == iban_entity.id))
        .all()
    )
    phones: set[str] = set()
    for link in links:
        other_id = link.to_entity_id if link.from_entity_id == iban_entity.id else link.from_entity_id
        other = db.get(Entity, other_id)
        if other and other.type == "phone":
            phones.add(other.value)
    return sorted(phones)


def analyze_risk(db: Session, seller_phone: str, seller_iban: str | None, car_title: str, price_jod: float | Decimal) -> dict[str, Any]:
    phone = normalize_phone(seller_phone) or ""
    iban = normalize_iban(seller_iban)
    price = float(price_jod)
    signals: list[RiskSignal] = []

    phone_reports = _reports_for_phone(db, phone)
    if phone_reports:
        signals.append(
            RiskSignal(
                code="direct_phone_report",
                label="Direct phone report",
                points=40,
                details=f"{len(phone_reports)} report(s) reference seller phone {phone}.",
            )
        )

    iban_reports: list[Report] = []
    linked_phones: list[str] = []
    connected_reported_phones: list[str] = []
    if iban:
        iban_reports = _reports_for_iban(db, iban)
        if iban_reports:
            signals.append(
                RiskSignal(
                    code="iban_report",
                    label="IBAN report",
                    points=35,
                    details=f"{len(iban_reports)} report(s) reference IBAN {iban}.",
                )
            )

        linked_phones = _linked_phone_values_for_iban(db, iban)
        if len(linked_phones) >= 3:
            signals.append(
                RiskSignal(
                    code="iban_linked_to_multiple_phones",
                    label="IBAN linked to 3+ phones",
                    points=25,
                    details=f"IBAN {iban} is connected to {len(linked_phones)} phone entities.",
                )
            )

        for linked_phone in linked_phones:
            if linked_phone == phone:
                continue
            if _reports_for_phone(db, linked_phone):
                connected_reported_phones.append(linked_phone)

        if connected_reported_phones:
            signals.append(
                RiskSignal(
                    code="connected_reported_phones",
                    label="Connected reported phones",
                    points=20,
                    details=f"Connected reported phone(s): {', '.join(connected_reported_phones)}.",
                )
            )

    baseline = find_market_baseline(car_title)
    if baseline and price < baseline * 0.85:
        signals.append(
            RiskSignal(
                code="price_below_baseline",
                label="Price below demo market baseline",
                points=10,
                details=f"{car_title} is listed at {price:,.0f} JOD vs demo baseline {baseline:,.0f} JOD.",
            )
        )

    score = min(sum(signal.points for signal in signals), 100)
    reports = [
        {
            "id": report.id,
            "reported_phone": report.reported_phone,
            "reported_iban": report.reported_iban,
            "report_text": report.report_text,
            "source": report.source,
            "confidence": report.confidence,
        }
        for report in [*phone_reports, *iban_reports]
    ]
    graph_summary = {
        "seller_phone": phone,
        "seller_iban": iban,
        "linked_phone_count": len(linked_phones),
        "linked_phones": linked_phones,
        "connected_reported_phones": connected_reported_phones,
        "reports": reports,
        "market_baseline_jod": baseline,
    }

    return {
        "seller_phone": phone,
        "seller_iban": iban,
        "car_title": car_title,
        "price_jod": price,
        "risk_score": score,
        "risk_level": risk_level(score),
        "signals": signals,
        "graph_summary": graph_summary,
    }
