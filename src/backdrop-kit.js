// ====================================================================
// Backdrop engine (preview builds only). One fixed canvas runs behind the
// whole page, so a background that starts in the hero carries on through
// every section. Each scene (backdrops-*.js) is
//   (s) => ({ frame(c, s), layout?(s), press?(x, y, s), steps? })
// `frame` returns false when nothing is moving, and the loop sleeps until
// the pointer, the scroll or the theme wakes it.
// ====================================================================
import { ambientDriver, isDark, rgbOf } from './hero-modes.js';

export const TAU = /* @__PURE__ */ (() => Math.PI * 2)();
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const mod = (a, n) => ((a % n) + n) % n;
export const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// Frame-rate independent easing towards a target.
export const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const inside = (r, x, y, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

// A route down the whole page as { x, y, a } points every `step` px, in page
// coordinates, with `a` the distance walked.
export function walk(points, step) {
  const out = []; let a = 0, left = 0;
  for (let k = 0; k < points.length - 1; k++) {
    const [x0, y0] = points[k], [x1, y1] = points[k + 1];
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / len, dy = (y1 - y0) / len;
    let d = left;
    for (; d < len; d += step) out.push({ x: x0 + dx * d, y: y0 + dy * d, dx, dy, a: a + d });
    left = d - len; a += len;
  }
  return out;
}
export function curve(pts, per = 18) { // Catmull-Rom through the points
  const out = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const p0 = pts[k - 1] || pts[k], p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || p2;
    for (let i = 0; i < per; i++) {
      const t = i / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// A route down the page that starts with `first` in the hero, then keeps to the
// margins and changes sides between sections. `at(sy)` says how far along it a
// reader at that scroll position should be. `finish` stops it part-way across
// the last crossing (0..1).
export function winding(s, m, first, step = 6, finish = 0) {
  const { W, H } = s, tops = s.marks.map((k) => k.mid + s.sy), pts = first.map((p) => [...p]), reach = s.small ? 62 : 104, cross = [];
  while (pts.length > 2 && pts[pts.length - 1][1] > tops[1] - reach - 30) pts.pop(); // never overshoot the first crossing
  let side = 1;
  for (let k = 1; k < tops.length; k++) {
    const a = side > 0 ? W - m : m, b = W - a, y = tops[k], last = finish && k === tops.length - 1;
    for (let v = pts[pts.length - 1][1] + 300; v < y - reach - 170; v += 340) pts.push([a + Math.sin(v * 0.011 + k) * m * 0.16, v]);
    pts.push([a, y - reach], [mix(a, b, 0.17), y - reach * 0.16]);
    if (last) { pts.push([mix(a, b, finish), y]); cross.push([mix(a, b, finish), y]); break; }
    pts.push([W / 2, y], [mix(a, b, 0.83), y + reach * 0.16], [b, y + reach]); cross.push([W / 2, y]);
    side = -side;
  }
  const line = walk(curve(pts, 14), step);
  const stops = cross.map(([x, y]) => { let best = 0, d = 1e9; line.forEach((p, n) => { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = n; } }); return [Math.max(1, y - H * 0.6), line[best].a]; });
  const at = (sy, start = 0) => {
    let from = [0, start];
    for (const to of stops) { if (sy <= to[0]) return mix(from[1], to[1], clamp((sy - from[0]) / (to[0] - from[0] || 1))); from = to; }
    return from[1];
  };
  return { line, stops, at, long: line.length * step };
}

// A fixed object that takes a new place in every section: `views` holds one list
// of numbers per section, blended as the next section comes up the screen.
export function stage(s, views) {
  const { H } = s, n = s.marks.length - 1; let p = 0;
  for (let q = 1; q <= n; q++) {
    const m = s.marks[q], a = s.marks[q - 1];
    if (m.y < H * 0.9) { p = q; continue; }
    p = q === 1 ? clamp(s.sy / Math.max(1, m.y + s.sy - H * 0.9)) : q - 1 + clamp((H * 0.9 - a.y) / Math.max(1, m.y - a.y)) * 0.999;
    break;
  }
  const i = Math.min(n - 1, Math.floor(p)), f = smooth((p - i - 0.55) / 0.45);
  return views[i].map((v, q) => mix(v, views[i + 1][q], f));
}

const SECTIONS = ['home', 'about', 'work', 'experience', 'skills', 'contact'];
// How far the clear band between two sections sits from the line where they meet.
const CLEAR = [0, 0, -40, 34, -40, 48];
const DARK = [[255, 221, 85], [255, 122, 89], [174, 134, 232], [86, 170, 255], [112, 214, 160]];
const LIGHT = [[222, 150, 16], [222, 84, 56], [126, 92, 200], [34, 112, 202], [38, 146, 98]];
const LEDGES = '.hp-frame, .hero-title .hero-line, .hero-mag-title, main h2, .hero-actions .btn, .panel, .wc-card';
const BUSY = 'a, button, input, select, textarea, label, [role="button"], .hp-frame, .lab, .topbar';

// Text blocks, each as a Range so the box hugs the words, not the column.
function readText(root) {
  const seen = new Set(), list = [];
  const tree = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (tree.nextNode()) {
    if (!tree.currentNode.nodeValue.trim()) continue;
    let el = tree.currentNode.parentElement;
    while (el && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement;
    if (!el || seen.has(el) || el.closest('.hp, .panel, .wc-card, [hidden]')) continue;
    seen.add(el);
    const range = document.createRange(); range.selectNodeContents(el);
    list.push({ range, size: parseFloat(getComputedStyle(el).fontSize) });
  }
  return list;
}
// A soft-edged black tile, stretched over each text block to fade the scene there.
function softTile() {
  const c = sheet(96, 96), g = c.getContext('2d'), d = g.createImageData(96, 96);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
    const e = (v) => smooth(Math.min(v, 95 - v) / 32);
    d.data[(y * 96 + x) * 4 + 3] = 255 * e(x) * e(y);
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function mountBackdrop(canvas, make, calm) {
  const c = canvas.getContext('2d');
  const tile = softTile();
  const s = {
    W: 0, H: 0, t: 0, dt: 0.016, x: -999, y: -999, px: -999, py: -999, vx: 0, vy: 0, on: 0, moved: 0,
    sy: 0, dy: 0, vel: 0, page: 0, hero: 0, sec: 0, marks: [], text: [], ledges: [], photo: null, doc: 0, still: calm,
    touch: !window.matchMedia('(pointer: fine)').matches,
  };
  let text = [], ledgeEls = [], secEls = [], scene = null, dpr = 1, raf = 0, last = 0, sig = '', scan = 0, over = false, touched = -9, held = true;

  const colours = () => {
    s.dark = isDark();
    const ink = s.dark ? [255, 255, 255] : [34, 26, 18], acc = rgbOf('--accent', DARK[0]), pal = s.dark ? DARK : LIGHT;
    s.ink = (a) => `rgba(${ink},${a})`;
    s.acc = (a) => `rgba(${acc},${a})`;
    s.col = (k, a) => `rgba(${pal[mod(k, 5)]},${a})`;
    const probe = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [9, 9, 9];
    s.bg = (a, lift = 0) => `rgba(${probe.slice(0, 3).map((v, k) => Math.round(mix(+v, ink[k], lift)))},${a})`;
    s.mono = getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace';
    s.head = getComputedStyle(document.documentElement).getPropertyValue('--font-head') || 'sans-serif';
  };
  const readPage = () => {
    const main = document.querySelector('main');
    if (!main) return;
    text = readText(main);
    ledgeEls = [...main.querySelectorAll(LEDGES)];
    secEls = SECTIONS.map((id) => { const el = document.getElementById(id); return el && (el.closest('.pin-spacer') || el); }).filter(Boolean);
  };
  const near = (r) => r.width > 4 && r.bottom > -60 && r.top < s.H + 60;
  const measure = () => {
    const at = calm ? 0 : window.scrollY, off = calm ? window.scrollY : 0;
    s.sy = at;
    s.marks = secEls.map((el) => { const r = el.getBoundingClientRect(); return { id: el.id, y: r.top + off, h: r.height }; });
    s.marks.forEach((m, k) => { m.mid = m.y + CLEAR[k] * (s.small ? 0.66 : 1); });
    s.text = [];
    for (const b of text) { const r = b.range.getBoundingClientRect(); if (near({ width: r.width, top: r.top + off, bottom: r.bottom + off })) s.text.push({ x: r.left, y: r.top + off, w: r.width, h: r.height, size: b.size }); }
    s.ledges = []; s.photo = null;
    for (const el of ledgeEls) {
      const r = el.getBoundingClientRect();
      if (!near({ width: r.width, top: r.top + off, bottom: r.bottom + off })) continue;
      const box = { el, x: r.left, y: r.top + off, w: r.width, h: r.height };
      if (el.classList.contains('hp-frame')) s.photo = box;
      else if (!el.matches('.btn, .panel, .wc-card')) { const f = parseFloat(getComputedStyle(el).fontSize); box.y += f * 0.2; box.h -= f * 0.3; if (el.tagName === 'H2') { const q = document.createRange(); q.selectNodeContents(el); box.w = q.getBoundingClientRect().width; } }
      s.ledges.push(box);
    }
    s.doc = document.documentElement.scrollHeight;
    s.page = clamp(s.sy / Math.max(1, s.doc - s.H));
    s.hero = clamp(s.sy / Math.max(1, s.marks[1] ? s.marks[1].y + s.sy : s.H));
    s.sec = 0; s.marks.forEach((m, k) => { if (m.y < s.H * 0.5) s.sec = k; });
    // Anything pinned to the page is laid out again when the page changes shape.
    const next = `${s.W} ${s.H} ${s.marks.map((m) => Math.round((m.y + s.sy) / 6))}`;
    if (next !== sig) { sig = next; if (scene && scene.layout) scene.layout(s); }
  };
  const fit = () => {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H || (W === s.W && H === s.H && scene)) return;
    s.W = W; s.H = H; s.small = W < 700; s.tight = W < 1000; // tight: the hero is stacked, with no free corner
    dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.5); s.dpr = dpr;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    sig = '';
    readPage(); measure();
    if (!scene) { scene = make(s); sig = ''; measure(); }
  };
  const veil = () => { // fade the scene under every piece of text
    c.globalCompositeOperation = 'destination-out';
    for (const b of s.text) {
      const big = b.size > 44, pad = big ? 14 : 24;
      c.globalAlpha = (big ? 0.62 : 0.86) * (scene.veil ?? 1);
      const x = b.x - pad, y = b.y - pad * 0.8, w = b.w + pad * 2, h = b.h + pad * 1.6, q = Math.min(32, w / 2, h / 2);
      const X = [x, x + q, x + w - q], Y = [y, y + q, y + h - q], wd = [q, w - 2 * q, q], ht = [q, h - 2 * q, q];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (wd[i] > 0 && ht[j] > 0) c.drawImage(tile, i * 32, j * 32, 32, 32, X[i], Y[j], wd[i], ht[j]);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  const paint = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, s.W, s.H);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const busy = scene.frame(c, s);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    veil();
    // Full strength in the hero, quieter once there is reading to do.
    canvas.style.opacity = mix(1, scene.quiet ?? 0.6, smooth(s.hero * 1.5 - 0.3));
    return busy;
  };
  const tick = (now) => {
    raf = 0;
    const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now;
    s.dt = dt; s.t += dt;
    if (now - scan > 1500) { scan = now; readPage(); }
    const was = s.sy; measure();
    s.dy = s.sy - was;
    s.vel = ease(s.vel, s.dy / dt, 14, dt);
    const ox = s.x, oy = s.y;
    if (s.x < -900 && over) { s.x = s.px; s.y = s.py; } else if (over) { s.x = ease(s.x, s.px, 16, dt); s.y = ease(s.y, s.py, 16, dt); }
    s.vx = ease(s.vx, (s.x - ox) / dt, 12, dt); s.vy = ease(s.vy, (s.y - oy) / dt, 12, dt);
    if (ox < -900) { s.vx = 0; s.vy = 0; }
    s.on = ease(s.on, over ? 1 : 0, 7, dt);
    s.speed = Math.hypot(s.vx, s.vy);
    const busy = paint() !== false;
    held = !busy && Math.abs(s.vel) < 4 && s.speed < 4 && Math.abs(s.on - (over ? 1 : 0)) < 0.01;
    if (!held && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (!raf && !calm && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  colours(); fit();
  if (calm) { // one settled picture at the top of the page
    const draw = () => { s.t = 0; s.dt = 1 / 30; scene = make(s); sig = ''; measure(); for (let k = 0; k < (scene.steps || 1); k++) { s.t += s.dt; paint(); } };
    draw();
    const again = () => { colours(); fit(); draw(); };
    const ro = new ResizeObserver(again); ro.observe(canvas);
    const mo = new MutationObserver(again); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { ro.disconnect(); mo.disconnect(); };
  }

  const point = (e) => { s.px = e.clientX; s.py = e.clientY; over = true; s.moved = s.t; wake(); };
  const move = (e) => { if (e.pointerType !== 'mouse') touched = performance.now(); point(e); };
  const out = () => { over = false; wake(); };
  const press = (e) => { if (scene.press && !(e.target.closest && e.target.closest(BUSY))) { scene.press(e.clientX, e.clientY, s); wake(); } };
  const mo = new MutationObserver(() => { colours(); if (scene.layout) scene.layout(s); wake(); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-font'] });
  const ro = new ResizeObserver(() => { fit(); wake(); }); ro.observe(canvas);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', move, { passive: true });
  window.addEventListener('click', press);
  window.addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  document.documentElement.addEventListener('mouseleave', out);
  // No mouse: tilt steers, otherwise a slow wander, and a finger wins over both.
  const stopAmbient = s.touch ? ambientDriver(canvas, (e) => { if (performance.now() - touched > 1600) point(e); }) : () => {};
  wake();
  return () => {
    cancelAnimationFrame(raf); raf = -1; mo.disconnect(); ro.disconnect(); stopAmbient();
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', move);
    window.removeEventListener('click', press); window.removeEventListener('scroll', wake);
    document.removeEventListener('visibilitychange', wake); document.documentElement.removeEventListener('mouseleave', out);
  };
}
