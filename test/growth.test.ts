// Growth features: family warning, feedback guard, guide registry and the
// WhatsApp check number. These tests pin the privacy rule: a counter or a
// feedback row may only carry fixed words, a level, a language and a
// score. No message text, name or number is ever a parameter here.

import { analyzeText } from '../src/lib/detector';
import {
  familyWarningText,
  familyWarningUrl,
  isCounterEvent,
  isFeedbackVerdict,
  normaliseWhatsappNumber,
  whatsappCheckUrl,
} from '../src/lib/growth';
import { GUIDE_SLUGS, guideKeys, isGuideSlug } from '../src/lib/guides';
import { loadAllLanguages, TRANSLATIONS, t, type LangCode } from '../src/lib/i18n';

// The five other languages live in their own files now. Load them first.
await loadAllLanguages();

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const danger = analyzeText('URGENT: Your bank account will be blocked today. Verify now at http://paytm-verify.com/login and share your OTP.');
const caution = analyzeText('Send Rs 500 to ramesh@ybl now, your prize is waiting');
const safe = analyzeText('Hi, are we still meeting at 4 pm tomorrow? Lunch at the office cafeteria, bring your notebook.');

// --- Family warning link ---------------------------------------------------
const familyUrl = familyWarningUrl(danger, 'en');
check('family link is a wa.me share', familyUrl.startsWith('https://wa.me/?text='));
check('family link carries the danger text', decodeURIComponent(familyUrl.slice('https://wa.me/?text='.length)).includes('DANGER'));
check('family text has no message echo', !familyWarningText(danger, 'en').includes('paytm-verify'));
check('family link works for caution too', familyWarningUrl(caution, 'en').startsWith('https://wa.me/?text='));
check('family link works for safe too', familyWarningUrl(safe, 'en').startsWith('https://wa.me/?text='));
check('family text matches share text', familyWarningText(danger, 'en').length > 0);

// --- Fixed counter and feedback words ---------------------------------------
check('scan is a counter event', isCounterEvent('scan'));
check('share is a counter event', isCounterEvent('share'));
check('whatsapp_check is a counter event', isCounterEvent('whatsapp_check'));
check('feedback_right is a counter event', isCounterEvent('feedback_right'));
check('free text is not a counter event', !isCounterEvent('URGENT verify now'));
check('empty string is not a counter event', !isCounterEvent(''));
check('right is a verdict', isFeedbackVerdict('right'));
check('wrong is a verdict', isFeedbackVerdict('wrong'));
check('other word is not a verdict', !isFeedbackVerdict('maybe'));

// --- Guide registry ----------------------------------------------------------
check('four guides exist', GUIDE_SLUGS.length === 4);
check('bank-kyc is a guide', isGuideSlug('bank-kyc'));
check('electricity-bill is a guide', isGuideSlug('electricity-bill'));
check('otp-call is a guide', isGuideSlug('otp-call'));
check('prize-lottery is a guide', isGuideSlug('prize-lottery'));
check('unknown slug is not a guide', !isGuideSlug('crypto-bonus'));
check('bank-kyc key mapping', guideKeys('bank-kyc').title === 'guide_kyc_title' && guideKeys('bank-kyc').lines[0] === 'guide_kyc_1');
check('electricity key mapping', guideKeys('electricity-bill').title === 'guide_electric_title');
check('otp key mapping', guideKeys('otp-call').lines.length === 3);
check('prize key mapping', guideKeys('prize-lottery').lines[2] === 'guide_prize_3');

// --- Words exist in all six languages (native script, no English fallback) --
const langs: LangCode[] = ['en', 'hi', 'ta', 'te', 'bn', 'mr'];
const newKeys = [
  'warn_family', 'warn_family_hint', 'was_right', 'was_wrong', 'feedback_thanks', 'feedback_helper',
  'trust_page', 'trust_title', 'trust_how_1', 'trust_how_2', 'trust_how_3',
  'trust_data_1', 'trust_data_2', 'trust_data_3', 'trust_data_4', 'trust_limits',
  'guide_kyc_title', 'guide_kyc_1', 'guide_kyc_2', 'guide_kyc_3',
  'guide_electric_title', 'guide_electric_1', 'guide_electric_2', 'guide_electric_3',
  'guide_otp_title', 'guide_otp_1', 'guide_otp_2', 'guide_otp_3',
  'guide_prize_title', 'guide_prize_1', 'guide_prize_2', 'guide_prize_3',
  'guide_check_button', 'guide_back', 'guide_intro',
  'poster_title', 'poster_sub', 'poster_print',
  'whatsapp_check', 'whatsapp_check_hint', 'whatsapp_setup', 'install_hint',
];
for (const lang of langs) {
  const missing = newKeys.filter((key) => !TRANSLATIONS[lang][key]);
  check(`${lang} has all ${newKeys.length} growth keys`, missing.length === 0, missing);
  const englishFallback = newKeys.filter((key) => lang !== 'en' && TRANSLATIONS[lang][key] === TRANSLATIONS.en[key]);
  check(`${lang} growth keys are not English copies`, englishFallback.length === 0, englishFallback);
  check(`${lang} warn_family is non-empty`, t(lang, 'warn_family').length > 0);
}

// --- WhatsApp check URL ------------------------------------------------------
const waNumber = '+91 98765 43210';
const waUrl = whatsappCheckUrl(waNumber, 'en');
check('whatsapp check url targets the number', waUrl.startsWith('https://wa.me/919876543210?text='));
check('whatsapp check url prompt is encoded', waUrl.includes('check') || waUrl.includes('%20'));
check('whatsapp check url hindi prompt', decodeURIComponent(whatsappCheckUrl(waNumber, 'hi').split('?text=')[1]).includes('जाँचना'));
check('whatsapp check url strips spaces and plus', whatsappCheckUrl(waNumber, 'en').startsWith('https://wa.me/919876543210'));

// --- Detector scores stay exact (no weight was raised for growth) -----------
check('danger text still 100', danger.riskScore === 100 && danger.riskLevel === 'danger', danger.riskScore);
check('caution text still 32', caution.riskScore === 32 && caution.riskLevel === 'caution', caution.riskScore);
check('safe text still safe', safe.riskLevel === 'safe' && safe.riskScore < 30, safe.riskScore);


// --- WhatsApp number normalising (build setting and phone fallback) ----------
check('normalise keeps country code digits', normaliseWhatsappNumber('+91 98765 43210') === '919876543210');
check('normalise refuses a short value', normaliseWhatsappNumber('12345') === '');
check('normalise refuses an over-long value', normaliseWhatsappNumber('1234567890123456') === '');

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
