// ====================================================================
// Photo magazine — covers and inside pages drawn on a canvas, with pages
// that bend as they turn.
//   draw({ x, y, scale, top, turn, turned, fade, dim })
//     x, y     the spine's top end, in stage pixels
//     top      which photo is on top; `turn` (0 to 1) is how far it has turned
//     turned   pages already lying on the left (fractional while one moves)
// ====================================================================
import { clamp01, crop, ease, lerp, mod } from './hero-kit.js';

const PAPER = '#f7f1e6', INK = '#1d1a16', SLICES = 46;
const SHAPE = 0.75; // width over height
const TALL = 1040;  // texture height

export const pageWidth = (h) => h * SHAPE;

export function mountMagazine(canvas, photos, projects, redraw) {
  const g = canvas.getContext('2d');
  const W = Math.round(TALL * SHAPE), H = TALL, n = photos.length;
  const pages = photos.map(() => ({}));
  let live = true, dense = 1;

  const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const font = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'sans-serif';
  // Text squeezed or stretched to an exact width.
  const fit = (c, text, x, base, width, size) => {
    c.save(); c.font = `900 ${size}px ${font('--font-display')}`; c.textAlign = 'left';
    const m = c.measureText(text), k = width / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
    c.translate(x + m.actualBoundingBoxLeft * k, base); c.scale(k, 1); c.fillText(text, 0, 0); c.restore();
  };

  function front(k) {
    const ph = photos[k], [c, x] = sheet(), no = String(k + 1).padStart(2, '0');
    if (!ph.ready) { x.fillStyle = '#d9d1c2'; x.fillRect(0, 0, W, H); return c; }
    x.drawImage(crop(ph.ready, W, H, ph.x), 0, 0);
    const top = x.createLinearGradient(0, 0, 0, H * 0.3);
    top.addColorStop(0, 'rgba(0,0,0,.22)'); top.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = top; x.fillRect(0, 0, W, H);
    x.fillStyle = ph.ink || '#fff';
    fit(x, 'AAKAR', W * 0.045, H * 0.205, W * 0.91, H * 0.215);
    if (ph.cutReady) x.drawImage(crop(ph.cutReady, W, H, ph.x), 0, 0);
    const low = x.createLinearGradient(0, H * 0.58, 0, H);
    low.addColorStop(0, 'rgba(0,0,0,0)'); low.addColorStop(1, 'rgba(0,0,0,.74)');
    x.fillStyle = low; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    const body = font('--font-body'), left = W * 0.06;
    x.font = `800 ${H * 0.058}px ${body}`;
    ['Turning ambiguity', 'into outcomes'].forEach((t, r) => x.fillText(t, left, H * (0.845 + r * 0.06)));
    x.font = `600 ${H * 0.0235}px ${body}`;
    x.fillText(`Inside: ${projects} projects, from idea to launch`, left, H * 0.955);
    x.font = `700 ${H * 0.0225}px ${body}`;
    x.fillText(`Nº ${no}${ph.label ? `   ${ph.label}` : ''}`, left, H * 0.045);
    x.textAlign = 'right'; x.fillText('San Francisco', W - left, H * 0.045); x.textAlign = 'left';
    // A barcode, as every cover has one.
    const bw = W * 0.17, bh = H * 0.062, bx = W - left - bw, by = H * 0.9;
    x.fillStyle = '#fff'; x.fillRect(bx - 8, by - 8, bw + 16, bh + 16); x.fillStyle = '#111';
    for (let p = 0, s = 7; p < bw;) { s = (s * 73 + 41) % 101; const w = 2 + (s % 4) * 1.6; x.fillRect(bx + p, by, Math.min(w, bw - p), bh); p += w + 2 + (s % 3) * 1.7; }
    return c;
  }
  function back(k) {
    const ph = photos[k], [c, x] = sheet(), body = font('--font-body');
    x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
    x.fillStyle = ph.tint || '#d94a3d';
    x.font = `900 ${H * 0.46}px ${font('--font-display')}`; x.textAlign = 'right';
    const num = String(k + 1), m = x.measureText(num), squeeze = Math.min(1, (W * 0.6) / m.width);
    x.save(); x.translate(W * 0.92, H * 0.42); x.scale(squeeze, 1); x.fillText(num, 0, 0); x.restore();
    x.fillStyle = INK; x.textAlign = 'left';
    x.font = `800 ${H * 0.082}px ${body}`;
    let line = '', y = H * 0.6;
    for (const w of (ph.label || 'Aakar Kale').split(' ')) {
      if (line && x.measureText(`${line} ${w}`).width > W * 0.84) { x.fillText(line, W * 0.08, y); y += H * 0.088; line = w; } else line = line ? `${line} ${w}` : w;
    }
    x.fillText(line, W * 0.08, y);
    x.font = `500 ${H * 0.03}px ${body}`; x.fillStyle = 'rgba(29,26,22,.72)';
    ['Aakar Kale', 'Senior Product Manager'].forEach((t, r) => x.fillText(t, W * 0.08, y + H * (0.07 + r * 0.042)));
    x.fillRect(W * 0.08, H * 0.935, W * 0.84, 2);
    x.font = `600 ${H * 0.022}px ${body}`; x.fillText(`${k * 2 + 2}`, W * 0.08, H * 0.97);
    return c;
  }
  const print = (k) => { pages[k].front = front(k); pages[k].back = back(k); };
  const load = (src, done) => { const im = new Image(); im.onload = () => live && done(im); im.src = src; };
  photos = photos.map((ph) => ({ ...ph }));
  photos.forEach((ph, k) => {
    print(k);
    load(ph.src, (im) => { ph.ready = im; print(k); redraw(); });
    if (ph.cut) load(ph.cut, (im) => { ph.cutReady = im; if (ph.ready) { print(k); redraw(); } });
  });
  const again = () => { if (live) { photos.forEach((_, k) => print(k)); redraw(); } };
  if (document.fonts) document.fonts.ready.then(again);

  // One page, bent: each slice has its own angle, so the free edge lags.
  function page(k, t, x, y, h) {
    const w = h * SHAPE, D = h * 2.6, step = w / SLICES, cy = y + h / 2;
    const at = (u) => Math.PI * ease(clamp01(t * 1.5 - 0.5 * u));
    let px = 0, pz = 0; const parts = [];
    for (let s = 0; s < SLICES; s++) {
      const a = at((s + 0.5) / SLICES), nx = px + Math.cos(a) * step, nz = pz + Math.sin(a) * step;
      const k0 = D / (D - pz), k1 = D / (D - nz);
      parts.push({ s, a, x0: px * k0, x1: nx * k1, k: (k0 + k1) / 2, z: pz + nz });
      px = nx; pz = nz;
    }
    if (t > 0 && t < 1) parts.sort((p, q) => p.z - q.z);
    const sw = W / SLICES;
    for (const p of parts) {
      // Whole pixels, so neighbouring slices neither gap nor overlap.
      const facing = Math.cos(p.a) > 0, L = Math.round((x + Math.min(p.x0, p.x1)) * dense) / dense, wide = Math.round((x + Math.max(p.x0, p.x1)) * dense) / dense - L;
      if (wide <= 0) continue;
      const tex = facing ? pages[k].front : pages[k].back, sx = facing ? p.s * sw : W - (p.s + 1) * sw;
      g.drawImage(tex, sx, 0, sw, H, L, cy - (h / 2) * p.k, wide, h * p.k);
      const shade = Math.sin(p.a) * (facing ? 0.34 : 0.2);
      if (shade > 0.01) { g.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`; g.fillRect(L, cy - (h / 2) * p.k, wide, h * p.k); }
    }
  }
  const fold = (x, y, w, h, dir) => { // the soft shadow along the spine
    const s = g.createLinearGradient(x, 0, x + dir * w * 0.16, 0);
    s.addColorStop(0, 'rgba(0,0,0,.34)'); s.addColorStop(0.25, 'rgba(0,0,0,.1)'); s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s; g.fillRect(Math.min(x, x + dir * w * 0.16), y, w * 0.16, h);
  };

  return {
    again,
    draw({ x, y, h, top, turn, turned, W: cw, H: ch, dpr }) {
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
      dense = dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.imageSmoothingQuality = 'high';
      const w = h * SHAPE, whole = Math.floor(turned), moving = turned - whole, left = n - 1 - whole;
      const under = (ox, count) => { // the edges of the pages below
        for (let e = Math.min(count, 4); e > 0; e--) { g.fillStyle = e % 2 ? '#e9e1d2' : '#cfc6b5'; g.fillRect(ox + (ox < x - 1 ? -e * 1.6 : e * 1.6), y + e * 1.6, w, h); }
      };
      g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40 * dpr; g.shadowOffsetY = 22 * dpr; g.fillStyle = PAPER;
      g.fillRect(x, y, w, h);
      if (whole > 0 || moving > 0.72) { g.globalAlpha = whole > 0 ? 1 : (moving - 0.72) / 0.28; g.fillRect(x - w, y, w, h); }
      g.restore();
      under(x, left);
      if (turned > 0 && whole > 0) under(x - w, whole);
      if (whole > 0) { page(mod(top + whole - 1, n), 1, x, y, h); fold(x, y, w, h, -1); }
      const next = mod(top + whole + 1, n);
      const t = turned > 0 ? moving : turn;
      if (t > 0 && (whole < n - 1 || turned === 0)) {
        page(next, 0, x, y, h); fold(x, y, w, h, 1);
        g.fillStyle = `rgba(0,0,0,${(0.3 * Math.sin(Math.PI * Math.min(1, t * 1.15))).toFixed(3)})`; if (t < 0.87) g.fillRect(x, y, w, h);
        g.save();
        if (turned === 0) g.globalAlpha = 1 - clamp01((t - 0.46) / 0.3);
        page(mod(top + whole, n), t, x, y, h); g.restore();
      } else { page(mod(top + whole, n), 0, x, y, h); fold(x, y, w, h, 1); }
    },
    destroy() { live = false; },
  };
}
