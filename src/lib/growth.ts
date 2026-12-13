// Growth helpers: family warning, feedback, private counts, WhatsApp check.
//
// Hard rule, kept in every function here: nothing in this file ever sends
// or stores a user's message text, a name, or a phone number. A counter
// event carries only a short word, a level or language, and a random
// visitor code made on the device. A feedback row carries only the
// verdict word, the level and the score.
//
// Supabase has one anonymous-insert table shared by reports, feedback and
// counters (see supabase/migrations). Every write fails soft: when the
// database is not set up, the caller gets false and the scan result is
// never blocked.

import type { SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import { buildShareText, whatsappShareUrl, type ShareResultInput } from './share';
import type { LangCode } from './i18n';

const db = supabase as unknown as SupabaseClient;

const EVENTS_TABLE = 'scamguard_events';
const VISITOR_KEY = 'scamguard:visitor';
const FEEDBACK_SENT_KEY = 'scamguard:feedback-sent';
const WHATSAPP_NUMBER_KEY = 'scamguard:whatsapp-number';

// The public number the website button opens. It is a public business
// number, not a secret, so it may live in build settings. Empty means the
// WhatsApp check is not live yet and the site shows the honest note.
const WHATSAPP_CHECK_NUMBER =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_WHATSAPP_CHECK_NUMBER
    ? String(import.meta.env.VITE_WHATSAPP_CHECK_NUMBER)
    : '';

// ---------------------------------------------------------------------------
// Family warning link
// ---------------------------------------------------------------------------

/** Family-first warning button target. Same text as the share, opened in WhatsApp. */
export function familyWarningUrl(result: ShareResultInput | null | undefined, lang: LangCode = 'en'): string {
  return whatsappShareUrl(result, lang);
}

/** The plain warning text (used by tests and by any non-link surface). */
export function familyWarningText(result: ShareResultInput | null | undefined, lang: LangCode = 'en'): string {
  return buildShareText(result, lang);
}

// ---------------------------------------------------------------------------
// Private counters
// ---------------------------------------------------------------------------

export type CounterEvent = 'scan' | 'share' | 'feedback_right' | 'feedback_wrong' | 'whatsapp_check';

const COUNTER_EVENTS: CounterEvent[] = ['scan', 'share', 'feedback_right', 'feedback_wrong', 'whatsapp_check'];

/** True only for the five fixed counter words. Anything else is refused. */
export function isCounterEvent(value: unknown): value is CounterEvent {
  return typeof value === 'string' && (COUNTER_EVENTS as string[]).includes(value);
}

/**
 * One random code per device, made once and kept in local storage.
 * It identifies no person and no message; it only stops one visitor from
 * looking like fifty. No storage access means a fresh code each call.
 */
export function visitorCode(): string {
  try {
    const saved = window.localStorage.getItem(VISITOR_KEY);
    if (saved && saved.trim()) return saved.slice(0, 64);
    const fresh = `v-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.localStorage.setItem(VISITOR_KEY, fresh);
    return fresh;
  } catch {
    return `v-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/** Send one counter row. Only fixed words and a level or language go out. */
export async function sendCounter(event: CounterEvent, detail?: { level?: string | null; lang?: string | null }): Promise<boolean> {
  if (!isCounterEvent(event)) return false;
  if (!isSupabaseConfigured) return false;

  const level = detail?.level === 'safe' || detail?.level === 'caution' || detail?.level === 'danger' ? detail.level : null;
  const lang = detail?.lang && ['en', 'hi', 'ta', 'te', 'bn', 'mr'].includes(detail.lang) ? detail.lang : null;
  const scanLevel = level ? `${level}:${lang ?? ''}` : lang;

  try {
    const { error } = await db.from(EVENTS_TABLE).insert({
      event,
      level,
      lang,
      visitor: visitorCode(),
      scan_level: scanLevel,
    });
    if (error) {
      console.warn('ScamGuard counters: insert failed:', error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.warn('ScamGuard counters: insert failed:', error);
    return false;
  }
}

/** Fire-and-forget counter send used from click handlers. Never throws. */
export function trackCounter(event: CounterEvent, detail?: { level?: string | null; lang?: string | null }): void {
  void sendCounter(event, detail).catch(() => undefined);
}

// ---------------------------------------------------------------------------
// Right / wrong feedback
// ---------------------------------------------------------------------------

export type FeedbackVerdict = 'right' | 'wrong';

export function isFeedbackVerdict(value: unknown): value is FeedbackVerdict {
  return value === 'right' || value === 'wrong';
}

/** Session guard: asking is once per page view, never once per click. */
export function feedbackAlreadySent(): boolean {
  try {
    return window.sessionStorage.getItem(FEEDBACK_SENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function markFeedbackSent(): void {
  try {
    window.sessionStorage.setItem(FEEDBACK_SENT_KEY, '1');
  } catch {
    // No session storage: the button simply stays available this view.
  }
}

/**
 * Send one feedback row: verdict word, level and rounded score only.
 * No message text, no name, no number ever leaves the device here.
 */
export async function sendFeedback(verdict: FeedbackVerdict, level: string | null, score: number | null): Promise<boolean> {
  if (!isFeedbackVerdict(verdict)) return false;
  if (!isSupabaseConfigured) return false;

  const safeLevel = level === 'safe' || level === 'caution' || level === 'danger' ? level : null;
  const safeScore =
    typeof score === 'number' && Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : null;

  try {
    const { error } = await db.from(EVENTS_TABLE).insert({
      event: verdict === 'right' ? 'feedback_right' : 'feedback_wrong',
      level: safeLevel,
      score: safeScore,
      scan_level: safeLevel ? `${safeLevel}:${safeScore ?? ''}` : null,
    });
    if (error) {
      console.warn('ScamGuard feedback: insert failed:', error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.warn('ScamGuard feedback: insert failed:', error);
    return false;
  }
}

// ---------------------------------------------------------------------------
// WhatsApp check number (set later by the owner; empty means "not ready yet")
// ---------------------------------------------------------------------------

/** Keep only digits, and only a plausible phone length. */
export function normaliseWhatsappNumber(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15 ? digits : '';
}

/**
 * The business WhatsApp number, digits only, or '' until it is set.
 * Order: the build setting first (same number for every visitor), then a
 * number saved on this phone (used only for local testing).
 */
export function whatsappCheckNumber(): string {
  const configured = normaliseWhatsappNumber(WHATSAPP_CHECK_NUMBER);
  if (configured) return configured;
  try {
    return normaliseWhatsappNumber(window.localStorage.getItem(WHATSAPP_NUMBER_KEY) ?? '');
  } catch {
    return '';
  }
}

/** Deep link that opens WhatsApp to the checker number with a help text ready. */
export function whatsappCheckUrl(number: string, lang: LangCode = 'en'): string {
  const digits = number.replace(/\D/g, '');
  const prompt: Record<LangCode, string> = {
    en: 'I want to check a suspicious message. Please tell me if it is safe, caution or danger.',
    hi: 'मुझे एक संदिग्ध संदेश जाँचना है। कृपया बताएँ कि यह सुरक्षित, सावधान या खतरा है।',
    ta: 'சந்தேகமான செய்தியைச் சரிபார்க்க விரும்புகிறேன். இது பாதுகாப்பானதா, எச்சரிக்கையா, ஆபத்தா என்று சொல்லுங்கள்.',
    te: 'అనుమానాస్పద సందేశాన్ని తనిఖీ చేయాలనుకుంటున్నాను. ఇది సురక్షితమా, జాగ్రత్తా, ప్రమాదమా అని చెప్పండి.',
    bn: 'আমি একটি সন্দেহজনক বার্তা যাচাই করতে চাই। এটি নিরাপদ, সতর্কতা নাকি বিপদ তা বলুন।',
    mr: 'मला एक संशयास्पद संदेश तपासायचा आहे. हा सुरक्षित, सावधान की धोका आहे ते सांगा.',
  };
  return `https://wa.me/${digits}?text=${encodeURIComponent(prompt[lang])}`;
}
