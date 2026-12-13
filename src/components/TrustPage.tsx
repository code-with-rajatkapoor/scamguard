import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { loadLang, t, type LangCode } from '@/lib/i18n';

/**
 * Trust page at /trust. It says in plain words how the check works, what
 * data is saved, and what the limits are. Every line is taken from the
 * same translated strings, so the promise on this page always matches
 * what the code actually does.
 */
export default function TrustPage() {
  const [lang] = useState<LangCode>(() => loadLang());

  useEffect(() => {
    document.title = `${t(lang, 'trust_title')} — ScamGuard`;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = t(lang, 'trust_how_1');
  }, [lang]);

  const howLines = ['trust_how_1', 'trust_how_2', 'trust_how_3'];
  const dataLines = ['trust_data_1', 'trust_data_2', 'trust_data_3', 'trust_data_4'];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800/60">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-cyan-500">
              <ShieldCheck className="h-5 w-5 text-white" />
            </span>
            <span className="text-sm font-bold tracking-tight text-white">ScamGuard</span>
          </a>
          <a
            href="/"
            className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t(lang, 'guide_back')}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight break-words text-white sm:text-3xl">
          {t(lang, 'trust_title')}
        </h1>

        <h2 className="mt-8 text-lg font-semibold text-white">{t(lang, 'why_this_score')}</h2>
        <div className="mt-3 space-y-3">
          {howLines.map((key) => (
            <p key={key} className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {t(lang, key)}
            </p>
          ))}
        </div>

        <h2 className="mt-8 text-lg font-semibold text-white">{t(lang, 'data_note')}</h2>
        <div className="mt-3 space-y-3">
          {dataLines.map((key) => (
            <p key={key} className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {t(lang, key)}
            </p>
          ))}
        </div>

        <p className="mt-8 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm leading-relaxed text-amber-200/90 sm:text-base">
          {t(lang, 'trust_limits')}
        </p>

        <a
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white"
        >
          <ShieldCheck className="h-4 w-4" />
          {t(lang, 'guide_check_button')}
        </a>
      </main>
    </div>
  );
}
