// ====================================================================
// Photo hero, options 18 to 22: things that run. Same props as the rest
// (hero-photos.jsx). Each one works with a swipe and a tap; hover is a bonus.
//   tv       an old set; swipe tunes through static, scroll builds a TV wall
//   record   an album in a crate; flick through sleeves, scroll rolls the discs
//   drone    a drone with the photo on cables; scroll brings in the fleet
//   desktop  a retro desktop; drag leaves trails, scroll wins at solitaire
//   globe    a snow globe; shake it, scroll lets the snow out
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, crop, ease, lerp, mod, nearestTurn, pic } from './hero-kit.js';
import { box, local, swiped, useCopyFade, useDrag, useLoop, useScroll } from './hero-hooks.js';

const view = () => window.innerHeight;
const two = (k) => String(k + 1).padStart(2, '0');
const dpr = (most) => Math.min(most, window.devicePixelRatio || 1);
// The same "random" number every time for the same pair.
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.545; return v - Math.floor(v); };
// Centres for m things in the hero: one row, or two on a phone.
const spots = (m, W, narrow) => Array.from({ length: m }, (_, k) => {
  const first = narrow && m > 3 ? m >> 1 : m, row = k < first ? 0 : 1, cols = row ? m - first : first;
  return { x: (((row ? k - first : k) + 0.5) / cols) * W, row, rows: first < m ? 2 : 1, wide: W / Math.max(first, m - first) };
});
// Loads the pictures once and calls back as each one arrives.
function useImages(photos, field, done) {
  const images = useRef([]);
  useEffect(() => {
    let live = true;
    images.current = [];
    photos.forEach((ph, k) => { if (!ph[field]) return; const im = new Image(); im.onload = () => { if (live) { images.current[k] = im; done(k); } }; im.src = ph[field]; });
    return () => { live = false; };
  }, [photos]);
  return images;
}

// ─── 18 · TV ────────────────────────────────────────────────────────
const SETS = 10;
function makeNoise() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d'), d = g.createImageData(160, 160);
  for (let k = 0; k < d.data.length; k += 4) { const v = Math.random() * 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
}
function TvSet({ hold, channel, name, main, ...rest }) {
  return (
    <div className={`hp-tv${main ? ' hp-grab' : ''}`} ref={hold} {...rest}>
      <svg className="hp-tv-ears" viewBox="0 0 200 50" aria-hidden="true"><path d="M96 50 38 4M104 50l54-42" /><circle cx="38" cy="4" r="4" /><circle cx="158" cy="8" r="4" /></svg>
      <div className="hp-tv-body">
        <div className="hp-tv-tube"><canvas aria-hidden="true" /><span>{channel}<br />{name}</span></div>
        <div className="hp-tv-panel"><b>Aakar</b><i className="hp-tv-grille" /><i className="hp-tv-knob" /><i className="hp-tv-knob is-small" /></div>
      </div>
    </div>
  );
}
export function Tv({ photos, i, go, scroll, frame }) {
  const n = photos.length, sets = useRef([]), noise = useRef(null), crops = useRef({}), fade = useCopyFade(frame);
  const [shown, setShown] = useState(i);
  const st = useRef({ pos: i, v: 0, to: i, p: 0, from: null, hot: 1, mag: 0, want: 0, my: 0, shown: i }).current;
  const images = useImages(photos, 'src', () => { st.dirty = true; wake(); });
  const paint = (q, pos, hot, off, mag, t, sharp) => {
    const tube = sets.current[q].querySelector('canvas'), cw = Math.round(tube.offsetWidth * sharp), ch = Math.round(tube.offsetHeight * sharp);
    if (!cw) return;
    const near = Math.round(pos), f = pos - near, amt = Math.min(1, clamp01(Math.abs(f) * 2.4) + hot), k = mod(near, n);
    const same = `${k} ${cw} ${ch} ${!!images.current[k]} ${amt < 0.01 && Math.abs(mag) < 0.01}`;
    tube.style.transform = off ? `scale(${Math.max(0.01, 1 - ease(clamp01(off * 2 - 1))).toFixed(3)}, ${Math.max(0.008, 1 - ease(clamp01(off * 2))).toFixed(4)})` : '';
    tube.style.filter = off ? `brightness(${(1 + off * 5).toFixed(2)})` : '';
    if (tube.dataset.as === same && same.endsWith('true')) return;
    tube.dataset.as = same;
    if (tube.width !== cw || tube.height !== ch) { tube.width = cw; tube.height = ch; }
    const g = tube.getContext('2d'), image = images.current[k];
    g.globalAlpha = 1; g.fillStyle = '#101114'; g.fillRect(0, 0, cw, ch);
    if (image) {
      const key = `${photos[k].src} ${cw} ${ch}`, still = crops.current[key] = crops.current[key] || crop(image, cw, ch, photos[k].x);
      if (amt < 0.01 && Math.abs(mag) < 0.01) { g.drawImage(still, 0, 0); return; }
      const rh = Math.max(2, Math.round(ch / 110));
      for (let y = 0; y < ch; y += rh) {
        const sy = mod(Math.round(y + f * ch * 1.3), ch), d = (y / ch - st.my) / 0.13;
        const dx = (Math.random() - 0.5) * cw * 0.4 * amt * amt + Math.sin(y * 0.03 / sharp + t * 0.011) * cw * 0.06 * amt + mag * Math.exp(-d * d) * cw * 0.1;
        g.drawImage(still, 0, sy, cw, Math.min(rh, ch - sy), dx, y, cw, rh);
      }
    }
    noise.current = noise.current || makeNoise();
    g.globalAlpha = Math.min(0.9, amt);
    const size = 320 * sharp, ox = Math.random() * size, oy = Math.random() * size;
    for (let y = -oy; y < ch; y += size) for (let x = -ox; x < cw; x += size) g.drawImage(noise.current, x, y, size, size);
    g.globalAlpha = 1;
  };
  const wake = useLoop(frame, (dt, now) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    if (st.from === null) { st.v += ((st.to - st.pos) * 60 - st.v * 14) * dt; st.pos += st.v * dt; }
    st.hot = chase(st.hot, 0, 4.5, dt); if (st.hot < 0.01) st.hot = 0;
    st.mag = chase(st.mag, st.want, 9, dt);
    const still = st.from === null && Math.abs(st.to - st.pos) < 0.003 && Math.abs(st.v) < 0.02;
    if (still) { st.pos = st.to; st.v = 0; }
    const near = Math.round(st.pos); if (near !== st.shown) { st.shown = near; setShown(near); }
    const s = clamp01((st.p - 0.02) / 0.4), surf = clamp01((st.p - 0.42) / 0.34), end = clamp01((st.p - 0.8) / 0.18);
    const cols = narrow ? 2 : 5, cw = Math.min((W * 0.94) / cols, 300), size = (cw * 0.95) / fw, chh = cw * (fh / fw);
    const rows = Math.max(1, Math.min(SETS / cols | 0, Math.floor((H * 0.92) / chh), narrow ? 4 : 2)), mine = narrow ? 1 : cols - 1;
    let busy = !still || st.hot > 0 || Math.abs(st.mag - st.want) > 0.01 || Math.abs(st.mag) > 0.01;
    sets.current.forEach((el, q) => {
      if (!el) return;
      const at = q === 0 ? mine : q <= mine ? q - 1 : q, on = q === 0 || (s > 0 && at < cols * rows);
      el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) return;
      const col = at % cols, row = (at / cols) | 0;
      const x = W / 2 + (col - (cols - 1) / 2) * cw - fx - fw / 2, y = H / 2 + (row - (rows - 1) / 2) * chh - fy - fh / 2 + (narrow ? 12 : 26);
      const mineIn = ease(clamp01(s * 1.25)), drop = q ? clamp01(s * 1.9 - 0.5 - rnd(q) * 0.38) : 1, fall = q ? (1 - drop * drop * (3 - 2 * drop)) * -H * 1.05 : 0;
      el.style.transform = q ? `translate(${x.toFixed(1)}px, ${(y + fall).toFixed(1)}px) scale(${size.toFixed(4)})` : `translate(${(x * mineIn).toFixed(1)}px, ${(y * mineIn).toFixed(1)}px) scale(${lerp(1, size, mineIn).toFixed(4)})`;
      // In the wall each set flicks through the pictures at its own moment.
      const turn = surf * 2.6 - rnd(q, 3) * 0.6, hops = Math.max(0, Math.min(2, Math.floor(turn) + ease(clamp01(((turn % 1) - 0.62) / 0.38))));
      const shift = n < 2 ? 0 : col - (mine % cols) + (row - ((mine / cols) | 0)) * (n === 2 ? 1 : 2);
      const off = clamp01(end * 2.4 - rnd(q, 5) * 1.3);
      if (q === 0) paint(0, st.pos + hops, st.hot, off, st.mag, now, dpr(2));
      else paint(q, near + shift + hops, drop < 1 ? 0.5 * (1 - drop) : 0, off, 0, now, Math.max(0.6, size * dpr(2)));
      el.style.setProperty('--dial', `${((q ? near + shift : st.pos) + hops) * 46}deg`);
      el.style.setProperty('--osd', off || s > 0.1 ? 0 : 1);
    });
    fade(s * 1.8);
    return busy;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; },
    drag({ dx }) { st.pos = st.from - Math.max(-1, Math.min(1, dx / (frame.current.offsetWidth * 0.7))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { st.hot = 0.5; go(i + 1); wake(); },
    hover(e) { const [x, y] = local(e, frame); st.my = clamp01(y / (frame.current.offsetHeight * 0.84)); st.want = (x / frame.current.offsetWidth) * 2 - 1; wake(); },
    leave() { st.want = 0; wake(); },
  });
  const name = (k) => photos[mod(k, n)].label || '';
  return (
    <div className="hp-stage-box">
      <img className="hp-img hp-ghost" {...pic(photos[i])} alt={alt(photos, i)} />
      {Array.from({ length: SETS }, (_, q) => q).reverse().map((q) => (
        <TvSet key={q} hold={(el) => { sets.current[q] = el; }} main={q === 0} aria-hidden="true" channel={`CH ${two(mod(q ? q : shown, n))}`} name={q ? '' : name(shown)} {...(q ? {} : drag)} />
      ))}
    </div>
  );
}

// ─── 19 · Record ────────────────────────────────────────────────────
function Sleeve({ photo, no, label }) {
  return (
    <>
      <div className="hp-sleeve-art" style={{ '--tint': photo.tint || '#d94a3d' }}>
        {photo.cut
          ? <><div className="hp-sleeve-duo"><img {...pic(photo)} alt={label} draggable="false" /></div><img {...pic(photo)} src={photo.cut} alt="" draggable="false" /></>
          : <img {...pic(photo)} alt={label} draggable="false" />}
      </div>
      <div className="hp-sleeve-type"><b>Aakar Kale</b><span>{photo.label || 'Side projects'}</span><em>AK {two(no)}</em></div>
    </>
  );
}
export function Record({ photos, i, go, scroll, frame }) {
  const n = photos.length, sleeves = useRef([]), discs = useRef([]), fade = useCopyFade(frame);
  const st = useRef({ pos: i, v: 0, to: i, p: 0, from: null, out: 0, want: 0, ang: 0, rate: 1 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, tall = fh > fw * 1.12;
    if (st.from === null) { st.v += ((st.to - st.pos) * 58 - st.v * 13.5) * dt; st.pos += st.v * dt; }
    const still = st.from === null && Math.abs(st.to - st.pos) < 0.002 && Math.abs(st.v) < 0.01;
    if (still) { st.pos = st.to; st.v = 0; }
    st.rate = chase(st.rate, 1, 2.2, dt); st.want = chase(st.want, st.hover ? 1 : 0, 9, dt);
    const s = clamp01((st.p - 0.02) / 0.46), roll = ease(s);
    st.ang += st.rate * dt * 200;
    // Tall slot: the disc rises out of the sleeve. Wide slot: it slides out sideways.
    const side = tall ? Math.min(fw, fh * 0.79) : Math.min(fh, fw * 0.79), sx = tall ? (fw - side) / 2 : 0, sy = fh - side;
    const near = Math.round(st.pos), front = mod(near, n), f = st.pos - near;
    sleeves.current.forEach((el, k) => {
      let rel = mod(k - st.pos, n); if (rel > n - 0.999 && n > 1) rel -= n;
      const tip = clamp01(-rel), deep = Math.max(0, rel);
      el.style.width = el.style.height = `${side}px`; el.style.left = `${sx}px`; el.style.top = `${sy}px`;
      el.style.zIndex = rel <= 0.5 && k === front ? 30 : tip ? 31 : 10 - Math.round(deep);
      el.style.visibility = deep > 3.2 || tip > 0.985 ? 'hidden' : 'visible';
      el.style.transform = tip ? `perspective(1100px) translateY(${(tip * side * 0.2).toFixed(1)}px) rotateX(${(-tip * 84).toFixed(2)}deg)` : `perspective(1100px) translateY(${(-deep * side * (tall ? 0.016 : 0.022)).toFixed(1)}px) scale(${(1 - deep * 0.035).toFixed(4)})`;
      el.style.opacity = tip ? 1 - ease(clamp01((tip - 0.5) / 0.45)) : 1 - (k === front ? ease(clamp01((s - 0.45) / 0.4)) : roll);
      el.style.setProperty('--dim', Math.min(0.62, deep * 0.3).toFixed(3));
    });
    const d0 = side * 0.94, line = spots(n, W, narrow), d1 = Math.min(line[0].wide * 0.9, narrow ? 190 : 270, H * 0.34), size = d1 / d0;
    const reach = (0.3 + st.want * 0.09) * side * (1 - clamp01(Math.abs(f) * 2.6));
    discs.current.forEach((el, k) => {
      const order = mod(k - front, n), mine = k === front;
      if (!mine && !s) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible'; el.style.width = el.style.height = `${d0}px`; el.style.zIndex = mine ? 20 : 40 + order;
      const hx = sx + side / 2 + (tall ? 0 : reach), hy = sy + side / 2 - (tall ? reach : 0);
      // Out from behind the sleeve, then down to the floor; the others roll in.
      const first = line.filter((q) => q.row === 0).length, home = tall ? 0 : first - 1;
      const slot = line[mine ? home : order - 1 < home ? order - 1 : order], floor = H - d1 / 2 - 22 - (slot.rows - 1 - slot.row) * d1 * 1.04;
      const a = ease(clamp01(s / 0.3)), b = ease(clamp01((s - 0.22) / 0.78));
      let x, y, spin, big;
      if (mine) {
        const ux = tall ? hx - a * side * 1.02 : hx + a * side * 0.3, uy = tall ? hy + a * side * 0.16 : hy;
        x = lerp(ux, slot.x - fx, b); y = lerp(uy, floor - fy, b * b); big = lerp(1, size, b);
        spin = lerp(st.ang % 360, 0, ease(clamp01(s / 0.5))) + (1 - b) * 0 - (1 - b) * b * 260;
      } else {
        const late = ease(clamp01((s - 0.2 - order * 0.07) / 0.6)), from = W + d1;
        x = lerp(from, slot.x, late) - fx; y = floor - fy; big = size; spin = ((from - slot.x) * (1 - late) * 360) / (Math.PI * d1);
      }
      el.style.transform = `translate(${(x - d0 / 2).toFixed(1)}px, ${(y - d0 / 2).toFixed(1)}px) scale(${big.toFixed(4)}) rotate(${spin.toFixed(2)}deg)`;
      el.style.setProperty('--label', lerp(0.42, 0.62, mine ? b : 1).toFixed(3));
    });
    fade(s * 2);
    return st.p < 0.4 || !still;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useEffect(() => { wake(); }, []);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; },
    drag({ dx }) { st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / frame.current.offsetWidth)); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover() { st.hover = true; }, leave() { st.hover = false; },
  });
  const scratch = useDrag({
    start() { st.last = 0; },
    drag({ dx }) { st.ang += (dx - st.last) * 0.9; st.rate = (dx - st.last) * 0.3; st.last = dx; wake(); },
    tap() { st.rate = 9; wake(); },
  });
  return (
    <div className="hp-crate">
      {photos.map((ph, k) => <div key={`d${k}`} className="hp-disc hp-grab" ref={(el) => { discs.current[k] = el; }} aria-hidden="true" {...scratch}><i><img {...pic(ph)} alt="" draggable="false" /></i></div>)}
      {photos.map((ph, k) => <div key={k} className="hp-sleeve hp-grab" ref={(el) => { sleeves.current[k] = el; }} {...drag}><Sleeve photo={ph} no={k} label={k === i ? alt(photos, k) : ''} /></div>)}
    </div>
  );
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

// ─── 22 · Snow globe ────────────────────────────────────────────────
const FLAKES = 190;
export function Globe({ photos, i, go, scroll, frame, theme }) {
  const n = photos.length, rig = useRef(null), back = useRef(null), front = useRef(null), white = useRef(null), sky = useRef(null), fade = useCopyFade(frame);
  const [shown, setShown] = useState(i);
  const st = useRef({ p: 0, x: 0, tx: 0, rot: 0, w: 0, swap: 1, next: i, kick: 1, last: 0, flakes: null }).current;
  if (!st.flakes) st.flakes = Array.from({ length: FLAKES }, (_, k) => { const a = rnd(k) * 6.283, r = Math.sqrt(rnd(k, 1)) * 0.93; return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, s: 0.5 + rnd(k, 2) ** 3 * 1.5, far: k % 5 < 2, hue: k % 9 === 0 }; });
  const wake = useLoop(frame, (dt, now) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    const was = st.x; st.x = chase(st.x, st.tx, st.held ? 24 : 9, dt);
    const push = Math.max(-9, Math.min(9, (st.x - was) / dt / 95));
    st.w += (-st.rot * 120 - st.w * 7 + push * 9) * dt; st.rot += st.w * dt;
    if (st.swap < 1) { const before = st.swap; st.swap = Math.min(1, st.swap + dt / 0.9); if (before < 0.45 && st.swap >= 0.45) setShown(st.next); }
    const blur = Math.sin(Math.PI * Math.min(1, st.swap / 0.9)) ** 1.4; white.current.style.opacity = st.swap < 1 ? Math.max(0, blur).toFixed(3) : 0;
    const s = ease(clamp01((st.p - 0.03) / 0.45)), size = lerp(1, narrow ? 0.9 : 1.06, s), drift = H * (narrow ? 0.13 : 0.17) * s;
    const gx = (W / 2 - fx - fw / 2) * s, gy = (H - fh * size * 0.5 - drift * 0.5 - fy - fh / 2) * s;
    rig.current.style.transform = `translate(${(gx + st.x).toFixed(1)}px, ${gy.toFixed(1)}px) scale(${size.toFixed(4)}) rotate(${(st.rot * 9 - s * (1 - s) * 30).toFixed(2)}deg)`;
    fade(s * 1.6);
    // Snow inside the glass, in units of its radius.
    const D = back.current.offsetWidth, r = dpr(2), gs = [back.current, front.current].map((c) => { const q = Math.round(D * r); if (c.width !== q) c.width = c.height = q; const g = c.getContext('2d'); g.setTransform(q / 2, 0, 0, q / 2, q / 2, q / 2); g.clearRect(-1, -1, 2, 2); return g; });
    const flurry = st.kick; st.kick = Math.max(0, st.kick - dt * 1.5);
    let awake = 0; const cut = !!(photos[shown] || photos[i]).cut;
    st.flakes.forEach((f, k) => {
      const t = now * 0.0006 + k * 7;
      f.vx += (Math.sin(t * 2.1) * 0.5 - push * 1.1 - f.y * flurry * 9 * (k % 2 ? 1 : 0.5) + (rnd(k, Math.floor(now / 90)) - 0.5) * flurry * 22) * dt;
      f.vy += (0.42 * f.s + f.x * flurry * 9 * (k % 2 ? 1 : 0.5) + (rnd(k, Math.floor(now / 90) + 9) - 0.56) * flurry * 22) * dt;
      const slow = Math.exp(-dt * 2.3); f.vx *= slow; f.vy *= slow; f.x += f.vx * dt; f.y += f.vy * dt;
      const d = Math.hypot(f.x, f.y), edge = 0.965 - (k % 7) * 0.013;
      if (d > edge) { const nx = f.x / d, ny = f.y / d, out = f.vx * nx + f.vy * ny; f.x = nx * edge; f.y = ny * edge; if (out > 0) { f.vx -= nx * out * 1.15; f.vy -= ny * out * 1.15; } if (f.y > 0.62) { f.vx *= 0.8; f.vy *= 0.8; } }
      const lying = d > edge && f.y > 0.66; if (!lying) awake += 1;
      const g = gs[cut && f.far ? 0 : 1]; g.globalAlpha = f.far ? 0.8 : 0.96; g.fillStyle = f.hue ? (theme === 'light' ? '#ffd9a8' : '#ffe27a') : '#fff';
      g.beginPath(); g.arc(f.x, f.y, (f.s * 2.1 * (f.far ? 0.75 : 1)) / (D / 2), 0, 7); g.fill();
    });
    // Scrolling lets it out over the page.
    const c = sky.current, q = dpr(1.5), g = c.getContext('2d');
    if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    if (s || st.snowed) {
      g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); st.snowed = s > 0;
      const many = narrow ? 130 : 260, cx = fx + fw / 2 + gx, cy = fy + fh * 0.4 + gy; g.fillStyle = theme === 'light' ? '#a9bbd6' : '#fff';
      for (let k = 0; k < many; k++) {
        const e = clamp01(s * 2.2 - rnd(k, 6) * 0.9); if (!e) continue;
        const wide = rnd(k, 7) * W + Math.sin(now * 0.0005 + k) * 26, down = mod(rnd(k, 8) * H + now * 0.03 * (0.5 + rnd(k, 9)) + st.p * H * 0.5, H);
        g.globalAlpha = 0.35 + rnd(k, 3) * 0.6; g.beginPath(); g.arc(lerp(cx, wide, e), lerp(cy, down, e), 1.2 + rnd(k, 2) ** 2 * 3.4, 0, 7); g.fill();
      }
      g.globalAlpha = 1; const bank = g.createLinearGradient(0, H - drift, 0, H), snow = theme === 'light' ? '255,255,255' : '236,241,250';
      bank.addColorStop(0, `rgb(${snow})`); bank.addColorStop(0.45, `rgb(${snow})`); bank.addColorStop(1, `rgba(${snow},0)`);
      g.fillStyle = bank; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, H - drift * (0.62 + 0.24 * Math.sin(x * 0.0061 + 1) + 0.12 * Math.sin(x * 0.017 + 4)));
      g.lineTo(W + 12, H); g.fill();
    }
    return awake > FLAKES * 0.04 || st.swap < 1 || st.held || Math.abs(st.x - st.tx) + Math.abs(st.w) + Math.abs(st.rot) > 0.02 || (s > 0 && st.p < 0.98);
  });
  useEffect(() => { if (st.next === i) return; st.next = i; st.swap = 0; st.kick = 1; st.w += 9 * (i % 2 ? 1 : -1); wake(); }, [i]);
  useEffect(() => { wake(); }, [shown, theme]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    drag({ dx }) { st.held = true; st.tx = Math.max(-90, Math.min(90, dx * 0.7)); wake(); },
    end(d) { st.held = false; st.tx = 0; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth * 1.2); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover(e) { st.w += e.movementX * 0.05; st.flakes.forEach((f, k) => { if (k % 2) { f.vx += e.movementX * 0.006; f.vy -= Math.abs(e.movementX) * 0.005; } }); wake(); },
  });
  const ph = photos[shown] || photos[i];
  return (
    <div className="hp-stage-box">
      <canvas ref={sky} className="hp-stage-canvas is-over" aria-hidden="true" />
      <div className="hp-globe hp-grab" ref={rig} {...drag}>
        <div className="hp-globe-base"><span>{ph.label || 'Aakar Kale'}</span></div>
        <div className="hp-globe-glass">
          <img {...pic(ph)} alt={alt(photos, Math.min(shown, n - 1))} draggable="false" />
          <canvas ref={back} aria-hidden="true" />
          {ph.cut && <img {...pic(ph)} src={ph.cut} alt="" draggable="false" />}
          <canvas ref={front} aria-hidden="true" />
          <b ref={white} /><i />
        </div>
      </div>
    </div>
  );
}
