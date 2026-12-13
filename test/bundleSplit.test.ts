// The first page file must stay small. Heavy tools — the QR reader, the
// photo reader, and the chart page — load only when the user opens them.
// This test proves App.tsx and main.tsx use lazy loading for them, and
// that vercel.json always sends the safety headers.

import { existsSync, readFileSync, statSync } from 'node:fs';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const app = readFileSync('src/App.tsx', 'utf8');
const main = readFileSync('src/main.tsx', 'utf8');
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
};

for (const name of ['QrScanner', 'QrUpload', 'PhotoScanner', 'AnalyticsDashboard']) {
  check(`${name} is lazy in App.tsx`, app.includes(`const ${name} = lazy(() => import(`), name);
  check(`${name} has no static import in App.tsx`, !app.includes(`from './components/${name}'`), name);
}

for (const name of ['TopScamsPage', 'GuidePage', 'TrustPage', 'PosterPage']) {
  check(`${name} is lazy in main.tsx`, main.includes(`lazy(() => import('./components/${name}`), name);
}

check('PDF report still loads on demand', app.includes("await import('./lib/exportIncidentReport')"));
check('photo reader still loads tesseract on demand', readFileSync('src/components/PhotoScanner.tsx', 'utf8').includes("await import('tesseract.js')"));

// The share card and the not-found page are real files now.
check('share image exists', existsSync('public/og-image.jpg'));
check('not-found page exists', existsSync('public/404.html'));
const indexHtml = readFileSync('index.html', 'utf8');
check('share image is named in the page', indexHtml.includes('/og-image.jpg'));
check('share image is under 150 KB', statSync('public/og-image.jpg').size < 150 * 1024, statSync('public/og-image.jpg').size);
check('page states its canonical address', indexHtml.includes('rel="canonical"'));
const chartSource = readFileSync('src/components/AnalyticsDashboard.tsx', 'utf8');
const i18nSource = readFileSync('src/lib/i18n.ts', 'utf8');

// The shared database client is a big side feature. It must load on demand.
const supabaseSource = readFileSync('src/lib/supabase.ts', 'utf8');
check('database client loads on demand', supabaseSource.includes("import('@supabase/supabase-js')"));
check('database client is not imported up front', !supabaseSource.includes('import { createClient }'));
for (const name of ['reports', 'growth']) {
  check(`${name} does not import the database client up front`, !readFileSync(`src/lib/${name}.ts`, 'utf8').includes("from '@supabase/supabase-js'"));
}
check('the chart page imports no chart library', !/from\s+['"]recharts['"]/.test(chartSource));

// Each language is its own file. English stays in the main file as the
// fallback, and the other five load only when the user picks them.
for (const code of ['en', 'hi', 'ta', 'te', 'bn', 'mr']) {
  check(`language file exists: ${code}`, existsSync(`src/lib/i18n/${code}.ts`));
}
for (const code of ['hi', 'ta', 'te', 'bn', 'mr']) {
  check(`i18n loads ${code} on demand`, i18nSource.includes(`import('./i18n/${code}')`), code);
  check(`i18n has no static import of ${code}`, !i18nSource.includes(`from './i18n/${code}'`));
}
check('English stays in the main file', i18nSource.includes("from './i18n/en'"));
check('i18n file is small now', statSync('src/lib/i18n.ts').size < 20 * 1024, statSync('src/lib/i18n.ts').size);

const headerKeys = (vercel.headers ?? []).flatMap((h) => h.headers.map((x) => x.key));
for (const key of ['Content-Security-Policy', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
  check(`header present: ${key}`, headerKeys.includes(key), key);
}
const csp = (vercel.headers ?? []).flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
check('CSP blocks framing', csp.includes("frame-ancestors 'none'"), csp.slice(0, 60));
check('CSP allows the photo worker', csp.includes('worker-src'), csp.slice(0, 60));

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
