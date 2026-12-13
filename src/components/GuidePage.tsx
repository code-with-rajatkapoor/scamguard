import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { loadLang, t, type LangCode } from '@/lib/i18n';
import { guideKeys, type GuideSlug } from '@/lib/guides';

/**
 * One plain, indexable guide page per common scam. These pages are made to
 * be found on Google by a scared person at night: the title says the scam
 * name, the three lines say the warning signs, and one button takes the
 * person straight to the free checker.
 */
export default function GuidePage({ slug }: { slug: GuideSlug }) {
  const [lang] = useState<LangCode>(() => loadLang());
  const keys = guideKeys(slug);

  useEffect(() => {
    document.title = `${t(lang, keys.title)} — ScamGuard`;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta) meta.content = t(lang, keys.lines[0]);
  }, [lang, keys.title, keys.lines]);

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
        <p className="text-sm text-slate-400">{t(lang, 'guide_intro')}</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight break-words text-white sm:text-3xl">
          {t(lang, keys.title)}
        </h1>

        <div className="mt-6 space-y-4">
          {keys.lines.map((key) => (
            <p
              key={key}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 text-sm leading-relaxed text-slate-300 sm:text-base"
            >
              {t(lang, key)}
            </p>
          ))}
        </div>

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
