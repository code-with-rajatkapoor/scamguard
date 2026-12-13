import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { isGuideSlug } from './lib/guides.ts';
import { loadLang, loadLanguage } from './lib/i18n.ts';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import './index.css';
import { dismissBootScreen } from './lib/bootScreen.ts';

// Other pages load only on their path, so the scanner page stays small.
const TopScamsPage = lazy(() => import('./components/TopScamsPage.tsx'));
const GuidePage = lazy(() => import('./components/GuidePage.tsx'));
const TrustPage = lazy(() => import('./components/TrustPage.tsx'));
const PosterPage = lazy(() => import('./components/PosterPage.tsx'));

// One tiny path check instead of a router. Every other path stays the scanner.
const rawPath = window.location.pathname.replace(/\/+$/, '');
const path = rawPath === '' ? '/' : rawPath;
const guideMatch = path.match(/^\/guides\/([^/]+)$/);
const guideSlug = guideMatch && isGuideSlug(guideMatch[1]) ? guideMatch[1] : null;

function pageForPath() {
  if (guideSlug) return <GuidePage slug={guideSlug} />;
  if (path === '/top-scams') return <TopScamsPage />;
  if (path === '/trust') return <TrustPage />;
  if (path === '/poster') return <PosterPage />;
  return <App />;
}

const bootStartedAt = Date.now();

// The strings for the saved language are a small separate file. Fetch them
// once, then mount, so the first paint is already in the right language.
async function start() {
  await loadLanguage(loadLang());
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <Suspense fallback={null}>{pageForPath()}</Suspense>
      </ErrorBoundary>
    </StrictMode>,
  );

  // The app is mounted. Fade the boot screen out (kept briefly so it reads calm).
  dismissBootScreen(bootStartedAt);
}

void start();
