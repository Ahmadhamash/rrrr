from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .config import get_settings
from .database import get_db, init_db
from .models import Entity, EntityLink, Report
from .schemas import (
    DealCreateRequest,
    DealOut,
    InjectReportRequest,
    InjectReportResponse,
    MonitorResponse,
    TraderDashboardOut,
    VerifySellerRequest,
    VerifySellerResponse,
)
from .services import (
    buyer_confirm,
    create_deal,
    deal_to_response,
    get_deal_or_404,
    inject_report,
    run_fraud_monitor,
    seller_confirm,
    trader_dashboard,
    verify_seller,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


settings = get_settings()
app = FastAPI(title="Thiqa AI Trust Engine API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "product": "Thiqa"}


@app.post("/verify-seller", response_model=VerifySellerResponse)
def verify_seller_endpoint(payload: VerifySellerRequest, db: Session = Depends(get_db)) -> VerifySellerResponse:
    return verify_seller(db, payload.seller_phone, payload.seller_iban, payload.car_title, payload.price_jod)


@app.post("/deals", response_model=DealOut)
def create_deal_endpoint(payload: DealCreateRequest, db: Session = Depends(get_db)) -> DealOut:
    return create_deal(db, payload)


@app.get("/deals/{deal_id}", response_model=DealOut)
def get_deal_endpoint(deal_id: int, db: Session = Depends(get_db)) -> DealOut:
    return deal_to_response(db, get_deal_or_404(db, deal_id))


@app.post("/deals/{deal_id}/seller-confirm", response_model=DealOut)
def seller_confirm_endpoint(deal_id: int, db: Session = Depends(get_db)) -> DealOut:
    return seller_confirm(db, deal_id)


@app.post("/deals/{deal_id}/buyer-confirm", response_model=DealOut)
def buyer_confirm_endpoint(deal_id: int, db: Session = Depends(get_db)) -> DealOut:
    return buyer_confirm(db, deal_id)


@app.post("/demo/inject-report", response_model=InjectReportResponse)
def inject_report_endpoint(payload: InjectReportRequest | None = None, db: Session = Depends(get_db)) -> InjectReportResponse:
    report = inject_report(db, payload or InjectReportRequest())
    return InjectReportResponse(
        report_id=report.id,
        message="New report inserted for the demo fraud monitor.",
        reported_phone=report.reported_phone,
        reported_iban=report.reported_iban,
    )


@app.post("/demo/run-monitor", response_model=MonitorResponse)
def run_monitor_endpoint(db: Session = Depends(get_db)) -> MonitorResponse:
    return MonitorResponse(**run_fraud_monitor(db))


@app.get("/trader/{trader_id}/dashboard", response_model=TraderDashboardOut)
def trader_dashboard_endpoint(trader_id: int, db: Session = Depends(get_db)) -> TraderDashboardOut:
    return TraderDashboardOut(**trader_dashboard(db, trader_id))


@app.get("/graph/seller/{phone}")
def graph_for_seller(phone: str, db: Session = Depends(get_db)) -> dict:
    seller = db.query(Entity).filter(Entity.type == "phone", Entity.value == phone).first()
    if not seller:
        return {"seller_phone": phone, "nodes": [], "links": [], "reports": []}

    links = db.query(EntityLink).filter((EntityLink.from_entity_id == seller.id) | (EntityLink.to_entity_id == seller.id)).all()
    node_ids = {seller.id}
    for link in links:
        node_ids.add(link.from_entity_id)
        node_ids.add(link.to_entity_id)

    expanded_links = list(links)
    for link in links:
        other_id = link.to_entity_id if link.from_entity_id == seller.id else link.from_entity_id
        other = db.get(Entity, other_id)
        if other and other.type == "iban":
            iban_links = (
                db.query(EntityLink)
                .filter((EntityLink.from_entity_id == other.id) | (EntityLink.to_entity_id == other.id))
                .all()
            )
            expanded_links.extend(iban_links)
            for iban_link in iban_links:
                node_ids.add(iban_link.from_entity_id)
                node_ids.add(iban_link.to_entity_id)

    nodes = db.query(Entity).filter(Entity.id.in_(node_ids)).all()
    reports = (
        db.query(Report)
        .filter(
            (Report.reported_phone.in_([node.value for node in nodes if node.type == "phone"]))
            | (Report.reported_iban.in_([node.value for node in nodes if node.type == "iban"]))
        )
        .order_by(Report.created_at.desc())
        .all()
    )
    unique_links = {link.id: link for link in expanded_links}.values()
    return {
        "seller_phone": phone,
        "nodes": [{"id": node.id, "type": node.type, "value": node.value} for node in nodes],
        "links": [
            {
                "id": link.id,
                "from_entity_id": link.from_entity_id,
                "to_entity_id": link.to_entity_id,
                "relation_type": link.relation_type,
            }
            for link in unique_links
        ],
        "reports": [
            {
                "id": report.id,
                "reported_phone": report.reported_phone,
                "reported_iban": report.reported_iban,
                "report_text": report.report_text,
                "source": report.source,
                "confidence": report.confidence,
            }
            for report in reports
        ],
    }
