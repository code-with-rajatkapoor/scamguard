import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import TopScamsPage from './components/TopScamsPage.tsx';
import './index.css';
import { dismissBootScreen } from './lib/bootScreen.ts';

// One tiny path check instead of a router. Every other path stays the scanner.
const path = window.location.pathname.replace(/\/+$/, '');

const bootStartedAt = Date.now();
createRoot(document.getElementById('root')!).render(
  <StrictMode>{path === '/top-scams' ? <TopScamsPage /> : <App />}</StrictMode>
);

// The app is mounted. Fade the boot screen out (kept briefly so it reads calm).
dismissBootScreen(bootStartedAt);
