import { useMemo, useState } from 'react';

// Small charts drawn with plain SVG.
//
// This file used the recharts library, which added about 420 KB to the page
// for four simple charts. These charts do the same job with the browser's
// own SVG, so the page ships no chart library at all.

interface ScanRecord {
  id: string;
  input_text: string;
  risk_score: number;
  risk_level: 'safe' | 'caution' | 'danger';
  detected_indicators: { type: string; label: string; description: string; severity: string; match?: string; badge?: string }[];
  summary: string;
  created_at: string;
}

interface AnalyticsDashboardProps {
  history: ScanRecord[];
}

type Period = '7d' | '30d' | 'all';

const DAY = 24 * 60 * 60 * 1000;

function within(record: ScanRecord, period: Period): boolean {
  if (period === 'all') return true;
  const cutoff = Date.now() - (period === '7d' ? 7 : 30) * DAY;
  return new Date(record.created_at).getTime() > cutoff;
}

function dayLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function weekLabel(date: Date): string {
  const start = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay()));
  return start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Chart frame in SVG units. Room on the left and at the bottom keeps the
// numbers and the date labels out of the line.
const CHART = { width: 300, height: 130, left: 26, right: 8, top: 10, bottom: 22 };
const INNER_W = CHART.width - CHART.left - CHART.right;
const INNER_H = CHART.height - CHART.top - CHART.bottom;

/** One row per calendar day between the first and the last scan.
 *  A day with no scans stays in the list as a zero, so the dates on the
 *  axis stay evenly spaced instead of jumping over the quiet day. */
function filledDays(
  sorted: ScanRecord[],
  daily: Map<string, { count: number; score: number; danger: number; safe: number }>,
): { label: string; count: number; average: number }[] {
  if (sorted.length === 0) return [];
  const rows: { label: string; count: number; average: number }[] = [];
  const first = new Date(sorted[0].created_at);
  const last = new Date(sorted[sorted.length - 1].created_at);
  const cursor = new Date(first.getFullYear(), first.getMonth(), first.getDate());
  const stop = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  while (cursor <= stop) {
    const label = dayLabel(cursor);
    const entry = daily.get(label);
    rows.push({
      label,
      count: entry?.count ?? 0,
      average: entry && entry.count > 0 ? Math.round((entry.score / entry.count) * 10) / 10 : 0,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return rows;
}

/** Round the top of the scale up, so one scan never sits on the top edge.
 *  Every step is even, so the middle label is a whole number of scans. */
function niceMax(value: number): number {
  if (value <= 1) return 2;
  const steps = [2, 4, 6, 10, 20, 40, 60, 100, 200, 400, 600, 1000];
  return steps.find((step) => value <= step) ?? Math.ceil(value / 1000) * 1000;
}

function xAt(index: number, count: number): number {
  if (count <= 1) return CHART.left + INNER_W / 2;
  return CHART.left + (index / (count - 1)) * INNER_W;
}

function yAt(value: number, max: number): number {
  const safe = Math.min(Math.max(value, 0), max);
  return CHART.top + INNER_H - (safe / max) * INNER_H;
}

interface LineChartProps {
  values: number[];
  labels: string[];
  color: string;
  caption: string;
  /** Use a fixed top for scales that must not move, like a risk score. */
  fixedMax?: number;
}

export function LineChart({ values, labels, color, caption, fixedMax }: LineChartProps) {
  if (values.length === 0) {
    return <p className="text-sm text-slate-500">No data in this period.</p>;
  }

  const max = fixedMax ?? niceMax(Math.max(...values));
  const ticks = [0, max / 2, max];
  const points = values.map((value, index) => `${xAt(index, values.length)},${yAt(value, max)}`).join(' ');

  return (
    <figure>
      <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} className="h-40 w-full" role="img" aria-label={caption}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={CHART.left}
              x2={CHART.width - CHART.right}
              y1={yAt(tick, max)}
              y2={yAt(tick, max)}
              stroke={tick === 0 ? '#334155' : '#1e293b'}
              strokeWidth="1"
            />
            <text x={CHART.left - 5} y={yAt(tick, max) + 3} textAnchor="end" fontSize="8" fill="#64748b">
              {Number.isInteger(tick) ? tick : tick.toFixed(1)}
            </text>
          </g>
        ))}

        {values.length > 1 && (
          <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        )}

        {values.map((value, index) => (
          <circle
            key={`${labels[index]}-${index}`}
            cx={xAt(index, values.length)}
            cy={yAt(value, max)}
            r="2.5"
            fill={color}
            stroke="#0f172a"
            strokeWidth="1"
          />
        ))}

        <text x={CHART.left} y={CHART.height - 6} fontSize="8" fill="#64748b" textAnchor="start">
          {labels[0]}
        </text>
        {labels.length > 1 && labels[labels.length - 1] !== labels[0] && (
          <text x={CHART.width - CHART.right} y={CHART.height - 6} fontSize="8" fill="#64748b" textAnchor="end">
            {labels[labels.length - 1]}
          </text>
        )}
      </svg>
      <figcaption className="mt-1 text-xs text-slate-500">
        {caption} · highest {Math.max(...values)} · {values.length} day{values.length === 1 ? '' : 's'}
      </figcaption>
    </figure>
  );
}

function Bars({ rows }: { rows: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="truncate">{row.label}</span>
            <span className="tabular-nums">{row.value}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-800">
            <div
              className="h-2 rounded-full"
              style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 4 : 0)}%`, backgroundColor: row.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AnalyticsDashboard({ history }: AnalyticsDashboardProps) {
  const [period, setPeriod] = useState<Period>('all');

  const data = useMemo(() => {
    const filtered = history.filter((record) => within(record, period));
    const sorted = [...filtered].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );

    const daily = new Map<string, { count: number; score: number; danger: number; safe: number }>();
    for (const record of sorted) {
      const key = dayLabel(new Date(record.created_at));
      const entry = daily.get(key) ?? { count: 0, score: 0, danger: 0, safe: 0 };
      entry.count += 1;
      entry.score += record.risk_score;
      if (record.risk_level === 'danger') entry.danger += 1;
      if (record.risk_level === 'safe') entry.safe += 1;
      daily.set(key, entry);
    }

    const weekly = new Map<string, { danger: number; caution: number; safe: number }>();
    for (const record of filtered) {
      const key = weekLabel(new Date(record.created_at));
      const entry = weekly.get(key) ?? { danger: 0, caution: 0, safe: 0 };
      entry[record.risk_level] += 1;
      weekly.set(key, entry);
    }

    const categories = new Map<string, number>();
    for (const record of filtered) {
      for (const indicator of record.detected_indicators) {
        const key = indicator.type || 'unknown';
        categories.set(key, (categories.get(key) ?? 0) + 1);
      }
    }

    const danger = filtered.filter((record) => record.risk_level === 'danger').length;
    const caution = filtered.filter((record) => record.risk_level === 'caution').length;
    const safe = filtered.filter((record) => record.risk_level === 'safe').length;

    return {
      total: filtered.length,
      danger,
      caution,
      safe,
      average: filtered.length
        ? Math.round((filtered.reduce((sum, record) => sum + record.risk_score, 0) / filtered.length) * 10) / 10
        : 0,
      days: filledDays(sorted, daily),
      weeks: [...weekly.entries()].map(([label, entry]) => ({ label, ...entry })),
      categories: [...categories.entries()]
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 7),
    };
  }, [history, period]);

  const percent = (value: number) => (data.total ? ((value / data.total) * 100).toFixed(1) : '0.0');

  return (
    <div className="glass rounded-2xl border border-slate-800/50 p-5 backdrop-blur-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-white">Analytics Dashboard</h3>
        <div className="flex gap-2">
          {(['7d', '30d', 'all'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setPeriod(option)}
              aria-pressed={period === option}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                period === option
                  ? 'bg-indigo-500/20 text-indigo-300'
                  : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
              }`}
            >
              {option === '7d' ? 'Last 7 days' : option === '30d' ? 'Last 30 days' : 'All time'}
            </button>
          ))}
        </div>
      </div>

      {data.total === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No scans yet. Start scanning to see analytics.</p>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4 items-stretch">
            <div className="rounded-xl bg-slate-900/40 p-4 flex flex-col h-full">
              <p className="text-2xl font-bold text-white">{data.total}</p>
              <p className="text-xs text-slate-500">Total scans</p>
            </div>
            <div className="rounded-xl bg-red-500/10 p-4 flex flex-col h-full">
              <p className="text-2xl font-bold text-red-400">{data.danger}</p>
              <p className="text-xs text-slate-500">Danger</p>
              <p className="text-xs text-red-400/70">{percent(data.danger)}%</p>
            </div>
            <div className="rounded-xl bg-yellow-500/10 p-4 flex flex-col h-full">
              <p className="text-2xl font-bold text-yellow-400">{data.caution}</p>
              <p className="text-xs text-slate-500">Caution</p>
              <p className="text-xs text-yellow-400/70">{percent(data.caution)}%</p>
            </div>
            <div className="rounded-xl bg-green-500/10 p-4 flex flex-col h-full">
              <p className="text-2xl font-bold text-green-400">{data.safe}</p>
              <p className="text-xs text-slate-500">Safe</p>
              <p className="text-xs text-green-400/70">{percent(data.safe)}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl bg-slate-900/40 p-4">
              <h4 className="mb-3 text-xs font-semibold text-slate-400">Scans over time</h4>
              <LineChart
                values={data.days.map((day) => day.count)}
                labels={data.days.map((day) => day.label)}
                color="#818CF8"
                caption="Scans per day"
              />
            </div>

            <div className="rounded-xl bg-slate-900/40 p-4">
              <h4 className="mb-3 text-xs font-semibold text-slate-400">Risk level breakdown</h4>
              <Bars
                rows={[
                  { label: `Danger · ${percent(data.danger)}%`, value: data.danger, color: '#EF4444' },
                  { label: `Caution · ${percent(data.caution)}%`, value: data.caution, color: '#F59E0B' },
                  { label: `Safe · ${percent(data.safe)}%`, value: data.safe, color: '#22C55E' },
                ]}
              />
            </div>

            <div className="rounded-xl bg-slate-900/40 p-4">
              <h4 className="mb-3 text-xs font-semibold text-slate-400">Average risk score by day</h4>
              <LineChart
                values={data.days.map((day) => day.average)}
                labels={data.days.map((day) => day.label)}
                color="#EF4444"
                caption="Average score (0 to 100)"
                fixedMax={100}
              />
            </div>

            <div className="rounded-xl bg-slate-900/40 p-4">
              <h4 className="mb-3 text-xs font-semibold text-slate-400">Top scam categories</h4>
              {data.categories.length > 0 ? (
                <Bars rows={data.categories.map((row) => ({ ...row, color: '#818CF8' }))} />
              ) : (
                <p className="text-sm text-slate-500">No category data.</p>
              )}
            </div>

            <div className="rounded-xl bg-slate-900/40 p-4 lg:col-span-2">
              <h4 className="mb-3 text-xs font-semibold text-slate-400">Weekly comparison</h4>
              {data.weeks.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-400">
                    <thead>
                      <tr>
                        <th className="py-1 font-medium">Week of</th>
                        <th className="py-1 text-right font-medium text-red-400">Danger</th>
                        <th className="py-1 text-right font-medium text-yellow-400">Caution</th>
                        <th className="py-1 text-right font-medium text-green-400">Safe</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.weeks.map((week) => (
                        <tr key={week.label} className="border-t border-slate-800/60">
                          <td className="py-1">{week.label}</td>
                          <td className="py-1 text-right tabular-nums">{week.danger}</td>
                          <td className="py-1 text-right tabular-nums">{week.caution}</td>
                          <td className="py-1 text-right tabular-nums">{week.safe}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Not enough data for a comparison.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
