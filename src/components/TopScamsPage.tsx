import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { getRecentReports } from '@/lib/reports';
import { loadLang, t } from '@/lib/i18n';
import {
  describeAge,
  groupReports,
  maskIdentifier,
  WINDOW_DAYS,
  type TopScam,
} from '@/lib/topScams';

/**
 * Public page at /top-scams. It shows only identifiers reported at least twice
 * in the last 7 days, always masked. It is not indexed by search engines,
 * because a report is a claim, not proof about a person.
 */
export default function TopScamsPage() {
  const [items, setItems] = useState<TopScam[] | null>(null);
  const [now] = useState(() => new Date());
  const [lang] = useState(() => loadLang());

  useEffect(() => {
    document.title = 'Top scams this week — ScamGuard';

    // Keep this page out of search results: it shows data about identifiers.
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);

    return () => {
      meta.remove();
    };
  }, []);

  useEffect(() => {
    const since = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

    void getRecentReports(since).then((rows) => {
      setItems(groupReports(rows, now));
    });
  }, [now]);

  const loading = items === null;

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
            {t(lang, 'check_message')}
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight break-words text-white sm:text-3xl">
          {t(lang, 'top_scams')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Phone numbers and UPI IDs that people reported in the last {WINDOW_DAYS} days. An
          identifier appears here only after at least two separate reports. Every identifier is
          partly hidden.
        </p>
        <p className="mt-3 max-w-2xl rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-200/90">
          A report is not proof. These are identifiers that people found suspicious, and the
          reports are not checked by anyone. Verify through official channels before you act, and
          never send money or codes to a number or UPI ID just because it is not listed here.
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-slate-500">Loading reports…</p>
        ) : items && items.length > 0 ? (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-900/70 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Identifier</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Reports</th>
                  <th className="px-4 py-3 font-semibold">Last reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {items.map((item) => (
                  <tr key={`${item.kind}:${item.identifier}`}>
                    <td className="px-4 py-3 font-mono text-white">
                      {maskIdentifier(item.kind, item.identifier)}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {item.kind === 'upi' ? 'UPI ID' : 'Phone'}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{item.count}</td>
                    <td className="px-4 py-3 text-slate-400">{describeAge(item.lastReportedAt, now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-800 p-10 text-center">
            <p className="text-sm text-slate-400">Not enough reports yet.</p>
            <p className="mt-2 text-sm text-slate-500">
              An identifier needs at least two reports in the last {WINDOW_DAYS} days to appear
              here.
            </p>
            <a
              href="/"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white"
            >
              Scan a message
            </a>
          </div>
        )}

        <p className="mt-8 text-xs text-slate-500">
          Reported identifiers are stored without names, accounts or message text.
        </p>
      </main>
    </div>
  );
}
