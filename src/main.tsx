import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import TopScamsPage from './components/TopScamsPage.tsx';
import './index.css';

// One tiny path check instead of a router. Every other path stays the scanner.
const path = window.location.pathname.replace(/\/+$/, '');

createRoot(document.getElementById('root')!).render(
  <StrictMode>{path === '/top-scams' ? <TopScamsPage /> : <App />}</StrictMode>
);
