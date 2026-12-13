import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck,
  ScanLine,
  Loader2,
  Trash,
  Sparkles,
  Mail,
  MessageSquare,
  Phone,
  ChevronDown,
  FileDown,
  ShieldAlert,
  X,
  Shield,
  FileJson,
  Share2,
  Download,
  Volume2,
  Square,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { analyzeText, MAX_INPUT_LENGTH } from './lib/detector';
import { supabase } from './lib/supabase';
import { buildHistoryCsv } from './lib/csv';
import { buildShareText, whatsappShareUrl } from './lib/share';
import {
  familyWarningUrl,
  feedbackAlreadySent,
  markFeedbackSent,
  sendFeedback,
  trackCounter,
  whatsappCheckNumber,
  whatsappCheckUrl,
  type FeedbackVerdict,
} from './lib/growth';
import { SPEECH_RATE, buildSpokenResult, speechLangFor } from './lib/speakResult';
import { readShareTarget } from './lib/shareTarget';
import {
  canSubmitReport,
  getReportCounts,
  hasReported,
  markReported,
  normaliseIdentifier,
  reportUiState,
  submitReport,
  type ReportKind,
} from './lib/reports';
import { HELPLINE_NUMBER, LANGS, REPORT_SITE_URL, aloneNote as aloneNoteText, helpSteps, loadLang, nextSteps, saveLang, reportedTimes, t, tLabel, tRule, type LangCode } from './lib/i18n';
import { HISTORY_QUERY_LIMIT, loadedScanIds } from './lib/history';
import { aloneKind, aloneNoteKey } from './lib/aloneCheck';
import type { ScanResult, ScanRecord, ThreatMatch, IndicatorSeverity } from '@/types';
import RiskMeter from './components/RiskMeter';
import IndicatorList from './components/IndicatorList';
import CategoryBreakdown from './components/CategoryBreakdown';
import HistoryPanel from './components/HistoryPanel';
import { demoPresets, type DemoPreset } from './components/demoPresets';
import QrScanner from './components/QrScanner';
import QrUpload from './components/QrUpload';
import PhotoScanner from './components/PhotoScanner';
import UrlScanner from './components/UrlScanner';
import VoiceInput from './components/VoiceInput';
import BulkAnalyzer from './components/BulkAnalyzer';
import AnalyticsDashboard from './components/AnalyticsDashboard';

const exampleTexts = [
  {
    icon: Mail,
    label: 'Phishing Email',
    text: 'Dear valued customer, your account will be suspended within 24 hours due to suspicious activity. To avoid termination, please verify your identity immediately by clicking here: http://bit.ly/verify-account. Failure to act now will result in permanent closure. Do not reply to this email.',
  },
  {
    icon: MessageSquare,
    label: 'SMS Scam',
    text: 'CONGRATULATIONS! You have been selected as our winner of a $5,000 gift card! Claim your prize now before it expires tonight. Send your full name, address, and credit card number to claim. Reply STOP to opt out. Call 1-800-555-0199.',
  },
  {
    icon: Phone,
    label: 'Romance Scam',
    text: 'Hello my dear, I am a US soldier deployed overseas in Afghanistan. I found $2.5 million in a cave and need your help to transfer it. I love you and want to spend my life with you. Please send your bank account details and $500 for processing fees. I will repay you double, my darling.',
  },
  {
    icon: Mail,
    label: 'Safe Message',
    text: 'Hi Sarah, just wanted to follow up on our meeting from yesterday. I think the project timeline looks good. Can we schedule a quick call for Thursday morning to go over the details? Let me know what time works best for you. Thanks!',
  },
  {
    icon: Mail,
    label: 'Fake Domain',
    text: 'Dear customer, your Paytm wallet and SBI Yono access will be blocked in 2 hours. Verify now at http://paytm-verify.com/login and https://sbi-login.net/kyc. HDFC users must also update details at hdfc-bank-update.xyz to avoid account freeze.',
  },
];

const severityHighlight: Record<
  IndicatorSeverity,
  { wrap: string; badge: string; badgeLabel: string }
> = {
  high: {
    wrap: 'bg-red-500/15 text-red-100 ring-1 ring-red-400/40 hover:bg-red-500/25',
    badge: 'bg-red-500 text-white',
    badgeLabel: 'High',
  },
  medium: {
    wrap: 'bg-amber-400/15 text-amber-100 ring-1 ring-amber-400/40 hover:bg-amber-400/25',
    badge: 'bg-amber-400 text-slate-950',
    badgeLabel: 'Medium',
  },
  low: {
    wrap: 'bg-yellow-400/12 text-yellow-100 ring-1 ring-yellow-400/30 hover:bg-yellow-400/20',
    badge: 'bg-yellow-400 text-slate-950',
    badgeLabel: 'Low',
  },
};

const maxChars = 5000;

const severityRank: Record<IndicatorSeverity, number> = { low: 1, medium: 2, high: 3 };

function highestSeverity(matches: ThreatMatch[]): IndicatorSeverity {
  return matches.reduce<IndicatorSeverity>((top, match) => {
    return severityRank[match.severity] > severityRank[top] ? match.severity : top;
  }, 'low');
}

interface TextSegment {
  text: string;
  matches: ThreatMatch[];
}

function buildHighlightSegments(text: string, matches: ThreatMatch[]): TextSegment[] {
  if (!text) return [];
  if (matches.length === 0) return [{ text, matches: [] }];

  const bounds = new Set<number>([0, text.length]);
  for (const match of matches) {
    bounds.add(Math.max(0, Math.min(text.length, match.start)));
    bounds.add(Math.max(0, Math.min(text.length, match.end)));
  }

  const points = [...bounds].sort((a, b) => a - b);
  const raw: TextSegment[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (start >= end) continue;

    const covering = matches.filter((match) => match.start < end && match.end > start);
    raw.push({ text: text.slice(start, end), matches: covering });
  }

  const merged: TextSegment[] = [];
  for (const segment of raw) {
    const prev = merged[merged.length - 1];
    const sameFlags =
      prev &&
      prev.matches.length === segment.matches.length &&
      prev.matches.every(
        (match, index) =>
          match.start === segment.matches[index].start &&
          match.end === segment.matches[index].end &&
          match.label === segment.matches[index].label
      );

    if (sameFlags && prev) {
      prev.text += segment.text;
      continue;
    }

    const sameLabels =
      prev &&
      prev.matches.length > 0 &&
      segment.matches.length > 0 &&
      new Set(prev.matches.map((match) => match.label)).size ===
        new Set([...prev.matches, ...segment.matches].map((match) => match.label)).size &&
      segment.matches.every((match) => prev.matches.some((other) => other.label === match.label));

    if (sameLabels && prev) {
      prev.text += segment.text;
      for (const match of segment.matches) {
        if (
          !prev.matches.some(
            (other) => other.start === match.start && other.end === match.end && other.label === match.label
          )
        ) {
          prev.matches.push(match);
        }
      }
    } else {
      merged.push({ ...segment, matches: [...segment.matches] });
    }
  }

  return merged;
}

function HighlightedScanText({ text, matches, lang }: { text: string; matches: ThreatMatch[]; lang: LangCode }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const segments = useMemo(() => buildHighlightSegments(text, matches), [text, matches]);
  const activeIndex = pinnedIndex ?? hoveredIndex;

  if (matches.length === 0) {
    return (
      <div className="text-sm text-slate-400 leading-relaxed whitespace-pre-wrap break-words">{text}</div>
    );
  }

  return (
    <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
      {segments.map((segment, index) => {
        if (segment.matches.length === 0) {
          return <span key={index}>{segment.text}</span>;
        }

        const severity = highestSeverity(segment.matches);
        const styles = severityHighlight[severity];
        const uniqueReasons = segment.matches.filter(
          (match, reasonIndex, all) =>
            all.findIndex((other) => other.label === match.label && other.description === match.description) ===
            reasonIndex
        );
        const explanationBadge = uniqueReasons.find((reason) => reason.badge)?.badge ?? styles.badgeLabel;
        const isActive = activeIndex === index;

        return (
          <span
            key={index}
            className="relative inline"
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex((current) => (current === index ? null : current))}
          >
            <button
              type="button"
              aria-expanded={isActive}
              aria-label={`${uniqueReasons.map((reason) => tLabel(lang, reason.type ?? '') || reason.label).join(', ')}: ${segment.text}`}
              className={`inline rounded-sm px-0.5 mx-px cursor-pointer transition-colors duration-150 ${styles.wrap}`}
              onFocus={() => setHoveredIndex(index)}
              onBlur={() => {
                setHoveredIndex((current) => (current === index ? null : current));
                setPinnedIndex((current) => (current === index ? null : current));
              }}
              onClick={() => setPinnedIndex((current) => (current === index ? null : index))}
            >
              {segment.text}
              <span
                className={`ml-1.5 inline-flex items-center rounded-full px-1.5 py-0 text-[9px] font-bold uppercase tracking-wide ${styles.badge}`}
              >
                {explanationBadge}
              </span>
            </button>
            {isActive && (
              <span
                role="tooltip"
                className="app-tooltip absolute left-0 top-full z-30 mt-2 w-72 max-w-[85vw] rounded-xl border border-slate-700/60 bg-slate-900/95 p-3 text-left shadow-2xl shadow-black/40 backdrop-blur-sm"
              >
                <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Why this was flagged
                </span>
                <span className="space-y-2">
                  {uniqueReasons.map((reason) => (
                    <span key={`${reason.label}-${reason.start}`} className="block">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={`mb-0.5 inline-flex items-center gap-1 rounded-full px-1.5 py-0 text-[9px] font-semibold ${severityHighlight[reason.severity].badge}`}
                        >
                          <ShieldAlert className="w-2.5 h-2.5" />
                          {severityHighlight[reason.severity].badgeLabel}
                        </span>
                        <span className="text-xs font-semibold text-white">{tLabel(lang, reason.type ?? '') || reason.label}</span>
                        {reason.badge && (
                          <span
                            className={`text-[9px] px-1.5 py-0 rounded-full font-semibold uppercase tracking-wide ${severityHighlight[reason.severity].badge}`}
                          >
                            {reason.badge}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs text-slate-400 leading-snug">{tRule(lang, reason.type ?? '', reason.description)}</span>
                    </span>
                  ))}
                </span>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

async function fetchAIAnalysis(rawText: string): Promise<{ status: string; confidence: string; reason: string } | null> {
  const enabled = import.meta.env.VITE_AI_ENABLED !== 'false';
  if (!enabled) return null;

  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: rawText.slice(0, maxChars) }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data.status === 'string' && typeof data.reason === 'string') {
      return { status: data.status, confidence: data.confidence || 'medium', reason: data.reason };
    }
    return null;
  } catch {
    return null;
  }
}

// The browser event that lets an installed app show its own install prompt.
// It is not in the DOM type definitions, so we declare the parts we use.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [showExamples, setShowExamples] = useState(false);
  const [savedToHistory, setSavedToHistory] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speechUnavailable, setSpeechUnavailable] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<{ status: string; confidence: string; reason: string } | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [analyzedAt, setAnalyzedAt] = useState<Date | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [feedbackSent, setFeedbackSent] = useState<boolean>(() => feedbackAlreadySent());
  const [whatsappNumber] = useState<string>(() => whatsappCheckNumber());
  const [reportCounts, setReportCounts] = useState<Record<string, number>>({});
  const [reportedMap, setReportedMap] = useState<Record<string, boolean>>({});
  const [reporting, setReporting] = useState<Record<string, boolean>>({});
  const [reportError, setReportError] = useState(false);
  const [lang, setLang] = useState<LangCode>(() => loadLang());
  const resultRef = useRef<HTMLDivElement | null>(null);
  const analysisKey = useRef(0);
  const shareHandled = useRef(false);

  const fetchHistory = useCallback(async () => {
    const { data, error } = await supabase.from('scans').select('*').order('created_at', { ascending: false }).limit(HISTORY_QUERY_LIMIT);
    if (error) {
      console.error('Failed to load history:', error);
      return;
    }
    setHistory((data || []) as ScanRecord[]);
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const analyzeSource = useCallback(async (rawText: string) => {
    const text = rawText.slice(0, maxChars);
    if (!text.trim() || analyzing) return;
    const key = ++analysisKey.current;
    setAnalyzing(true);
    setResult(null);
    setSavedToHistory(false);
    setSaveError(false);
    setAiAnalysis(null);
    setReportError(false);
    setAnalysisProgress(0);

    const resultData = analyzeText(text);
    setResult(resultData);
    trackCounter('scan', { level: resultData.riskLevel, lang });

    try {
      const { error: dbError } = await supabase.from('scans').insert({
        input_text: text.trim(),
        risk_score: resultData.riskScore,
        risk_level: resultData.riskLevel,
        detected_indicators: resultData.indicators,
        summary: resultData.summary,
      });

      if (dbError) {
        console.error('Failed to save scan to database:', dbError);
        setSaveError(true);
      } else {
        setSavedToHistory(true);
        fetchHistory();
      }
    } catch (error) {
      console.error('Failed to analyze text:', error);
    } finally {
      setAnalyzing(false);
    }

    void (async () => {
      const progressInterval = setInterval(() => {
        setAnalysisProgress((prev) => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return Math.min(prev + 12, 100);
        });
      }, 250);

      const ai = await fetchAIAnalysis(text);
      setAnalysisProgress(100);
      if (ai && analysisKey.current === key) {
        setAiAnalysis(ai);
      }
      clearInterval(progressInterval);
    })();
  }, [analyzing, fetchHistory, lang]);

  const handleAnalyze = useCallback(() => {
    void analyzeSource(inputText);
  }, [analyzeSource, inputText]);

  // Words read from a photo go through the same main check as pasted text:
  // they fill the text box, then the normal scan runs on them.
  const handlePhotoText = useCallback(
    (text: string) => {
      const clean = text.slice(0, maxChars);
      setInputText(clean);
      setActivePresetId(null);
      void analyzeSource(clean);
    },
    [analyzeSource]
  );

  // Android share sheet: the app opens as /?share_text=...&share_url=...
  // Scan that message once, then drop the query so a refresh starts clean.
  useEffect(() => {
    if (shareHandled.current) return;
    shareHandled.current = true;

    const incoming = readShareTarget(new URLSearchParams(window.location.search));
    if (!incoming) return;

    setInputText(incoming.slice(0, maxChars));
    setActivePresetId(null);
    setShowExamples(false);
    setAnalyzedAt(new Date());
    void analyzeSource(incoming);

    window.history.replaceState({}, '', window.location.pathname);
  }, [analyzeSource]);

  // A phone shows the tools and history first, so bring the verdict up into view.
  useEffect(() => {
    if (!result) return;
    if (!window.matchMedia('(max-width: 639px)').matches) return;
    resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result, analyzedAt]);

  // Keep the browser's install event so one button can show its prompt.
  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Shared report counts for the identifiers in this result. One query.
  useEffect(() => {
    const identifiers = (result?.indicators ?? []).filter(
      (indicator) => indicator.type === 'upi_id' || indicator.type === 'phone_number'
    );

    if (identifiers.length === 0) {
      setReportCounts({});
      setReportedMap({});
      return;
    }

    const reported: Record<string, boolean> = {};
    const values: string[] = [];

    for (const indicator of identifiers) {
      const kind: ReportKind = indicator.type === 'upi_id' ? 'upi' : 'phone';
      const value = indicator.match ?? '';
      if (!value) continue;
      reported[normaliseIdentifier(kind, value)] = hasReported(kind, value);
      values.push(value);
    }

    setReportedMap(reported);
    setReportError(false);

    let cancelled = false;
    void getReportCounts(values).then((counts) => {
      if (cancelled) return;
      const next: Record<string, number> = {};
      counts.forEach((count, key) => {
        next[key] = count;
      });
      setReportCounts(next);
    });

    return () => {
      cancelled = true;
    };
  }, [result]);

  const handleReport = async (kind: ReportKind, value: string) => {
    const key = normaliseIdentifier(kind, value);
    if (!value || !canSubmitReport(key, reportedMap, reporting)) return;

    const confirmed = window.confirm(
      'Send this identifier to the shared report list? Only the UPI ID or number and the scan level are sent.'
    );
    if (!confirmed) return;

    setReporting((prev) => ({ ...prev, [key]: true }));
    try {
      const sent = await submitReport(kind, value, result?.riskLevel ?? null);
      if (!sent) {
        setReportError(true);
        return;
      }

      markReported(kind, value);
      setReportedMap((prev) => ({ ...prev, [key]: true }));
      setReportCounts((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
    } finally {
      setReporting((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleLangChange = (next: LangCode) => {
    setLang(next);
    saveLang(next);
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
    } catch (error) {
      console.error('Install prompt failed:', error);
    }
    // The event works only once, so the button goes away either way.
    setInstallPrompt(null);
  };

  const handleSelectPreset = useCallback(
    (preset: DemoPreset) => {
      const text = preset.text.slice(0, maxChars);
      setInputText(text);
      setActivePresetId(preset.id);
      void analyzeSource(text);
    },
    [analyzeSource]
  );

  const handleShare = async () => {
    if (!result) return;
    const shareText = buildShareText(result, lang);

    // On a phone this opens the native share sheet, so one tap sends the
    // warning to WhatsApp, SMS, or any other app the user picks.
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: shareText });
        return;
      } catch {
        // The sheet was cancelled or blocked. Fall back to the clipboard.
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (error) {
      console.error('Failed to copy the share text:', error);
    }
  };

  const handleFeedback = async (verdict: FeedbackVerdict) => {
    if (feedbackSent || !result) return;
    markFeedbackSent();
    setFeedbackSent(true);
    trackCounter(verdict === 'right' ? 'feedback_right' : 'feedback_wrong', { level: result.riskLevel, lang });
    await sendFeedback(verdict, result.riskLevel, result.riskScore);
  };

  const stopSpeaking = useCallback(() => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // No speech on this phone: nothing to stop.
    }
    setSpeaking(false);
  }, []);

  useEffect(() => stopSpeaking, [stopSpeaking]);

  const handleSpeakResult = useCallback(() => {
    if (speaking) {
      stopSpeaking();
      return;
    }
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth || typeof window.SpeechSynthesisUtterance === 'undefined') {
      setSpeechUnavailable(true);
      return;
    }
    const note = aloneKind(inputText) !== 'other' ? aloneNoteText(lang, aloneNoteKey(inputText, result?.riskLevel ?? '')) : '';
    const spoken = buildSpokenResult(result, lang, note);
    if (!spoken) {
      setSpeechUnavailable(true);
      return;
    }
    setSpeechUnavailable(false);
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(spoken);
    utterance.lang = speechLangFor(lang);
    utterance.rate = SPEECH_RATE;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => {
      setSpeaking(false);
      setSpeechUnavailable(true);
    };
    setSpeaking(true);
    synth.speak(utterance);
  }, [inputText, lang, result, speaking, stopSpeaking]);

  const handleExportPdf = async () => {
    if (!result || exportingPdf) return;
    setExportingPdf(true);
    try {
      const { downloadIncidentReport } = await import('./lib/exportIncidentReport');
      await downloadIncidentReport({
        sourceText: inputText.slice(0, MAX_INPUT_LENGTH).trim(),
        result,
        analyzedAt: analyzedAt ?? new Date(),
      });
    } catch (error) {
      console.error('Failed to export incident report:', error);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportJson = async () => {
    if (!result || exportingJson) return;
    setExportingJson(true);
    try {
      const report = {
        reportType: 'scam-guard-analysis',
        exportedAt: new Date().toISOString(),
        sourceText: inputText.trim() || result.summary,
        result,
        metadata: {
          version: '1.0.0',
          engine: 'rule-based',
          analysisTimestamp: new Date().toISOString(),
        },
      };
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: 'application/json;charset=utf-8;',
      });
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[^0-9]/g, '');
      link.href = URL.createObjectURL(blob);
      link.download = `scamguard-report-${timestamp}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error('Failed to export JSON:', error);
    } finally {
      setExportingJson(false);
    }
  };

  const handleSelectHistory = useCallback((record: ScanRecord) => {
    setInputText(record.input_text);
    setActivePresetId(null);
    setAiAnalysis(null);
    setReportError(false);
    const analyzed = analyzeText(record.input_text);
    setResult({
      ...analyzed,
      riskScore: record.risk_score,
      riskLevel: record.risk_level,
      indicators: record.detected_indicators,
      summary: record.summary,
    });
    setAnalyzedAt(record.created_at ? new Date(record.created_at) : new Date());
  }, []);

  const handleDeleteHistory = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('scans').delete().eq('id', id);
      if (!error) {
        setHistory((prev) => prev.filter((r) => r.id !== id));
      }
    },
    []
  );

  const handleClearAllHistory = useCallback(async (): Promise<boolean> => {
    // Delete only the scans now loaded, by their ids. The list holds at
    // most 50 rows, so one call removes exactly what the user sees.
    const ids = loadedScanIds(history);
    if (ids.length === 0) return false;
    try {
      const { error } = await supabase.from('scans').delete().in('id', ids);
      if (error) {
        console.error('Failed to clear history:', error);
        return false;
      }
      const gone = new Set(ids);
      setHistory((prev) => prev.filter((record) => !gone.has(record.id)));
      setSavedToHistory(false);
      setSaveError(false);
      return true;
    } catch (error) {
      console.error('Failed to clear history:', error);
      return false;
    }
  }, [history]);

  const handleClear = useCallback(() => {
    setInputText('');
    setResult(null);
    setSavedToHistory(false);
    setSaveError(false);
    setActivePresetId(null);
    setAnalyzedAt(null);
    setAiAnalysis(null);
  }, []);

  const handleExample = useCallback((text: string) => {
    setInputText(text);
    setResult(null);
    setShowExamples(false);
    setActivePresetId(null);
    setAnalyzedAt(null);
  }, []);

  const handleExportCsv = useCallback(async () => {
    if (history.length === 0) return;
    setExportingCsv(true);
    try {
      const csvContent = buildHistoryCsv(history);
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[^0-9]/g, '');
      link.href = URL.createObjectURL(blob);
      link.download = `scan-history-${timestamp}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error('Failed to export CSV:', error);
    } finally {
      setExportingCsv(false);
    }
  }, [history]);

  const charCount = inputText.length;

  const stats = useMemo(() => {
    const danger = history.filter((h) => h.risk_level === 'danger').length;
    const safe = history.filter((h) => h.risk_level === 'safe').length;
    return { total: history.length, danger, safe };
  }, [history]);

  return (
    <div
      className={`min-h-screen relative overflow-hidden transition-colors duration-300 ${
        theme === 'light' ? 'theme-light' : 'theme-dark'
      }`}
    >
      {/* Background layer */}
      <div className="bg-layer">
        <div className="bg-mesh" />
        <div className="bg-mesh" style={{ animationDelay: '5s' }} />
        <div className="bg-mesh" style={{ animationDelay: '10s' }} />
        <div className="bg-glow" />
        <div className="bg-glow" style={{ animationDelay: '4s' }} />
        <div className="bg-glow" style={{ animationDelay: '8s' }} />
        <div className="bg-grid" />
        <div className="bg-particles">
          <div className="bg-particle" />
          <div className="bg-particle" style={{ animationDelay: '3s' }} />
          <div className="bg-particle" style={{ animationDelay: '6s' }} />
          <div className="bg-particle" style={{ animationDelay: '9s' }} />
          <div className="bg-particle" style={{ animationDelay: '2s' }} />
          <div className="bg-particle" style={{ animationDelay: '7s' }} />
        </div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-slate-800/60 bg-slate-950/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-cyan-500 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-shadow duration-300">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight">
                  <span className="text-gradient-primary">ScamGuard</span>
                </h1>
                <p className="text-xs text-slate-500">AI phishing &amp; scam detector</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                <span>Pattern-based threat analysis engine</span>
              </div>
              {installPrompt && (
                <button
                  onClick={handleInstall}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-indigo-500/40 hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-400" />
                  Install app
                </button>
              )}
              {!installPrompt && (
                <span className="hidden max-w-40 text-[11px] leading-snug text-slate-500 md:block">
                  {t(lang, 'install_hint')}
                </span>
              )}
              <select
                value={lang}
                onChange={(event) => handleLangChange(event.target.value as LangCode)}
                aria-label="Result language"
                className="rounded-xl border border-slate-700 bg-slate-900/70 px-2 py-1.5 text-xs text-white transition-colors hover:border-indigo-500/40"
              >
                {LANGS.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.native}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="theme-toggle"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <input
                  type="checkbox"
                  checked={theme === 'dark'}
                  onChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                />
                <span className="slider" />
              </button>
            </div>
          </div>
        </header>

        {/* Main */}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
          <div className="grid grid-royal gap-6">
            {/* Left: Analysis Area */}
            <div className="space-y-5">
              {/* Hero */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="inline-flex h-2 w-2 rounded-full bg-red-500/80 animate-pulse" />
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-red-400">Live</span>
                  </div>
                  <h2 className="text-3xl font-bold tracking-tight break-words sm:text-4xl">
                    <span className="text-gradient-primary">{t(lang, 'heading')}</span>
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-slate-400 sm:text-base">{t(lang, 'intro')}</p>
                </div>
                <div className="flex shrink-0 items-center rounded-xl bg-slate-900/60 px-3 py-2 text-xs text-slate-400">
                  <span className="whitespace-nowrap">{t(lang, 'paste_run_hint')}</span>
                </div>
              </div>

              {/* Input Card */}
              <div className="glass rounded-2xl p-4 backdrop-blur-sm sm:p-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-300">Paste the suspicious message</label>
                  <span className={`text-xs tabular-nums ${charCount > maxChars ? 'text-red-400' : 'text-slate-600'}`}>
                    {charCount.toLocaleString()} / {maxChars.toLocaleString()}
                  </span>
                </div>

                <textarea
                  value={inputText}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, maxChars);
                    setInputText(val);
                    setActivePresetId(null);
                    if (result) {
                      setResult(null);
                      setSavedToHistory(false);
                      setAnalyzedAt(null);
                    }
                  }}
                  placeholder={t(lang, 'placeholder')}
                  className="mt-2 h-40 w-full resize-y rounded-xl bg-slate-950/80 px-4 py-3 text-sm text-white placeholder:text-slate-600 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 input-glow"
                  maxLength={maxChars}
                />

                <p className="mt-2 text-xs text-slate-500">{t(lang, 'data_note')}</p>

                <div className="mt-3">
                  <PhotoScanner lang={lang} onText={handlePhotoText} />
                </div>

                <div className="mt-3 rounded-xl border border-green-500/25 bg-green-500/5 p-3">
                  {whatsappNumber ? (
                    <>
                      <a
                        href={whatsappCheckUrl(whatsappNumber, lang)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackCounter('whatsapp_check', { lang })}
                        className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500"
                      >
                        <MessageSquare className="h-4 w-4" />
                        {t(lang, 'whatsapp_check')}
                      </a>
                      <p className="mt-2 text-xs text-slate-400">{t(lang, 'whatsapp_check_hint')}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-200">{t(lang, 'whatsapp_check')}</p>
                      <p className="mt-1 text-xs text-slate-400">{t(lang, 'whatsapp_check_hint')}</p>
                      <p className="mt-1 text-xs text-amber-300">{t(lang, 'whatsapp_setup')}</p>
                    </>
                  )}
                </div>

                {/* Example list: ready-made messages, no separate judging panel */}
                <div className="relative mt-3">
                  <button
                    onClick={() => setShowExamples((v) => !v)}
                    className="flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-indigo-400"
                  >
                    Try an example
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showExamples ? 'rotate-180' : ''}`} />
                  </button>
                  {showExamples && (
                    <div className="mt-2 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        {exampleTexts.map((ex) => {
                          const Icon = ex.icon;
                          return (
                            <button
                              key={ex.label}
                              onClick={() => handleExample(ex.text)}
                              className="flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2.5 text-left transition-all hover:border-indigo-500/30 hover:bg-slate-800 group card-hover"
                            >
                              <Icon className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-indigo-400" />
                              <span className="text-xs text-slate-400 group-hover:text-white">{ex.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {demoPresets.map((preset) => {
                          const Icon = preset.icon;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              disabled={analyzing}
                              onClick={() => {
                                setShowExamples(false);
                                handleSelectPreset(preset);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${preset.accent}${activePresetId === preset.id ? ' ring-2 ring-teal-400/70' : ''}`}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0" />
                              <span>{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  onClick={handleAnalyze}
                  disabled={!inputText.trim() || analyzing}
                  className="btn btn-primary flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-400 hover:to-cyan-400 hover:shadow-indigo-500/30 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:from-indigo-500 disabled:hover:to-cyan-500"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t(lang, 'analyzing')}
                    </>
                  ) : (
                    <>
                      <ScanLine className="h-4 w-4" />
                      {t(lang, 'scan_button')}
                    </>
                  )}
                </button>
                {inputText.trim() && (
                  <button
                    onClick={handleClear}
                    className="btn btn-ghost flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition-all hover:bg-slate-800 hover:text-white"
                  >
                    <Trash className="h-4 w-4" />
                    Clear
                  </button>
                )}
              </div>

              {/* Results */}
              {result && !analyzing && (
                <div
                  ref={resultRef}
                  className="glass rounded-2xl p-5 backdrop-blur-sm sm:p-6 scale-in scroll-mt-4"
                  style={{ animation: 'fadeInUp 0.4s ease-out' }}
                >
                  {analyzing && analysisProgress > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">AI verdict pending</span>
                        <span className="text-slate-500 font-mono">{analysisProgress}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500"
                          style={{ width: `${analysisProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <RiskMeter score={result.riskScore} level={result.riskLevel} lang={lang} />

                    <div className="flex-1 space-y-4 text-sm leading-relaxed">
                      <p className="text-slate-300">{result.summary}</p>

                      {aloneKind(inputText) !== 'other' && aloneNoteText(lang, aloneNoteKey(inputText, result.riskLevel)) && (
                        <p className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-slate-300">
                          {aloneNoteText(lang, aloneNoteKey(inputText, result.riskLevel))}
                        </p>
                      )}

                      {nextSteps(lang, result.riskLevel).length > 0 && (
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {t(lang, 'next_steps_heading')}
                          </h3>
                          <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
                            {nextSteps(lang, result.riskLevel).map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      {result.riskLevel === 'danger' && (
                        <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-4">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-red-300">
                            {t(lang, 'help_heading')}
                          </h3>
                          <p className="mt-2 text-slate-300">{t(lang, 'help_intro')}</p>
                          <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
                            {helpSteps(lang, result.riskLevel).map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                          <p className="mt-3 text-slate-300">
                            {t(lang, 'help_report').replace('cybercrime.gov.in', '')}{' '}
                            <a
                              href={REPORT_SITE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-cyan-300 underline hover:text-cyan-200"
                            >
                              cybercrime.gov.in
                            </a>
                          </p>
                          <a
                            href={`tel:${HELPLINE_NUMBER}`}
                            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
                          >
                            <Phone className="h-4 w-4" />
                            {t(lang, 'help_call_now')}
                          </a>
                        </div>
                      )}

                      {savedToHistory && (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                          <Sparkles className="h-3 w-3 text-indigo-400" />
                          Saved to your scan history
                        </p>
                      )}
                      {saveError && (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-red-400">
                          Could not save to history — your analysis is still shown above.
                        </p>
                      )}

                      {aiAnalysis && (
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              AI verdict
                            </span>
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                aiAnalysis.status === 'SCAM'
                                  ? 'bg-red-500/10 text-red-400'
                                  : 'bg-emerald-500/10 text-emerald-400'
                              }`}
                            >
                              {aiAnalysis.status}
                            </span>
                            <span className="text-xs text-slate-500">{aiAnalysis.confidence} confidence</span>
                          </div>
                          <p className="mt-2 text-slate-300">{aiAnalysis.reason}</p>
                        </div>
                      )}

                      {(result.riskLevel === 'danger' || result.riskLevel === 'caution') && (
                        <div className="rounded-2xl border border-green-500/30 bg-green-500/10 p-4">
                          <a
                            href={familyWarningUrl(result, lang)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackCounter('share', { level: result.riskLevel, lang })}
                            className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-base font-bold text-white transition-all hover:bg-green-500"
                          >
                            <MessageSquare className="h-5 w-5" />
                            {t(lang, 'warn_family')}
                          </a>
                          <p className="mt-2 text-center text-xs text-slate-400">{t(lang, 'warn_family_hint')}</p>
                        </div>
                      )}

                      <div>
                        {feedbackSent ? (
                          <p className="text-xs text-emerald-300">{t(lang, 'feedback_thanks')}</p>
                        ) : (
                          <>
                            <p className="text-xs text-slate-400">{t(lang, 'feedback_helper')}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                onClick={() => void handleFeedback('right')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-white hover:border-emerald-400/50"
                              >
                                <ThumbsUp className="h-4 w-4 text-emerald-400" />
                                {t(lang, 'was_right')}
                              </button>
                              <button
                                onClick={() => void handleFeedback('wrong')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-white hover:border-red-400/50"
                              >
                                <ThumbsDown className="h-4 w-4 text-red-400" />
                                {t(lang, 'was_wrong')}
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
                        {result.riskLevel === 'danger' && (
                          <a
                            href={whatsappShareUrl(result, lang)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-green-500"
                          >
                            <MessageSquare className="h-4 w-4" />
                            {t(lang, 'share_whatsapp')}
                          </a>
                        )}
                        <button
                          onClick={handleSpeakResult}
                          aria-pressed={speaking}
                          className="btn btn-secondary flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition-all hover:bg-indigo-500/10 hover:border-indigo-500/30"
                        >
                          {speaking ? (
                            <>
                              <Square className="h-4 w-4 text-red-400" />
                              {t(lang, 'stop_speaking')}
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-4 w-4 text-indigo-400" />
                              {t(lang, 'speak_button')}
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleShare}
                          className="btn btn-secondary flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition-all hover:bg-indigo-500/10 hover:border-indigo-500/30"
                        >
                          {copied ? (
                            <>
                              <X className="h-3.5 w-3.5" /> {t(lang, 'copied')}
                            </>
                          ) : (
                            <>
                              <Share2 className="h-4 w-4 text-indigo-400" />
                              {t(lang, 'share_warning')}
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleExportPdf}
                          disabled={exportingPdf}
                          className="btn btn-ghost flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition-all hover:bg-slate-800 hover:border-indigo-500/30"
                        >
                          {exportingPdf ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Preparing PDF...
                            </>
                          ) : (
                            <>
                              <FileDown className="h-4 w-4 text-indigo-400" />
                              Export PDF report
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleExportJson}
                          disabled={exportingJson}
                          className="btn btn-ghost flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition-all hover:bg-slate-800 hover:border-indigo-500/30"
                        >
                          {exportingJson ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Preparing JSON...
                            </>
                          ) : (
                            <>
                              <FileJson className="h-4 w-4 text-indigo-400" />
                              Export JSON
                            </>
                          )}
                        </button>
                      </div>
                      {speechUnavailable && (
                        <p className="text-xs text-amber-300">{t(lang, 'speak_unavailable')}</p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h4 className="text-sm font-semibold uppercase tracking-wide break-words text-slate-300">
                        {t(lang, 'highlighted')}
                      </h4>
                      <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-red-500" />
                          High
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-amber-400" />
                          Medium / Low
                        </span>
                      </div>
                    </div>
                    <p className="mb-3 text-xs text-slate-500">
                      Hover or tap a phrase to see why it was flagged. Scoring is unchanged.
                    </p>
                    <div className="overflow-visible rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3">
                      <HighlightedScanText lang={lang} text={inputText.slice(0, MAX_INPUT_LENGTH).trim()} matches={result.matches ?? []} />
                    </div>
                  </div>

                  {result.breakdown.length > 0 && (
                    <div className="border-t border-slate-800 pt-5">
                      <CategoryBreakdown breakdown={result.breakdown} />
                    </div>
                  )}

                  <div className="border-t border-slate-800 pt-5">
                    <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
                      Detected indicators ({result.indicators.length})
                    </h4>
                    <IndicatorList indicators={result.indicators} lang={lang} />
                  </div>

                  {result.indicators.some((i) => i.type === 'upi_id' || i.type === 'phone_number') && (
                    <div className="border-t border-slate-800 pt-5">
                      <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide break-words text-slate-300">
                        {t(lang, 'identifiers_heading')}
                      </h4>
                      <div className="space-y-2">
                        {result.indicators
                          .filter((i) => i.type === 'upi_id' || i.type === 'phone_number')
                          .map((indicator, index) => {
                            const kind: ReportKind = indicator.type === 'upi_id' ? 'upi' : 'phone';
                            const reportKey = normaliseIdentifier(kind, indicator.match ?? '');
                            const count = reportCounts[reportKey] ?? 0;
                            const alreadyReported = reportedMap[reportKey] === true;
                            const reportState = reportUiState(alreadyReported, reporting[reportKey] === true);

                            return (
                            <div
                              key={`${indicator.type}-${indicator.match}-${index}`}
                              className="flex items-start gap-3 rounded-xl border border-slate-700/50 bg-slate-900/40 p-3"
                            >
                              <span className="inline-flex shrink-0 items-center rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-300">
                                {indicator.type === 'upi_id' ? 'UPI ID' : 'Phone'}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-mono break-all text-white">{indicator.match}</p>
                                <p className="mt-1 text-xs text-slate-400">{indicator.description}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                                  {reportState === 'reported' ? (
                                    <span className="text-emerald-400">{t(lang, 'reported_thanks')}</span>
                                  ) : (
                                    <>
                                      {count >= 1 && (
                                        <span className="text-slate-500">{reportedTimes(lang, count)}</span>
                                      )}
                                      <button
                                        onClick={() => void handleReport(kind, indicator.match ?? '')}
                                        disabled={reportState === 'sending'}
                                        className="rounded-lg border border-slate-700 px-2 py-1 font-medium text-slate-300 transition-colors hover:border-indigo-500/40 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        {reportState === 'sending'
                                          ? t(lang, 'reporting')
                                          : t(lang, 'report_this')}
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            );
                          })}
                      </div>
                      {reportError && (
                        <p className="mt-2 text-xs text-red-400">
                          Could not send the report. Please try again later.
                        </p>
                      )}
                    </div>
                  )}

                  {result.indicators.some((i) => i.type === 'typosquatting') && (
                    <div className="border-t border-slate-800 pt-5">
                      <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
                        Links &amp; domains checked
                      </h4>
                      <div className="space-y-3">
                        {result.indicators
                          .filter((i) => i.type === 'typosquatting')
                          .map((indicator) => (
                            <div
                              key={indicator.match}
                              className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3 card-accent"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-white">{indicator.description}</p>
                                <p className="mt-1 text-xs font-mono break-all text-slate-500">{indicator.match}</p>
                              </div>
                              <span className="inline-flex shrink-0 items-center rounded-full bg-red-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-red-400">
                                {indicator.badge}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Empty state */}
              {!result && !analyzing && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800/80 bg-slate-900/40 p-12 text-center">
                  <div className="mb-4 animate-pulse flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800/60">
                    <ScanLine className="h-8 w-8 text-slate-600" />
                  </div>
                  <p className="text-sm text-slate-500 break-words">{t(lang, 'empty_state')}</p>
                </div>
              )}
              {/* Extra tools, below the result so the verdict comes first */}
              <details className="glass rounded-2xl p-4 backdrop-blur-sm sm:p-5">
                <summary className="cursor-pointer text-sm font-semibold text-white">
                  {t(lang, 'more_tools')}
                </summary>
                <p className="mt-1 text-xs text-slate-500">{t(lang, 'more_tools_hint')}</p>
                <div className="mt-4 space-y-3">
              <QrScanner
                onScan={(content) => {
                  setInputText(content);
                  setActivePresetId(null);
                  if (result) {
                    setResult(null);
                    setSavedToHistory(false);
                    setAnalyzedAt(null);
                  }
                }}
                autoStart={false}
              />

              {/* Voice Input */}
              <div className="mt-3">
                <VoiceInput
                  onChange={(text) => {
                    setInputText(text);
                    setActivePresetId(null);
                    if (result) {
                      setResult(null);
                      setSavedToHistory(false);
                      setAnalyzedAt(null);
                    }
                  }}
                />
              </div>

              <UrlScanner
                onScan={(url, result) => {
                  setInputText(url);
                  setActivePresetId(null);
                  if (result) {
                    setResult(result);
                    setAiAnalysis(null);
                    setAnalyzedAt(new Date());
                  }
                }}
              />

              <QrUpload />

              {/* Bulk Analyzer */}
              <div className="mt-3">
                <BulkAnalyzer
                  onComplete={(results) => {
                    setInputText("");
                    if (results.length > 0) {
                      const firstResult = results[0];
                      setAiAnalysis(null);
                      setResult({
                        riskScore: firstResult.riskScore,
                        riskLevel: firstResult.riskLevel,
                        indicators: firstResult.indicators,
                        matches: [],
                        summary: firstResult.reason,
                        breakdown: [],
                      });
                      setAnalyzedAt(new Date());
                      setSavedToHistory(false);
                      setHistory((prev) => [
                        {
                          id: `bulk-${Date.now()}`,
                          input_text: results.map((r) => r.text).join("\n\n"),
                          risk_score: firstResult.riskScore,
                          risk_level: firstResult.riskLevel,
                          detected_indicators: firstResult.indicators,
                          summary: firstResult.reason,
                          created_at: new Date().toISOString(),
                        },
                        ...prev,
                      ]);
                    }
                  }}
                />
              </div>
                </div>
              </details>
            </div>

            {/* Right: History Sidebar */}
            <aside className="space-y-4">
              <HistoryPanel history={history} onSelect={handleSelectHistory} onDelete={handleDeleteHistory} onClearAll={handleClearAllHistory} lang={lang} />

              <div className="glass rounded-2xl p-5 backdrop-blur-sm">
                <h3 className="mb-4 text-sm font-semibold text-white">Your scan history</h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center stat-card">
                    <p className="text-2xl font-bold text-white">{stats.total}</p>
                    <p className="mt-1 text-xs text-slate-500">Total scans</p>
                  </div>
                  <div className="text-center stat-card">
                    <p className="text-2xl font-bold text-red-400">{stats.danger}</p>
                    <p className="mt-1 text-xs text-slate-500">Flagged</p>
                  </div>
                  <div className="text-center stat-card">
                    <p className="text-2xl font-bold text-emerald-400">{stats.safe}</p>
                    <p className="mt-1 text-xs text-slate-500">Safe</p>
                  </div>
                </div>
                <button
                  onClick={handleExportCsv}
                  disabled={history.length === 0 || exportingCsv}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-white transition-all hover:border-indigo-500/40 hover:bg-slate-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {exportingCsv ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Preparing CSV...
                    </>
                  ) : (
                    <>
                      <FileDown className="h-4 w-4 text-indigo-400" />
                      Export history as CSV
                    </>
                  )}
                </button>
              </div>

              {/* Analytics Dashboard */}
              <div className="mb-4">
                <AnalyticsDashboard history={history} />
              </div>

              <div className="glass rounded-2xl bg-gradient-to-br from-indigo-500/5 to-cyan-500/5 p-5 backdrop-blur-sm">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                  <Shield className="h-4 w-4 text-indigo-400" />
                  Stay safe tips
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-400">
                  <li className="flex gap-2">
                    <span className="text-indigo-400 shrink-0">•</span>
                    Never share passwords, PINs, or codes with anyone.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-indigo-400 shrink-0">•</span>
                    Hover over links to check the real destination before clicking.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-indigo-400 shrink-0">•</span>
                    Legitimate organizations never ask for gift cards as payment.
                  </li>
                  <li className="flex gap-2">
                    <span className="text-indigo-400 shrink-0">•</span>
                    If it creates urgency, slow down and verify independently.
                  </li>
                </ul>
              </div>

            </aside>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-8 border-t border-slate-800/60">
          <div className="mx-auto max-w-7xl px-4 pb-6 text-center text-xs text-slate-600 sm:px-6 lg:px-8">
            <p>
              ScamGuard provides automated analysis and is not a substitute for professional security advice.
              Always verify suspicious messages through official channels.
            </p>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <a href="/top-scams" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                Top scams this week
              </a>
              <a href="/trust" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'trust_page')}
              </a>
              <a href="/guides/bank-kyc" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'guide_kyc_title')}
              </a>
              <a href="/guides/electricity-bill" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'guide_electric_title')}
              </a>
              <a href="/guides/otp-call" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'guide_otp_title')}
              </a>
              <a href="/guides/prize-lottery" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'guide_prize_title')}
              </a>
              <a href="/poster" className="font-medium text-indigo-400 transition-colors hover:text-indigo-300">
                {t(lang, 'poster_title')}
              </a>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
