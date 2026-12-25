import logging
import re

BEARER_PATTERN = re.compile(r"\bBearer\s+[A-Za-z0-9._\-]{8,}", re.IGNORECASE)
EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
LONG_ID_PATTERN = re.compile(r"(?<!\d)(?:\d[ -]?){12,16}(?!\d)")
PHONE_PATTERN = re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)")
CLAUSE_SPLIT_PATTERN = re.compile(
    r"[.!?\n।;]+|\b(?:but|however|lekin|par|magar)\b|लेकिन|पर|ஆனால்",
    re.IGNORECASE,
)

OPT_OUT_PHRASES = (
    "unsubscribe",
    "opt out",
    "opt-out",
    "stop messaging",
    "stop messages",
    "stop texting",
    "stop sending",
    "stop bhejna",
    "bhejna band karo",
    "message band karo",
    "msg band karo",
    "मैसेज बंद",
    "சந்தா ரத்து",
    "செய்தி அனுப்ப வேண்டாம்",
    "நிறுத்து",
)

PROMISE_KEYWORDS = (
    "discount",
    "refund",
    "cashback",
    "coupon",
    "promo code",
    "free delivery",
    "free shipping",
    "waive",
    "छूट",
    "रिफंड",
    "कैशबैक",
    "मुफ्त डिलीवरी",
    "फ्री डिलीवरी",
    "தள்ளுபடி",
    "பணம் திரும்ப",
    "இலவச டெலிவரி",
)

NEGATION_WORDS = (
    "cannot",
    "can't",
    "can not",
    "unable",
    "not able",
    "not possible",
    "no discount",
    "no refund",
    "no cashback",
    "no coupon",
    "no free delivery",
    "no free shipping",
    "don't offer",
    "do not offer",
    "don't provide",
    "do not provide",
    "not offer",
    "nahi de",
    "nahin de",
    "nhi de",
    "nahi mil",
    "nahin mil",
    "nahi ho sakta",
    "नहीं दे",
    "नहीं मिल",
    "असमर्थ",
    "முடியாது",
    "வழங்க இயலாது",
    "இல்லை",
)


def mask_pii(text: str) -> str:
    masked = BEARER_PATTERN.sub("Bearer [REDACTED]", text)
    masked = EMAIL_PATTERN.sub("[EMAIL]", masked)
    masked = LONG_ID_PATTERN.sub("[ID]", masked)
    return PHONE_PATTERN.sub("[PHONE]", masked)


CONFIRM_PHRASES = frozenset(
    {
        "yes",
        "yes correct",
        "yeah",
        "yep",
        "ok",
        "okay",
        "confirm",
        "confirmed",
        "correct",
        "haan",
        "haan sahi hai",
        "ha sahi hai",
        "haan ji",
        "theek hai",
        "sahi hai",
        "हाँ",
        "हाँ सही है",
        "जी हाँ",
        "ठीक है",
        "ஆம்",
        "ஆம் சரி",
        "சரி",
    }
)


RELATIVE_DAY_PATTERNS: tuple[tuple[re.Pattern[str], int], ...] = (
    (
        re.compile(
            r"\b(?:day after tomorrow|parso|parson|naalai marunaal)\b|परसों|परसो|நாளை\s*மறுநாள்",
            re.IGNORECASE,
        ),
        2,
    ),
    (
        re.compile(
            r"\b(?:tomorrow|tmrw|kal|naalai)\b|कल|நாளை",
            re.IGNORECASE,
        ),
        1,
    ),
    (
        re.compile(
            r"\b(?:today|aaj|indru)\b|आज|இன்று",
            re.IGNORECASE,
        ),
        0,
    ),
)


def extract_relative_day_offset(text: str) -> int | None:
    for pattern, offset in RELATIVE_DAY_PATTERNS:
        if pattern.search(text):
            return offset
    return None


def is_explicit_confirmation(text: str) -> bool:
    normalized = " ".join(text.strip().lower().split())
    cleaned = re.sub(r"[^\w\s\u0900-\u097f\u0b80-\u0bff]", " ", normalized)
    cleaned = " ".join(cleaned.split())
    return cleaned in CONFIRM_PHRASES


def is_opt_out_message(text: str) -> bool:
    normalized = " ".join(text.strip().lower().split())
    stripped = re.sub(r"[^\w\s\u0900-\u097f\u0b80-\u0bff-]", "", normalized).strip()
    if stripped == "stop":
        return True
    if stripped.startswith("stop ") and any(phrase in stripped for phrase in OPT_OUT_PHRASES):
        return True
    return any(phrase in normalized for phrase in OPT_OUT_PHRASES)


def contains_prohibited_promise(text: str) -> bool:
    for clause in CLAUSE_SPLIT_PATTERN.split(text.lower()):
        if any(keyword in clause for keyword in PROMISE_KEYWORDS) and not any(
            neg in clause for neg in NEGATION_WORDS
        ):
            return True
    return False


def estimate_cost_inr(input_tokens: int, output_tokens: int, usd_to_inr: float) -> float:
    usd_cost = (input_tokens * 0.30 + output_tokens * 2.50) / 1_000_000
    return round(usd_cost * usd_to_inr, 6)


class PIIMaskingLogFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = mask_pii(record.msg)
        if isinstance(record.args, tuple):
            record.args = tuple(
                mask_pii(arg) if isinstance(arg, str) else arg for arg in record.args
            )
        elif isinstance(record.args, dict):
            record.args = {
                k: mask_pii(v) if isinstance(v, str) else v for k, v in record.args.items()
            }
        return True


def install_pii_log_filter(enabled: bool = True) -> None:
    if not enabled:
        return
    root_logger = logging.getLogger()
    if any(isinstance(f, PIIMaskingLogFilter) for f in root_logger.filters):
        return
    root_logger.addFilter(PIIMaskingLogFilter())
