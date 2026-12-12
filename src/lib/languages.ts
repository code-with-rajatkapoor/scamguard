// Multi-language scam phrase dictionary for ScamGuard.
//
// Each language adds native keywords to the same rule types and categories the
// English engine uses. The detector merges these rules with the English ones,
// so a Hindi, Tamil or Bengali scam is scored the same way as an English one.
//
// Labels and descriptions stay in English because the UI is English. Only the
// matched words are in the local language.

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'as', name: 'Assamese', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', flag: '🇮🇳' },
  { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', flag: '🇮🇳' },
  { code: 'ks', name: 'Kashmiri', flag: '🇮🇳' },
  { code: 'kok', name: 'Konkani', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', flag: '🇮🇳' },
  { code: 'ne', name: 'Nepali', flag: '🇮🇳' },
  { code: 'or', name: 'Odia', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', flag: '🇮🇳' },
  { code: 'sa', name: 'Sanskrit', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', flag: '🇮🇳' },
  { code: 'ur', name: 'Urdu', flag: '🇮🇳' },
] as const;

export type LangCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

export interface LanguageRule {
  type: string;
  label: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  weight: number;
  patterns: RegExp[];
  category: string;
}

/** Native words for each rule type. English is not listed here: the English
 *  rules are hand-written in detector.ts. */
interface PhraseSet {
  urgency: string[];
  threat: string[];
  money_request: string[];
  credential_harvest: string[];
  impersonation: string[];
}

const PHRASES: Partial<Record<LangCode, PhraseSet>> = {
  hi: {
    urgency: ['तुरंत', 'तुरन्त', 'तत्काल', 'अभी', 'फौरन', 'जल्दी', 'आखिरी मौका', 'अंतिम चेतावनी', 'अंतिम सूचना'],
    threat: ['निलंबित', 'बंद कर दिया जाएगा', 'ब्लॉक कर दिया जाएगा', 'कानूनी कार्रवाई', 'गिरफ्तार', 'पुलिस', 'जेल', 'जुर्माना'],
    money_request: ['पैसे भेजें', 'राशि भेजें', 'भुगतान करें', 'गिफ्ट कार्ड', 'बैंक खाता', 'इनाम', 'लॉटरी', 'पुरस्कार', 'लाभार्थी'],
    credential_harvest: ['पासवर्ड', 'पिन', 'पिन कोड', 'ओटीपी', 'ओ.टी.पी', 'लॉगिन', 'लॉग इन', 'सत्यापन कोड', 'गोपनीय कोड', 'सीवीवी'],
    impersonation: ['बैंक', 'सरकार', 'आयकर विभाग', 'पेटीएम', 'एसबीआई', 'एचडीएफसी'],
  },
  bn: {
    urgency: ['তৎক্ষণাৎ', 'অবিলম্বে', 'তাড়াতাড়ি', 'এখনই', 'শেষ সুযোগ', 'শেষ সতর্কতা'],
    threat: ['বন্ধ করা হবে', 'স্থগিত', 'আইনি ব্যবস্থা', 'গ্রেফতার', 'পুলিশ', 'জেল'],
    money_request: ['টাকা পাঠান', 'পেমেন্ট করুন', 'গিফট কার্ড', 'পুরস্কার', 'লটারি', 'বৈদেশিক মুদ্রা'],
    credential_harvest: ['পাসওয়ার্ড', 'পিন', 'ওটিপি', 'লগইন', 'যাচাই কোড', 'গোপন কোড'],
    impersonation: ['ব্যাংক', 'সরকার', 'পেটিএম', 'এসবিআই'],
  },
  as: {
    urgency: ['তৎক্ষণাত', 'লগে লগে', 'এতিয়াই', 'শীঘ্ৰে', 'শেষ সুযোগ'],
    threat: ['বন্ধ কৰা হ’ব', 'স্থগিত', 'আইনী ব্যৱস্থা', 'গ্ৰেপ্তাৰ', 'পুলিচ'],
    money_request: ['টকা পঠিয়াওক', 'পেমেন্ট কৰক', 'উপহাৰ কাৰ্ড', 'পুৰস্কাৰ', 'লটাৰী'],
    credential_harvest: ['পাছৱৰ্ড', 'পিন', 'অ’টিপি', 'লগইন', 'সত্যাপন কোড'],
    impersonation: ['বেংক', 'চৰকাৰ', 'পেটিএম'],
  },
  gu: {
    urgency: ['તાત્કાલિક', 'તરત જ', 'હમણાં જ', 'જલદી', 'છેલ્લી તક', 'અંતિમ ચેતવણી'],
    threat: ['બંધ કરવામાં આવશે', 'સ્થગિત', 'કાનૂની કાર્યવાહી', 'ધરપકડ', 'પોલીસ', 'જેલ'],
    money_request: ['પૈસા મોકલો', 'ચુકવણી કરો', 'ગિફ્ટ કાર્ડ', 'ઇનામ', 'લોટરી', 'બેંક ખાતું'],
    credential_harvest: ['પાસવર્ડ', 'પિન', 'ઓટીપી', 'લોગિન', 'ચકાસણી કોડ', 'ગુપ્ત કોડ'],
    impersonation: ['બેંક', 'સરકાર', 'પેટીએમ', 'એચડીએફસી'],
  },
  mr: {
    urgency: ['तात्काळ', 'लगेच', 'आत्ताच', 'त्वरित', 'शेवटची संधी', 'अंतिम इशारा'],
    threat: ['बंद केले जाईल', 'स्थगित', 'कायदेशीर कारवाई', 'अटक', 'पोलीस', 'तुरुंग'],
    money_request: ['पैसे पाठवा', 'पेमेंट करा', 'गिफ्ट कार्ड', 'बक्षीस', 'लॉटरी', 'बँक खाते'],
    credential_harvest: ['पासवर्ड', 'पिन', 'ओटीपी', 'लॉगिन', 'पडताळणी कोड', 'गुप्त कोड'],
    impersonation: ['बँक', 'सरकार', 'पेटीएम', 'एसबीआय'],
  },
  kn: {
    urgency: ['ತಕ್ಷಣ', 'ತುರ್ತಾಗಿ', 'ಈಗಲೇ', 'ಬೇಗ', 'ಕೊನೆಯ ಅವಕಾಶ', 'ಕೊನೆಯ ಎಚ್ಚರಿಕೆ'],
    threat: ['ಮುಚ್ಚಲಾಗುತ್ತದೆ', 'ಸ್ಥಗಿತಗೊಳಿಸಲಾಗಿದೆ', 'ಕಾನೂನು ಕ್ರಮ', 'ಬಂಧನ', 'ಪೊಲೀಸ್', 'ಜೈಲು'],
    money_request: ['ಹಣ ಕಳುಹಿಸಿ', 'ಪಾವತಿ ಮಾಡಿ', 'ಉಡುಗೊರೆ ಕಾರ್ಡ್', 'ಬಹುಮಾನ', 'ಲಾಟರಿ', 'ಬ್ಯಾಂಕ್ ಖಾತೆ'],
    credential_harvest: ['ಪಾಸ್‌ವರ್ಡ್', 'ಪಿನ್', 'ಒಟಿಪಿ', 'ಲಾಗಿನ್', 'ಪರಿಶೀಲನಾ ಕೋಡ್'],
    impersonation: ['ಬ್ಯಾಂಕ್', 'ಸರ್ಕಾರ', 'ಪೇಟಿಎಂ'],
  },
  ml: {
    urgency: ['ഉടൻ', 'ഉടനടി', 'ഇപ്പോൾ', 'വേഗം', 'അവസാന അവസരം', 'അവസാന മുന്നറിയിപ്പ്'],
    threat: ['അടയ്ക്കും', 'സസ്പെൻഡ്', 'നിയമനടപടി', 'അറസ്റ്റ്', 'പോലീസ്', 'ജയിൽ'],
    money_request: ['പണം അയയ്ക്കുക', 'പേയ്മെന്റ് നടത്തുക', 'ഗിഫ്റ്റ് കാർഡ്', 'സമ്മാനം', 'ലോട്ടറി', 'ബാങ്ക് അക്കൗണ്ട്'],
    credential_harvest: ['പാസ്‌വേഡ്', 'പിൻ', 'ഒടിപി', 'ലോഗിൻ', 'സ്ഥിരീകരണ കോഡ്'],
    impersonation: ['ബാങ്ക്', 'സർക്കാർ', 'പേടിഎം', 'എസ്ബിഐ'],
  },
  ta: {
    urgency: ['உடனடியாக', 'உடனே', 'இப்போதே', 'விரைவாக', 'கடைசி வாய்ப்பு', 'இறுதி எச்சரிக்கை'],
    threat: ['மூடப்படும்', 'இடைநிறுத்தம்', 'சட்ட நடவடிக்கை', 'கைது', 'காவல்துறை', 'சிறை'],
    money_request: ['பணம் அனுப்பவும்', 'பணம் செலுத்துங்கள்', 'பரிசு அட்டை', 'பரிசு', 'லாட்டரி', 'வங்கி கணக்கு'],
    credential_harvest: ['கடவுச்சொல்', 'பின்', 'ஒடிபி', 'உள்நுழைவு', 'சரிபார்ப்பு குறியீடு'],
    impersonation: ['வங்கி', 'அரசு', 'பேடிஎம்', 'எஸ்பிஐ'],
  },
  te: {
    urgency: ['వెంటనే', 'తక్షణమే', 'ఇప్పుడే', 'త్వరగా', 'చివరి అవకాశం', 'చివరి హెచ్చరిక'],
    threat: ['మూసివేయబడుతుంది', 'నిలిపివేయబడింది', 'చట్టపరమైన చర్య', 'అరెస్టు', 'పోలీసు', 'జైలు'],
    money_request: ['డబ్బు పంపండి', 'చెల్లింపు చేయండి', 'గిఫ్ట్ కార్డ్', 'బహుమతి', 'లాటరీ', 'బ్యాంకు ఖాతా'],
    credential_harvest: ['పాస్‌వర్డ్', 'పిన్', 'ఓటీపీ', 'లాగిన్', 'ధృవీకరణ కోడ్'],
    impersonation: ['బ్యాంకు', 'ప్రభుత్వం', 'పేటీఎం', 'ఎస్బీఐ'],
  },
  pa: {
    urgency: ['ਤੁਰੰਤ', 'ਫ਼ੌਰਨ', 'ਹੁਣੇ', 'ਜਲਦੀ', 'ਆਖਰੀ ਮੌਕਾ', 'ਆਖਰੀ ਚੇਤਾਵਨੀ'],
    threat: ['ਬੰਦ ਕਰ ਦਿੱਤਾ ਜਾਵੇਗਾ', 'ਮੁਅੱਤਲ', 'ਕਾਨੂੰਨੀ ਕਾਰਵਾਈ', 'ਗ੍ਰਿਫ਼ਤਾਰ', 'ਪੁਲਿਸ', 'ਜੇਲ੍ਹ'],
    money_request: ['ਪੈਸੇ ਭੇਜੋ', 'ਭੁਗਤਾਨ ਕਰੋ', 'ਗਿਫਟ ਕਾਰਡ', 'ਇਨਾਮ', 'ਲਾਟਰੀ', 'ਬੈਂਕ ਖਾਤਾ'],
    credential_harvest: ['ਪਾਸਵਰਡ', 'ਪਿੰਨ', 'ਓਟੀਪੀ', 'ਲੌਗਇਨ', 'ਤਸਦੀਕ ਕੋਡ'],
    impersonation: ['ਬੈਂਕ', 'ਸਰਕਾਰ', 'ਪੇਟੀਐਮ'],
  },
  or: {
    urgency: ['ତୁରନ୍ତ', 'ଏବେ', 'ଶୀଘ୍ର', 'ଆଜି ହିଁ', 'ଶେଷ ସୁଯୋଗ', 'ଶେଷ ସତର୍କତା'],
    threat: ['ବନ୍ଦ କରାଯିବ', 'ସ୍ଥଗିତ', 'ଆଇନଗତ କାର୍ଯ୍ୟାନୁଷ୍ଠାନ', 'ଗିରଫ', 'ପୋଲିସ'],
    money_request: ['ଟଙ୍କା ପଠାନ୍ତୁ', 'ଦେୟ ଦିଅନ୍ତୁ', 'ଉପହାର କାର୍ଡ', 'ପୁରସ୍କାର', 'ଲଟେରୀ'],
    credential_harvest: ['ପାସୱାର୍ଡ', 'ପିନ', 'ଓଟିପି', 'ଲଗଇନ', 'ଯାଞ୍ଚ କୋଡ'],
    impersonation: ['ବ୍ୟାଙ୍କ', 'ସରକାର', 'ପେଟିଏମ'],
  },
  ne: {
    urgency: ['तुरुन्तै', 'अहिले', 'चाँडै', 'आजै', 'अन्तिम मौका', 'अन्तिम चेतावनी'],
    threat: ['बन्द गरिनेछ', 'निलम्बन', 'कानूनी कारबाही', 'पक्राउ', 'प्रहरी', 'जेल'],
    money_request: ['पैसा पठाउनुहोस्', 'भुक्तानी गर्नुहोस्', 'उपहार कार्ड', 'पुरस्कार', 'लटरी', 'बैंक खाता'],
    credential_harvest: ['पासवर्ड', 'पिन', 'ओटीपी', 'लगइन', 'प्रमाणीकरण कोड'],
    impersonation: ['बैंक', 'सरकार', 'पेटीएम'],
  },
  ur: {
    urgency: ['فوری', 'ابھی', 'جلدی', 'آخری موقع', 'آخری انتباہ'],
    threat: ['بند کر دیا جائے گا', 'معطل', 'قانونی کارروائی', 'گرفتار', 'پولیس', 'جیل'],
    money_request: ['پیسے بھیجیں', 'ادائیگی کریں', 'گفٹ کارڈ', 'انعام', 'لاٹری', 'بینک اکاؤنٹ'],
    credential_harvest: ['پاس ورڈ', 'پن', 'او ٹی پی', 'لاگ ان', 'تصدیقی کوڈ'],
    impersonation: ['بینک', 'حکومت', 'پے ٹی ایم'],
  },
  ks: {
    urgency: ['فوری', 'جلدی', 'ولہ'],
    threat: ['بند کرنہ', 'قانونی کارروائی', 'گرفتار'],
    money_request: ['پیسہ', 'انعام', 'لاٹری'],
    credential_harvest: ['پاس ورڈ', 'پن', 'او ٹی پی'],
    impersonation: ['بینک', 'سرکار'],
  },
  kok: {
    urgency: ['तात्काळ', 'लवकर', 'आताच', 'शेवटचो मेळ'],
    threat: ['बंद करतले', 'कायदेशीर कारवाय', 'अटक', 'पुलीस'],
    money_request: ['पयशे धाडयात', 'फारीक करचें', 'भेट कार्ड', 'इनाम'],
    credential_harvest: ['पासवर्ड', 'पिन', 'ओटीपी', 'लॉगिन'],
    impersonation: ['बँक', 'सरकार'],
  },
  sa: {
    urgency: ['तत्काल', 'शीघ्रम्', 'अधुना', 'अन्तिमः अवसरः'],
    threat: ['निग्रहः', 'न्यायालयः', 'बन्धनम्', 'दण्डः'],
    money_request: ['धनं प्रेषयतु', 'मूल्यं ददातु', 'पुरस्कारः'],
    credential_harvest: ['गुप्तशब्दः', 'पिन्', 'ओटीपी', 'प्रवेशः'],
    impersonation: ['बैङ्कः', 'शासनम्'],
  },
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function wordsToPatterns(words: string[]): RegExp[] {
  // Non-Latin scripts have no ASCII word boundaries, so match plain substrings.
  return words.map((word) => new RegExp(escapeRegExp(word), 'i'));
}

const RULE_TEMPLATES: {
  key: keyof PhraseSet;
  type: string;
  label: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  weight: number;
  category: string;
}[] = [
  {
    key: 'urgency',
    type: 'urgency',
    label: 'Urgency / Time Pressure',
    description: 'Creates a false sense of urgency to make you act before thinking.',
    severity: 'high',
    weight: 10,
    category: 'Urgency & Pressure',
  },
  {
    key: 'threat',
    type: 'threat',
    label: 'Threats & Intimidation',
    description: 'Uses fear, threats, or warnings of consequences to pressure you.',
    severity: 'high',
    weight: 12,
    category: 'Fear & Threats',
  },
  {
    key: 'money_request',
    type: 'money_request',
    label: 'Requests for Money / Payment',
    description: 'Asks you to send money, buy gift cards, or make a payment.',
    severity: 'high',
    weight: 12,
    category: 'Financial Requests',
  },
  {
    key: 'credential_harvest',
    type: 'credential_harvest',
    label: 'Credential Harvesting',
    description: 'Asks for passwords, PINs, OTPs, or account login details.',
    severity: 'high',
    weight: 14,
    category: 'Credential Theft',
  },
  {
    key: 'impersonation',
    type: 'impersonation',
    label: 'Authority Impersonation',
    description: 'Impersonates a trusted organization, government agency, or company.',
    severity: 'medium',
    weight: 6,
    category: 'Impersonation',
  },
];

/** All non-English rules, in one list the detector can merge with its own. */
export const LANGUAGE_RULES: LanguageRule[] = Object.values(PHRASES).flatMap((phrases) =>
  RULE_TEMPLATES.map((template) => ({
    type: template.type,
    label: template.label,
    description: template.description,
    severity: template.severity,
    weight: template.weight,
    category: template.category,
    patterns: wordsToPatterns(phrases[template.key]),
  }))
);
