import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import TopScamsPage from './components/TopScamsPage.tsx';
import GuidePage from './components/GuidePage.tsx';
import TrustPage from './components/TrustPage.tsx';
import PosterPage from './components/PosterPage.tsx';
import { isGuideSlug } from './lib/guides.ts';
import './index.css';
import { dismissBootScreen } from './lib/bootScreen.ts';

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
createRoot(document.getElementById('root')!).render(<StrictMode>{pageForPath()}</StrictMode>);

// The app is mounted. Fade the boot screen out (kept briefly so it reads calm).
dismissBootScreen(bootStartedAt);
