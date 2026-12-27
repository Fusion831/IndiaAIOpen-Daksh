import type { LanguageCode } from './types'

export interface PortalStrings {
  portalTitle: string
  portalSubtitle: string
  opsLink: string
  chooseHeadline: string
  chooseHelper: string
  languageLabel: string
  languageNote: string
  continueBtn: string
  createCustomBtn: string
  skipDefault: string
  customTitle: string
  customHelper: string
  stepOf: (step: number, total: number) => string
  backToProfiles: string
  nextAddress: string
  skipAddress: string
  saveAndContinue: string
  switchProfile: string
  newChatTitle: string
  deliveryIssueLabel: string
  generalScenariosLabel: string
  useExistingAwb: string
  startConversation: string
  recentChats: string
  viewInOps: string
  sendReminder: string
  messagePlaceholder: string
  sendBtn: string
  pincodesBtn: string
  pincodesTitle: string
  serviceableLabel: string
  unserviceableLabel: string
  testUnserviceableLabel: string
  presetTag: string
  customTag: string
  supportActive: string
}

export const PORTAL_STRINGS: Record<LanguageCode, PortalStrings> = {
  en: {
    portalTitle: 'Dellivery Support',
    portalSubtitle: 'Customer chat simulator',
    opsLink: 'Ops Control Tower',
    chooseHeadline: 'Choose a customer profile to test',
    chooseHelper: 'Pick a ready-made test scenario or create your own saved profile.',
    languageLabel: 'Website & chat language',
    languageNote: 'If you type in another language during chat, the assistant automatically matches it.',
    continueBtn: 'Continue to Chat',
    createCustomBtn: 'Create Custom Profile',
    skipDefault: 'Skip for now (use default)',
    customTitle: 'Create custom customer profile',
    customHelper: 'Saved so you can reuse it anytime.',
    stepOf: (step, total) => `Step ${step} of ${total}`,
    backToProfiles: 'Back to profiles',
    nextAddress: 'Next: Delivery Address',
    skipAddress: 'Skip address for now',
    saveAndContinue: 'Save Profile & Continue',
    switchProfile: 'Switch / Edit',
    newChatTitle: 'Start a New Test Chat',
    deliveryIssueLabel: 'Applicable delivery issue',
    generalScenariosLabel: 'Quick test situations',
    useExistingAwb: 'Use existing AWB (optional)',
    startConversation: 'Start Conversation',
    recentChats: 'Your Test Chats',
    viewInOps: 'View in Ops',
    sendReminder: 'Test 1 Reminder',
    messagePlaceholder: 'Write a message in any language...',
    sendBtn: 'Send',
    pincodesBtn: 'Pincodes',
    pincodesTitle: 'Verified Serviceable Pincodes',
    serviceableLabel: 'Serviceable',
    unserviceableLabel: 'Not serviceable',
    testUnserviceableLabel: 'Test unserviceable',
    presetTag: 'Test Profile',
    customTag: 'Custom',
    supportActive: 'Support agent joined',
  },
  hinglish: {
    portalTitle: 'Dellivery Support',
    portalSubtitle: 'Customer chat simulator',
    opsLink: 'Ops Control Tower',
    chooseHeadline: 'Testing profile chunein',
    chooseHelper: 'Ready-made test profile pick karein ya apna custom profile save karein.',
    languageLabel: 'Website aur chat ki bhasha',
    languageNote: 'Agar aap chat me kisi aur bhasha me likhein, assistant usi bhasha me reply karega.',
    continueBtn: 'Chat shuru karein',
    createCustomBtn: 'Custom Profile banayein',
    skipDefault: 'Abhi skip karein (default use karein)',
    customTitle: 'Apna custom profile banayein',
    customHelper: 'Yeh save hoga taki baar-baar use kar sakein.',
    stepOf: (step, total) => `Step ${step} / ${total}`,
    backToProfiles: 'Profiles par wapas',
    nextAddress: 'Aage: Delivery Address',
    skipAddress: 'Address abhi skip karein',
    saveAndContinue: 'Save karke aage badhein',
    switchProfile: 'Badlein / Edit',
    newChatTitle: 'Nayi Test Chat Shuru Karein',
    deliveryIssueLabel: 'Delivery issue chunein',
    generalScenariosLabel: 'Quick test scenarios',
    useExistingAwb: 'Existing AWB use karein (optional)',
    startConversation: 'Chat Shuru Karein',
    recentChats: 'Aapki Test Chats',
    viewInOps: 'Ops me dekhein',
    sendReminder: '1 Reminder bhejein',
    messagePlaceholder: 'Kisi bhi bhasha me message likhein...',
    sendBtn: 'Bhejein',
    pincodesBtn: 'Pincodes',
    pincodesTitle: 'Verified Serviceable Pincodes',
    serviceableLabel: 'Serviceable hai',
    unserviceableLabel: 'Serviceable nahi hai',
    testUnserviceableLabel: 'Unserviceable test',
    presetTag: 'Test Profile',
    customTag: 'Custom',
    supportActive: 'Support agent jud gaye hain',
  },
  hi: {
    portalTitle: 'डिलीवरी सहायता',
    portalSubtitle: 'ग्राहक परीक्षण पोर्टल',
    opsLink: 'ऑप्स कंट्रोल टावर',
    chooseHeadline: 'टेस्ट प्रोफ़ाइल चुनें',
    chooseHelper: 'तैयार टेस्ट प्रोफ़ाइल चुनें या सहेजने के लिए अपना प्रोफ़ाइल बनाएं।',
    languageLabel: 'वेबसाइट और चैट की भाषा',
    languageNote: 'यदि आप चैट में किसी अन्य भाषा में लिखते हैं, तो सहायक उसी भाषा में जवाब देगा।',
    continueBtn: 'चैट जारी रखें',
    createCustomBtn: 'कस्टम प्रोफ़ाइल बनाएं',
    skipDefault: 'अभी छोड़ें (डिफ़ॉल्ट उपयोग करें)',
    customTitle: 'कस्टम ग्राहक प्रोफ़ाइल बनाएं',
    customHelper: 'यह सुरक्षित रहता है ताकि आप इसे दोबारा उपयोग कर सकें।',
    stepOf: (step, total) => `चरण ${step} / ${total}`,
    backToProfiles: 'प्रोफ़ाइल पर लौटें',
    nextAddress: 'आगे: डिलीवरी पता',
    skipAddress: 'पता अभी छोड़ें',
    saveAndContinue: 'सहेजें और आगे बढ़ें',
    switchProfile: 'बदलें / संपादित करें',
    newChatTitle: 'नई टेस्ट चैट शुरू करें',
    deliveryIssueLabel: 'डिलीवरी समस्या चुनें',
    generalScenariosLabel: 'त्वरित परीक्षण स्थितियां',
    useExistingAwb: 'मौजूदा AWB उपयोग करें (वैकल्पिक)',
    startConversation: 'बातचीत शुरू करें',
    recentChats: 'आपकी टेस्ट चैट',
    viewInOps: 'ऑप्स में देखें',
    sendReminder: '1 रिमाइंडर भेजें',
    messagePlaceholder: 'किसी भी भाषा में संदेश लिखें...',
    sendBtn: 'भेजें',
    pincodesBtn: 'पिनकोड',
    pincodesTitle: 'सत्यापित सेवा योग्य पिनकोड',
    serviceableLabel: 'सेवा उपलब्ध',
    unserviceableLabel: 'सेवा उपलब्ध नहीं',
    testUnserviceableLabel: 'अमान्य परीक्षण',
    presetTag: 'टेस्ट प्रोफ़ाइल',
    customTag: 'कस्टम',
    supportActive: 'सपोर्ट एजेंट जुड़ चुके हैं',
  },
  ta: {
    portalTitle: 'டெலிவரி உதவி',
    portalSubtitle: 'வாடிக்கையாளர் சோதனை தளம்',
    opsLink: 'ஆப்ஸ் கட்டுப்பாட்டு மையம்',
    chooseHeadline: 'சோதனை சுயவிவரத்தைத் தேர்ந்தெடுக்கவும்',
    chooseHelper: 'தயாரான சுயவிவரத்தைத் தேர்வுசெய்யவும் அல்லது புதியதை உருவாக்கவும்.',
    languageLabel: 'இணையதளம் மற்றும் அரட்டை மொழி',
    languageNote: 'நீங்கள் வேறு மொழியில் செய்தி அனுப்பினால், உதவியாளர் அந்த மொழியிலேயே பதிலளிப்பார்.',
    continueBtn: 'அரட்டைக்குச் செல்லவும்',
    createCustomBtn: 'புதிய சுயவிவரம் உருவாக்கு',
    skipDefault: 'இப்போது தவிர்க்கவும் (இயல்புநிலை)',
    customTitle: 'தனிப்பயன் சுயவிவரம் உருவாக்கு',
    customHelper: 'மீண்டும் பயன்படுத்த இது சேமிக்கப்படும்.',
    stepOf: (step, total) => `படி ${step} / ${total}`,
    backToProfiles: 'சுயவிவரங்களுக்குத் திரும்பு',
    nextAddress: 'அடுத்து: டெலிவரி முகவரி',
    skipAddress: 'முகவரியை இப்போது தவிர்க்கவும்',
    saveAndContinue: 'சேமித்துத் தொடரவும்',
    switchProfile: 'மாற்று / திருத்து',
    newChatTitle: 'புதிய சோதனை அரட்டை தொடங்கவும்',
    deliveryIssueLabel: 'டெலிவரி சிக்கலைத் தேர்ந்தெடு',
    generalScenariosLabel: 'விரைவு சோதனை சூழல்கள்',
    useExistingAwb: 'இருக்கும் AWB ஐப் பயன்படுத்து (விருப்பம்)',
    startConversation: 'அரட்டையைத் தொடங்கு',
    recentChats: 'உங்கள் சோதனை அரட்டைகள்',
    viewInOps: 'ஆப்ஸில் காண்க',
    sendReminder: '1 நினைவூட்டல் அனுப்பு',
    messagePlaceholder: 'எந்த மொழியிலும் செய்தி எழுதுங்கள்...',
    sendBtn: 'அனுப்பு',
    pincodesBtn: 'அஞ்சல் குறியீடு',
    pincodesTitle: 'சரிபார்க்கப்பட்ட சேவை அஞ்சல் குறியீடுகள்',
    serviceableLabel: 'சேவை உள்ளது',
    unserviceableLabel: 'சேவை இல்லை',
    testUnserviceableLabel: 'சோதனை (சேவை இல்லை)',
    presetTag: 'சோதனை சுயவிவரம்',
    customTag: 'தனிப்பயன்',
    supportActive: 'ஆதரவு முகவர் இணைந்துள்ளார்',
  },
}
