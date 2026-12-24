from typing import Literal

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agent.schemas import LanguageCode
from app.db.models import BrandConfig, Shipment

BrandAction = Literal["reattempt", "address", "payment_mode", "rto", "opt_out"]
BrandTone = Literal["friendly", "warm_professional", "formal", "empathetic"]

ALLOWED_ACTION_VALUES: tuple[BrandAction, ...] = (
    "reattempt",
    "address",
    "payment_mode",
    "rto",
    "opt_out",
)
ALLOWED_LANGUAGE_VALUES: tuple[LanguageCode, ...] = ("en", "hinglish", "hi", "ta")
ALLOWED_TONE_VALUES: tuple[BrandTone, ...] = (
    "friendly",
    "warm_professional",
    "formal",
    "empathetic",
)

DEFAULT_BRAND_TONES: dict[str, BrandTone] = {
    "Bewakoof": "friendly",
    "boAt": "friendly",
    "Snitch": "friendly",
    "The Souled Store": "friendly",
    "Wakefit": "warm_professional",
    "Lenskart Lite": "warm_professional",
    "Bombay Shaving Co": "warm_professional",
    "Mamaearth": "empathetic",
    "Plum": "empathetic",
    "Sugar Cosmetics": "empathetic",
}


class BrandPolicy(BaseModel):
    brand: str
    tone: BrandTone
    allowed_actions: list[BrandAction]
    languages: list[LanguageCode]
    is_custom: bool = False


def _normalize_actions(actions: list[BrandAction]) -> list[BrandAction]:
    ordered: list[BrandAction] = [a for a in ALLOWED_ACTION_VALUES if a in actions]
    if "opt_out" not in ordered:
        ordered.append("opt_out")
    return ordered


def _normalize_languages(languages: list[LanguageCode]) -> list[LanguageCode]:
    ordered: list[LanguageCode] = [lang for lang in ALLOWED_LANGUAGE_VALUES if lang in languages]
    if not ordered:
        raise ValueError("At least one language is required")
    return ordered


def _default_policy(brand: str) -> BrandPolicy:
    tone = DEFAULT_BRAND_TONES.get(brand, "warm_professional")
    for name, default_tone in DEFAULT_BRAND_TONES.items():
        if name.lower() == brand.lower():
            tone = default_tone
            break
    return BrandPolicy(
        brand=brand,
        tone=tone,
        allowed_actions=list(ALLOWED_ACTION_VALUES),
        languages=list(ALLOWED_LANGUAGE_VALUES),
        is_custom=False,
    )


def get_brand_policy(db: Session, brand: str | None) -> BrandPolicy:
    cleaned = (brand or "").strip()
    if not cleaned:
        return _default_policy("default")
    row = db.scalar(select(BrandConfig).where(func.lower(BrandConfig.brand) == cleaned.lower()))
    if row is None:
        return _default_policy(cleaned)
    actions: list[BrandAction] = [a for a in ALLOWED_ACTION_VALUES if a in row.allowed_actions]
    if "opt_out" not in actions:
        actions.append("opt_out")
    langs: list[LanguageCode] = [
        lang for lang in ALLOWED_LANGUAGE_VALUES if lang in row.languages
    ] or list(ALLOWED_LANGUAGE_VALUES)
    tone: BrandTone = (
        row.tone if row.tone in ALLOWED_TONE_VALUES else "warm_professional"  # type: ignore[assignment]
    )
    return BrandPolicy(
        brand=row.brand,
        tone=tone,
        allowed_actions=actions,
        languages=langs,
        is_custom=True,
    )


def upsert_brand_config(
    db: Session,
    *,
    brand: str,
    tone: BrandTone,
    allowed_actions: list[BrandAction],
    languages: list[LanguageCode],
) -> BrandPolicy:
    cleaned_brand = brand.strip()
    if not cleaned_brand:
        raise ValueError("brand is required")
    normalized_actions = _normalize_actions(allowed_actions)
    normalized_languages = _normalize_languages(languages)

    row = db.scalar(
        select(BrandConfig).where(func.lower(BrandConfig.brand) == cleaned_brand.lower())
    )
    if row is None:
        row = BrandConfig(
            brand=cleaned_brand,
            tone=tone,
            allowed_actions=normalized_actions,
            languages=normalized_languages,
        )
        db.add(row)
    else:
        row.tone = tone
        row.allowed_actions = normalized_actions
        row.languages = normalized_languages
    db.commit()
    db.refresh(row)
    return BrandPolicy(
        brand=row.brand,
        tone=tone,
        allowed_actions=normalized_actions,
        languages=normalized_languages,
        is_custom=True,
    )


def list_brand_policies(db: Session) -> list[BrandPolicy]:
    stored_rows = list(db.scalars(select(BrandConfig)).all())
    by_lower: dict[str, BrandPolicy] = {}
    for name in DEFAULT_BRAND_TONES:
        by_lower[name.lower()] = _default_policy(name)
    for shipment_brand in db.scalars(select(Shipment.brand).distinct()).all():
        if shipment_brand and shipment_brand.lower() not in by_lower:
            by_lower[shipment_brand.lower()] = _default_policy(shipment_brand)
    for row in stored_rows:
        actions: list[BrandAction] = [a for a in ALLOWED_ACTION_VALUES if a in row.allowed_actions]
        if "opt_out" not in actions:
            actions.append("opt_out")
        langs: list[LanguageCode] = [
            lang for lang in ALLOWED_LANGUAGE_VALUES if lang in row.languages
        ] or list(ALLOWED_LANGUAGE_VALUES)
        tone: BrandTone = (
            row.tone if row.tone in ALLOWED_TONE_VALUES else "warm_professional"  # type: ignore[assignment]
        )
        by_lower[row.brand.lower()] = BrandPolicy(
            brand=row.brand,
            tone=tone,
            allowed_actions=actions,
            languages=langs,
            is_custom=True,
        )
    return sorted(by_lower.values(), key=lambda p: p.brand.lower())
