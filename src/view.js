// ====================================================================
// View mode — "full" (scroll scenes) or "quick" (calm, static layout).
// Order of precedence: the OS reduced-motion setting always wins, then a
// shareable ?view=quick|full link, then the visitor's last choice.
// ====================================================================
const KEY = 'ak_view';

export const osReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initialView() {
  if (osReducedMotion()) return 'quick';
  try {
    const q = new URLSearchParams(window.location.search).get('view');
    if (q === 'quick' || q === 'full') return q;
    if (localStorage.getItem(KEY) === 'quick') return 'quick';
  } catch (e) {}
  return 'full';
}

export function saveView(view) {
  try { localStorage.setItem(KEY, view); } catch (e) {}
}

// Read by the canvas and GSAP layers, which live outside React.
export const isCalm = () =>
  osReducedMotion() || document.documentElement.dataset.view === 'quick';
