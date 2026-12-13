import { useEffect, useState } from 'react';
import { Printer, ShieldCheck } from 'lucide-react';
import { loadLang, t, type LangCode } from '@/lib/i18n';
import { SHARE_URL } from '@/lib/share';

/**
 * Printable poster at /poster. One big QR code a person can scan with any
 * phone camera. The QR points at the live site, so a copied poster still
 * works years later. Print stylesheet hides everything except the poster.
 */
export default function PosterPage() {
  const [lang] = useState<LangCode>(() => loadLang());

  useEffect(() => {
    document.title = `${t(lang, 'poster_title')} — ScamGuard`;
  }, [lang]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #poster-card, #poster-card * { visibility: visible; }
          #poster-card { position: absolute; inset: 0; margin: 0; box-shadow: none; }
          .poster-screen-only { display: none !important; }
        }
      `}</style>

      <header className="poster-screen-only border-b border-slate-800/60">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-cyan-500">
              <ShieldCheck className="h-5 w-5 text-white" />
            </span>
            <span className="text-sm font-bold tracking-tight text-white">ScamGuard</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            <Printer className="h-3.5 w-3.5" />
            {t(lang, 'poster_print')}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div
          id="poster-card"
          className="mx-auto max-w-md rounded-3xl border-2 border-indigo-400/40 bg-white p-8 text-center text-slate-900 shadow-2xl"
        >
          <p className="text-2xl font-extrabold tracking-tight">{t(lang, 'poster_title')}</p>
          <img
            src="/poster-qr.png"
            alt="QR code"
            className="mx-auto mt-6 h-64 w-64"
            width={256}
            height={256}
          />
          <p className="mt-6 text-sm leading-relaxed text-slate-700">{t(lang, 'poster_sub')}</p>
          <p className="mt-4 break-all text-base font-bold text-indigo-600">{SHARE_URL.replace('https://', '')}</p>
          <p className="mt-2 text-xs text-slate-500">{t(lang, 'top_scams')}</p>
        </div>
      </main>
    </div>
  );
}
