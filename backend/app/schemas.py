from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, model_validator


class RiskSignal(BaseModel):
    code: str
    label: str
    points: int
    details: str


class AIExplanation(BaseModel):
    summary: str
    ai_evidence: list[str]
    recommendation: str
    confidence: int = Field(ge=0, le=100)


class VerifySellerRequest(BaseModel):
    seller_phone: str
    seller_iban: str | None = None
    car_title: str
    price_jod: float

    model_config = ConfigDict(populate_by_name=True)

    @model_validator(mode="before")
    @classmethod
    def accept_price_alias(cls, data: Any) -> Any:
        if isinstance(data, dict) and "price_jod" not in data and "price" in data:
            return {**data, "price_jod": data["price"]}
        return data


class VerifySellerResponse(BaseModel):
    seller_phone: str
    seller_iban: str | None
    car_title: str
    price_jod: float
    risk_score: int
    risk_level: str
    signals: list[RiskSignal]
    explanation: AIExplanation
    graph_summary: dict[str, Any]


class DealCreateRequest(BaseModel):
    buyer_name: str
    buyer_phone: str
    seller_phone: str
    seller_iban: str | None = None
    car_title: str
    amount_jod: float


class PaymentOut(BaseModel):
    id: int
    deal_id: int
    amount_jod: float
    status: str
    provider: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuditLogOut(BaseModel):
    id: int
    deal_id: int | None
    actor: str
    action: str
    details: dict[str, Any]
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DealOut(BaseModel):
    id: int
    buyer_name: str
    buyer_phone: str
    seller_phone: str
    seller_iban: str | None
    car_title: str
    amount_jod: float
    status: str
    risk_score: int
    risk_level: str
    buyer_confirmed: bool
    seller_confirmed: bool
    created_at: datetime
    updated_at: datetime
    payment: PaymentOut | None
    audit_logs: list[AuditLogOut] = []
    buyer_link: str
    seller_link: str

    model_config = ConfigDict(from_attributes=True)


class InjectReportRequest(BaseModel):
    reported_phone: str = "0791234567"
    reported_iban: str | None = "JO94CBJO0010000000000131000302"
    report_text: str = "New buyer reported deposit pressure during a car handover."
    source: str = "admin_demo"
    confidence: float = 92


class InjectReportResponse(BaseModel):
    report_id: int
    message: str
    reported_phone: str | None
    reported_iban: str | None


class MonitorResponse(BaseModel):
    checked_deal_ids: list[int]
    frozen_deal_ids: list[int]
    results: list[dict[str, Any]]


class TraderDashboardOut(BaseModel):
    id: int
    trader_name: str
    phone: str
    trust_score: int
    completed_deals: int
    disputes: int
    average_confirmation_hours: float
    verified: bool
    buyer_trust_rate: float
    positioning: str

    model_config = ConfigDict(from_attributes=True)
