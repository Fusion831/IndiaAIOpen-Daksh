import logging
import re

from app.agent.schemas import LanguageCode

BEARER_PATTERN = re.compile(r"\bBearer\s+[A-Za-z0-9._\-]{8,}", re.IGNORECASE)
EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
LONG_ID_PATTERN = re.compile(r"(?<!\d)\d(?:[ -]?\d){11,15}(?!\d)")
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
    masked = PHONE_PATTERN.sub("[PHONE]", masked)
    return LONG_ID_PATTERN.sub("[ID]", masked)


FALSE_CONFIRMATION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(?:has been|have been|is now|we(?:'ve| have)|order is)\s+"
        r"(?:scheduled|rescheduled|updated|confirmed|switched|initiated|cancelled|canceled)\b",
        re.IGNORECASE,
    ),
    re.compile(r"\bwe (?:will|'ll) schedule your\b", re.IGNORECASE),
    re.compile(r"\bdelivery (?:is|has been) (?:scheduled|rescheduled|confirmed)\b", re.IGNORECASE),
    re.compile(r"(?:शेड्यूल कर दिया|रीशेड्यूल किया जा रहा|अपडेट कर दिया गया|बदल दिया गया|शुरू कर दी गई)"),
    re.compile(r"(?:உறுதி செய்யப்பட்டுள்ளது|மாற்றப்பட்டுள்ளது|புதுப்பிக்கப்பட்டது|தொடங்கப்பட்டுள்ளது)"),
)

CONFIRM_EXCLUSIONS = frozenset(
    {
        "if",
        "but",
        "no",
        "not",
        "nope",
        "never",
        "cancel",
        "discount",
        "refund",
        "nahi",
        "nahin",
        "nhi",
        "lekin",
        "agar",
        "par",
        "magar",
        "पर",
        "लेकिन",
        "नहीं",
        "अगर",
        "ஆனால்",
        "இல்லை",
        "வேண்டாம்",
    }
)

CONFIRM_PHRASES = frozenset(
    {
        "yes",
        "yes correct",
        "yes please",
        "yeah",
        "yep",
        "sure",
        "ok",
        "okay",
        "ok do it",
        "confirm",
        "confirmed",
        "correct",
        "ha",
        "haan",
        "haan sahi hai",
        "ha sahi hai",
        "haan ji",
        "haan bhej do",
        "haan kar do",
        "bhej do",
        "theek",
        "theek hai",
        "sahi hai",
        "जी",
        "हाँ",
        "हाँ जी",
        "हाँ सही है",
        "हाँ कर दो",
        "हाँ भेज दो",
        "हां",
        "हां जी",
        "हां सही है",
        "हां कर दो",
        "हां भेज दो",
        "जी हाँ",
        "सही है",
        "ठीक है",
        "कर दो",
        "भेज दो",
        "कर दीजिए",
        "ஆம்",
        "ஆம் சரி",
        "ஆம் அனுப்புங்கள்",
        "சரி",
        "சரி அனுப்புங்க",
    }
)


def contains_false_confirmation(text: str) -> bool:
    return any(pattern.search(text) for pattern in FALSE_CONFIRMATION_PATTERNS)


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


DEVANAGARI_PATTERN = re.compile(r"[\u0900-\u097f]")
TAMIL_PATTERN = re.compile(r"[\u0b80-\u0bff]")
HINGLISH_MARKERS = frozenset(
    {
        "haan",
        "ha",
        "han",
        "theek",
        "thik",
        "kar",
        "karo",
        "kardo",
        "bhej",
        "bhejo",
        "bhejdo",
        "band",
        "mat",
        "ruko",
        "nahi",
        "nai",
        "kal",
        "parso",
        "aaj",
        "mera",
        "meri",
        "mere",
        "aap",
        "bhai",
        "ji",
        "subah",
        "shaam",
        "dopahar",
        "kripya",
        "paise",
        "ghar",
        "pata",
        "lekin",
        "toh",
        "hai",
        "hoon",
        "chahiye",
        "sahi",
    }
)
ENGLISH_MARKERS = frozenset(
    {
        "yes",
        "yeah",
        "yep",
        "yup",
        "confirm",
        "confirmed",
        "sure",
        "stop",
        "unsubscribe",
        "cancel",
        "please",
        "tomorrow",
        "evening",
        "morning",
        "afternoon",
        "correct",
        "address",
        "prepaid",
        "online",
        "payment",
        "refund",
        "discount",
        "hello",
        "thanks",
        "thank",
        "okay",
        "ok",
    }
)


def extract_relative_day_offset(text: str) -> int | None:
    for pattern, offset in RELATIVE_DAY_PATTERNS:
        if pattern.search(text):
            return offset
    return None


def detect_message_language(text: str, fallback: LanguageCode = "en") -> LanguageCode:
    if DEVANAGARI_PATTERN.search(text):
        return "hi"
    if TAMIL_PATTERN.search(text):
        return "ta"
    tokens = set(re.findall(r"[a-z]+", text.lower()))
    if tokens & HINGLISH_MARKERS:
        return "hinglish"
    if tokens & ENGLISH_MARKERS:
        return "en"
    return fallback


def is_explicit_confirmation(text: str) -> bool:
    if any(ch.isdigit() for ch in text):
        return False
    normalized = " ".join(text.strip().lower().split())
    cleaned = re.sub(r"[^\w\s\u0900-\u097f\u0b80-\u0bff]", " ", normalized)
    cleaned = " ".join(cleaned.split())
    if any(token in CONFIRM_EXCLUSIONS for token in cleaned.split()):
        return False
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
