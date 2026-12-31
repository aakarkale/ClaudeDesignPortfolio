// ====================================================================
// Photo hero, options 5 to 12. Same props as the first four (hero-photos.jsx).
//   letters   pictures inside "AK"; hover opens them, scroll spells AAKAR
//   water     a pond; the cursor ripples it, scroll melts it
//   film      a strip of film; the cursor winds it, scroll unspools it
//   phone     stories on a phone; hover tilts it, scroll lifts its layers off
//   carousel  a ring of pictures; drag spins it, scroll opens it wide
//   flip      a departures board; hover turns tiles, scroll sends them flying
//   peel      a pad of stickers; the corner follows the cursor, scroll strips it
//   bubbles   one big, four small; they dodge the cursor, scroll pops them
// ====================================================================
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, ease, lerp, loop, mod, nearestTurn, pic } from './hero-kit.js';
import { mountWater } from './photo-water.js';
import { mountFlip } from './photo-flip.js';

// A frame loop that always sees the latest props, and redraws on resize.
function useLoop(frame, step) {
  const latest = useRef(step); latest.current = step;
  const ref = useRef(null);
  if (!ref.current) ref.current = loop((dt, now) => latest.current(dt, now));
  useEffect(() => {
    const ro = new ResizeObserver(() => ref.current.wake());
    ro.observe(frame.current); ro.observe(frame.current.parentElement);
    return () => { ro.disconnect(); ref.current.stop(); };
  }, []);
  return ref.current.wake;
}
function useScroll(scroll, fn) {
  const latest = useRef(fn); latest.current = fn;
  useEffect(() => {
    scroll.current.on = (p) => latest.current(p);
    return () => { scroll.current.on = null; };
  }, []);
}
function usePrevious(i) {
  const [was, setWas] = useState(null);
  const prev = useRef(i);
  useLayoutEffect(() => { if (prev.current !== i) setWas(prev.current); prev.current = i; }, [i]);
  return was;
}
const isMouse = (e) => e.pointerType === 'mouse';
const box = (frame) => {
  const f = frame.current, host = f.parentElement;
  return { fx: f.offsetLeft, fy: f.offsetTop, fw: f.offsetWidth, fh: f.offsetHeight, W: host.clientWidth, H: host.clientHeight };
};
const local = (e, frame) => { const r = frame.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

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

// ─── 6 · Water ──────────────────────────────────────────────────────
export function Water({ photos, i, go, scroll, frame }) {
  const canvas = useRef(null), fx = useRef(null), at = useRef(null), last = useRef([0, 0]);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    fx.current = mountWater(canvas.current, frame.current);
    if (!fx.current) { setFlat(true); return undefined; }
    return () => { fx.current.destroy(); fx.current = null; };
  }, []);
  useEffect(() => {
    if (!fx.current) return;
    const [x, y] = at.current || []; at.current = null;
    fx.current.show(photos[i], x, y);
  }, [i, photos]);
  useScroll(scroll, (p) => fx.current && fx.current.scroll(clamp01((p - 0.02) / 0.56)));

  const move = (e) => {
    if (!fx.current || !isMouse(e)) return;
    const [x, y] = local(e, frame);
    if (Math.hypot(x - last.current[0], y - last.current[1]) < 34) return;
    last.current = [x, y];
    fx.current.touch(x, y, 0.75);
  };
  const click = (e) => { at.current = local(e, frame); if (fx.current) fx.current.touch(...at.current, 1.4); go(i + 1); };
  return (
    <div className="hp-water-box" onPointerMove={move} onClick={click}>
      <img className={`hp-img${flat ? '' : ' hp-ghost'}`} {...pic(photos[i])} alt={alt(photos, i)} />
      {!flat && <canvas ref={canvas} className="hp-water-canvas" aria-hidden="true" />}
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

// ─── 8 · Phone ──────────────────────────────────────────────────────
const HEART = 'M12 21s-7.5-4.7-10-9.3C.4 8.300 2.200 4 6.200 4 8.700 4 10.700 5.300 12 7.300 13.300 5.300 15.300 4 17.800 4c4 0 5.800 4.300 4.200 7.700C19.500 16.300 12 21 12 21z';
export function Phone({ photos, i, go, scroll, frame }) {
  const n = photos.length, was = usePrevious(i);
  const phone = useRef(null), rig = useRef(null), layers = useRef([]), glare = useRef(null), hearts = useRef(null);
  const st = useRef({ p: 0, rx: 5, ry: -17, trx: 5, try: -17 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame);
    st.rx = chase(st.rx, st.trx, 9, dt); st.ry = chase(st.ry, st.try, 9, dt);
    const s = ease(clamp01((st.p - 0.02) / 0.33)), h = phone.current.offsetHeight, wide = W > 999;
    const tall = Math.max(0, H - (wide ? 105 : 130) - fy - h / 2);
    phone.current.style.transform = `translate3d(${wide ? -W * 0.1 * s : 0}px, ${tall * s}px, 0) rotateX(${lerp(st.rx, 56, s)}deg) rotateY(${lerp(st.ry, 0, s)}deg) rotateZ(${lerp(1.5, -38, s)}deg) scale(${lerp(1, wide ? 0.74 : 0.66, s)})`;
    rig.current.style.clipPath = s ? `inset(${-H * s}px ${-W}px)` : '';
    const gap = h * 0.105;
    layers.current.forEach((el, k) => {
      if (!el) return;
      const away = clamp01(s * 1.5 - k * 0.07);
      el.style.transform = `translateZ(${(gap * (k + 1) * away + 1).toFixed(1)}px)`;
      if (k < n - 1) { el.style.opacity = clamp01(away * 7); el.style.visibility = away ? 'visible' : 'hidden'; }
    });
    glare.current.style.opacity = 1 - s;
    glare.current.style.setProperty('--gx', `${50 + st.ry * 2.4}%`);
    return Math.abs(st.rx - st.trx) + Math.abs(st.ry - st.try) > 0.05;
  });
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const tilt = (e) => {
    if (!isMouse(e)) return;
    const [x, y] = local(e, frame);
    st.try = (x / frame.current.offsetWidth - 0.5) * 44; st.trx = (0.5 - y / frame.current.offsetHeight) * 30; wake();
  };
  const love = (e) => {
    const [x, y] = local(e, frame), host = hearts.current;
    for (let k = 0; k < 7; k++) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', '0 0 24 24');
      el.innerHTML = `<path d="${HEART}"/>`;
      el.style.cssText = `left:${x}px;top:${y}px;color:var(--accent${['', '-2', '-3'][k % 3]});width:${18 + ((k * 7) % 16)}px`;
      host.appendChild(el);
      const dx = (k - 3) * 17 + Math.random() * 16 - 8, up = 130 + Math.random() * 130;
      el.animate([
        { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% - ${up * 0.3}px)) scale(1.15) rotate(${dx * 0.4}deg)`, opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${dx * 1.5}px), calc(-50% - ${up}px)) scale(.8) rotate(${-dx * 0.5}deg)`, opacity: 0 },
      ], { duration: 1000 + k * 90, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => el.remove();
    }
  };
  const others = Array.from({ length: n - 1 }, (_, k) => (i + 1 + k) % n);
  return (
    <div className="hp-phone-rig" ref={rig} onPointerMove={tilt} onPointerLeave={() => { st.trx = 5; st.try = -17; wake(); }} onClick={love}>
      <div className="hp-phone-body" ref={phone}>
        <div className="hp-phone-screen">
          {was !== null && was !== i && photos[was] && <img key={`o${was}-${i}`} className="hp-img is-out" {...pic(photos[was])} alt="" />}
          <img key={`i${i}`} className={`hp-img${was === null ? '' : ' is-in'}`} {...pic(photos[i])} alt={alt(photos, i)} />
          <span className="hp-phone-glare" ref={glare} />
        </div>
        {others.map((k, at) => <img key={at} className="hp-phone-layer" ref={(el) => { layers.current[at] = el; }} {...pic(photos[k])} alt="" />)}
        <div className="hp-phone-ui" ref={(el) => { layers.current[n - 1] = el; }}>
          <div className="hp-phone-bars" aria-hidden="true">{photos.map((_, k) => <span key={k} className={k < i ? 'is-done' : k === i ? 'is-now' : ''}><i key={k === i ? `n${i}` : k} /></span>)}</div>
          <div className="hp-phone-who" aria-hidden="true"><b>AK</b>Aakar Kale</div>
          <div className="hp-phone-foot">
            {photos[i].label && <p aria-hidden="true">{photos[i].label}</p>}
            <a href="#contact" onClick={(e) => e.stopPropagation()}>Say hello…</a>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={HEART} /></svg>
          </div>
        </div>
      </div>
      <div className="hp-hearts" ref={hearts} aria-hidden="true" />
    </div>
  );
}

// ─── 9 · Carousel ───────────────────────────────────────────────────
export function Carousel({ photos, i, go, scroll, frame }) {
  const n = photos.length, m = n >= 5 ? n : n * Math.ceil(5 / n);
  const els = useRef([]), ring = useRef(null);
  const st = useRef({ pos: 0, v: 0, to: 0, p: 0, wide: 0, over: 0, tx: 0, ty: 0, mx: 0, my: 0, drag: null }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 700;
    if (!st.drag) { st.v += ((st.to - st.pos) * 60 - st.v * 13) * dt; st.pos += st.v * dt; }
    st.wide = chase(st.wide, st.over, 7, dt); st.tx = chase(st.tx, st.mx, 7, dt); st.ty = chase(st.ty, st.my, 7, dt);
    const s = ease(clamp01((st.p - 0.02) / 0.44));
    const pw = Math.min(fw * 0.63, fh * 0.62), step = 360 / m;
    const near = (pw / 2 / Math.tan(Math.PI / m)) * 1.16 * (1 + st.wide * 0.16);
    const R = lerp(near, Math.max(W * (narrow ? 0.42 : 0.34), near), s), size = lerp(1, narrow ? 0.62 : 0.66, s);
    const dx = (W / 2 - fx - fw / 2) * s, dy = Math.max(0, H - 60 - pw * 0.72 - fy - fh / 2) * s;
    ring.current.style.transform = `translate(${dx}px, ${dy}px)`;
    els.current.forEach((el, k) => {
      if (!el) return;
      const a = (k - st.pos) * step + s * 250, depth = Math.cos((a * Math.PI) / 180);
      el.style.width = `${pw}px`;
      el.style.zIndex = Math.round(depth * 100) + 100;
      el.style.setProperty('--dim', ((1 - depth) * 0.36).toFixed(3));
      el.style.transform = `translate(-50%, -50%) rotateX(${-11 - st.ty * 13 * (1 - s)}deg) rotateZ(${st.tx * 5 * (1 - s)}deg) rotateY(${a.toFixed(2)}deg) translateZ(${R.toFixed(1)}px) scale(${size})`;
    });
    return !!st.drag || Math.abs(st.to - st.pos) + Math.abs(st.v) > 0.001 || Math.abs(st.wide - st.over) + Math.abs(st.tx - st.mx) + Math.abs(st.ty - st.my) > 0.002;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });

  const down = (e) => {
    const hit = e.target.closest('[data-k]');
    st.drag = { x: e.clientX, from: st.pos, moved: 0, last: e.clientX, t: performance.now(), k: hit ? +hit.dataset.k : null };
    e.currentTarget.setPointerCapture(e.pointerId); wake();
  };
  const move = (e) => {
    if (isMouse(e)) { const [x, y] = local(e, frame); st.mx = x / frame.current.offsetWidth - 0.5; st.my = y / frame.current.offsetHeight - 0.5; st.over = 1; wake(); }
    const d = st.drag; if (!d) return;
    const wide = els.current[0].offsetWidth * 1.15, now = performance.now();
    d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x));
    st.v = chase(st.v, -(e.clientX - d.last) / wide / Math.max(0.008, (now - d.t) / 1000), 20, 0.016);
    d.last = e.clientX; d.t = now;
    st.pos = d.from - (e.clientX - d.x) / wide;
  };
  const up = () => {
    const d = st.drag; st.drag = null; if (!d) return;
    if (d.moved < 6) st.to = d.k === null ? st.to : nearestTurn(st.to, d.k, m);
    else st.to = Math.round(st.pos + Math.max(-2, Math.min(2, st.v * 0.22)));
    go(st.to); wake();
  };
  const cancel = () => { if (st.drag) { st.drag = null; st.to = Math.round(st.pos); go(st.to); wake(); } };
  return (
    <div className="hp-ring" ref={ring} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onPointerLeave={() => { st.over = st.mx = st.my = 0; wake(); }}>
      {Array.from({ length: m }, (_, k) => (
        <div key={k} className="hp-ring-pic" data-k={k} ref={(el) => { els.current[k] = el; }}>
          <img {...pic(photos[k % n])} alt={k === i ? alt(photos, i) : ''} draggable="false" />
        </div>
      ))}
    </div>
  );
}

// ─── 10 · Flip board ────────────────────────────────────────────────
export function Flip({ photos, i, go, scroll, frame, theme }) {
  const canvas = useRef(null), fx = useRef(null), at = useRef(null);
  useEffect(() => {
    fx.current = mountFlip(canvas.current, frame.current, photos);
    if (i) fx.current.show(i);
    return () => { fx.current.destroy(); fx.current = null; };
  }, [photos, theme]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    fx.current.show(i, ...(at.current || [])); at.current = null;
  }, [i]);
  useScroll(scroll, (p) => fx.current && fx.current.scroll(clamp01((p - 0.02) / 0.5)));
  return (
    <div className="hp-flip-box" onPointerMove={(e) => isMouse(e) && fx.current.peek(...local(e, frame))} onPointerLeave={() => fx.current.peek(null)} onClick={(e) => { at.current = local(e, frame); go(i + 1); }}>
      <img className="hp-img hp-ghost" {...pic(photos[i])} alt={alt(photos, i)} />
      <canvas ref={canvas} className="hp-dots-canvas" aria-hidden="true" />
    </div>
  );
}

// ─── 11 · Peel ──────────────────────────────────────────────────────
// The part of a polygon on one side of the fold (keep = -1 the flat side).
const halfPlane = (pts, mx, my, nx, ny, keep) => {
  const out = [], d = ([x, y]) => ((x - mx) * nx + (y - my) * ny) * keep;
  pts.forEach((a, k) => {
    const b = pts[(k + 1) % pts.length], da = d(a), db = d(b);
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
};
const polygon = (pts) => (pts.length > 2 ? `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)');

// Folds one sheet so that its bottom right corner lands on (px, py).
function fold(sheet, w, h, px, py) {
  const front = sheet.firstChild, wrap = sheet.lastChild, back = wrap.firstChild;
  const vx = w - px, vy = h - py, len = Math.hypot(vx, vy);
  if (len < 1.5) { front.style.clipPath = ''; wrap.style.visibility = 'hidden'; return; }
  const nx = vx / len, ny = vy / len, mx = (w + px) / 2, my = (h + py) / 2, at = mx * nx + my * ny;
  const page = [[0, 0], [w, 0], [w, h], [0, h]];
  front.style.clipPath = polygon(halfPlane(page, mx, my, nx, ny, -1));
  wrap.style.visibility = 'visible';
  back.style.clipPath = polygon(halfPlane(page, mx, my, nx, ny, 1));
  back.style.transform = `matrix(${1 - 2 * nx * nx}, ${-2 * nx * ny}, ${-2 * nx * ny}, ${1 - 2 * ny * ny}, ${2 * at * nx}, ${2 * at * ny})`;
  const start = (Math.abs(w * nx) + Math.abs(h * ny)) / 2 + at - (w / 2) * nx - (h / 2) * ny, r = Math.min(120, len / 2);
  back.style.backgroundImage = `linear-gradient(${Math.atan2(nx, -ny)}rad, #8f887b ${start}px, #fffdf8 ${start + r * 0.35}px, #e9e3d6 ${start + r * 0.75}px, #f7f3ea ${start + r}px)`;
}

export function Peel({ photos, i, go, scroll, frame }) {
  const n = photos.length, sheets = useRef([]), pad = useRef(null);
  const st = useRef({ p: 0, x: 0, y: 0, cursor: null, top: i, off: null, t: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const w = frame.current.offsetWidth, h = frame.current.offsetHeight, small = Math.min(w, h);
    // How far the loose corner is pulled in from the bottom right.
    const { fy, H } = box(frame);
    pad.current.style.transform = `translateY(${ease(clamp01(st.p / 0.45)) * Math.max(0, H - 40 - fy - h)}px)`;
    let gx = small * 0.13, gy = small * 0.15;
    if (st.cursor && st.p < 0.02) { gx = Math.max(gx, (w - st.cursor[0]) * 0.62); gy = Math.max(gy, (h - st.cursor[1]) * 0.62); }
    st.x = chase(st.x, gx, 10, dt); st.y = chase(st.y, gy, 10, dt);
    if (st.off !== null) { st.t = Math.min(1, st.t + dt / 0.95); if (st.t >= 1) st.off = null; }
    const pulled = (t, x0, y0) => { // corner position on its way across the page
      const e = t * t * (3 - 2 * t);
      return [w - lerp(x0, w * 2.25, e) + Math.sin(e * Math.PI) * w * 0.12, h - lerp(y0, h * 2.25, e) - Math.sin(e * Math.PI) * h * 0.1];
    };
    sheets.current.forEach((el, k) => {
      if (!el) return;
      const depth = mod(k - i, n);
      el.style.zIndex = st.off === k ? n + 2 : n - depth;
      let t = 0, x0 = 0, y0 = 0;
      if (st.off === k) { t = st.t; x0 = st.fx; y0 = st.fy; } else {
        t = clamp01((st.p - 0.02 - depth * 0.075) / 0.2);
        if (!depth && st.off === null) { x0 = st.x; y0 = st.y; } else if (!depth) { x0 = st.x * st.t; y0 = st.y * st.t; }
      }
      el.style.opacity = 1 - clamp01((t - 0.8) / 0.2);
      el.style.visibility = t >= 1 ? 'hidden' : 'visible';
      if (t < 1) fold(el, w, h, ...pulled(t, x0, y0));
    });
    return st.off !== null || Math.abs(st.x - gx) + Math.abs(st.y - gy) > 0.3;
  });
  useEffect(() => {
    if (st.top !== i) { st.off = st.top; st.t = 0; st.fx = st.x; st.fy = st.y; st.top = i; }
    wake();
  }, [i]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  return (
    <div className="hp-peel-pad" ref={pad} onPointerMove={(e) => { if (isMouse(e)) { st.cursor = local(e, frame); wake(); } }} onPointerLeave={() => { st.cursor = null; wake(); }} onClick={() => go(i + 1)}>
      {photos.map((ph, k) => (
        <div key={k} className="hp-sheet" ref={(el) => { sheets.current[k] = el; }}>
          <div className="hp-sheet-front"><img {...pic(ph)} alt={k === i ? alt(photos, i) : ''} draggable="false" /></div>
          <div className="hp-sheet-back"><i /></div>
        </div>
      ))}
    </div>
  );
}

// ─── 12 · Bubbles ───────────────────────────────────────────────────
// [x, y] in frame sizes and radius in the frame's short side, front one first.
const SPOTS = [[0.46, 0.49, 0.43], [0.93, 0.13, 0.145], [0.98, 0.68, 0.11], [0.8, 0.9, 0.125], [0.07, 0.88, 0.115], [0.04, 0.09, 0.1], [0, 0.55, 0.07]];
export function Bubbles({ photos, i, go, scroll, frame }) {
  const n = photos.length, els = useRef([]), spray = useRef(null);
  const st = useRef({ p: 0, cursor: null, b: null, popped: -1 }).current;
  const spot = (k, { fw, fh }) => { const s = SPOTS[mod(k - i, n) % SPOTS.length], u = Math.min(fw, fh * 0.94), r = s[2] * u; return [Math.max(r - 14, Math.min(fw - r + 14, s[0] * fw)), s[1] * fh, r]; };
  const wake = useLoop(frame, (dt, now) => {
    const f = box(frame), { fx, fy, W, H } = f;
    if (!st.b || st.b.length !== n) st.b = photos.map((_, k) => { const [x, y, r] = spot(k, f); return { x, y, r, vx: 0, vy: 0 }; });
    const s = ease(clamp01((st.p - 0.02) / 0.34));
    photos.forEach((_, k) => {
      const el = els.current[k], b = st.b[k]; if (!el) return;
      let [x, y, r] = spot(k, f); const big = mod(k - i, n) === 0;
      const t = now / 1000 + k * 1.9;
      // Scrolling lets them drift out over the whole hero, all one size.
      const span = Math.min(W * 0.84, 1180), wideR = W < 700 ? W * 0.56 / n : Math.min(span / n / 2.1, H * 0.15);
      x = lerp(x, W / 2 - fx + (k - (n - 1) / 2) * (span / n), s);
      y = lerp(y, H * 0.66 - fy + Math.sin(k * 2.3) * H * (W < 700 ? 0.1 : 0.07), s);
      r = lerp(r, wideR * (0.86 + 0.14 * Math.cos(k * 3.1)), s);
      x += Math.sin(t * 0.8) * 5; y += Math.cos(t * 0.63) * 7;
      let fxr = 0, fyr = 0;
      if (st.cursor) {
        const dx = b.x - st.cursor[0], dy = b.y - st.cursor[1], d = Math.hypot(dx, dy) || 1;
        if (big && s < 0.1) { fxr = -dx * 7; fyr = -dy * 7; } // the big one leans in
        else { const push = Math.max(0, 1 - (d - b.r) / 60) * 1500; fxr = (dx / d) * push; fyr = (dy / d) * push; }
      }
      b.vx += ((x - b.x) * 70 - b.vx * 9 + fxr) * dt; b.vy += ((y - b.y) * 70 - b.vy * 9 + fyr) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.r = chase(b.r, r, 7, dt);
      const speed = Math.hypot(b.vx, b.vy), stretch = Math.min(0.16, speed / 3200), turn = Math.atan2(b.vy, b.vx);
      const pop = clamp01((st.p - 0.36 - mod(k * 2, n) * 0.035) / 0.03);
      el.style.width = el.style.height = `${(b.r * 2).toFixed(1)}px`;
      el.style.zIndex = big ? 1 : 2;
      el.style.opacity = 1 - pop; el.style.visibility = pop >= 1 ? 'hidden' : 'visible';
      el.style.transform = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px) rotate(${turn}rad) scale(${(1 + stretch) * (1 + pop * 0.35)}, ${(1 - stretch) * (1 + pop * 0.35)})`;
      el.firstChild.style.transform = `rotate(${-turn}rad)`;
    });
    return st.p < 0.6;
  });
  useEffect(() => { wake(); }, [i]);
  useScroll(scroll, (p) => { st.p = p; wake(); });

  const pop = (k) => {
    if (k !== i) { go(k); return; }
    const b = st.b[k], host = spray.current;
    for (let d = 0; d < 14; d++) {
      const a = (d / 14) * Math.PI * 2, el = document.createElement('i'), size = 6 + ((d * 5) % 11);
      el.style.cssText = `left:${b.x + Math.cos(a) * b.r}px;top:${b.y + Math.sin(a) * b.r}px;width:${size}px;height:${size}px`;
      host.appendChild(el);
      el.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 70}px, ${Math.sin(a) * 70 + 36}px) scale(.2)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => el.remove();
    }
    b.r = 2; go(i + 1);
  };
  return (
    <div className="hp-bubble-box" onPointerMove={(e) => { if (isMouse(e)) st.cursor = local(e, frame); }} onPointerLeave={() => { st.cursor = null; }}>
      {photos.map((ph, k) => (
        <div key={k} className="hp-bubble" ref={(el) => { els.current[k] = el; }} onClick={() => pop(k)}>
          <div><img {...pic(ph)} alt={k === i ? alt(photos, i) : ''} draggable="false" /><b /></div>
        </div>
      ))}
      <div className="hp-spray" ref={spray} aria-hidden="true" />
    </div>
  );
}
