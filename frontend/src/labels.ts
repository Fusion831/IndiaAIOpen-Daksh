import type { BrandAction, BrandTone, LanguageCode, ResolvedTicketDetail } from './types'

export type ToneDot = 'emerald' | 'amber' | 'rose' | 'slate' | 'neutral'

export interface DisplayLabel {
  label: string
  tone: ToneDot
}

const REASON_LABELS_BY_LANG: Record<LanguageCode, Record<string, string>> = {
  en: {
    CUSTOMER_NOT_REACHABLE: 'Customer Unreachable',
    ADDRESS_ISSUE: 'Wrong / Incomplete Address',
    COD_NOT_READY: 'Cash Not Ready',
    FUTURE_DELIVERY_REQUESTED: 'Asked for Later Date',
    CUSTOMER_REFUSED: 'Customer Refused Order',
  },
  hinglish: {
    CUSTOMER_NOT_REACHABLE: 'Customer Contact Nahi Hua',
    ADDRESS_ISSUE: 'Galat / Adhura Address',
    COD_NOT_READY: 'Cash Ready Nahi Tha',
    FUTURE_DELIVERY_REQUESTED: 'Baad Ki Date Maangi',
    CUSTOMER_REFUSED: 'Order Lene Se Mana',
  },
  hi: {
    CUSTOMER_NOT_REACHABLE: 'ग्राहक से संपर्क नहीं हुआ',
    ADDRESS_ISSUE: 'गलत / अधूरा पता',
    COD_NOT_READY: 'नकद तैयार नहीं था',
    FUTURE_DELIVERY_REQUESTED: 'बाद की तारीख माँगी',
    CUSTOMER_REFUSED: 'ग्राहक ने ऑर्डर लेने से मना किया',
  },
  ta: {
    CUSTOMER_NOT_REACHABLE: 'வாடிக்கையாளரைத் தொடர்புகொள்ள முடியவில்லை',
    ADDRESS_ISSUE: 'தவறான / முழுமையற்ற முகவரி',
    COD_NOT_READY: 'ரொக்கம் தயாராக இல்லை',
    FUTURE_DELIVERY_REQUESTED: 'பின்னர் வரும் தேதி கோரப்பட்டது',
    CUSTOMER_REFUSED: 'வாடிக்கையாளர் ஆர்டரை மறுத்தார்',
  },
}

export const REASON_LABELS: Record<string, string> = REASON_LABELS_BY_LANG.en

const LANGUAGE_LABELS_BY_LANG: Record<LanguageCode, Record<string, string>> = {
  en: {
    en: 'English',
    hinglish: 'Hinglish',
    hi: 'Hindi',
    ta: 'Tamil',
  },
  hinglish: {
    en: 'English',
    hinglish: 'Hinglish',
    hi: 'Hindi',
    ta: 'Tamil',
  },
  hi: {
    en: 'अंग्रेज़ी',
    hinglish: 'हिंग्लिश',
    hi: 'हिन्दी',
    ta: 'तमिल',
  },
  ta: {
    en: 'ஆங்கிலம்',
    hinglish: 'ஹிங்கிலீஷ்',
    hi: 'இந்தி',
    ta: 'தமிழ்',
  },
}

export const LANGUAGE_LABELS: Record<string, string> = LANGUAGE_LABELS_BY_LANG.en

const STATUS_TONES: Record<string, ToneDot> = {
  open: 'slate',
  reattempt: 'emerald',
  reattempt_scheduled: 'emerald',
  address_update: 'emerald',
  address_updated: 'emerald',
  prepaid: 'emerald',
  prepaid_switched: 'emerald',
  rto: 'rose',
  rto_confirmed: 'rose',
  opt_out: 'neutral',
  opted_out: 'neutral',
  no_reply: 'amber',
  needs_human: 'amber',
  close_politely: 'neutral',
  closed_politely: 'neutral',
  no_promise: 'slate',
  redirect: 'neutral',
}

const STATUS_LABELS_BY_LANG: Record<LanguageCode, Record<string, string>> = {
  en: {
    open: 'Open',
    reattempt: 'Delivery Rescheduled',
    reattempt_scheduled: 'Delivery Rescheduled',
    address_update: 'Address Fixed',
    address_updated: 'Address Fixed',
    prepaid: 'Switched to Online Payment',
    prepaid_switched: 'Switched to Online Payment',
    rto: 'RTO Confirmed',
    rto_confirmed: 'RTO Confirmed',
    opt_out: 'Opted Out',
    opted_out: 'Opted Out',
    no_reply: 'Needs Human',
    needs_human: 'Needs Human',
    close_politely: 'Closed Politely',
    closed_politely: 'Closed Politely',
    no_promise: 'Declined Discount / Refund',
    redirect: 'Kept on Delivery Topic',
  },
  hinglish: {
    open: 'Open',
    reattempt: 'Delivery Reschedule Hui',
    reattempt_scheduled: 'Delivery Reschedule Hui',
    address_update: 'Address Update Hua',
    address_updated: 'Address Update Hua',
    prepaid: 'Online Payment Par Switch',
    prepaid_switched: 'Online Payment Par Switch',
    rto: 'RTO Confirm Hua',
    rto_confirmed: 'RTO Confirm Hua',
    opt_out: 'Opt Out Hua',
    opted_out: 'Opt Out Hua',
    no_reply: 'Support Team Chahiye',
    needs_human: 'Support Team Chahiye',
    close_politely: 'Shantise Band Kiya',
    closed_politely: 'Shantise Band Kiya',
    no_promise: 'Discount / Refund Mana Kiya',
    redirect: 'Delivery Topic Par Rakha',
  },
  hi: {
    open: 'खुला',
    reattempt: 'डिलीवरी फिर शेड्यूल हुई',
    reattempt_scheduled: 'डिलीवरी फिर शेड्यूल हुई',
    address_update: 'पता सुधारा गया',
    address_updated: 'पता सुधारा गया',
    prepaid: 'ऑनलाइन भुगतान में बदला',
    prepaid_switched: 'ऑनलाइन भुगतान में बदला',
    rto: 'RTO कन्फ़र्म',
    rto_confirmed: 'RTO कन्फ़र्म',
    opt_out: 'ऑप्ट आउट',
    opted_out: 'ऑप्ट आउट',
    no_reply: 'सपोर्ट टीम चाहिए',
    needs_human: 'सपोर्ट टीम चाहिए',
    close_politely: 'विनम्रता से बंद',
    closed_politely: 'विनम्रता से बंद',
    no_promise: 'छूट / रिफ़ंड अस्वीकार',
    redirect: 'डिलीवरी विषय पर रखा',
  },
  ta: {
    open: 'திறந்தது',
    reattempt: 'டெலிவரி மீண்டும் திட்டமிடப்பட்டது',
    reattempt_scheduled: 'டெலிவரி மீண்டும் திட்டமிடப்பட்டது',
    address_update: 'முகவரி சரிசெய்யப்பட்டது',
    address_updated: 'முகவரி சரிசெய்யப்பட்டது',
    prepaid: 'ஆன்லைன் கட்டணத்திற்கு மாற்றப்பட்டது',
    prepaid_switched: 'ஆன்லைன் கட்டணத்திற்கு மாற்றப்பட்டது',
    rto: 'RTO உறுதிசெய்யப்பட்டது',
    rto_confirmed: 'RTO உறுதிசெய்யப்பட்டது',
    opt_out: 'விலகினார்',
    opted_out: 'விலகினார்',
    no_reply: 'மனித உதவி தேவை',
    needs_human: 'மனித உதவி தேவை',
    close_politely: 'பணிவாக மூடப்பட்டது',
    closed_politely: 'பணிவாக மூடப்பட்டது',
    no_promise: 'தள்ளுபடி / பணம் திரும்ப மறுக்கப்பட்டது',
    redirect: 'டெலிவரி தலைப்பில் வைக்கப்பட்டது',
  },
}

export const STATUS_DISPLAY: Record<string, DisplayLabel> = Object.fromEntries(
  Object.entries(STATUS_LABELS_BY_LANG.en).map(([k, label]) => [
    k,
    { label, tone: STATUS_TONES[k] ?? 'neutral' },
  ]),
)

const EVENT_LABELS_BY_LANG: Record<LanguageCode, Record<string, string>> = {
  en: {
    ndr_received: 'Delivery issue received',
    conversation_started: 'Conversation started',
    message_sent: 'Assistant replied',
    message_received: 'Customer replied',
    reminder_sent: 'Sent 1 reminder',
    human_escalation: 'Handed over to support team',
    human_takeover_started: 'Support agent took over',
    human_takeover_ended: 'Returned chat to assistant',
    manual_override: 'Support agent updated delivery',
    pincode_checked: 'Checked pincode serviceability',
    validation_failed: 'Blocked unsafe or invalid update',
    stop_intercepted: 'Customer requested STOP',
    write_attempted: 'Sending update to delivery system',
    write_succeeded: 'Delivery system updated',
    write_failed: 'Delivery system update failed',
    profile_updated: 'Customer updated profile or address',
  },
  hinglish: {
    ndr_received: 'Delivery issue aaya',
    conversation_started: 'Conversation shuru hui',
    message_sent: 'Assistant ne reply diya',
    message_received: 'Customer ka reply aaya',
    reminder_sent: '1 reminder bheja',
    human_escalation: 'Support team ko bheja gaya',
    human_takeover_started: 'Support agent ne takeover kiya',
    human_takeover_ended: 'Chat assistant ko wapas di',
    manual_override: 'Support agent ne update kiya',
    pincode_checked: 'Pincode serviceability check hui',
    validation_failed: 'Galat ya unsafe update roka',
    stop_intercepted: 'Customer ne STOP bheja',
    write_attempted: 'TMS update bheja ja raha hai',
    write_succeeded: 'TMS update safal raha',
    write_failed: 'TMS update fail hua',
    profile_updated: 'Customer ne profile ya address update kiya',
  },
  hi: {
    ndr_received: 'डिलीवरी समस्या प्राप्त हुई',
    conversation_started: 'बातचीत शुरू हुई',
    message_sent: 'सहायक ने जवाब दिया',
    message_received: 'ग्राहक का जवाब आया',
    reminder_sent: '1 रिमाइंडर भेजा गया',
    human_escalation: 'सपोर्ट टीम को सौंपा गया',
    human_takeover_started: 'सपोर्ट एजेंट ने बातचीत सँभाली',
    human_takeover_ended: 'बातचीत सहायक को वापस सौंपी',
    manual_override: 'सपोर्ट एजेंट ने डिलीवरी अपडेट की',
    pincode_checked: 'पिनकोड सेवा उपलब्धता जाँची गई',
    validation_failed: 'अमान्य या असुरक्षित अपडेट रोका गया',
    stop_intercepted: 'ग्राहक ने STOP भेजा',
    write_attempted: 'डिलीवरी सिस्टम को अपडेट भेजा जा रहा है',
    write_succeeded: 'डिलीवरी सिस्टम अपडेट हुआ',
    write_failed: 'डिलीवरी सिस्टम अपडेट विफल रहा',
    profile_updated: 'ग्राहक ने प्रोफ़ाइल या पता अपडेट किया',
  },
  ta: {
    ndr_received: 'டெலிவரி சிக்கல் பெறப்பட்டது',
    conversation_started: 'உரையாடல் தொடங்கியது',
    message_sent: 'உதவியாளர் பதிலளித்தார்',
    message_received: 'வாடிக்கையாளர் பதிலளித்தார்',
    reminder_sent: '1 நினைவூட்டல் அனுப்பப்பட்டது',
    human_escalation: 'ஆதரவு குழுவிடம் ஒப்படைக்கப்பட்டது',
    human_takeover_started: 'ஆதரவு முகவர் பொறுப்பேற்றார்',
    human_takeover_ended: 'அரட்டை உதவியாளரிடம் திரும்பியது',
    manual_override: 'ஆதரவு முகவர் டெலிவரியைப் புதுப்பித்தார்',
    pincode_checked: 'அஞ்சல் குறியீடு சேவை சரிபார்க்கப்பட்டது',
    validation_failed: 'தவறான புதுப்பிப்பு தடுக்கப்பட்டது',
    stop_intercepted: 'வாடிக்கையாளர் STOP கோரினார்',
    write_attempted: 'டெலிவரி அமைப்பிற்குப் புதுப்பிப்பு அனுப்பப்படுகிறது',
    write_succeeded: 'டெலிவரி அமைப்பு புதுப்பிக்கப்பட்டது',
    write_failed: 'டெலிவரி அமைப்பு புதுப்பிப்பு தோல்வியடைந்தது',
    profile_updated: 'வாடிக்கையாளர் சுயவிவரம் அல்லது முகவரியைப் புதுப்பித்தார்',
  },
}

export const EVENT_LABELS: Record<string, string> = EVENT_LABELS_BY_LANG.en

const BRAND_ACTION_LABELS_BY_LANG: Record<LanguageCode, Record<BrandAction, string>> = {
  en: {
    reattempt: 'Reschedule delivery',
    address: 'Update address',
    payment_mode: 'Switch to online payment',
    rto: 'Confirm return',
    opt_out: 'Unsubscribe (always on)',
  },
  hinglish: {
    reattempt: 'Delivery reschedule karein',
    address: 'Address update karein',
    payment_mode: 'Online payment switch',
    rto: 'Return (RTO) confirm',
    opt_out: 'Unsubscribe (hamesha chalu)',
  },
  hi: {
    reattempt: 'डिलीवरी फिर शेड्यूल करें',
    address: 'पता अपडेट करें',
    payment_mode: 'ऑनलाइन भुगतान में बदलें',
    rto: 'वापसी (RTO) कन्फ़र्म करें',
    opt_out: 'अनसब्सक्राइब (हमेशा चालू)',
  },
  ta: {
    reattempt: 'டெலிவரி மீண்டும் திட்டமிடு',
    address: 'முகவரியைப் புதுப்பி',
    payment_mode: 'ஆன்லைன் கட்டணத்திற்கு மாற்று',
    rto: 'திரும்புதலை (RTO) உறுதிசெய்',
    opt_out: 'விலகல் (எப்போதும் இயங்கும்)',
  },
}

export const BRAND_ACTION_LABELS: Record<BrandAction, string> = BRAND_ACTION_LABELS_BY_LANG.en

const BRAND_TONE_LABELS_BY_LANG: Record<LanguageCode, Record<BrandTone, string>> = {
  en: {
    friendly: 'Friendly',
    warm_professional: 'Warm & Professional',
    formal: 'Formal',
    empathetic: 'Empathetic',
  },
  hinglish: {
    friendly: 'Friendly',
    warm_professional: 'Warm & Professional',
    formal: 'Formal',
    empathetic: 'Empathetic',
  },
  hi: {
    friendly: 'मित्रवत',
    warm_professional: 'सौम्य और पेशेवर',
    formal: 'औपचारिक',
    empathetic: 'सहानुभूतिपूर्ण',
  },
  ta: {
    friendly: 'நட்பான',
    warm_professional: 'பணிவான மற்றும் தொழில்முறை',
    formal: 'முறைசார்பு',
    empathetic: 'பரிவுணர்வுடைய',
  },
}

export const BRAND_TONE_LABELS: Record<BrandTone, string> = BRAND_TONE_LABELS_BY_LANG.en

const BRAND_TONE_DESCRIPTIONS_BY_LANG: Record<LanguageCode, Record<BrandTone, string>> = {
  en: {
    friendly: 'Upbeat, conversational replies for younger D2C audiences.',
    warm_professional: 'Balanced, courteous tone suitable for most brands.',
    formal: 'Crisp and polite communication with minimal casual phrasing.',
    empathetic: 'Extra patience and reassurance during delivery frustrations.',
  },
  hinglish: {
    friendly: 'Young D2C shoppers ke liye friendly aur easy replies.',
    warm_professional: 'Zyadatar brands ke liye balanced aur polite tone.',
    formal: 'Saaf aur formal baat-cheet, bina casual words ke.',
    empathetic: 'Delivery pareshani me zyada patience aur reassurance.',
  },
  hi: {
    friendly: 'युवा ग्राहकों के लिए सरल और सहज बातचीत शैली।',
    warm_professional: 'अधिकांश ब्रांड के लिए संतुलित और विनम्र शैली।',
    formal: 'सीधी, सटीक और औपचारिक संवाद शैली।',
    empathetic: 'डिलीवरी समस्या के दौरान अतिरिक्त धैर्य और सहानुभूति।',
  },
  ta: {
    friendly: 'இளைய வாடிக்கையாளர்களுக்கு இனிமையான உரையாடல் பாணி.',
    warm_professional: 'பெரும்பாலான பிராண்டுகளுக்கு ஏற்ற சமநிலையான பணிவுப் பாணி.',
    formal: 'சுருக்கமான மற்றும் முறையான தொடர்பாடல் பாணி.',
    empathetic: 'டெலிவரி சிரமத்தின்போது கூடுதல் பொறுமை மற்றும் ஆறுதல்.',
  },
}

export const BRAND_TONE_DESCRIPTIONS: Record<BrandTone, string> = BRAND_TONE_DESCRIPTIONS_BY_LANG.en

const TRANSCRIPT_COPY: Record<
  LanguageCode,
  {
    introTag: string
    reminderTag: string
    noReplyWait: string
    noReplyHandoff: string
    optOutDone: string
    outcomeReattempt: string
    outcomeAddress: string
    outcomePrepaid: string
    outcomeRto: string
    outcomeClosed: string
  }
> = {
  en: {
    introTag: 'Introduction',
    reminderTag: '1 Reminder Sent',
    noReplyWait: 'Customer did not reply to the opening message',
    noReplyHandoff: 'No response after 1 reminder — handed over to the support team',
    optOutDone: 'Unsubscribed immediately — further messages are permanently blocked',
    outcomeReattempt: 'Delivery system updated: new delivery slot booked',
    outcomeAddress: 'Delivery system updated: verified address saved',
    outcomePrepaid: 'Delivery system updated: online payment link sent',
    outcomeRto: 'Delivery system updated: return to sender confirmed',
    outcomeClosed: 'Conversation closed politely without escalation',
  },
  hinglish: {
    introTag: 'Introduction',
    reminderTag: '1 Reminder Bheja',
    noReplyWait: 'Customer ne pehle message ka reply nahi diya',
    noReplyHandoff: '1 reminder ke baad bhi reply nahi — support team ko bheja gaya',
    optOutDone: 'Turant unsubscribe kiya — aage ke saare messages block ho gaye',
    outcomeReattempt: 'Delivery system update hua: naya slot book hua',
    outcomeAddress: 'Delivery system update hua: verified address save hua',
    outcomePrepaid: 'Delivery system update hua: online payment link bheja gaya',
    outcomeRto: 'Delivery system update hua: return (RTO) confirm hua',
    outcomeClosed: 'Baat-cheet shantise band ki gayi',
  },
  hi: {
    introTag: 'परिचय',
    reminderTag: '1 रिमाइंडर भेजा गया',
    noReplyWait: 'ग्राहक ने पहले संदेश का जवाब नहीं दिया',
    noReplyHandoff: '1 रिमाइंडर के बाद भी जवाब नहीं — सपोर्ट टीम को सौंपा गया',
    optOutDone: 'तुरंत अनसब्सक्राइब किया गया — आगे के संदेश स्थायी रूप से बंद हैं',
    outcomeReattempt: 'डिलीवरी सिस्टम अपडेट: नया स्लॉट बुक हुआ',
    outcomeAddress: 'डिलीवरी सिस्टम अपडेट: सत्यापित पता सेव हुआ',
    outcomePrepaid: 'डिलीवरी सिस्टम अपडेट: ऑनलाइन भुगतान लिंक भेजा गया',
    outcomeRto: 'डिलीवरी सिस्टम अपडेट: वापसी (RTO) कन्फ़र्म हुई',
    outcomeClosed: 'बातचीत विनम्रता से बिना विवाद के बंद की गई',
  },
  ta: {
    introTag: 'அறிமுகம்',
    reminderTag: '1 நினைவூட்டல் அனுப்பப்பட்டது',
    noReplyWait: 'வாடிக்கையாளர் முதல் செய்திக்கு பதிலளிக்கவில்லை',
    noReplyHandoff: '1 நினைவூட்டலுக்குப் பிறகும் பதில் இல்லை — ஆதரவு குழுவிடம் ஒப்படைக்கப்பட்டது',
    optOutDone: 'உடனே விலகினார் — இனி வரும் செய்திகள் நிரந்தரமாகத் தடுக்கப்பட்டன',
    outcomeReattempt: 'டெலிவரி அமைப்பு புதுப்பிப்பு: புதிய நேரம் பதிவு செய்யப்பட்டது',
    outcomeAddress: 'டெலிவரி அமைப்பு புதுப்பிப்பு: சரிபார்க்கப்பட்ட முகவரி சேமிக்கப்பட்டது',
    outcomePrepaid: 'டெலிவரி அமைப்பு புதுப்பிப்பு: ஆன்லைன் கட்டண இணைப்பு அனுப்பப்பட்டது',
    outcomeRto: 'டெலிவரி அமைப்பு புதுப்பிப்பு: திரும்புதல் (RTO) உறுதிசெய்யப்பட்டது',
    outcomeClosed: 'உரையாடல் பணிவாக மூடப்பட்டது',
  },
}

export const BRAND_LANGUAGE_OPTIONS: LanguageCode[] = ['en', 'hinglish', 'hi', 'ta']

export const BRAND_COLORS: Record<string, { bg: string; text: string; ring: string }> = {
  Bewakoof: { bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]', ring: 'border-[#FDE68A]' },
  Mamaearth: { bg: 'bg-[#ECFDF3]', text: 'text-[#067647]', ring: 'border-[#ABEFC6]' },
  Plum: { bg: 'bg-[#F4F4F5]', text: 'text-[#3F3F46]', ring: 'border-[#E4E4E7]' },
  Snitch: { bg: 'bg-[#EFF6FF]', text: 'text-[#1E40AF]', ring: 'border-[#BFDBFE]' },
  boAt: { bg: 'bg-[#FEF3F2]', text: 'text-[#B42318]', ring: 'border-[#FECDCA]' },
  Wakefit: { bg: 'bg-[#F4F4F5]', text: 'text-[#18181B]', ring: 'border-[#E4E4E7]' },
  'Sugar Cosmetics': { bg: 'bg-[#FDF2F8]', text: 'text-[#9D174D]', ring: 'border-[#FBCFE8]' },
  'Lenskart Lite': { bg: 'bg-[#ECFEFF]', text: 'text-[#155E75]', ring: 'border-[#A5F3FC]' },
  'Bombay Shaving Co': { bg: 'bg-[#FFFAEB]', text: 'text-[#B54708]', ring: 'border-[#FEDF89]' },
  'The Souled Store': { bg: 'bg-[#F4F4F5]', text: 'text-[#27272A]', ring: 'border-[#E4E4E7]' },
}

export function getReasonLabel(code: string | null | undefined, lang: LanguageCode = 'en'): string {
  if (!code) return REASON_LABELS_BY_LANG[lang].CUSTOMER_NOT_REACHABLE
  return REASON_LABELS_BY_LANG[lang][code] ?? REASON_LABELS_BY_LANG.en[code] ?? code.replace(/_/g, ' ')
}

export function getLanguageLabel(code: string | null | undefined, lang: LanguageCode = 'en'): string {
  if (!code) return LANGUAGE_LABELS_BY_LANG[lang].en
  return LANGUAGE_LABELS_BY_LANG[lang][code] ?? LANGUAGE_LABELS_BY_LANG.en[code] ?? code
}

export function getStatusDisplay(code: string | null | undefined, lang: LanguageCode = 'en'): DisplayLabel {
  if (!code) {
    return { label: STATUS_LABELS_BY_LANG[lang].open, tone: 'neutral' }
  }
  const label = STATUS_LABELS_BY_LANG[lang][code] ?? STATUS_LABELS_BY_LANG.en[code] ?? code.replace(/_/g, ' ')
  return { label, tone: STATUS_TONES[code] ?? 'neutral' }
}

export function getEventLabel(code: string, lang: LanguageCode = 'en'): string {
  return EVENT_LABELS_BY_LANG[lang][code] ?? EVENT_LABELS_BY_LANG.en[code] ?? code.replace(/_/g, ' ')
}

export function getBrandActionLabel(action: BrandAction, lang: LanguageCode = 'en'): string {
  return BRAND_ACTION_LABELS_BY_LANG[lang][action] ?? BRAND_ACTION_LABELS_BY_LANG.en[action]
}

export function getBrandToneLabel(tone: BrandTone, lang: LanguageCode = 'en'): string {
  return BRAND_TONE_LABELS_BY_LANG[lang][tone] ?? BRAND_TONE_LABELS_BY_LANG.en[tone]
}

export function getBrandToneDescription(tone: BrandTone, lang: LanguageCode = 'en'): string {
  return BRAND_TONE_DESCRIPTIONS_BY_LANG[lang][tone] ?? BRAND_TONE_DESCRIPTIONS_BY_LANG.en[tone]
}

export interface TranscriptItem {
  id: string
  kind: 'agent' | 'customer' | 'system'
  text: string
  tag?: string
}

export function buildTranscriptItems(
  ticket: ResolvedTicketDetail,
  lang: LanguageCode = 'en',
): TranscriptItem[] {
  const copy = TRANSCRIPT_COPY[lang]
  const items: TranscriptItem[] = []
  if (ticket.opening_message) {
    items.push({
      id: 'opening',
      kind: 'agent',
      text: ticket.opening_message,
      tag: copy.introTag,
    })
  }

  if (ticket.action === 'no_reply' && ticket.customer_turns.length === 0) {
    items.push({
      id: 'no-reply-wait',
      kind: 'system',
      text: copy.noReplyWait,
    })
    const reminder = ticket.agent_replies[0]?.[0]
    if (reminder) {
      items.push({
        id: 'reminder-1',
        kind: 'agent',
        text: reminder,
        tag: copy.reminderTag,
      })
    }
    items.push({
      id: 'no-reply-handoff',
      kind: 'system',
      text: copy.noReplyHandoff,
    })
    return items
  }

  const totalSteps = Math.max(ticket.customer_turns.length, ticket.agent_replies.length)
  for (let i = 0; i < totalSteps; i += 1) {
    const customerText = ticket.customer_turns[i]
    if (customerText !== undefined) {
      items.push({
        id: `c-${i}`,
        kind: 'customer',
        text: customerText,
      })
    }
    const replies = ticket.agent_replies[i] ?? []
    replies.forEach((reply, j) => {
      items.push({
        id: `a-${i}-${j}`,
        kind: 'agent',
        text: reply,
      })
    })
  }

  if (ticket.action === 'opt_out') {
    items.push({
      id: 'opt-out-done',
      kind: 'system',
      text: copy.optOutDone,
    })
  } else if (ticket.shipment_status === 'reattempt_scheduled') {
    items.push({
      id: 'outcome-reattempt',
      kind: 'system',
      text: copy.outcomeReattempt,
    })
  } else if (ticket.shipment_status === 'address_updated') {
    items.push({
      id: 'outcome-address',
      kind: 'system',
      text: copy.outcomeAddress,
    })
  } else if (ticket.shipment_status === 'prepaid_switched') {
    items.push({
      id: 'outcome-prepaid',
      kind: 'system',
      text: copy.outcomePrepaid,
    })
  } else if (ticket.shipment_status === 'rto_confirmed') {
    items.push({
      id: 'outcome-rto',
      kind: 'system',
      text: copy.outcomeRto,
    })
  } else if (ticket.conv_status === 'closed_politely') {
    items.push({
      id: 'outcome-closed',
      kind: 'system',
      text: copy.outcomeClosed,
    })
  }

  return items
}
