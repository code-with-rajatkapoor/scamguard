// UI strings for the result view, in six languages.
//
// Scope: only text that already exists in the app. The user's own pasted
// message is never translated, and the detector's language rules in
// languages.ts are not touched.
//
// Native script only. The only Latin letters allowed inside a non-English
// string are the brand and protocol names ScamGuard, UPI and SMS.

export type LangCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr';

export interface LanguageInfo {
  code: LangCode;
  /** The name in its own script. */
  native: string;
  /** The name in English. */
  english: string;
}

export const LANGS: LanguageInfo[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
];

const EN: Record<string, string> = {
  heading: 'Is it a scam or safe?',
  intro:
    'Paste any message you are not sure about. In a few seconds it tells you if it looks like a scam, and why.',
  data_note:
    'A scan is saved in your history list, and a report stores only the UPI ID or phone number, with no names, accounts or message text.',
  placeholder: 'Paste an email, SMS, WhatsApp message, or any text you think might be a scam...',
  scan_button: 'Analyze Text',
  analyzing: 'Analyzing...',
  level_safe: 'Safe',
  level_caution: 'Caution',
  level_danger: 'Danger',
  risk_score: 'Risk Score',
  why: 'Why',
  why_this_score: 'Why this score',
  reasons: 'Reasons',
  highlighted: 'Highlighted phrases',
  identifiers_heading: 'UPI IDs and phone numbers found',
  report_this: 'Report this',
  reported_times: 'Reported # times',
  reported_once: 'Reported 1 time',
  reported_thanks: 'Reported, thank you',
  reporting: 'Reporting...',
  share_warning: 'Share this warning',
  share_whatsapp: 'Send warning on WhatsApp',
  clear_history_button: 'Clear all history',
  clear_history_confirm: 'Clear all scan history? This removes every scan from your list. You cannot bring it back.',
  clear_history_yes: 'Yes, clear all',
  clear_history_no: 'No, keep my history',
  clearing_history: 'Clearing...',
  copied: 'Copied',
  check_message: 'Check a message',
  check_message_free: 'Check a message free',
  top_scams: 'Top scams this week',
  empty_state: 'Paste a message above and hit Analyze Text to see the results here.',
  paste_run_hint: 'Paste & run scan',
  more_tools: 'More tools',
  more_tools_hint: 'QR, voice, URL and bulk scan',
  rule_urgency: 'It creates false urgency so you act before you think.',
  rule_threat: 'It uses threats or fear to pressure you.',
  rule_money_request: 'It asks you to send money or buy gift cards.',
  rule_credential_harvest: 'It asks for a password, PIN or OTP.',
  rule_impersonation: 'It uses the name of a bank or a company that it is not.',
  rule_suspicious_link: 'It contains a shortened or suspicious link.',
  rule_personal_info: 'It asks for personal information.',
  rule_too_good: 'It promises a reward that is too good to be true.',
  rule_impersonal_greeting: 'It greets you without your name.',
  rule_poor_grammar: 'The wording or punctuation is unusual.',
  rule_spoofed_contact: 'The contact number or address does not match the sender it claims.',
  rule_romance_scam: 'It builds an emotional bond in order to ask for money.',
  rule_subscription_scam: 'It reports a fake problem with an order or a subscription.',
  rule_investment_scam: 'It promises quick profit from crypto or an investment.',
  rule_job_scam: 'It offers a job that does not exist.',
  rule_typosquatting: 'It uses a fake web address that looks like a real brand.',
  next_steps_heading: 'What to do now',
  next_step_caution_1: 'Do not pay, reply, or tap any link in this message.',
  next_step_caution_2: 'Check with the bank or company on its official number or app.',
  next_step_caution_3: 'If you already shared a code, call your bank now.',
  next_step_danger_1: 'Do not pay, reply, or tap any link in this message.',
  next_step_danger_2: 'Block the sender and do not call the number in the message.',
  next_step_danger_3: 'If you already paid or shared a code, call your bank now.',
  help_heading: 'Get help now',
  help_intro: 'If money was taken or a code was shared, act fast. Every minute counts.',
  help_step_1: 'Call the national cyber crime helpline on 1930. It is free, and you can call any time.',
  help_step_2: 'Call your bank and ask them to stop the payment and block the account.',
  help_step_3: 'Keep the message. Do not delete it. It is proof.',
  help_report: 'You can also report online at cybercrime.gov.in.',
  help_call_now: 'Call 1930 now',
  photo_button: 'Check a photo',
  photo_heading: 'Check a photo of a message',
  photo_hint: 'Take a photo of the message, or pick one from your phone. We read the words and check them.',
  photo_reading: 'Reading the photo...',
  photo_no_text: 'We could not read words in this photo. Take a clearer photo, or paste the message text instead.',
  photo_failed: 'We could not read this photo. Please try a clearer photo.',
  photo_read_error: 'Please choose a photo file (PNG, JPG or JPEG).',
  photo_too_large: 'This photo is too big. Please choose a photo under 10 MB.',
  photo_note: 'The photo stays on your phone. Only the words we read are checked, like pasted text.',
  photo_found_text: 'Words we read from your photo',
  photo_check_words: 'Check these words',
  alone_link: 'This is only a link. We checked the web address. We cannot see the page itself.',
  alone_short_link: 'This short link hides its real web address. Do not tap it until you know where it goes.',
  alone_number_ok: 'This is only a phone number. It looks like a valid Indian mobile number. A number alone does not prove who owns it.',
  alone_number_bad_safe: 'This does not look like a valid Indian mobile number. Check the digits once more.',
  alone_number_bad: 'This does not look like a valid Indian mobile number. Check the digits once more.',
  speak_result: 'Result',
  speak_score: 'Risk score # out of 100',
  speak_button: 'Listen to the result',
  stop_speaking: 'Stop listening',
  speak_unavailable: 'Your phone cannot speak the result. The words are on the screen.',
};

const HI: Record<string, string> = {
  heading: 'यह घोटाला है या सुरक्षित?',
  intro:
    'किसी भी संदेश को यहाँ चिपकाएँ जिस पर आपको संदेह हो। कुछ सेकंड में यह बताता है कि वह घोटाला लगता है या नहीं, और क्यों।',
  data_note:
    'स्कैन आपकी इतिहास सूची में सहेजा जाता है, और रिपोर्ट में सिर्फ UPI आईडी या फोन नंबर जाता है — नाम, खाते या संदेश का टेक्स्ट नहीं।',
  placeholder: 'कोई ईमेल, एसएमएस, व्हाट्सऐप संदेश या संदिग्ध टेक्स्ट यहाँ चिपकाएँ...',
  scan_button: 'टेक्स्ट जाँचें',
  analyzing: 'जाँच हो रही है...',
  level_safe: 'सुरक्षित',
  level_caution: 'सावधान',
  level_danger: 'खतरा',
  risk_score: 'जोखिम स्कोर',
  why: 'कारण',
  why_this_score: 'यह स्कोर क्यों',
  reasons: 'कारण',
  highlighted: 'चिह्नित वाक्यांश',
  identifiers_heading: 'मिले UPI आईडी और फोन नंबर',
  report_this: 'रिपोर्ट करें',
  reported_times: '# बार रिपोर्ट किया गया',
  reported_once: '1 बार रिपोर्ट किया गया',
  reported_thanks: 'रिपोर्ट हो गया, धन्यवाद',
  reporting: 'रिपोर्ट हो रहा है...',
  share_warning: 'यह चेतावनी साझा करें',
  share_whatsapp: 'WhatsApp पर चेतावनी भेजें',
  clear_history_button: 'सारा इतिहास साफ़ करें',
  clear_history_confirm: 'सारा स्कैन इतिहास साफ़ करें? इससे आपकी सूची के सभी स्कैन हट जाएँगे। यह वापस नहीं आएगा।',
  clear_history_yes: 'हाँ, सब साफ़ करें',
  clear_history_no: 'नहीं, इतिहास रखें',
  clearing_history: 'साफ़ किया जा रहा है...',
  copied: 'कॉपी हो गया',
  check_message: 'संदेश जाँचें',
  check_message_free: 'कोई भी संदेश मुफ्त जाँचें',
  top_scams: 'इस हफ्ते के टॉप घोटाले',
  empty_state: 'ऊपर एक संदेश चिपकाएँ और परिणाम देखने के लिए टेक्स्ट जाँचें दबाएँ।',
  paste_run_hint: 'पेस्ट करें और स्कैन चलाएँ',
  more_tools: 'और औज़ार',
  more_tools_hint: 'क्यूआर, आवाज़, यूआरएल और बहु स्कैन',
  rule_urgency: 'यह झूठी जल्दबाज़ी बनाता है ताकि आप सोचने से पहले काम कर दें।',
  rule_threat: 'यह डर या धमकी देकर दबाव डालता है।',
  rule_money_request: 'यह पैसे भेजने या गिफ्ट कार्ड खरीदने को कहता है।',
  rule_credential_harvest: 'यह पासवर्ड, पिन या ओटीपी माँगता है।',
  rule_impersonation: 'यह किसी बैंक या कंपनी का झूठा नाम इस्तेमाल करता है।',
  rule_suspicious_link: 'इसमें छोटा या संदिग्ध लिंक है।',
  rule_personal_info: 'यह निजी जानकारी माँगता है।',
  rule_too_good: 'यह ऐसा इनाम देने का वादा करता है जो सच नहीं हो सकता।',
  rule_impersonal_greeting: 'यह आपका नाम लिए बिना सामान्य संबोधन करता है।',
  rule_poor_grammar: 'वाक्य या विराम चिह्न सामान्य नहीं हैं।',
  rule_spoofed_contact: 'दिया गया नंबर या पता उस भेजने वाले से मेल नहीं खाता जिसका दावा है।',
  rule_romance_scam: 'यह पैसे माँगने के लिए भावनात्मक जुड़ाव बनाता है।',
  rule_subscription_scam: 'यह ऑर्डर या सदस्यता में झूठी समस्या बताता है।',
  rule_investment_scam: 'यह क्रिप्टो या निवेश में जल्दी मुनाफे का वादा करता है।',
  rule_job_scam: 'यह ऐसी नौकरी देने का वादा करता है जो है ही नहीं।',
  rule_typosquatting: 'यह असली ब्रांड जैसा दिखने वाला नकली पता इस्तेमाल करता है।',
  next_steps_heading: 'अब क्या करें',
  next_step_caution_1: 'इस संदेश में पैसे न भेजें, जवाब न दें और कोई लिंक न दबाएँ।',
  next_step_caution_2: 'बैंक या कंपनी के आधिकारिक नंबर या ऐप से खुद जाँचें।',
  next_step_caution_3: 'अगर आपने कोई कोड साझा किया है, तो अभी बैंक को कॉल करें।',
  next_step_danger_1: 'इस संदेश में पैसे न भेजें, जवाब न दें और कोई लिंक न दबाएँ।',
  next_step_danger_2: 'भेजने वाले को ब्लॉक करें और संदेश में दिया नंबर न मिलाएँ।',
  next_step_danger_3: 'अगर आपने पैसे भेजे हैं या कोड साझा किया है, तो अभी बैंक को कॉल करें।',
  help_heading: 'अभी मदद लें',
  help_intro: 'अगर पैसे कटे हैं या कोड साझा हुआ है, तो तुरंत कदम उठाएँ। हर मिनट कीमती है।',
  help_step_1: 'राष्ट्रीय साइबर अपराध हेल्पलाइन 1930 पर कॉल करें। यह मुफ्त है और कभी भी कॉल कर सकते हैं।',
  help_step_2: 'अपने बैंक को कॉल करें और भुगतान रोकने व खाता ब्लॉक करने को कहें।',
  help_step_3: 'संदेश रखें। उसे मिटाएँ नहीं। यही सबूत है।',
  help_report: 'आप cybercrime.gov.in पर ऑनलाइन भी रिपोर्ट कर सकते हैं।',
  help_call_now: 'अभी 1930 पर कॉल करें',
  photo_button: 'फ़ोटो जाँचें',
  photo_heading: 'संदेश की फ़ोटो जाँचें',
  photo_hint: 'संदेश की फ़ोटो लें या फोन से चुनें। हम शब्द पढ़कर जाँचेंगे।',
  photo_reading: 'फ़ोटो पढ़ी जा रही है...',
  photo_no_text: 'इस फ़ोटो में शब्द नहीं पढ़ सके। साफ़ फ़ोटो लें, या संदेश का टेक्स्ट चिपकाएँ।',
  photo_failed: 'यह फ़ोटो नहीं पढ़ सके। कृपया साफ़ फ़ोटो आज़माएँ।',
  photo_read_error: 'कृपया कोई फ़ोटो फ़ाइल चुनें (पीएनजी, जेपीजी या जेपीईजी)।',
  photo_too_large: 'यह फ़ोटो बहुत बड़ी है। कृपया 10 एमबी से छोटी फ़ोटो चुनें।',
  photo_note: 'फ़ोटो आपके फोन पर ही रहती है। सिर्फ़ पढ़े गए शब्द जाँच होते हैं, जैसे चिपकाया गया टेक्स्ट।',
  photo_found_text: 'आपकी फ़ोटो से पढ़े गए शब्द',
  photo_check_words: 'इन शब्दों को जाँचें',
  alone_link: 'यह केवल एक लिंक है। हमने वेब पते की जाँच की है। हम पृष्ठ को नहीं देख सकते हैं।',
  alone_short_link: 'यह छोटा लिंक अपने असली वेब पते को छिपाता है। जब तक यह न पता हो कि यह कहाँ जाता है, इसे न दबाएँ।',
  alone_number_ok: 'यह केवल एक फ़ोन नंबर है। यह एक मान्य भारतीय मोबाइल नंबर जैसा लगता है। केवल नंबर से यह साबित नहीं होता कि इसका मालिक कौन है।',
  alone_number_bad_safe: 'यह मान्य भारतीय मोबाइल नंबर जैसा नहीं लगता। अंक एक बार फिर जाँचें।',
  alone_number_bad: 'यह मान्य भारतीय मोबाइल नंबर जैसा नहीं लगता। अंक एक बार फिर जाँचें।',
  speak_result: 'परिणाम',
  speak_score: 'जोखिम स्कोर 100 में से #',
  speak_button: 'परिणाम सुनें',
  stop_speaking: 'सुनना बंद करें',
  speak_unavailable: 'आपका फोन परिणाम बोल नहीं सकता। शब्द स्क्रीन पर हैं।',
};

const TA: Record<string, string> = {
  heading: 'இது மோசடியா அல்லது பாதுகாப்பானதா?',
  intro:
    'உங்களுக்கு சந்தேகமாக இருக்கும் எந்தச் செய்தியையும் இங்கே ஒட்டவும். சில வினாடிகளில் அது மோசடியாகத் தெரிகிறதா என்றும், ஏன் என்றும் சொல்லும்.',
  data_note:
    'ஸ்கேன் உங்கள் வரலாற்றுப் பட்டியலில் சேமிக்கப்படும், புகாரில் UPI ஐடி அல்லது தொலைபேசி எண் மட்டுமே செல்லும் — பெயர், கணக்கு அல்லது செய்தி உரை அல்ல.',
  placeholder: 'மின்னஞ்சல், குறுஞ்செய்தி, வாட்ஸ்அப் செய்தி அல்லது சந்தேகமான உரையை இங்கே ஒட்டவும்...',
  scan_button: 'உரையைப் பரிசோதி',
  analyzing: 'பரிசோதிக்கப்படுகிறது...',
  level_safe: 'பாதுகாப்பானது',
  level_caution: 'எச்சரிக்கை',
  level_danger: 'ஆபத்து',
  risk_score: 'ஆபத்து மதிப்பெண்',
  why: 'காரணம்',
  why_this_score: 'இந்த மதிப்பெண் ஏன்',
  reasons: 'காரணங்கள்',
  highlighted: 'குறிக்கப்பட்ட சொற்றொடர்கள்',
  identifiers_heading: 'கிடைத்த UPI ஐடி மற்றும் தொலைபேசி எண்கள்',
  report_this: 'புகார் அளிக்க',
  reported_times: '# முறை புகார் அளிக்கப்பட்டது',
  reported_once: '1 முறை புகார் அளிக்கப்பட்டது',
  reported_thanks: 'புகார் பதிவானது, நன்றி',
  reporting: 'புகார் அனுப்பப்படுகிறது...',
  share_warning: 'இந்த எச்சரிக்கையைப் பகிருங்கள்',
  share_whatsapp: 'WhatsApp-இல் எச்சரிக்கை அனுப்புங்கள்',
  clear_history_button: 'எல்லா வரலாற்றையும் அழிக்கவும்',
  clear_history_confirm: 'எல்லா ஸ்கேன் வரலாற்றையும் அழிக்கவா? இது உங்கள் பட்டியலில் உள்ள அனைத்து ஸ்கேன்களையும் நீக்கும். அதைத் திரும்பக் கொண்டுவர முடியாது.',
  clear_history_yes: 'ஆம், எல்லாவற்றையும் அழிக்கவும்',
  clear_history_no: 'வேண்டாம், வரலாற்றை வைத்திருங்கள்',
  clearing_history: 'அழிக்கப்படுகிறது...',
  copied: 'நகலெடுக்கப்பட்டது',
  check_message: 'செய்தியைச் சரிபார்க்கவும்',
  check_message_free: 'எந்தச் செய்தியையும் இலவசமாகச் சரிபார்க்கவும்',
  top_scams: 'இந்த வாரம் அதிகப் புகார் பெற்ற மோசடிகள்',
  empty_state: 'மேலே ஒரு செய்தியை ஒட்டி, முடிவுகளைக் காண உரையைப் பரிசோதி என்பதை அழுத்தவும்.',
  paste_run_hint: 'ஒட்டி ஸ்கேன் இயக்கவும்',
  more_tools: 'மேலும் கருவிகள்',
  more_tools_hint: 'க்யூஆர், குரல், இணைப்பு மற்றும் பல செய்தி ஸ்கேன்',
  rule_urgency: 'நீங்கள் சிந்திக்கும் முன் செயல்படுத்தப் பொய்யான அவசரம் உருவாக்கப்படுகிறது.',
  rule_threat: 'மிரட்டல் அல்லது பயத்தால் அழுத்தம் கொடுக்கப்படுகிறது.',
  rule_money_request: 'பணம் அனுப்பவோ பரிசு அட்டை வாங்கவோ கேட்கப்படுகிறது.',
  rule_credential_harvest: 'கடவுச்சொல், பின் அல்லது ஒடிபி கேட்கப்படுகிறது.',
  rule_impersonation: 'இது தான் இல்லாத வங்கி அல்லது நிறுவனத்தின் பெயரைப் பயன்படுத்துகிறது.',
  rule_suspicious_link: 'இதில் சுருக்கப்பட்ட அல்லது சந்தேகமான இணைப்பு உள்ளது.',
  rule_personal_info: 'தனிப்பட்ட தகவல் கேட்கப்படுகிறது.',
  rule_too_good: 'நம்ப முடியாத அளவுக்கு நல்ல பரிசு வாக்குறுதி அளிக்கப்படுகிறது.',
  rule_impersonal_greeting: 'உங்கள் பெயரைக் குறிப்பிடாமல் பொதுவாக வாழ்த்துகிறது.',
  rule_poor_grammar: 'வாக்கிய அமைப்பு அல்லது நிறுத்தற்குறிகள் வழக்கத்திற்கு மாறானவை.',
  rule_spoofed_contact: 'கொடுக்கப்பட்ட எண் அல்லது முகவரி அது சொல்லும் அனுப்புநருடன் பொருந்தவில்லை.',
  rule_romance_scam: 'பணம் கேட்க உணர்வுபூர்வமான தொடர்பை உருவாக்குகிறது.',
  rule_subscription_scam: 'ஆர்டர் அல்லது சந்தாவில் பொய்யான பிரச்சினை கூறப்படுகிறது.',
  rule_investment_scam: 'கிரிப்டோ அல்லது முதலீட்டில் விரைவு லாபம் வாக்குறுதி அளிக்கப்படுகிறது.',
  rule_job_scam: 'இல்லாத வேலையை வழங்குவதாகக் கூறுகிறது.',
  rule_typosquatting: 'உண்மையான பிராண்டைப் போலத் தோன்றும் போலி இணைய முகவரி பயன்படுத்தப்படுகிறது.',
  next_steps_heading: 'இப்போது என்ன செய்ய வேண்டும்',
  next_step_caution_1: 'இந்தச் செய்தியில் பணம் அனுப்பாதீர்கள், பதிலளிக்காதீர்கள், எந்த இணைப்பையும் தட்டாதீர்கள்.',
  next_step_caution_2: 'வங்கி அல்லது நிறுவனத்தின் அதிகாரப்பூர்வ எண் அல்லது செயலி மூலம் நீங்களே சரிபார்க்கவும்.',
  next_step_caution_3: 'ஏற்கனவே குறியீட்டைப் பகிர்ந்திருந்தால், இப்போதே வங்கியை அழைக்கவும்.',
  next_step_danger_1: 'இந்தச் செய்தியில் பணம் அனுப்பாதீர்கள், பதிலளிக்காதீர்கள், எந்த இணைப்பையும் தட்டாதீர்கள்.',
  next_step_danger_2: 'அனுப்புநரைத் தடுக்கவும், செய்தியில் உள்ள எண்ணை அழைக்காதீர்கள்.',
  next_step_danger_3: 'ஏற்கனவே பணம் அனுப்பியிருந்தால் அல்லது குறியீட்டைப் பகிர்ந்திருந்தால், இப்போதே வங்கியை அழைக்கவும்.',
  help_heading: 'இப்போதே உதவி பெறவும்',
  help_intro: 'பணம் போயிருந்தால் அல்லது குறியீடு பகிரப்பட்டிருந்தால், விரைவாகச் செயல்படுங்கள். ஒவ்வொரு நிமிடமும் முக்கியம்.',
  help_step_1: 'தேசிய சைபர் குற்ற உதவி எண் 1930-க்கு அழைக்கவும். இது இலவசம், எப்போதும் அழைக்கலாம்.',
  help_step_2: 'உங்கள் வங்கியை அழைத்து, பணம் செலுத்துவதை நிறுத்தி கணக்கைத் தடுக்கச் சொல்லுங்கள்.',
  help_step_3: 'செய்தியை வைத்திருங்கள். அழிக்காதீர்கள். அதுவே சான்று.',
  help_report: 'நீங்கள் cybercrime.gov.in-இல் ஆன்லைனிலும் புகார் அளிக்கலாம்.',
  help_call_now: 'இப்போதே 1930-க்கு அழைக்கவும்',
  photo_button: 'புகைப்படத்தைச் சரிபார்க்கவும்',
  photo_heading: 'செய்தியின் புகைப்படத்தைச் சரிபார்க்கவும்',
  photo_hint: 'செய்தியின் புகைப்படத்தை எடுக்கவும் அல்லது தொலைபேசியிலிருந்து தேர்வு செய்யவும். சொற்களைப் படித்துச் சரிபார்க்கிறோம்.',
  photo_reading: 'புகைப்படம் படிக்கப்படுகிறது...',
  photo_no_text: 'இந்தப் புகைப்படத்தில் சொற்களைப் படிக்க முடியவில்லை. தெளிவான புகைப்படம் எடுக்கவும் அல்லது செய்தி உரையை ஒட்டவும்.',
  photo_failed: 'இந்தப் புகைப்படத்தைப் படிக்க முடியவில்லை. தயவுசெய்து தெளிவான புகைப்படத்தை முயற்சிக்கவும்.',
  photo_read_error: 'தயவுசெய்து புகைப்படக் கோப்பைத் தேர்வு செய்யவும் (பிஎன்ஜி, ஜேபிஜி அல்லது ஜேபிஈஜி).',
  photo_too_large: 'இந்தப் புகைப்படம் மிகப் பெரியது. தயவுசெய்து 10 எம்பி-க்குக் கீழ் உள்ள புகைப்படத்தைத் தேர்வு செய்யவும்.',
  photo_note: 'புகைப்படம் உங்கள் தொலைபேசியிலேயே இருக்கும். படித்த சொற்கள் மட்டுமே சரிபார்க்கப்படும், ஒட்டப்பட்ட உரை போல.',
  photo_found_text: 'உங்கள் புகைப்படத்திலிருந்து படித்த சொற்கள்',
  photo_check_words: 'இந்தச் சொற்களைச் சரிபார்க்கவும்',
  alone_link: 'இது ஒரு இணைப்பு மட்டுமே. நாங்கள் வலை முகவரியைச் சரிபார்த்தோம். பக்கத்தை எங்களால் பார்க்க முடியாது.',
  alone_short_link: 'இந்த குறுகிய இணைப்பு அதன் உண்மையான வலை முகவரியை மறைக்கிறது. அது எங்கே போகிறது என்று தெரியும் வரை அதைத் தட்டாதீர்கள்.',
  alone_number_ok: 'இது ஒரு தொலைபேசி எண் மட்டுமே. இது செல்லுபடியாகும் இந்திய கைபேசி எண் போல் தெரிகிறது. எண் மட்டும் அதன் உரிமையாளர் யார் என்று நிரூபிக்காது.',
  alone_number_bad_safe: 'இது செல்லுபடியாகும் இந்திய கைபேசி எண் போல் தெரியவில்லை. இலக்கங்களை மீண்டும் ஒருமுறை சரிபார்க்கவும்.',
  alone_number_bad: 'இது செல்லுபடியாகும் இந்திய கைபேசி எண் போல் தெரியவில்லை. இலக்கங்களை மீண்டும் ஒருமுறை சரிபார்க்கவும்.',
  speak_result: 'முடிவு',
  speak_score: 'ஆபத்து மதிப்பெண் 100-இல் #',
  speak_button: 'முடிவைக் கேளுங்கள்',
  stop_speaking: 'கேட்பதை நிறுத்தவும்',
  speak_unavailable: 'உங்கள் தொலைபேசியால் முடிவைப் பேச முடியாது. சொற்கள் திரையில் உள்ளன.',
};

const TE: Record<string, string> = {
  heading: 'ఇది మోసమా లేక సురక్షితమా?',
  intro:
    'మీకు అనుమానంగా ఉన్న ఏ సందేశాన్నైనా ఇక్కడ పేస్ట్ చేయండి. కొన్ని సెకన్లలో అది మోసంగా కనిపిస్తుందా, ఎందుకు అని చెబుతుంది.',
  data_note:
    'స్కాన్ మీ చరిత్ర జాబితాలో సేవ్ అవుతుంది, రిపోర్ట్‌లో UPI ఐడీ లేదా ఫోన్ నంబర్ మాత్రమే వెళ్తుంది — పేర్లు, ఖాతాలు లేదా సందేశం లేదు.',
  placeholder: 'ఇమెయిల్, ఎస్ఎంఎస్, వాట్సాప్ సందేశం లేదా అనుమానాస్పద వచనాన్ని ఇక్కడ పేస్ట్ చేయండి...',
  scan_button: 'వచనాన్ని విశ్లేషించండి',
  analyzing: 'విశ్లేషిస్తోంది...',
  level_safe: 'సురక్షితం',
  level_caution: 'జాగ్రత్త',
  level_danger: 'ప్రమాదం',
  risk_score: 'ప్రమాద స్కోరు',
  why: 'కారణం',
  why_this_score: 'ఈ స్కోరు ఎందుకు',
  reasons: 'కారణాలు',
  highlighted: 'గుర్తించిన పదబంధాలు',
  identifiers_heading: 'కనుగొన్న UPI ఐడీలు మరియు ఫోన్ నంబర్లు',
  report_this: 'నివేదించండి',
  reported_times: '# సార్లు నివేదించబడింది',
  reported_once: '1 సారి నివేదించబడింది',
  reported_thanks: 'నివేదించబడింది, ధన్యవాదాలు',
  reporting: 'నివేదన పంపబడుతోంది...',
  share_warning: 'ఈ హెచ్చరికను పంచుకోండి',
  share_whatsapp: 'WhatsApp లో హెచ్చరిక పంపండి',
  clear_history_button: 'అన్ని చరిత్రను తుడిచివేయండి',
  clear_history_confirm: 'అన్ని స్కాన్ చరిత్రను తుడిచివేయాలా? ఇది మీ జాబితాలోని అన్ని స్కాన్‌లను తొలగిస్తుంది. దాన్ని తిరిగి తీసుకురాలేరు.',
  clear_history_yes: 'అవును, అన్నీ తుడిచివేయండి',
  clear_history_no: 'వద్దు, నా చరిత్రను ఉంచండి',
  clearing_history: 'తుడిచివేయబడుతోంది...',
  copied: 'కాపీ అయింది',
  check_message: 'సందేశాన్ని తనిఖీ చేయండి',
  check_message_free: 'ఏ సందేశాన్నైనా ఉచితంగా తనిఖీ చేయండి',
  top_scams: 'ఈ వారం ఎక్కువ నివేదికలు వచ్చిన మోసాలు',
  empty_state: 'పైన ఒక సందేశాన్ని పేస్ట్ చేసి, ఫలితాలు చూడటానికి వచనాన్ని విశ్లేషించండి నొక్కండి.',
  paste_run_hint: 'పేస్ట్ చేసి స్కాన్ నడపండి',
  more_tools: 'మరిన్ని సాధనాలు',
  more_tools_hint: 'క్యూఆర్, వాయిస్, చిరునామా మరియు బహుళ స్కాన్',
  rule_urgency: 'మీరు ఆలోచించకముందే చర్య తీసుకునేలా తప్పుడు ఆతురత సృష్టించబడుతుంది.',
  rule_threat: 'బెదిరింపు లేదా భయంతో ఒత్తిడి చేయబడుతుంది.',
  rule_money_request: 'డబ్బు పంపమని లేదా గిఫ్ట్ కార్డ్ కొనమని అడుగుతుంది.',
  rule_credential_harvest: 'పాస్‌వర్డ్, పిన్ లేదా ఓటీపీ అడుగుతుంది.',
  rule_impersonation: 'తాను కాని బ్యాంకు లేదా కంపెనీ పేరును ఉపయోగిస్తుంది.',
  rule_suspicious_link: 'ఇందులో చిన్నగా చేసిన లేదా అనుమానాస్పద లింక్ ఉంది.',
  rule_personal_info: 'వ్యక్తిగత సమాచారం అడుగుతుంది.',
  rule_too_good: 'నమ్మలేనంత మంచి బహుమతి వాగ్దానం చేస్తుంది.',
  rule_impersonal_greeting: 'మీ పేరు లేకుండా సాధారణంగా పలకరిస్తుంది.',
  rule_poor_grammar: 'వాక్య నిర్మాణం లేదా విరామ చిహ్నాలు అసాధారణంగా ఉన్నాయి.',
  rule_spoofed_contact: 'ఇచ్చిన నంబర్ లేదా చిరునామా అది చెప్పే పంపినవారితో సరిపోలడం లేదు.',
  rule_romance_scam: 'డబ్బు అడగడానికి భావోద్వేగ బంధాన్ని నిర్మిస్తుంది.',
  rule_subscription_scam: 'ఆర్డర్ లేదా సబ్‌స్క్రిప్షన్‌లో తప్పుడు సమస్యను చెబుతుంది.',
  rule_investment_scam: 'క్రిప్టో లేదా పెట్టుబడిలో త్వరిత లాభాన్ని వాగ్దానం చేస్తుంది.',
  rule_job_scam: 'లేని ఉద్యోగాన్ని ఇస్తామని చెబుతుంది.',
  rule_typosquatting: 'నిజమైన బ్రాండ్‌లా కనిపించే నకిలీ చిరునామాను ఉపయోగిస్తుంది.',
  next_steps_heading: 'ఇప్పుడు ఏమి చేయాలి',
  next_step_caution_1: 'ఈ సందేశంలో డబ్బు పంపవద్దు, జవాబు ఇవ్వవద్దు, ఏ లింక్‌నూ నొక్కవద్దు.',
  next_step_caution_2: 'బ్యాంకు లేదా కంపెనీ అధికారిక నంబర్ లేదా యాప్ ద్వారా మీరే తనిఖీ చేయండి.',
  next_step_caution_3: 'ఇప్పటికే కోడ్‌ను పంచుకున్నట్లయితే, ఇప్పుడే బ్యాంకుకు కాల్ చేయండి.',
  next_step_danger_1: 'ఈ సందేశంలో డబ్బు పంపవద్దు, జవాబు ఇవ్వవద్దు, ఏ లింక్‌నూ నొక్కవద్దు.',
  next_step_danger_2: 'పంపినవారిని బ్లాక్ చేయండి, సందేశంలోని నంబర్‌కు కాల్ చేయవద్దు.',
  next_step_danger_3: 'ఇప్పటికే డబ్బు పంపినట్లయితే లేదా కోడ్‌ను పంచుకున్నట్లయితే, ఇప్పుడే బ్యాంకుకు కాల్ చేయండి.',
  help_heading: 'ఇప్పుడే సహాయం పొందండి',
  help_intro: 'డబ్బు పోయినా లేదా కోడ్ పంచుకున్నా, త్వరగా చర్య తీసుకోండి. ప్రతి నిమిషం విలువైనది.',
  help_step_1: 'జాతీయ సైబర్ నేర హెల్ప్‌లైన్ 1930కి కాల్ చేయండి. ఇది ఉచితం, ఎప్పుడైనా కాల్ చేయవచ్చు.',
  help_step_2: 'మీ బ్యాంకుకు కాల్ చేసి చెల్లింపు ఆపమని, ఖాతాను బ్లాక్ చేయమని అడగండి.',
  help_step_3: 'సందేశాన్ని ఉంచుకోండి. తుడిచివేయవద్దు. అదే సాక్ష్యం.',
  help_report: 'మీరు cybercrime.gov.in లో ఆన్‌లైన్‌లో కూడా నివేదించవచ్చు.',
  help_call_now: 'ఇప్పుడే 1930కి కాల్ చేయండి',
  photo_button: 'ఫోటోను తనిఖీ చేయండి',
  photo_heading: 'సందేశం ఫోటోను తనిఖీ చేయండి',
  photo_hint: 'సందేశం ఫోటోను తీయండి లేదా ఫోన్ నుండి ఎంచుకోండి. మేము పదాలను చదివి తనిఖీ చేస్తాము.',
  photo_reading: 'ఫోటో చదవబడుతోంది...',
  photo_no_text: 'ఈ ఫోటోలో పదాలను చదవలేకపోయాము. స్పష్టమైన ఫోటో తీయండి లేదా సందేశ వచనాన్ని పేస్ట్ చేయండి.',
  photo_failed: 'ఈ ఫోటోను చదవలేకపోయాము. దయచేసి స్పష్టమైన ఫోటోను ప్రయత్నించండి.',
  photo_read_error: 'దయచేసి ఫోటో ఫైల్‌ను ఎంచుకోండి (పీఎన్‌జీ, జేపీజీ లేదా జేపీఈజీ).',
  photo_too_large: 'ఈ ఫోటో చాలా పెద్దది. దయచేసి 10 ఎంబీ కంటే తక్కువ ఫోటోను ఎంచుకోండి.',
  photo_note: 'ఫోటో మీ ఫోన్‌లోనే ఉంటుంది. చదివిన పదాలు మాత్రమే తనిఖీ చేయబడతాయి, పేస్ట్ చేసిన వచనంలాగా.',
  photo_found_text: 'మీ ఫోటో నుండి చదివిన పదాలు',
  photo_check_words: 'ఈ పదాలను తనిఖీ చేయండి',
  alone_link: 'ఇది ఒక లింక్ మాత్రమే. మేము వెబ్ చిరునామాను తనిఖీ చేసాము. పేజీని మేము చూడలేము.',
  alone_short_link: 'ఈ చిన్న లింక్ దాని నిజమైన వెబ్ చిరునామాను దాచుతుంది. అది ఎక్కడికి వెళ్తుందో తెలిసే వరకు దాన్ని నొక్కవద్దు.',
  alone_number_ok: 'ఇది ఒక ఫోన్ నంబర్ మాత్రమే. ఇది చెల్లుబాటు అయ్యే భారతీయ మొబైల్ నంబర్ లాగా ఉంది. నంబర్ మాత్రమే దాని యజమాని ఎవరో నిరూపించదు.',
  alone_number_bad_safe: 'ఇది చెల్లుబాటు అయ్యే భారతీయ మొబైల్ నంబర్ లాగా లేదు. అంకెలను మరోసారి తనిఖీ చేయండి.',
  alone_number_bad: 'ఇది చెల్లుబాటు అయ్యే భారతీయ మొబైల్ నంబర్ లాగా లేదు. అంకెలను మరోసారి తనిఖీ చేయండి.',
  speak_result: 'ఫలితం',
  speak_score: 'ప్రమాద స్కోరు 100లో #',
  speak_button: 'ఫలితాన్ని వినండి',
  stop_speaking: 'వినడం ఆపండి',
  speak_unavailable: 'మీ ఫోన్ ఫలితాన్ని మాట్లాడలేదు. పదాలు తెరపై ఉన్నాయి.',
};

const BN: Record<string, string> = {
  heading: 'এটি প্রতারণা না নিরাপদ?',
  intro:
    'আপনার সন্দেহজনক যেকোনো বার্তা এখানে পেস্ট করুন। কয়েক সেকেন্ডে এটি বলবে সেটি প্রতারণা মনে হচ্ছে কি না, এবং কেন।',
  data_note:
    'স্ক্যান আপনার ইতিহাস তালিকায় সংরক্ষিত হয়, রিপোর্টে শুধু UPI আইডি বা ফোন নম্বর যায় — নাম, অ্যাকাউন্ট বা বার্তার লেখা নয়।',
  placeholder: 'ইমেল, এসএমএস, হোয়াটসঅ্যাপ বার্তা বা সন্দেহজনক লেখা এখানে পেস্ট করুন...',
  scan_button: 'লেখা যাচাই করুন',
  analyzing: 'যাচাই চলছে...',
  level_safe: 'নিরাপদ',
  level_caution: 'সতর্কতা',
  level_danger: 'বিপদ',
  risk_score: 'ঝুঁকির স্কোর',
  why: 'কারণ',
  why_this_score: 'এই স্কোর কেন',
  reasons: 'কারণ',
  highlighted: 'চিহ্নিত বাক্যাংশ',
  identifiers_heading: 'পাওয়া UPI আইডি ও ফোন নম্বর',
  report_this: 'রিপোর্ট করুন',
  reported_times: '# বার রিপোর্ট হয়েছে',
  reported_once: '1 বার রিপোর্ট হয়েছে',
  reported_thanks: 'রিপোর্ট হয়েছে, ধন্যবাদ',
  reporting: 'রিপোর্ট পাঠানো হচ্ছে...',
  share_warning: 'এই সতর্কতা শেয়ার করুন',
  share_whatsapp: 'WhatsApp-এ সতর্কতা পাঠান',
  clear_history_button: 'সমস্ত ইতিহাস মুছুন',
  clear_history_confirm: 'সমস্ত স্ক্যান ইতিহাস মুছবেন? এতে আপনার তালিকার সব স্ক্যান মুছে যাবে। তা ফেরত আনা যাবে না।',
  clear_history_yes: 'হ্যাঁ, সব মুছুন',
  clear_history_no: 'না, আমার ইতিহাস রাখুন',
  clearing_history: 'মোছা হচ্ছে...',
  copied: 'কপি হয়েছে',
  check_message: 'বার্তা যাচাই করুন',
  check_message_free: 'যেকোনো বার্তা বিনামূল্যে যাচাই করুন',
  top_scams: 'এই সপ্তাহে সবচেয়ে বেশি রিপোর্ট হওয়া প্রতারণা',
  empty_state: 'উপরে একটি বার্তা পেস্ট করে ফলাফল দেখতে লেখা যাচাই করুন চাপুন।',
  paste_run_hint: 'পেস্ট করুন ও স্ক্যান চালান',
  more_tools: 'আরও টুল',
  more_tools_hint: 'কিউআর, কণ্ঠ, লিংক ও একাধিক স্ক্যান',
  rule_urgency: 'আপনি ভাবার আগেই কাজ করার জন্য মিথ্যা তাড়াহুড়ো তৈরি করা হয়।',
  rule_threat: 'ভয় বা হুমকি দিয়ে চাপ দেওয়া হয়।',
  rule_money_request: 'টাকা পাঠাতে বা গিফট কার্ড কিনতে বলা হয়।',
  rule_credential_harvest: 'পাসওয়ার্ড, পিন বা ওটিপি চাওয়া হয়।',
  rule_impersonation: 'যে ব্যাংক বা কোম্পানি নয়, তার নাম ব্যবহার করা হয়।',
  rule_suspicious_link: 'এতে ছোট বা সন্দেহজনক লিংক আছে।',
  rule_personal_info: 'ব্যক্তিগত তথ্য চাওয়া হয়।',
  rule_too_good: 'অবিশ্বাস্য ভালো পুরস্কারের প্রতিশ্রুতি দেওয়া হয়।',
  rule_impersonal_greeting: 'আপনার নাম ছাড়া সাধারণভাবে সম্বোধন করা হয়।',
  rule_poor_grammar: 'বাক্য গঠন বা যতিচিহ্ন স্বাভাবিক নয়।',
  rule_spoofed_contact: 'দেওয়া নম্বর বা ঠিকানা যে প্রেরকের কথা বলা হচ্ছে তার সঙ্গে মেলে না।',
  rule_romance_scam: 'টাকা চাওয়ার জন্য আবেগের সম্পর্ক তৈরি করা হয়।',
  rule_subscription_scam: 'অর্ডার বা সাবস্ক্রিপশনে ভুয়া সমস্যার কথা বলা হয়।',
  rule_investment_scam: 'ক্রিপ্টো বা বিনিয়োগে দ্রুত লাভের প্রতিশ্রুতি দেওয়া হয়।',
  rule_job_scam: 'যে চাকরি নেই, এমন চাকরির প্রস্তাব দেওয়া হয়।',
  rule_typosquatting: 'আসল ব্র্যান্ডের মতো দেখতে নকল ঠিকানা ব্যবহার করা হয়।',
  next_steps_heading: 'এখন কী করবেন',
  next_step_caution_1: 'এই বার্তায় টাকা পাঠাবেন না, উত্তর দেবেন না, কোনো লিংকে চাপ দেবেন না।',
  next_step_caution_2: 'ব্যাংক বা কোম্পানির অফিসিয়াল নম্বর বা অ্যাপ দিয়ে নিজে যাচাই করুন।',
  next_step_caution_3: 'যদি ইতিমধ্যে কোড শেয়ার করে থাকেন, এখনই ব্যাংকে কল করুন।',
  next_step_danger_1: 'এই বার্তায় টাকা পাঠাবেন না, উত্তর দেবেন না, কোনো লিংকে চাপ দেবেন না।',
  next_step_danger_2: 'প্রেরককে ব্লক করুন এবং বার্তার নম্বরে কল করবেন না।',
  next_step_danger_3: 'যদি ইতিমধ্যে টাকা পাঠিয়ে থাকেন বা কোড শেয়ার করে থাকেন, এখনই ব্যাংকে কল করুন।',
  help_heading: 'এখনই সাহায্য নিন',
  help_intro: 'যদি টাকা কেটে থাকে বা কোড শেয়ার হয়ে থাকে, দ্রুত পদক্ষেপ নিন। প্রতি মিনিট মূল্যবান।',
  help_step_1: 'জাতীয় সাইবার অপরাধ হেল্পলাইন 1930-এ কল করুন। এটি বিনামূল্যে, যেকোনো সময় কল করতে পারেন।',
  help_step_2: 'আপনার ব্যাংকে কল করে পেমেন্ট বন্ধ করতে ও অ্যাকাউন্ট ব্লক করতে বলুন।',
  help_step_3: 'বার্তাটি রেখে দিন। মুছে ফেলবেন না। এটাই প্রমাণ।',
  help_report: 'আপনি cybercrime.gov.in-এ অনলাইনেও রিপোর্ট করতে পারেন।',
  help_call_now: 'এখনই 1930-এ কল করুন',
  photo_button: 'ছবি যাচাই করুন',
  photo_heading: 'বার্তার ছবি যাচাই করুন',
  photo_hint: 'বার্তার ছবি তুলুন বা ফোন থেকে বেছে নিন। আমরা শব্দ পড়ে যাচাই করব।',
  photo_reading: 'ছবি পড়া হচ্ছে...',
  photo_no_text: 'এই ছবিতে শব্দ পড়া যায়নি। পরিষ্কার ছবি তুলুন, বা বার্তার লেখা পেস্ট করুন।',
  photo_failed: 'এই ছবি পড়া যায়নি। দয়া করে পরিষ্কার ছবি চেষ্টা করুন।',
  photo_read_error: 'দয়া করে ছবির ফাইল বেছে নিন (পিএনজি, জেপিজি বা জেপিইজি)।',
  photo_too_large: 'এই ছবিটি খুব বড়। দয়া করে 10 এমবি-এর নিচের ছবি বেছে নিন।',
  photo_note: 'ছবিটি আপনার ফোনেই থাকে। শুধু পড়া শব্দ যাচাই হয়, পেস্ট করা লেখার মতো।',
  photo_found_text: 'আপনার ছবি থেকে পড়া শব্দ',
  photo_check_words: 'এই শব্দ যাচাই করুন',
  alone_link: 'এটি শুধু একটি লিঙ্ক। আমরা ওয়েব ঠিকানা পরীক্ষা করেছি। আমরা পাতাটি দেখতে পারি না।',
  alone_short_link: 'এই ছোট লিঙ্কটি তার আসল ওয়েব ঠিকানা আড়াল করে। এটি কোথায় যায় না জানা পর্যন্ত এতে চাপ দেবেন না।',
  alone_number_ok: 'এটি শুধু একটি ফোন নম্বর। এটি একটি বৈধ ভারতীয় মোবাইল নম্বরের মতো দেখাচ্ছে। শুধু নম্বর দিয়েই এর মালিক কে তা প্রমাণ হয় না।',
  alone_number_bad_safe: 'এটি বৈধ ভারতীয় মোবাইল নম্বরের মতো দেখাচ্ছে না। অঙ্কগুলি আরেকবার পরীক্ষা করুন।',
  alone_number_bad: 'এটি বৈধ ভারতীয় মোবাইল নম্বরের মতো দেখাচ্ছে না। অঙ্কগুলি আরেকবার পরীক্ষা করুন।',
  speak_result: 'ফলাফল',
  speak_score: 'ঝুঁকির স্কোর 100-এর মধ্যে #',
  speak_button: 'ফলাফল শুনুন',
  stop_speaking: 'শোনা বন্ধ করুন',
  speak_unavailable: 'আপনার ফোন ফলাফল বলতে পারে না। শব্দগুলি পর্দায় আছে।',
};

const MR: Record<string, string> = {
  heading: 'हा घोटाळा आहे की सुरक्षित?',
  intro:
    'तुम्हाला शंका असलेला कोणताही संदेश येथे पेस्ट करा. काही सेकंदात तो घोटाळा वाटतो का आणि का, हे सांगते.',
  data_note:
    'स्कॅन तुमच्या इतिहास यादीत साठवला जातो, आणि रिपोर्टमध्ये फक्त UPI आयडी किंवा फोन नंबर जातो — नाव, खाते किंवा संदेशातील मजकूर नाही.',
  placeholder: 'ईमेल, एसएमएस, व्हॉट्सअ‍ॅप संदेश किंवा संशयास्पद मजकूर येथे पेस्ट करा...',
  scan_button: 'मजकूर तपासा',
  analyzing: 'तपासणी सुरू आहे...',
  level_safe: 'सुरक्षित',
  level_caution: 'सावधान',
  level_danger: 'धोका',
  risk_score: 'जोखीम स्कोअर',
  why: 'कारण',
  why_this_score: 'हा स्कोअर का',
  reasons: 'कारणे',
  highlighted: 'चिन्हांकित वाक्ये',
  identifiers_heading: 'सापडलेले UPI आयडी आणि फोन नंबर',
  report_this: 'रिपोर्ट करा',
  reported_times: '# वेळा रिपोर्ट केले',
  reported_once: '1 वेळ रिपोर्ट केले',
  reported_thanks: 'रिपोर्ट झाले, धन्यवाद',
  reporting: 'रिपोर्ट पाठवला जात आहे...',
  share_warning: 'ही चेतावणी शेअर करा',
  share_whatsapp: 'WhatsApp वर चेतावणी पाठवा',
  clear_history_button: 'सर्व इतिहास साफ करा',
  clear_history_confirm: 'सर्व स्कॅन इतिहास साफ करायचा? यामुळे तुमच्या यादीतील सर्व स्कॅन हटतील. तो परत येणार नाही.',
  clear_history_yes: 'होय, सर्व साफ करा',
  clear_history_no: 'नाही, माझा इतिहास ठेवा',
  clearing_history: 'साफ केले जात आहे...',
  copied: 'कॉपी झाले',
  check_message: 'संदेश तपासा',
  check_message_free: 'कोणताही संदेश मोफत तपासा',
  top_scams: 'या आठवड्यातील सर्वाधिक रिपोर्ट झालेले घोटाळे',
  empty_state: 'वर एक संदेश पेस्ट करा आणि निकाल पाहण्यासाठी मजकूर तपासा दाबा.',
  paste_run_hint: 'पेस्ट करा आणि स्कॅन चालवा',
  more_tools: 'अधिक साधने',
  more_tools_hint: 'क्यूआर, आवाज, लिंक आणि एकाच वेळी अनेक तपासणी',
  rule_urgency: 'तुम्ही विचार करण्याआधी कृती करावी म्हणून खोटी घाई निर्माण केली जाते.',
  rule_threat: 'भीती किंवा धमकी देऊन दबाव टाकला जातो.',
  rule_money_request: 'पैसे पाठवण्यास किंवा गिफ्ट कार्ड खरेदी करण्यास सांगितले जाते.',
  rule_credential_harvest: 'पासवर्ड, पिन किंवा ओटीपी मागितला जातो.',
  rule_impersonation: 'जे बँक किंवा कंपनी नाही, तिचे नाव वापरले जाते.',
  rule_suspicious_link: 'यात लहान किंवा संशयास्पद लिंक आहे.',
  rule_personal_info: 'वैयक्तिक माहिती मागितली जाते.',
  rule_too_good: 'पटणार नाही असे चांगले बक्षीस देण्याचे आश्वासन दिले जाते.',
  rule_impersonal_greeting: 'तुमचे नाव न घेता सामान्य अभिवादन केले जाते.',
  rule_poor_grammar: 'वाक्यरचना किंवा विरामचिन्हे नेहमीची नाहीत.',
  rule_spoofed_contact: 'दिलेला क्रमांक किंवा पत्ता तो ज्या पाठवणाऱ्याचा दावा करतो त्याच्याशी जुळत नाही.',
  rule_romance_scam: 'पैसे मागण्यासाठी भावनिक ओढ निर्माण केली जाते.',
  rule_subscription_scam: 'ऑर्डर किंवा सदस्यत्वात खोटी अडचण सांगितली जाते.',
  rule_investment_scam: 'क्रिप्टो किंवा गुंतवणुकीत लवकर नफ्याचे आश्वासन दिले जाते.',
  rule_job_scam: 'जी नोकरी नाही ती देण्याचे आश्वासन दिले जाते.',
  rule_typosquatting: 'खऱ्या ब्रँडसारखा दिसणारा बनावट पत्ता वापरला जातो.',
  next_steps_heading: 'आता काय करावे',
  next_step_caution_1: 'या संदेशात पैसे पाठवू नका, उत्तर देऊ नका आणि कोणतीही लिंक दाबू नका.',
  next_step_caution_2: 'बँक किंवा कंपनीच्या अधिकृत क्रमांकावरून किंवा अ‍ॅपवरून स्वतः तपासा.',
  next_step_caution_3: 'जर तुम्ही आधीच कोड शेअर केला असेल, तर आत्ताच बँकेला फोन करा.',
  next_step_danger_1: 'या संदेशात पैसे पाठवू नका, उत्तर देऊ नका आणि कोणतीही लिंक दाबू नका.',
  next_step_danger_2: 'पाठवणाऱ्याला ब्लॉक करा आणि संदेशातील क्रमांकावर फोन करू नका.',
  next_step_danger_3: 'जर तुम्ही आधीच पैसे पाठवले असतील किंवा कोड शेअर केला असेल, तर आत्ताच बँकेला फोन करा.',
  help_heading: 'आता मदत घ्या',
  help_intro: 'जर पैसे गेले असतील किंवा कोड शेअर झाला असेल, तर लगेच पावले उचला. प्रत्येक मिनिट महत्त्वाचा आहे.',
  help_step_1: 'राष्ट्रीय सायबर गुन्हा हेल्पलाइन 1930 वर कॉल करा. हे मोफत आहे आणि कधीही कॉल करू शकता.',
  help_step_2: 'तुमच्या बँकेला कॉल करून पेमेंट थांबवायला आणि खाते ब्लॉक करायला सांगा.',
  help_step_3: 'संदेश ठेवा. तो पुसू नका. तोच पुरावा आहे.',
  help_report: 'तुम्ही cybercrime.gov.in वर ऑनलाइनही रिपोर्ट करू शकता.',
  help_call_now: 'आत्ताच 1930 वर कॉल करा',
  photo_button: 'फोटो तपासा',
  photo_heading: 'संदेशाचा फोटो तपासा',
  photo_hint: 'संदेशाचा फोटो काढा किंवा फोनमधून निवडा. आम्ही शब्द वाचून तपासू.',
  photo_reading: 'फोटो वाचला जात आहे...',
  photo_no_text: 'या फोटोतील शब्द वाचता आले नाहीत. स्पष्ट फोटो काढा, किंवा संदेशाचा मजकूर चिकटवा.',
  photo_failed: 'हा फोटो वाचता आला नाही. कृपया स्पष्ट फोटो वापरून पहा.',
  photo_read_error: 'कृपया फोटो फایل निवडा (पीएनजी, जेपीजी किंवा जेपीईजी).',
  photo_too_large: 'हा फोटो खूप मोठा आहे. कृपया 10 एमबी पेक्षा लहान फोटो निवडा.',
  photo_note: 'फोटो तुमच्या फोनमध्येच राहतो. फक्त वाचलेले शब्द तपासले जातात, चिकटवलेल्या मजकुरासारखे.',
  photo_found_text: 'तुमच्या फोटोतून वाचलेले शब्द',
  photo_check_words: 'हे शब्द तपासा',
  alone_link: 'हे फक्त एक लिंक आहे. आम्ही वेब पत्ता तपासला आहे. आम्हाला पृष्ठ पाहता येत नाही.',
  alone_short_link: 'ही लहान लिंक तिचा खरा वेब पत्ता लपवते. ती कुठे जाते हे कळल्याशिवाय तिला दाबू नका.',
  alone_number_ok: 'हा फक्त एक फोन नंबर आहे. हा वैध भारतीय मोबाइल नंबरसारखा दिसतो. केवळ नंबरवरून त्याचा मालक कोण आहे हे सिद्ध होत नाही.',
  alone_number_bad_safe: 'हा वैध भारतीय मोबाइल नंबरसारखा दिसत नाही. अंक पुन्हा एकदा तपासा.',
  alone_number_bad: 'हा वैध भारतीय मोबाइल नंबरसारखा दिसत नाही. अंक पुन्हा एकदा तपासा.',
  speak_result: 'निकाल',
  speak_score: 'जोखीम स्कोअर 100 पैकी #',
  speak_button: 'निकाल ऐका',
  stop_speaking: 'ऐकणे थांबवा',
  speak_unavailable: 'तुमचा फोन निकाल बोलू शकत नाही. शब्द पडद्यावर आहेत.',
};

export const TRANSLATIONS: Record<LangCode, Record<string, string>> = {
  en: EN,
  hi: HI,
  ta: TA,
  te: TE,
  bn: BN,
  mr: MR,
};

/** Latin words allowed inside a non-English string. */
export const LATIN_ALLOW_LIST = ['ScamGuard', 'UPI', 'SMS', 'cybercrime.gov.in', 'WhatsApp'];

export const DEFAULT_LANG: LangCode = 'en';

const FALLBACK_TEXT = '—';
const STORAGE_KEY = 'scamguard:lang';

export function isLangCode(value: string): value is LangCode {
  return LANGS.some((language) => language.code === value);
}

/**
 * The string for a language. Falls back to English, then to a dash. Never
 * returns an empty string or the raw key.
 */
export function t(lang: LangCode, key: string): string {
  const chosen = TRANSLATIONS[lang]?.[key];
  if (typeof chosen === 'string' && chosen.trim()) return chosen;

  const english = EN[key];
  if (typeof english === 'string' && english.trim()) return english;

  return FALLBACK_TEXT;
}

/** Rule explanation for a detector type, with the detector's own text as the last resort. */
export function tRule(lang: LangCode, type: string, fallback: string): string {
  const key = `rule_${type}`;
  const value = TRANSLATIONS[lang]?.[key] ?? EN[key];
  return typeof value === 'string' && value.trim() ? value : fallback;
}

/** "Reported # times" with the number filled in. "#" keeps every script clean. */
export function tCount(lang: LangCode, key: string, n: number): string {
  return t(lang, key).replace('#', String(n));
}

/** "Reported 1 time" for one report, "Reported 3 times" for more. */
export function reportedTimes(lang: LangCode, n: number): string {
  return n === 1 ? t(lang, 'reported_once') : tCount(lang, 'reported_times', n);
}

/**
 * Short what-to-do-next steps for a result. Safe results get no steps,
 * so a clean result stays clean. Caution and danger each get three steps.
 */
export function nextSteps(lang: LangCode, level: string): string[] {
  if (level !== 'caution' && level !== 'danger') return [];
  return [1, 2, 3].map((step) => t(lang, `next_step_${level}_${step}`));
}

/** The national helpline shown after a danger result. Digits only, so dialling works. */
export const HELPLINE_NUMBER = '1930';

/** The official place to report a cyber crime online. */
export const REPORT_SITE_URL = 'https://cybercrime.gov.in/';

/**
 * Help steps shown after a danger result only. Caution is a warning.
 * Danger may mean money is gone, so the user gets help steps too.
 */
export function helpSteps(lang: LangCode, level: string): string[] {
  if (level !== 'danger') return [];
  return [1, 2, 3].map((step) => t(lang, `help_step_${step}`));
}

/** The one plain line shown when the whole check was one link or one number. */
export function aloneNote(lang: LangCode, key: string): string {
  return key ? t(lang, key) : '';
}

/** The saved language, or English. */
export function loadLang(): LangCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && isLangCode(saved)) return saved;
  } catch {
    // No storage: stay on English.
  }
  return DEFAULT_LANG;
}

export function saveLang(lang: LangCode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice still applies to this page view.
  }
}
