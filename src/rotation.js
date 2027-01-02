// ====================================================================
// What changes when the page is refreshed: the photo hero and the font set.
// A fresh landing (typed address, link, new tab) always opens on the badge in
// the site's own fonts. Each refresh moves one step, and back or forward shows
// the same step again. The position is kept per tab, so it ends with the visit.
// ====================================================================
const HEROES = ['badge', 'pass', 'paint', 'film'];
const FONTS = ['', 'A']; // '' is the site's own pair, A is Unbounded + DM Sans (app.css)
const KEY = 'ak_look';

// 'navigate' | 'reload' | 'back_forward'; the second half is for Safari < 15.
function navigationType() {
  try {
    const [nav] = performance.getEntriesByType('navigation');
    if (nav && nav.type) return nav.type;
  } catch (e) {}
  try { return ['navigate', 'reload', 'back_forward'][performance.navigation.type] || 'navigate'; } catch (e) {}
  return 'navigate';
}

// The fonts swap on every step and shift by one each time round the heroes, so
// eight refreshes show every hero in both.
export function lookAt(step) {
  const round = Math.floor(step / HEROES.length);
  return { hero: HEROES[step % HEROES.length], font: FONTS[(step + round) % FONTS.length] };
}

export function pickLook() {
  const nav = navigationType();
  let step = -1;
  try { step = parseInt(sessionStorage.getItem(KEY) ?? '-1', 10); } catch (e) {}
  if (!(step >= 0)) step = nav === 'reload' ? -1 : 0;
  if (nav === 'reload') step += 1;
  else if (nav !== 'back_forward') step = 0;
  try { sessionStorage.setItem(KEY, step); } catch (e) {}
  // Browsers bring a refreshed page back to the text that was on screen. Each
  // hero has its own layout, so at the top that would creep down every time.
  window.addEventListener('pagehide', () => { window.history.scrollRestoration = window.scrollY < 150 ? 'manual' : 'auto'; });
  return { ...lookAt(step), landing: nav === 'navigate' };
}
