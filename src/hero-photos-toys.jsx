// ====================================================================
// Photo hero, options 20, 21 and 31: things that run. Each one works with a
// swipe and a tap; hover is a bonus.
//   drone     a drone with the photo on cables; scroll brings in the fleet
//   desktop   a retro desktop; drag leaves trails, scroll wins at solitaire
//   paint     a paint program; brush the next photo in, scroll writes "hello"
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, crop, dpr, ease, lerp, mod, nearestTurn, pic, rnd, spots, two } from './hero-kit.js';
import { box, local, swiped, useCopyFade, useDrag, useImages, useLoop, useScroll } from './hero-hooks.js';

const view = () => window.innerHeight;
// Sizes a canvas to the box, at the screen's resolution. True if it changed.
function fit(c, W, H, r) {
  const w = Math.round(W * r), h = Math.round(H * r);
  if (c.width === w && c.height === h) return false;
  c.width = w; c.height = h; return true;
}

// ─── 20 · Drone ─────────────────────────────────────────────────────
const DroneArt = () => (
  <svg className="hp-drone-art" viewBox="0 0 220 70" aria-hidden="true">
    <g className="hp-drone-blades"><ellipse cx="34" cy="14" rx="33" ry="4.5" /><ellipse cx="186" cy="14" rx="33" ry="4.5" /></g>
    <path className="d1" d="M30 16h8v12h-8zM182 16h8v12h-8zM34 25l48 8h56l48-8v8l-44 14H78L34 33z" />
    <path className="d2" d="M84 24q26-12 52 0l10 14-10 14H84L74 38z" />
    <circle className="d3" cx="110" cy="52" r="9" /><circle className="d4" cx="110" cy="52" r="4" />
    <circle className="led" cx="88" cy="38" r="2.6" /><circle className="led" cx="132" cy="38" r="2.6" />
  </svg>
);
const Load = ({ photo, label }) => (
  <><svg className="hp-drone-rope" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0 12 100M50 0l38 100" /></svg>
    <div className="hp-drone-pic"><img {...pic(photo)} alt={label} draggable="false" /><span>{photo.label}</span></div></>
);
export function Drone({ photos, i, go, scroll, frame }) {
  const n = photos.length, main = useRef(null), fleet = useRef([]), fade = useCopyFade(frame);
  const [shown, setShown] = useState(i);
  const st = useRef({ p: 0, t: 1, arriving: true, dir: 1, want: i, swing: 0.28, w: 0, x: 0, y: 0, vx: 0, hx: 0, hy: 0, lx: 0, ly: 0, from: i, lag: 0, last: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    // Flying off with one picture, coming back with the next.
    if (st.t < 1) {
      st.t = Math.min(1, st.t + dt / (st.arriving ? 0.85 : 0.5));
      if (st.t === 1 && !st.arriving) { st.arriving = true; st.t = 0; st.carry = st.want; setShown(st.want); }
    }
    const q = st.arriving ? (1 - st.t) ** 3 : st.t ** 2.4, sign = st.arriving ? -st.dir : st.dir, up = fy + fh + 90;
    st.lx = chase(st.lx, st.hx, st.held ? 18 : 5, dt); st.ly = chase(st.ly, st.hy, st.held ? 18 : 5, dt);
    const s = ease(clamp01((st.p - 0.02) / 0.34)), m = n, line = spots(m, W, narrow);
    const size = Math.min((line[0].wide * 0.86) / fw, (view() * (narrow ? 0.34 : 0.5)) / fh, 0.72), mine = narrow ? 0 : m >> 1;
    const place = (slot, at) => {
      const mid = Math.min(H - (fh * size * line[0].rows) / 2 - 24, st.p * H + view() * 0.5);
      const bend = slot.rows > 1 ? 0 : Math.abs(at - (m - 1) / 2) * fh * size * 0.1;
      return [slot.x - fx - fw / 2, mid + (slot.row - (slot.rows - 1) / 2) * fh * size * 1.06 + bend - fy - fh / 2];
    };
    const [gx, gy] = place(line[mine], mine);
    const x = lerp(st.lx, gx, s) + q * sign * fw * 0.9, y = lerp(st.ly, gy, s) - q * up;
    const vx = Math.max(-2600, Math.min(2600, (x - st.x) / dt)), ax = Math.max(-5200, Math.min(5200, (vx - st.vx) / dt));
    const jump = st.carry !== undefined; if (jump) { st.carry = undefined; st.w = 0; st.swing = -sign * 0.3; }
    st.x = x; st.y = y; st.vx = jump ? 0 : vx;
    st.w += (-26 * Math.sin(st.swing) - (jump ? 0 : ax * 0.0026) * Math.cos(st.swing) - st.w * 1.9) * dt; st.swing += st.w * dt;
    st.swing = Math.max(-0.7, Math.min(0.7, st.swing));
    const sx = (st.p - st.last) / dt; st.last = st.p; st.lag = chase(st.lag, Math.max(-1, Math.min(1, sx)), 6, dt);
    main.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${lerp(1, size, s).toFixed(4)}) rotate(${Math.max(-16, Math.min(16, st.vx * 0.012)).toFixed(2)}deg)`;
    main.current.style.setProperty('--swing', `${(st.swing * 57.3).toFixed(2)}deg`);
    fleet.current.forEach((el, k) => {
      if (!el) return;
      const t = clamp01(s * 1.5 - 0.12 * k); el.style.visibility = t ? 'visible' : 'hidden';
      if (!t) return;
      const at = k < mine ? k : k + 1, [ex, ey] = place(line[at], at), e = ease(t), out = at < m / 2 ? -1 : 1;
      el.style.transform = `translate(${(ex + (1 - e) * out * W * 0.5).toFixed(1)}px, ${(ey - (1 - e) * view() * 0.8).toFixed(1)}px) scale(${size.toFixed(4)}) rotate(${((1 - e) * -out * 14).toFixed(1)}deg)`;
      el.style.setProperty('--swing', `${(Math.sin(t * 9 + k) * (1 - t) * 24 + st.lag * 9).toFixed(2)}deg`);
    });
    fade(s * 1.6);
    return st.t < 1 || Math.abs(st.swing) + Math.abs(st.w) > 0.004 || Math.abs(st.lx - st.hx) + Math.abs(st.ly - st.hy) > 0.2 || Math.abs(st.lag) > 0.01;
  });
  useEffect(() => {
    if (st.want === i) return;
    const d = nearestTurn(st.want, i, n) - st.want;
    if (st.t === 1 || st.arriving) { st.dir = d < 0 ? -1 : 1; st.arriving = false; st.t = st.t < 1 ? 0.15 : 0; }
    st.want = i; wake();
  }, [i, n]);
  useEffect(() => { wake(); }, []);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.held = true; },
    drag({ dx, dy }) { st.hx = dx * 0.8; st.hy = Math.max(-60, Math.min(60, dy * 0.6)); wake(); },
    end(d) { st.held = false; st.hx = st.hy = 0; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover(e) { const [x, y] = local(e, frame); st.hx = (x / frame.current.offsetWidth - 0.5) * 70; st.hy = (y / frame.current.offsetHeight - 0.5) * 34; wake(); },
    leave() { st.hx = st.hy = 0; wake(); },
  });
  const others = Array.from({ length: n - 1 }, (_, k) => photos[(i + 1 + k) % n]);
  return (
    <div className="hp-hangar hp-grab" {...drag}>
      {others.map((ph, k) => <div key={k} className="hp-drone" ref={(el) => { fleet.current[k] = el; }} aria-hidden="true"><div className="hp-drone-bob" style={{ animationDelay: `${-k * 0.7}s` }}><DroneArt /><div className="hp-drone-load"><Load photo={ph} label="" /></div></div></div>)}
      <div className="hp-drone is-main" ref={main}><div className="hp-drone-bob"><DroneArt /><div className="hp-drone-load"><Load photo={photos[shown] || photos[i]} label={alt(photos, Math.min(shown, n - 1))} /></div></div></div>
    </div>
  );
}

// ─── 21 · Desktop ───────────────────────────────────────────────────
const file = (ph, k) => `${(ph.label || `photo ${two(k)}`).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
// A window drawn on a canvas, for the trails.
function snapshot(image, ph, k, w, h) {
  const r = dpr(1.5), c = document.createElement('canvas'); c.width = Math.round(w * r); c.height = Math.round(h * r);
  const g = c.getContext('2d'); g.scale(r, r);
  const u = Math.max(0.5, Math.min(1, w / 300)), bar = 26 * u, edge = 4 * u;
  g.fillStyle = '#c6c3bd'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, 1.5); g.fillRect(0, 0, 1.5, h);
  g.fillStyle = '#3c3a37'; g.fillRect(0, h - 1.5, w, 1.5); g.fillRect(w - 1.5, 0, 1.5, h);
  const t = g.createLinearGradient(0, 0, w, 0); t.addColorStop(0, '#15256e'); t.addColorStop(1, '#3f7fd0');
  g.fillStyle = t; g.fillRect(edge, edge, w - edge * 2, bar);
  g.fillStyle = '#fff'; g.font = `700 ${13 * u}px Tahoma, Verdana, sans-serif`; g.textBaseline = 'middle'; g.fillText(file(ph, k), edge + 7 * u, edge + bar / 2, w * 0.66);
  for (let b = 0; b < 3; b++) { g.fillStyle = '#c6c3bd'; g.fillRect(w - edge - (b + 1) * 21 * u, edge + 4 * u, 18 * u, 18 * u); }
  const top = edge + bar + edge;
  if (image) g.drawImage(crop(image, (w - edge * 2) * r, (h - top - edge) * r, ph.x), edge, top, w - edge * 2, h - top - edge);
  return c;
}
export function Desktop({ photos, i, go, scroll, frame }) {
  const n = photos.length, canvas = useRef(null), wins = useRef([]), prompt = useRef(null), fade = useCopyFade(frame);
  const [order, setOrder] = useState(() => photos.map((_, k) => mod(i + k, n)));
  const st = useRef({ p: 0, ox: 0, oy: 0, tx: 0, ty: 0, held: false, sprites: {}, paths: null, drawn: 0, lit: 0 }).current;
  const images = useImages(photos, 'src', () => { st.sprites = {}; st.drawn = -1; wake(); });
  // The chosen window comes to the front; the rest keep their order behind it.
  useEffect(() => { setOrder((o) => (o[0] === i ? o : [...o.slice(o.indexOf(i)), ...o.slice(0, o.indexOf(i))])); }, [i]);
  useEffect(() => { wake(); }, [order]);
  const gap = () => (frame.current.parentElement.clientWidth < 1000 ? 12 : 20);
  const size = () => { const { fw, fh } = box(frame), g = gap(); return [fw - g * 2, fh - g * 2]; };
  const sprite = (k, w, h) => { const key = `${k} ${Math.round(w)}`; return st.sprites[key] = st.sprites[key] || snapshot(images.current[k], photos[k], k, w, h); };
  // The end of a solitaire game: each window hops away and leaves copies.
  const plan = (W, H, fx, fy) => {
    const narrow = W < 1000, [w0, h0] = size(), w = narrow ? 118 : 190, h = (w * h0) / w0, all = [];
    order.forEach((k, q) => {
      let x = fx, y = fy + gap() * 2, vy = -2 - rnd(q, 1) * 5, grow = 0;
      // Across the page: from the right on a wide screen, from alternate sides on a phone.
      const left = narrow ? q % 2 === 0 : q !== 2, vx = (left ? -1 : 1) * (narrow ? 2.6 + rnd(q, 4) * 2.6 : 6 + rnd(q, 4) * 9);
      x += left ? w0 - w : 0;
      for (let t = 0; t < 130; t++) {
        grow = Math.min(1, grow + 0.09); const e = ease(grow);
        all.push({ k, q, x, y, w: lerp(w0, w, e), h: lerp(h0, h, e) });
        x += vx; vy += narrow ? 1.1 : 1.3; y += vy;
        if (y + h > H - 6) { y = H - 6 - h; vy *= -0.8; }
        if (x > W || x + w < 0) break;
      }
    });
    return all;
  };
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, W, H } = box(frame), g = gap(), r = dpr(1.5), c = canvas.current, x = c.getContext('2d');
    if (c.width !== Math.round(W * r) || c.height !== Math.round(H * r)) { c.width = Math.round(W * r); c.height = Math.round(H * r); st.drawn = -1; st.sprites = {}; }
    const s = clamp01((st.p - 0.03) / 0.5), key = `${W} ${H} ${fx} ${fy} ${order}`;
    if (s && st.key !== key) { st.key = key; st.paths = plan(W, H, fx, fy); st.drawn = -1; }
    const goal = s ? Math.max(1, Math.round(s * st.paths.length)) : 0;
    if (goal || st.drawn) {
      c.style.opacity = 1; st.lit = 0;
      if (goal < st.drawn || st.drawn < 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); st.drawn = 0; }
      x.setTransform(r, 0, 0, r, 0, 0);
      for (let t = st.drawn; t < goal; t++) { const a = st.paths[t]; x.drawImage(sprite(a.k, a.w > 260 ? 300 : 190, (a.w > 260 ? 300 : 190) * (a.h / a.w)), a.x, a.y, a.w, a.h); }
      st.drawn = goal;
    }
    fade(s * 5);
    const gone = goal ? st.paths[goal - 1].q + 1 : 0;
    const rate = st.held ? 40 : 14; st.ox = chase(st.ox, st.tx, rate, dt); st.oy = chase(st.oy, st.ty, rate, dt);
    order.forEach((k, at) => {
      const el = wins.current[k], deep = at - gone; if (!el) return;
      el.style.zIndex = n - at; el.style.visibility = deep < 0 || deep > 2 ? 'hidden' : 'visible';
      const d = Math.min(2, Math.max(0, deep)), mine = at === 0;
      el.style.transform = `translate(${(d * g + (mine ? st.ox : 0)).toFixed(1)}px, ${((2 - d) * g + (mine ? st.oy : 0)).toFixed(1)}px)`;
      el.toggleAttribute('data-front', deep === 0);
    });
    prompt.current.style.visibility = goal ? 'hidden' : '';
    if (st.held) { // stamp a copy every few pixels, as a hung window does
      const [w, h] = size(), sx = fx + st.ox, sy = fy + 2 * g + st.oy;
      if (st.mark === undefined || Math.hypot(sx - st.mark[0], sy - st.mark[1]) > 9) {
        if (!st.lit) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); }
        st.lit = 1; c.style.opacity = 1; x.setTransform(r, 0, 0, r, 0, 0);
        x.drawImage(sprite(order[0], w, h), sx, sy, w, h); st.mark = [sx, sy];
      }
    } else if (st.lit && !goal) {
      st.lit = Math.max(0, st.lit - dt * 2.2); c.style.opacity = st.lit;
      if (!st.lit) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); }
    }
    return st.lit > 0 || st.held || Math.abs(st.ox - st.tx) + Math.abs(st.oy - st.ty) > 0.2;
  });
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    drag({ dx, dy }) { st.held = true; st.tx = dx; st.ty = dy; wake(); },
    end(d) { st.held = false; st.mark = undefined; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth * 1.4); st.tx = st.ty = 0; if (step) { st.ox = st.oy = 0; go(i + step); } wake(); },
    tap() { go(i + 1); },
  });
  return (
    <div className="hp-stage-box">
      <canvas ref={canvas} className="hp-stage-canvas" aria-hidden="true" />
      <div className="hp-desk">
        {photos.map((ph, k) => (
          <div key={k} className="hp-win hp-grab" ref={(el) => { wins.current[k] = el; }} {...drag}>
            <div className="hp-win-in">
              <div className="hp-win-bar"><span>{file(ph, k)}</span><i>_</i><i>□</i><i>×</i></div>
              <img {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" />
            </div>
          </div>
        ))}
        <div className="hp-win-prompt" ref={prompt}>
          <div className="hp-win-bar"><span>ambiguity.exe</span><i>×</i></div>
          <p>Ambiguity is not responding.</p>
          <button type="button" onClick={() => go(i + 1)}>End task</button>
        </div>
      </div>
    </div>
  );
}

// ─── 31 · Paint ─────────────────────────────────────────────────────
const SWATCH = ['#111', '#7d7b77', '#8d1c1c', '#d9402b', '#f0a33a', '#ffd84d', '#2f8f5b', '#3fb8c9', '#2f55c8', '#8a4fc9', '#ec7fb0', '#fff'];
const WET = ['#d9402b', '#2f55c8', '#ffd84d', '#2f8f5b', '#8a4fc9', '#3fb8c9', '#ec7fb0'];
// "hello" in one stroke, on a 1000 × 400 sheet.
const HELLO = 'M20 330C90 312 190 190 190 96C190 40 148 36 138 98C124 176 120 262 116 344C122 250 160 168 206 168C252 168 244 240 238 296C234 342 260 352 292 334C356 298 434 246 424 196C414 152 342 156 324 228C306 306 350 358 408 342C466 324 532 190 530 96C528 38 482 40 472 102C460 184 454 290 480 330C498 356 526 346 548 322C602 260 636 172 634 96C632 38 586 40 576 102C564 184 560 290 586 330C604 356 632 346 658 312C686 226 724 164 778 164C846 164 862 236 846 284C830 336 790 352 750 345C700 334 686 272 706 226C726 180 776 160 818 188C858 212 912 208 972 160';
export function Paint({ photos, i, go, scroll, frame }) {
  const n = photos.length, sheet = useRef(null), stage = useRef(null), win = useRef(null), brush = useRef(null), path = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, now: i, next: null, held: false, auto: 0, at: null, dry: 0, crops: {}, stamps: {}, drawn: 0, dabs: [], lit: 0 }).current;
  const images = useImages(photos, 'src', () => { st.crops = {}; st.stamps = {}; st.drawn = -1; wake(); });
  const shot = (k, w, h) => { const im = images.current[k]; if (!im) return null; const key = `${k} ${w} ${h}`; return st.crops[key] = st.crops[key] || crop(im, w, h, photos[k].x); };
  // A round dab of a photo, for writing with.
  const dab = (k, d) => {
    const key = `${k} ${d}`, im = images.current[k]; if (!im) return null; if (st.stamps[key]) return st.stamps[key];
    const c = document.createElement('canvas'); c.width = c.height = d + 4; const g = c.getContext('2d'), [fx, fy] = photos[k].face || [0.5, 0.3];
    const iw = im.naturalWidth, ih = im.naturalHeight, side = iw * 0.62;
    g.beginPath(); g.arc(d / 2 + 2, d / 2 + 2, d / 2, 0, 7); g.save(); g.clip();
    g.drawImage(im, Math.max(0, Math.min(iw - side, iw * fx - side / 2)), Math.max(0, Math.min(ih - side, ih * fy - side * 0.45)), side, side, 2, 2, d, d); g.restore();
    g.lineWidth = Math.max(1, d * 0.02); g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
    return st.stamps[key] = c;
  };
  const layer = (name, w, h) => { const c = st[name] = st[name] || document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  // One brush stroke on a mask: a few dozen bristles, so the edge looks dry.
  const stroke = (c, a, b, wide) => {
    const g = c.getContext('2d'), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    g.lineCap = 'round'; g.strokeStyle = '#000';
    for (let k = 0; k < 26; k++) { const o = (k / 25 - 0.5) * wide, lag = rnd(k, 3) * wide * 0.16; g.lineWidth = wide * (0.03 + rnd(k, 1) * 0.05); g.beginPath(); g.moveTo(a[0] + nx * o - (dx / d) * lag, a[1] + ny * o - (dy / d) * lag); g.lineTo(b[0] + nx * o - (dx / d) * lag, b[1] + ny * o - (dy / d) * lag); g.stroke(); }
  };
  const zig = (t, w, h) => { const rows = 4, k = Math.min(rows - 1, Math.floor(t * rows)), q = t * rows - k, y0 = (k + 0.25) / rows, e = ease(q); return [lerp(-0.12, 1.12, k % 2 ? 1 - e : e) * w, (y0 + (q * 0.5) / rows) * h]; };
  const wake = useLoop(frame, (dt) => {
    const c = sheet.current, r = dpr(1.5), cw = c.clientWidth, chh = c.clientHeight; if (!cw) return false;
    const w = Math.round(cw * r), h = Math.round(chh * r), g = c.getContext('2d'), wide = h * 0.34;
    if (fit(c, cw, chh, r)) { st.crops = {}; st.auto = 0; }
    const mask = layer('mask', w, h), wet = layer('wet', w, h), mix = layer('mix', w, h), clear = () => [mask, wet].forEach((m) => m.getContext('2d').clearRect(0, 0, w, h));
    let busy = false;
    if (st.next !== null) {
      busy = true;
      if (st.fresh) { clear(); st.fresh = false; st.auto = 0; st.done = false; }
      if (st.held && st.at) { const [a, b] = st.at; stroke(wet, a, b, wide * 1.16); stroke(mask, a, b, wide); st.at = [b, b]; } else if (!st.held && st.next === i) { // finish the job by itself
        const before = st.auto; st.auto = Math.min(1.08, st.auto + dt / 1.05);
        for (let t = before; t < st.auto; t += 0.012) { stroke(wet, zig(Math.min(1, t), w, h), zig(Math.min(1, t + 0.014), w, h), wide * 1.16); if (t > 0.05) stroke(mask, zig(Math.min(1, t - 0.05), w, h), zig(Math.min(1, t - 0.036), w, h), wide); }
        const [x, y] = zig(Math.min(1, st.auto), w, h); st.tip = [x / r, y / r];
        if (st.auto >= 1.08) { st.now = st.next; st.next = null; clear(); }
      } else if (!st.held) { const m = mask.getContext('2d'), e = wet.getContext('2d'); [m, e].forEach((q) => { q.globalCompositeOperation = 'destination-out'; q.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 9)})`; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; }); st.dry += dt; if (st.dry > 0.6) { st.next = null; clear(); } }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const a = shot(st.now, w, h); if (a) g.drawImage(a, 0, 0);
    if (st.next !== null) {
      const m = mix.getContext('2d'), b = shot(mod(st.next, n), w, h);
      const through = (paint, by) => { m.globalCompositeOperation = 'copy'; m.drawImage(by, 0, 0); m.globalCompositeOperation = 'source-in'; paint(); g.drawImage(mix, 0, 0); };
      through(() => { m.fillStyle = WET[mod(st.next, WET.length)]; m.fillRect(0, 0, w, h); }, wet); if (b) through(() => m.drawImage(b, 0, 0), mask);
    }
    const show = st.next !== null || st.hover; brush.current.style.opacity = show && st.tip ? 1 : 0;
    if (st.tip) brush.current.style.transform = `translate(${st.tip[0].toFixed(1)}px, ${st.tip[1].toFixed(1)}px)`;
    // Scroll: hello, written with a photo for a brush, one photo per letter.
    const { fx, fy, W, H } = box(frame), narrow = W < 1000, s = clamp01((st.p - 0.06) / 0.76), sc = stage.current, q = sc.getContext('2d'), rr = dpr(1.5);
    if (fit(sc, W, H, rr)) { st.drawn = -1; }
    const off = ease(clamp01((st.p - 0.02) / 0.2)); win.current.style.transform = off ? `translateY(${(off * (H - fy + 40)).toFixed(1)}px) rotate(${(off * 6).toFixed(2)}deg)` : '';
    const key = `${W} ${H}`;
    if (st.key !== key) {
      st.key = key; st.drawn = -1; const len = path.current.getTotalLength(), k = narrow ? (W * 0.86) / 952 : Math.min((W * 0.8) / 952, (H * 0.62) / 320), tall = narrow ? Math.min(1.7, (H * 0.5) / (320 * k)) : 1;
      st.dots = Array.from({ length: 420 }, (_, t) => { const o = path.current.getPointAtLength((t / 419) * len); return [W / 2 + (o.x - 496) * k, H * 0.53 + (o.y - 194) * k * tall]; }); st.fat = Math.round(narrow ? W * 0.078 : 62 * k);
      // Which letter each dab belongs to, by how far along the line it is.
      st.names = st.dots.map((_, t) => { const f = t / 419; return f < 0.3 ? 0 : f < 0.455 ? 1 : f < 0.645 ? 2 : f < 0.8 ? 3 : 4; });
    }
    const goal = s && images.current.some(Boolean) ? Math.max(1, Math.round(s * st.dots.length)) : 0;
    if (goal !== st.drawn) {
      if (goal < st.drawn || st.drawn < 0) { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, sc.width, sc.height); st.drawn = 0; }
      q.setTransform(rr, 0, 0, rr, 0, 0);
      for (let t = st.drawn; t < goal; t++) { const [x, y] = st.dots[t], letter = st.names[t], d = dab(mod(i + letter, n), Math.round(st.fat * rr)); if (d) q.drawImage(d, x - st.fat / 2, y - st.fat / 2, st.fat, st.fat); }
      st.drawn = goal;
    }
    fade(off * 1.7);
    return busy;
  });
  useEffect(() => { if (i === st.now && st.next === null) return; if (st.next !== i) { st.next = i; st.fresh = true; } st.dry = 0; st.auto = 0; st.drawn = -1; wake(); }, [i]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const spot = (e) => { const r = sheet.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const px = (q) => q.map((v) => v * dpr(1.5));
  const drag = useDrag({
    start(e) { st.tip = spot(e); },
    drag({ dx, e }) {
      const q = spot(e);
      if (!st.held) { if (Math.abs(dx) < 8) return; st.held = true; st.next = mod(i - Math.sign(dx), n); st.fresh = true; st.at = [px(st.tip), px(st.tip)]; }
      st.at = [st.at ? st.at[0] : px(q), px(q)]; st.tip = q; wake();
    },
    end(d) { st.held = false; st.at = null; st.dry = 0; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover(e) { st.hover = true; st.tip = spot(e); wake(); }, leave() { st.hover = false; wake(); },
  });
  return (
    <div className="hp-stage-box">
      <svg className="hp-hello" viewBox="0 0 1000 400" aria-hidden="true"><path ref={path} d={HELLO} /></svg>
      <canvas ref={stage} className="hp-stage-canvas" aria-hidden="true" />
      <div className="hp-paint" ref={win}>
        <div className="hp-win-bar"><span>aakar.bmp - Paint</span><i>_</i><i>□</i><i>×</i></div>
        <div className="hp-paint-tools" aria-hidden="true">{['M3 21l4-1L19 8l-3-3L4 17z', 'M4 4h16v16H4z', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M14 3l7 7-6 2-5 5c-2 2-5 4-7 4 0-2 2-5 4-7l5-5z', 'M4 20 20 4', 'M5 12l7-8 7 8-7 8z'].map((d, k) => <i key={d} data-on={k === 3 || undefined}><svg viewBox="0 0 24 24"><path d={d} /></svg></i>)}</div>
        <div className="hp-paint-sheet hp-grab" {...drag}>
          <canvas ref={sheet} role="img" aria-label={alt(photos, i)} />
          <svg className="hp-paint-brush" ref={brush} viewBox="0 0 60 60" aria-hidden="true"><path d="M58 2c-4-3-9-1-13 4L22 32l7 7L55 15c5-4 6-9 3-13z" fill="#d79a4e" /><path d="M22 32l7 7-4 4-8-8z" fill="#c9ccd2" /><path d="M17 35l8 8C21 52 12 58 1 59c6-5 4-9 6-15 2-5 6-8 10-9z" fill={WET[i % WET.length]} /></svg>
        </div>
        <div className="hp-paint-colours" aria-hidden="true"><b style={{ background: WET[i % WET.length] }} />{SWATCH.map((c) => <i key={c} style={{ background: c }} />)}</div>
      </div>
    </div>
  );
}
