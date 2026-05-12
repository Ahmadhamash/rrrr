from sqlalchemy.orm import Session

from .database import SessionLocal, init_db
from .models import Report, Trader, User
from .risk import ensure_entity, ensure_link, normalize_iban, normalize_phone


SUSPICIOUS_PHONE = "0791234567"
SUSPICIOUS_IBAN = "JO94CBJO0010000000000131000302"
CONNECTED_PHONES = ["0782222222", "0773333333"]


def _create_user_once(db: Session, name: str, phone: str, role: str) -> None:
    phone = normalize_phone(phone) or phone
    exists = db.query(User).filter(User.phone == phone, User.role == role).first()
    if not exists:
        db.add(User(name=name, phone=phone, role=role))


def _create_report_once(
    db: Session,
    reported_phone: str | None,
    reported_iban: str | None,
    report_text: str,
    source: str,
    confidence: float,
) -> None:
    phone = normalize_phone(reported_phone)
    iban = normalize_iban(reported_iban)
    exists = (
        db.query(Report)
        .filter(Report.reported_phone == phone, Report.reported_iban == iban, Report.report_text == report_text)
        .first()
    )
    if not exists:
        db.add(
            Report(
                reported_phone=phone,
                reported_iban=iban,
                report_text=report_text,
                source=source,
                confidence=confidence,
            )
        )


def seed(db: Session) -> None:
    seller_phone = ensure_entity(db, "phone", SUSPICIOUS_PHONE)
    iban = ensure_entity(db, "iban", SUSPICIOUS_IBAN)
    car = ensure_entity(db, "car", "Toyota Corolla 2019")
    ensure_link(db, seller_phone, iban, "LINKED_TO")
    ensure_link(db, seller_phone, car, "SELLS")

    for phone in CONNECTED_PHONES:
        phone_entity = ensure_entity(db, "phone", phone)
        ensure_link(db, phone_entity, iban, "LINKED_TO")

    _create_report_once(
        db,
        "0782222222",
        None,
        "Seller requested a car deposit and disappeared.",
        "buyer_report",
        88,
    )
    _create_report_once(
        db,
        None,
        SUSPICIOUS_IBAN,
        "Same IBAN appeared in a suspicious car sale.",
        "bank_pattern_demo",
        91,
    )

    trader = db.query(Trader).filter(Trader.phone == "0795555555").first()
    if not trader:
        trader = Trader(
            trader_name="Al-Amana Cars",
            phone="0795555555",
            trust_score=96,
            completed_deals=34,
            disputes=1,
            average_confirmation_hours=2.4,
            verified=True,
        )
        db.add(trader)

    trader_entity = ensure_entity(db, "trader", "Al-Amana Cars")
    trader_phone = ensure_entity(db, "phone", "0795555555")
    ensure_link(db, trader_entity, trader_phone, "VERIFIED_PHONE")

    _create_user_once(db, "Demo Buyer", "0790000000", "buyer")
    _create_user_once(db, "Demo Seller", SUSPICIOUS_PHONE, "seller")
    _create_user_once(db, "Al-Amana Cars", "0795555555", "trader")
    db.commit()


def main() -> None:
    init_db()
    db = SessionLocal()
    try:
        seed(db)
        print("Seeded Thiqa demo data.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
