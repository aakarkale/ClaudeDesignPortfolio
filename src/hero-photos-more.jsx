// ====================================================================
// Photo hero, options 5 and 7.
//   letters   pictures inside "AK"; hover opens them, scroll spells AAKAR
//   film      a strip of film; the cursor winds it, scroll unspools it
// ====================================================================
import React, { useEffect, useRef } from 'react';
import { alt, chase, clamp01, ease, lerp, mod, nearestTurn, pic } from './hero-kit.js';
import { box, isMouse, local, useLoop, usePrevious, useScroll } from './hero-hooks.js';

// ─── 5 · Letters ────────────────────────────────────────────────────
// Every corner is [x, y, x when open, y when open] in a unit box, so a letter
// can grow into the full rectangle. The second loop is the hole.
const A = {
  out: [[0, 1, 0, 1], [0.24, 0, 0, 0], [0.76, 0, 1, 0], [1, 1, 1, 1], [0.68, 1, 0.68, 1], [0.63, 0.8, 0.63, 1], [0.37, 0.8, 0.37, 1], [0.32, 1, 0.32, 1]],
  hole: [[0.5, 0.09, 0.5, 0.2], [0.555, 0.28, 0.5, 0.2], [0.445, 0.28, 0.5, 0.2]],
};
const K = { out: [[0, 0, 0, 0], [0.34, 0, 0.34, 0], [0.34, 0.27, 0.34, 0], [0.6, 0, 0.6, 0], [1, 0, 1, 0], [0.66, 0.46, 1, 0.46], [1, 1, 1, 1], [0.62, 1, 0.62, 1], [0.34, 0.6, 0.34, 1], [0.34, 1, 0.34, 1], [0, 1, 0, 1]] };
const R = {
  out: [[0, 0, 0, 0], [0.7, 0, 0.7, 0], [1, 0.13, 1, 0], [1, 0.44, 1, 0.44], [0.78, 0.57, 1, 0.57], [1, 1, 1, 1], [0.65, 1, 0.65, 1], [0.46, 0.63, 0.46, 1], [0.34, 0.63, 0.34, 1], [0.34, 1, 0.34, 1], [0, 1, 0, 1]],
  hole: [[0.36, 0.13, 0.5, 0.2], [0.58, 0.13, 0.5, 0.2], [0.64, 0.17, 0.5, 0.2], [0.64, 0.23, 0.5, 0.2], [0.58, 0.27, 0.5, 0.2], [0.36, 0.27, 0.5, 0.2]],
};
const NAME = [A, A, K, A, R];
const outline = (letter, w, h, m) => [letter.out, letter.hole].filter(Boolean).map((pts) =>
  `M${pts.map(([x, y, X, Y]) => `${(lerp(x, X, m) * w).toFixed(1)} ${(lerp(y, Y, m) * h).toFixed(1)}`).join('L')}Z`).join('');

export function Letters({ photos, i, go, scroll, frame }) {
  const n = photos.length, was = usePrevious(i);
  const els = useRef([]);
  const st = useRef({ p: 0, over: -1, open: [0, 0, 0, 0, 0] }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame);
    const s = ease(clamp01((st.p - 0.02) / 0.62)), narrow = W < 700;
    const m = Math.max(18, W * 0.045), gap = W * 0.012, lw = (W - 2 * m - 4 * gap) / 5;
    const lh = Math.min(H * 0.58, lw * (narrow ? 3.4 : 1.6)), top = (H - lh) / 2 + 20;
    const seam = lerp(5, -0.6, Math.max(st.open[0], st.open[2]) * (1 - s)), half = fw / 2 - seam;
    // Where each letter waits before the name is spelled: A and K fill the
    // frame, the rest are folded into the gaps next to them.
    const rest = [[0, half], [fw / 2, 0], [fw / 2 + seam, half], [fw, 0], [fw, 0]];
    let busy = false;
    els.current.forEach((el, k) => {
      if (!el) return;
      const want = st.over >= 0 && (s < 0.02 ? 1 : s > 0.96 ? st.over === k : 0) ? 1 : 0;
      st.open[k] = chase(st.open[k], want, 9, dt);
      if (Math.abs(st.open[k] - want) < 0.002) st.open[k] = want; else busy = true;
      const [rx, rw] = rest[k];
      const x = lerp(rx, m + k * (lw + gap) - fx, s), y = lerp(0, top - fy, s), w = lerp(rw, lw, s), h = lerp(fh, lh, s);
      el.style.visibility = w < 3 ? 'hidden' : 'visible';
      el.style.width = `${w}px`; el.style.height = `${h}px`; el.style.transform = `translate(${x}px, ${y}px)`;
      const path = `path(evenodd, "${outline(NAME[k], w, h, st.open[k])}")`;
      el.style.clipPath = path;
      el.style.setProperty('--open', st.open[k]);
      el.style.setProperty('--own', rw ? clamp01((s - 0.12) / 0.5) : 1);
      if (rw) { el.style.setProperty('--full', `${(fw * w) / rw}px`); el.style.setProperty('--off', `${(-rx * w) / rw}px`); }
    });
    const wrap = frame.current.parentElement.parentElement.querySelector('.hero-wrap');
    if (wrap) wrap.style.filter = s ? `opacity(${(1 - clamp01(s * 1.8)).toFixed(3)})` : '';
    return busy;
  });
  useScroll(scroll, (p) => { st.p = p; wake(); });
  useEffect(() => () => { const w = document.querySelector('.hero-wrap'); if (w) w.style.filter = ''; }, []);
  const over = (e) => {
    if (!isMouse(e)) return;
    const hit = e.target.closest('[data-k]');
    st.over = hit ? +hit.dataset.k : 0; wake();
  };

  return (
    <div className="hp-letters" onPointerMove={over} onPointerLeave={() => { st.over = -1; wake(); }} onClick={() => go(i + 1)}>
      <div className="hp-letters-hit" />
      {NAME.map((_, k) => (
        <div key={k} className="hp-letter" data-k={k} ref={(el) => { els.current[k] = el; }}>
          {(k === 0 || k === 2) && (
            <div className="hp-letter-shared">
              {was !== null && was !== i && photos[was] && <img key={`o${was}-${i}`} className="is-out" {...pic(photos[was])} alt="" />}
              <img key={`i${i}`} className={was === null ? '' : 'is-in'} {...pic(photos[i])} alt={k ? '' : alt(photos, i)} />
            </div>
          )}
          <img className="hp-img hp-letter-own" {...pic(photos[(i + k) % n])} alt="" />
        </div>
      ))}
    </div>
  );
}

// ─── 7 · Film ───────────────────────────────────────────────────────
export function Film({ photos, i, go, scroll, frame }) {
  const n = photos.length, reps = Math.max(3, Math.ceil(11 / n));
  const spool = useRef(null), strip = useRef(null), gate = useRef(null);
  const st = useRef({ pos: 0, v: 0, to: 0, jog: 0, p: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame);
    const s = ease(clamp01((st.p - 0.01) / 0.46));
    const w = Math.min(fw * 0.86, fh * 0.8), cell = (w - 60) * 1.25 + 16;
    if (st.jog) {
      st.pos += st.jog * dt; st.v = st.jog;
      const near = Math.round(st.pos);
      if (near !== st.to) { st.to = near; go(near); }
    } else {
      st.v += ((st.to - st.pos) * 130 - st.v * 17) * dt;
      st.pos += st.v * dt;
    }
    const still = !st.jog && Math.abs(st.to - st.pos) < 0.0006 && Math.abs(st.v) < 0.004;
    if (still) { st.pos = st.to; st.v = 0; }
    const y = fh / 2 - (mod(st.pos + s * 4, n) + n * Math.floor((reps - 1) / 2) + 0.5) * cell;
    strip.current.style.width = `${w}px`;
    strip.current.style.setProperty('--cell', `${cell}px`);
    strip.current.style.transform = `translate(${(fw - w) / 2}px, ${y}px)`;
    spool.current.style.transform = `translate(${(W / 2 - fx - fw / 2) * s}px, ${Math.max(0, H * 0.64 - fy - fh / 2) * s}px) rotate(${-4 - 62 * s}deg) scale(${1 - 0.26 * s})`;
    gate.current.style.clipPath = s ? `inset(${-H * Math.min(1, s * 6)}px ${-W * Math.min(1, s * 6) - 60}px)` : 'inset(0 -60px)';
    return !still;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; if (p > 0.02) st.jog = 0; wake(); });
  // Away from the middle the cursor winds the film, faster towards the ends.
  const wind = (e) => {
    if (!isMouse(e) || st.p > 0.02) return;
    const y = (local(e, frame)[1] / frame.current.offsetHeight) * 2 - 1, k = Math.max(0, Math.abs(y) - 0.24);
    st.jog = Math.sign(y) * k ** 1.5 * 4.2; wake();
  };
  return (
    <div className="hp-film-gate" ref={gate} onPointerMove={wind} onPointerLeave={() => { st.jog = 0; wake(); }} onClick={(e) => { if (!isMouse(e.nativeEvent)) go(i + 1); }}>
      <div className="hp-film-spool" ref={spool}>
        <div className="hp-film-strip" ref={strip}>
          {Array.from({ length: n * reps }, (_, k) => (
            <div key={k} className="hp-film-cell">
              <img {...pic(photos[k % n])} alt={k === i ? alt(photos, i) : ''} draggable="false" />
              <span aria-hidden="true">AK 400 &nbsp; ▸ {(k % n) + 1}A</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
