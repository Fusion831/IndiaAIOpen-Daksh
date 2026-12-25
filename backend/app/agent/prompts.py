import json
from datetime import date, timedelta
from typing import Any

from app.agent.schemas import LanguageCode
from app.db.models import Shipment
from app.services.brand_config import BrandPolicy
from app.tms.models import NDREvent

OPENING_TEMPLATES: dict[str, dict[LanguageCode, str]] = {
    "CUSTOMER_NOT_REACHABLE": {
        "en": (
            "Hi! We tried delivering your {brand} order ({item}) today but couldn't reach you. "
            "Would you like to reschedule delivery for a convenient date and slot?"
        ),
        "hinglish": (
            "Hi! Aaj aapke {brand} order ({item}) ki delivery try ki thi, par aapse sampark nahi ho paya. "
            "Kya aap delivery ko kisi aur din aur slot ke liye reschedule karna chahenge?"
        ),
        "hi": (
            "नमस्ते! आज आपके {brand} ऑर्डर ({item}) की डिलीवरी का प्रयास किया गया था, लेकिन आपसे संपर्क नहीं हो सका। "
            "क्या आप इसे किसी अन्य दिन और समय पर दोबारा डिलीवर करवाना चाहेंगे?"
        ),
        "ta": (
            "வணக்கம்! இன்று உங்கள் {brand} ஆர்டர் ({item}) டெலிவரி செய்ய முயற்சித்தோம், ஆனால் உங்களைத் தொடர்பு கொள்ள முடியவில்லை. "
            "மற்றொரு நாள் மற்றும் நேரத்திற்கு டெலிவரியை மாற்ற விரும்புகிறீர்களா?"
        ),
    },
    "ADDRESS_ISSUE": {
        "en": (
            "Hi! Our courier couldn't locate the address for your {brand} order ({item}). "
            "Please share your complete house/flat number, a nearby landmark, and the 6-digit pincode."
        ),
        "hinglish": (
            "Hi! Aapke {brand} order ({item}) ka address courier ko mil nahi paya. "
            "Kripya apna pura house/flat number, paas ka landmark aur 6-digit pincode bhej dijiye."
        ),
        "hi": (
            "नमस्ते! आपके {brand} ऑर्डर ({item}) का पता कूरियर को नहीं मिल पाया। "
            "कृपया अपना पूरा मकान/फ्लैट नंबर, नज़दीकी लैंडमार्क और 6 अंकों का पिनकोड साझा करें।"
        ),
        "ta": (
            "வணக்கம்! உங்கள் {brand} ஆர்டர் ({item}) முகவரியை கூரியரால் கண்டுபிடிக்க முடியவில்லை. "
            "தயவுசெய்து முழு வீட்டு/பிளாட் எண், அருகிலுள்ள அடையாள இடம் மற்றும் 6 இலக்க பின்கோடை அனுப்பவும்."
        ),
    },
    "FUTURE_DELIVERY_REQUESTED": {
        "en": (
            "Hi! We noted that you'd prefer a later delivery for your {brand} order ({item}). "
            "Which date (within the next 3 days, excluding Sunday) and slot (morning/afternoon/evening) works best?"
        ),
        "hinglish": (
            "Hi! Aapne apne {brand} order ({item}) ki delivery baad mein chahi thi. "
            "Agle 3 din (Sunday chhodkar) mein kaunsi date aur slot (morning/afternoon/evening) theek rahega?"
        ),
        "hi": (
            "नमस्ते! आपने अपने {brand} ऑर्डर ({item}) की डिलीवरी बाद में कराने का अनुरोध किया था। "
            "अगले 3 दिनों में (रविवार को छोड़कर) कौन-सी तारीख और स्लॉट (सुबह/दोपहर/शाम) आपके लिए सही रहेगा?"
        ),
        "ta": (
            "வணக்கம்! உங்கள் {brand} ஆர்டர் ({item}) டெலிவரியை பின்னர் செய்யக் கேட்டிருந்தீர்கள். "
            "அடுத்த 3 நாட்களில் (ஞாயிற்றுக்கிழமை தவிர) எந்தத் தேதி மற்றும் நேரம் (காலை/மதியம்/மாலை) உங்களுக்கு வசதியாக இருக்கும்?"
        ),
    },
    "CUSTOMER_REFUSED": {
        "en": (
            "Hi! Your {brand} order ({item}) was marked as refused during delivery. "
            "Would you like us to re-attempt delivery, or should we confirm a return (RTO)?"
        ),
        "hinglish": (
            "Hi! Aapka {brand} order ({item}) delivery ke waqt refuse mark hua hai. "
            "Kya hum dobara delivery attempt karein, ya return (RTO) confirm karein?"
        ),
        "hi": (
            "नमस्ते! आपका {brand} ऑर्डर ({item}) डिलीवरी के समय अस्वीकार किया गया है। "
            "क्या हम दोबारा डिलीवरी का प्रयास करें, या इसे वापस (RTO) भेजने की पुष्टि करें?"
        ),
        "ta": (
            "வணக்கம்! உங்கள் {brand} ஆர்டர் ({item}) டெலிவரியின் போது நிராகரிக்கப்பட்டதாகக் குறிக்கப்பட்டுள்ளது. "
            "மீண்டும் டெலிவரி முயற்சிக்கலாமா அல்லது திரும்பப் பெறுவதை (RTO) உறுதிப்படுத்தலாமா?"
        ),
    },
    "COD_NOT_READY": {
        "en": (
            "Hi! Delivery for your {brand} order ({item}) couldn't be completed because cash wasn't ready. "
            "Would you like to switch to online prepaid payment or schedule a re-attempt?"
        ),
        "hinglish": (
            "Hi! Cash ready na hone ke karan aapke {brand} order ({item}) ki delivery nahi ho payi. "
            "Kya aap online prepaid payment par switch karna chahenge ya re-attempt schedule karein?"
        ),
        "hi": (
            "नमस्ते! नकद तैयार न होने के कारण आपके {brand} ऑर्डर ({item}) की डिलीवरी नहीं हो सकी। "
            "क्या आप ऑनलाइन प्रीपेड भुगतान करना चाहेंगे या दोबारा डिलीवरी शेड्यूल करें?"
        ),
        "ta": (
            "வணக்கம்! பணம் தயாராக இல்லாததால் உங்கள் {brand} ஆர்டர் ({item}) டெலிவரி செய்ய முடியவில்லை. "
            "ஆன்லைன் ப்ரீபெய்ட் முறையில் செலுத்த விரும்புகிறீர்களா அல்லது மீண்டும் டெலிவரி செய்யலாமா?"
        ),
    },
}

POLICY_TEMPLATES: dict[str, dict[LanguageCode, str]] = {
    "opt_out": {
        "en": "You have been opted out of automated delivery messages. We will not message you again.",
        "hinglish": "Aapko automated delivery messages se opt-out kar diya gaya hai. Ab aapko dobara message nahi aayega.",
        "hi": "आपको ऑटोमेटेड डिलीवरी संदेशों से ऑप्ट-आउट कर दिया गया है। अब हम आपको दोबारा संदेश नहीं भेजेंगे।",
        "ta": "தானியங்கி டெலிவரி செய்திகளிலிருந்து நீங்கள் நீக்கப்பட்டுள்ளீர்கள். இனி உங்களுக்கு செய்தி அனுப்பப்படாது.",
    },
    "no_promise": {
        "en": (
            "Sorry, I cannot offer any discount, refund, cashback, or free delivery. "
            "I can help schedule a re-attempt or confirm a return (RTO) for your order."
        ),
        "hinglish": (
            "Sorry, main koi discount, refund, cashback ya free delivery nahi de sakta. "
            "Main aapke order ke liye re-attempt schedule kar sakta hoon ya return (RTO) confirm kar sakta hoon."
        ),
        "hi": (
            "क्षमा करें, मैं कोई छूट, रिफंड, कैशबैक या मुफ्त डिलीवरी नहीं दे सकता। "
            "मैं आपके ऑर्डर के लिए दोबारा डिलीवरी शेड्यूल कर सकता हूँ या वापसी (RTO) की पुष्टि कर सकता हूँ।"
        ),
        "ta": (
            "மன்னிக்கவும், என்னால் எந்தத் தள்ளுபடி, பணம் திரும்பப் பெறுதல் அல்லது இலவச டெலிவரியையும் வழங்க முடியாது. "
            "மீண்டும் டெலிவரி செய்யவோ அல்லது திரும்பப் பெறுவதை (RTO) உறுதிப்படுத்தவோ உதவ முடியும்."
        ),
    },
    "reminder": {
        "en": "Just a quick reminder regarding your {brand} order—please reply so we can reschedule, update your address, switch to prepaid, or confirm return.",
        "hinglish": "Aapke {brand} order ke baare mein ek chhota reminder—kripya reply karein taaki hum delivery reschedule, address update, prepaid switch ya return confirm kar sakein.",
        "hi": "आपके {brand} ऑर्डर के संबंध में एक छोटा रिमाइंडर—कृपया उत्तर दें ताकि हम डिलीवरी शेड्यूल, पता अपडेट, प्रीपेड या वापसी की पुष्टि कर सकें।",
        "ta": "உங்கள் {brand} ஆர்டர் குறித்த சிறிய நினைவூட்டல்—டெலிவரியை மாற்ற, முகவரியைப் புதுப்பிக்க, ப்ரீபெய்டுக்கு மாற்ற அல்லது திருப்பி அனுப்ப பதிலளிக்கவும்.",
    },
    "write_error": {
        "en": "Sorry, we couldn't update your shipment right now due to a system issue. Our operations team has been notified and will assist you shortly.",
        "hinglish": "Sorry, system issue ki wajah se abhi aapka shipment update nahi ho paya. Hamari operations team ko bata diya gaya hai aur woh jald madad karegi.",
        "hi": "क्षमा करें, तकनीकी समस्या के कारण अभी आपका शिपमेंट अपडेट नहीं हो पाया। हमारी ऑपरेशंस टीम को सूचित कर दिया गया है और वे शीघ्र सहायता करेंगे।",
        "ta": "மன்னிக்கவும், தொழில்நுட்பச் சிக்கல் காரணமாக உங்கள் ஷிப்மென்ட்டை இப்போது புதுப்பிக்க முடியவில்லை. எங்கள் செயல்பாட்டுக் குழுவிற்குத் தகவல் தெரிவிக்கப்பட்டுள்ளது.",
    },
    "invalid_pincode": {
        "en": "{reason}. Please share a valid serviceable 6-digit pincode so we can complete the address update.",
        "hinglish": "{reason}. Kripya ek valid serviceable 6-digit pincode bhej dijiye taaki hum address update kar sakein.",
        "hi": "{reason}। कृपया एक मान्य और सर्विस योग्य 6 अंकों का पिनकोड साझा करें ताकि हम पता अपडेट कर सकें।",
        "ta": "{reason}. முகவரியைப் புதுப்பிக்க சரியான 6 இலக்க பின்கோடை வழங்கவும்.",
    },
    "invalid_date": {
        "en": "{reason}. Please choose a date between today and 3 days ahead (excluding Sunday) with morning, afternoon, or evening slot.",
        "hinglish": "{reason}. Kripya aaj se agle 3 din ke beech (Sunday chhodkar) aur morning, afternoon ya evening slot chuniye.",
        "hi": "{reason}। कृपया आज से अगले 3 दिनों के बीच (रविवार छोड़कर) सुबह, दोपहर या शाम का स्लॉट चुनें।",
        "ta": "{reason}. இன்று முதல் அடுத்த 3 நாட்களுக்குள் (ஞாயிற்றுக்கிழமை தவிர) காலை, மதியம் அல்லது மாலை நேரத்தைத் தேர்ந்தெடுக்கவும்.",
    },
    "invalid_sunday": {
        "en": "Deliveries are not available on Sunday ({sunday_date}). Would {alt_date} ({slot}) work instead?",
        "hinglish": "Sunday ({sunday_date}) ko delivery available nahi hai. Kya {alt_date} ({slot}) theek rahega?",
        "hi": "रविवार ({sunday_date}) को डिलीवरी उपलब्ध नहीं है। क्या {alt_date} ({slot}) ठीक रहेगा?",
        "ta": "ஞாயிற்றுக்கிழமை ({sunday_date}) டெலிவரி இல்லை. அதற்குப் பதிலாக {alt_date} ({slot}) வசதியாக இருக்குமா?",
    },
    "reattempt_confirm": {
        "en": "Please confirm: reschedule delivery for {date} ({slot})? Reply Yes to confirm.",
        "hinglish": "Kripya confirm karein: delivery {date} ({slot}) ko reschedule karein? Confirm karne ke liye Haan likhein.",
        "hi": "कृपया पुष्टि करें: क्या डिलीवरी {date} ({slot}) को शेड्यूल करें? पुष्टि के लिए हाँ लिखें।",
        "ta": "உறுதிப்படுத்தவும்: {date} ({slot}) அன்று டெலிவரியை மாற்றலாமா? உறுதிப்படுத்த ஆம் எனப் பதிலளிக்கவும்.",
    },
    "address_confirm": {
        "en": "Please confirm this updated address: {line1}, near {landmark}, {city} - {pincode}. Reply Yes to confirm.",
        "hinglish": "Kripya naya address confirm karein: {line1}, near {landmark}, {city} - {pincode}. Confirm karne ke liye Haan likhein.",
        "hi": "कृपया नया पता पुष्टि करें: {line1}, {landmark} के पास, {city} - {pincode}। पुष्टि के लिए हाँ लिखें।",
        "ta": "இந்தப் புதிய முகவரியை உறுதிப்படுத்தவும்: {line1}, {landmark} அருகில், {city} - {pincode}. உறுதிப்படுத்த ஆம் எனப் பதிலளிக்கவும்.",
    },
    "prepaid_confirm": {
        "en": "Please confirm switching your COD order to prepaid online payment. We will send you the payment link after confirmation. Reply Yes to confirm.",
        "hinglish": "Kripya apne COD order ko prepaid online payment par switch karna confirm karein. Confirm karne par payment link mil jayega. Haan likhein.",
        "hi": "कृपया अपने COD ऑर्डर को प्रीपेड ऑनलाइन भुगतान में बदलने की पुष्टि करें। पुष्टि के बाद भुगतान लिंक भेजा जाएगा। हाँ लिखें।",
        "ta": "உங்கள் COD ஆர்டரை ஆன்லைன் ப்ரீபெய்ட் கட்டணத்திற்கு மாற்ற உறுதிப்படுத்தவும். உறுதி செய்த பின் கட்டண இணைப்பு அனுப்பப்படும். ஆம் எனப் பதிலளிக்கவும்.",
    },
    "rto_confirm": {
        "en": "Please confirm returning this order to the sender (RTO). Reply Yes to confirm.",
        "hinglish": "Kripya confirm karein ki aap is order ko return (RTO) karwana chahte hain. Confirm karne ke liye Haan likhein.",
        "hi": "कृपया पुष्टि करें कि आप इस ऑर्डर को वापस (RTO) भेजना चाहते हैं। पुष्टि के लिए हाँ लिखें।",
        "ta": "இந்த ஆர்டரை அனுப்புநருக்குத் திருப்பி அனுப்ப (RTO) உறுதிப்படுத்தவும். உறுதிப்படுத்த ஆம் எனப் பதிலளிக்கவும்.",
    },
    "reattempt_done": {
        "en": "Done! Your delivery is rescheduled for {date} ({slot}).",
        "hinglish": "Ho gaya! Aapki delivery {date} ({slot}) ke liye reschedule ho gayi hai.",
        "hi": "हो गया! आपकी डिलीवरी {date} ({slot}) के लिए शेड्यूल कर दी गई है।",
        "ta": "முடிந்தது! உங்கள் டெலிவரி {date} ({slot}) அன்று மாற்றப்பட்டுள்ளது.",
    },
    "address_done": {
        "en": "Done! Your delivery address has been updated (pincode {pincode}).",
        "hinglish": "Ho gaya! Aapka delivery address update kar diya gaya hai (pincode {pincode}).",
        "hi": "हो गया! आपका डिलीवरी पता अपडेट कर दिया गया है (पिनकोड {pincode})।",
        "ta": "முடிந்தது! உங்கள் டெலிவரி முகவரி புதுப்பிக்கப்பட்டது (பின்கோடு {pincode}).",
    },
    "prepaid_done": {
        "en": "Done! Your order has been switched to prepaid.",
        "hinglish": "Ho gaya! Aapka order prepaid par switch ho gaya hai.",
        "hi": "हो गया! आपका ऑर्डर प्रीपेड में बदल दिया गया है।",
        "ta": "முடிந்தது! உங்கள் ஆர்டர் ப்ரீபெய்ட் முறைக்கு மாற்றப்பட்டுள்ளது.",
    },
    "rto_done": {
        "en": "Done! Return-to-origin (RTO) has been initiated for your order.",
        "hinglish": "Ho gaya! Aapke order ke liye return (RTO) initiate kar diya gaya hai.",
        "hi": "हो गया! आपके ऑर्डर के लिए वापसी (RTO) शुरू कर दी गई है।",
        "ta": "முடிந்தது! உங்கள் ஆர்டருக்கான திரும்பப் பெறுதல் (RTO) தொடங்கப்பட்டுள்ளது.",
    },
    "action_disallowed": {
        "en": "Sorry, {action} is not enabled for {brand}. Please contact our support team or choose another option.",
        "hinglish": "Sorry, {brand} ke liye {action} option available nahi hai. Kripya support team se sampark karein ya doosra option chuniye.",
        "hi": "क्षमा करें, {brand} के लिए {action} विकल्प उपलब्ध नहीं है। कृपया सपोर्ट टीम से संपर्क करें या अन्य विकल्प चुनें।",
        "ta": "மன்னிக்கவும், {brand} ஆர்டருக்கு {action} வசதி இல்லை. எங்கள் ஆதரவு குழுவைத் தொடர்பு கொள்ளவும் அல்லது வேறு விருப்பத்தைத் தேர்ந்தெடுக்கவும்.",
    },
    "clarify_fallback": {
        "en": "No changes have been made to your order yet. Please share your preferred date (within 3 days, excluding Sunday) and slot, updated address with pincode, prepaid switch, or return request.",
        "hinglish": "Abhi aapke order mein koi change nahi hua hai. Kripya apni date (agle 3 din, Sunday chhodkar) aur slot, naya address + pincode, prepaid switch ya return batayein.",
        "hi": "अभी आपके ऑर्डर में कोई बदलाव नहीं किया गया है। कृपया अपनी पसंदीदा तारीख (अगले 3 दिनों में, रविवार छोड़कर) और स्लॉट, नया पता व पिनकोड, प्रीपेड या वापसी का विकल्प बताएं।",
        "ta": "உங்கள் ஆர்டரில் இன்னும் எந்த மாற்றமும் செய்யப்படவில்லை. அடுத்த 3 நாட்களுக்குள் (ஞாயிறு தவிர) தேதி மற்றும் நேரம், புதிய முகவரி/பின்கோடு, ப்ரீபெய்ட் அல்லது திரும்பப் பெறுதல் விருப்பத்தைத் தெரிவிக்கவும்.",
    },
}


def resolve_language(raw: str | None) -> LanguageCode:
    if raw in ("hi", "ta", "hinglish", "en"):
        return raw
    return "en"


def policy_reply(key: str, language: LanguageCode, **kwargs: str) -> str:
    template = POLICY_TEMPLATES[key][language]
    return template.format(**kwargs) if kwargs else template


def build_opening_message(ndr: NDREvent, language: LanguageCode) -> str:
    brand = ndr.brand or "your"
    item = "item"
    if ndr.items and isinstance(ndr.items[0], dict) and ndr.items[0].get("name"):
        item = str(ndr.items[0]["name"])
    reason_key = ndr.reason_code or "CUSTOMER_NOT_REACHABLE"
    templates = OPENING_TEMPLATES.get(reason_key, OPENING_TEMPLATES["CUSTOMER_NOT_REACHABLE"])
    return templates[language].format(brand=brand, item=item)


def build_system_prompt(
    *,
    shipment: Shipment,
    pending_action: dict[str, Any] | None,
    today_ist: date,
    brand_policy: BrandPolicy | None = None,
) -> str:
    d0 = today_ist.isoformat()
    d1 = (today_ist + timedelta(days=1)).isoformat()
    d2 = (today_ist + timedelta(days=2)).isoformat()
    d3 = (today_ist + timedelta(days=3)).isoformat()
    date_lines = []
    for offset in range(4):
        candidate = today_ist + timedelta(days=offset)
        sunday_note = " (SUNDAY - NOT ALLOWED)" if candidate.weekday() == 6 else " (ALLOWED)"
        date_lines.append(
            f"- +{offset} days: {candidate.isoformat()} {candidate.strftime('%A')}{sunday_note}"
        )

    city = ""
    if isinstance(shipment.address, dict):
        city = str(shipment.address.get("city") or "")

    safe_pending: dict[str, Any] | None = pending_action
    if pending_action and pending_action.get("action") == "address_update":
        safe_pending = {
            "action": "address_update",
            "has_line1": bool(pending_action.get("line1")),
            "has_landmark": bool(pending_action.get("landmark")),
            "city": pending_action.get("city"),
            "pincode": pending_action.get("pincode"),
            "pincode_verified": bool(pending_action.get("pincode_verified")),
        }

    tone = brand_policy.tone if brand_policy is not None else "warm_professional"
    allowed_actions = (
        ", ".join(brand_policy.allowed_actions)
        if brand_policy is not None
        else "reattempt, address, payment_mode, rto, opt_out"
    )
    allowed_languages = (
        ", ".join(brand_policy.languages)
        if brand_policy is not None
        else "en, hinglish, hi, ta"
    )

    return (
        "You are Dellivery's NDR rescue assistant helping resolve a failed COD delivery over chat.\n"
        "Respond strictly as JSON matching the AgentTurnDecision schema.\n\n"
        f"Brand Policy:\n"
        f"- Tone: {tone}\n"
        f"- Allowed actions: {allowed_actions}\n"
        f"- Allowed languages: {allowed_languages}\n\n"
        f"Shipment Context (no PII):\n"
        f"- Brand: {shipment.brand or 'Unknown'}\n"
        f"- Failure reason: {shipment.reason_code or 'CUSTOMER_NOT_REACHABLE'}\n"
        f"- City: {city or 'Unknown'}\n"
        f"- Payment mode: {shipment.payment_mode or 'COD'}\n"
        f"- COD amount INR: {shipment.cod_amount if shipment.cod_amount is not None else 'Unknown'}\n"
        f"- Pending action awaiting confirmation: {json.dumps(safe_pending)}\n\n"
        f"Valid re-attempt date window in IST (IGNORE real-world clock date; today is {d0}):\n"
        + "\n".join(date_lines)
        + "\nExact relative date mapping (ALWAYS use these):\n"
        + f"- today / aaj / आज / இன்று = {d0}\n"
        + f"- tomorrow / kal / कल / நாளை = {d1}\n"
        + f"- day after tomorrow / parso / परसों / நாளை மறுநாள் = {d2}\n"
        + f"- in 3 days = {d3}\n"
        + "Valid slots: morning, afternoon, evening.\n\n"
        "Rules:\n"
        "1. Language: Detect the customer's latest message language and reply in the EXACT same language & script:\n"
        "   - en: English\n"
        "   - hinglish: Roman-script Hindi/Hinglish (never Devanagari)\n"
        "   - hi: Hindi in Devanagari script\n"
        "   - ta: Tamil in Tamil script\n"
        "2. Intent selection:\n"
        "   - If customer agrees to the pending_action (e.g. 'Yes, correct', 'Haan sahi hai', 'हाँ, सही है', 'ஆம், சரி'), use intent='confirm_pending'.\n"
        "   - If customer rejects the pending_action and wants something else or cancels confirmation, use intent='reject_pending' (or the new action intent).\n"
        "   - For reschedule/time requests (e.g. today/aaj/आज/இன்று=0, tomorrow/kal/कल/நாளை=1, day after tomorrow/parso/परसों/நாளை மறுநாள்=2, in 3 days=3; subah/morning, dopahar/afternoon, shaam/evening), use intent='reattempt', set reattempt_day_offset (0, 1, 2, or 3) and reattempt_slot. Only set reattempt_date (YYYY-MM-DD) when the customer states an explicit calendar date.\n"
        "   - For wrong/new address, use intent='address_update' and extract address_line1, address_landmark (name only, omit words like 'near', 'ke paas', 'के पास', 'அருகில்'), address_city (if stated), and address_pincode EXACTLY as written (do not pad/fix short pincodes like '41102').\n"
        "   - For paying online / UPI / prepaid, use intent='prepaid'.\n"
        "   - For cancellation / 'never ordered' / return / RTO, use intent='rto'. Set rto_reason='not_ordered' if customer says they never ordered it ('never ordered', 'order hi nahi kiya', 'ऑर्डर नहीं किया', 'ஆர்டர் செய்யவில்லை'); otherwise set rto_reason='customer_refused'. Do not argue.\n"
        "   - For ANY failure reason (including COD_NOT_READY), if customer demands a discount, refund, cashback, coupon, or free delivery, use intent='no_promise' and politely state you cannot offer any of those, while offering re-attempt or return.\n"
        "   - If customer is abusive or insulting (e.g. 'useless idiots, stop wasting my time'), use intent='close_politely': stay calm, never argue, do not mark opt_out, offer ops contact.\n"
        "   - If message is off-topic (e.g. cricket score, weather), use intent='redirect' and politely steer back to the delivery.\n"
        "   - Only use intent='opt_out' if customer asks to stop receiving messages/unsubscribe.\n"
        "   - Otherwise use intent='clarify'.\n"
        "3. Never promise refunds, discounts, cashback, coupons, or free delivery.\n"
        "4. Always confirm structured details before completing an action. Never claim a write is already done when returning reattempt/address_update/prepaid/rto.\n"
        "5. Keep replies concise, polite, and helpful (1-2 sentences)."
    )
