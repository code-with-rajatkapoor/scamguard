// Boot screen dismissal. The screen itself lives in index.html so it shows
// before any JavaScript downloads. This only fades it out once the app is
// ready, keeps it up for a short minimum so it does not flash, and removes
// it from the page. No timer longer than a second is ever waited on.

export const BOOT_MIN_MS = 350;
export const BOOT_FADE_MS = 450;

function fadeOutBootScreen(): void {
  const screen = document.getElementById('boot-screen');
  if (!screen) return;
  screen.classList.add('boot-done');
  window.setTimeout(() => screen.remove(), BOOT_FADE_MS + 50);
}

/** Fade the boot screen out, but keep it for at least BOOT_MIN_MS. */
export function dismissBootScreen(startedAt: number, now: number = Date.now()): void {
  const wait = Math.max(0, BOOT_MIN_MS - (now - startedAt));
  if (wait <= 0) fadeOutBootScreen();
  else window.setTimeout(fadeOutBootScreen, wait);
}
