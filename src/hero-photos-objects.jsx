// ====================================================================
// Photo hero, options 13 to 17: things you can hold. Same props as the rest
// (hero-photos.jsx). Each one works with a swipe and a tap; hover is a bonus.
//   badge     a conference badge on a lanyard; scroll hangs the whole team up
//   magazine  a cover story; swipe turns the page, scroll leafs through it
//   pass      a boarding pass; tear the stub, scroll folds it into a plane
//   card      a holographic trading card; scroll fans out the whole hand
//   cube      a puzzle cube; swipe twists it, scroll scrambles it
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, ease, lerp, mod, nearestTurn, pic } from './hero-kit.js';
import { box, swiped, useCopyFade, useDrag, useLoop, useScroll, useTilt } from './hero-hooks.js';
import { mountMagazine, pageWidth } from './photo-magazine.js';

const cutout = (photo) => ({ ...pic(photo), src: photo.cut });
const view = () => window.innerHeight;

// ─── 13 · Badge ─────────────────────────────────────────────────────
const LINKS = 9, STEP = 1 / 120;
const hang = (x, y, len, arm) => Array.from({ length: LINKS + 2 }, (_, k) => {
  const py = y + (len * Math.min(k, LINKS)) / LINKS + (k > LINKS ? arm : 0);
  return { x, y: py, px: x, py };
});
// A strap with a heavy card on the end (Verlet): the strap only pulls, so it
// can go slack; the last link is the card itself, which is stiff.
function swing(pts, ax, ay, len, arm, held) {
  const seg = len / LINKS;
  let fast = 0;
  for (let k = 1; k < pts.length; k++) {
    const p = pts[k], vx = (p.x - p.px) * 0.988, vy = (p.y - p.py) * 0.988;
    fast = Math.max(fast, Math.abs(vx) + Math.abs(vy));
    p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 2600 * STEP * STEP;
  }
  const last = pts[LINKS + 1];
  for (let it = 0; it < 18; it++) {
    pts[0].x = ax; pts[0].y = ay;
    if (held) { last.x = held.x; last.y = held.y; }
    for (let k = 0; k <= LINKS; k++) {
      const a = pts[k], b = pts[k + 1], L = k < LINKS ? seg : arm;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - L) / d;
      if (k < LINKS && d <= L) continue;
      const wa = k === 0 ? 0 : 1, wb = k === LINKS ? (held ? 0 : 0.3) : k === LINKS - 1 ? 0.5 : 1, sum = wa + wb || 1;
      a.x += dx * f * (wa / sum); a.y += dy * f * (wa / sum); b.x -= dx * f * (wb / sum); b.y -= dy * f * (wb / sum);
    }
  }
  return fast;
}
function BadgeFace({ photo, label }) {
  return (
    <div className="hp-badge-face">
      <i className="hp-badge-slot" />
      <div className="hp-badge-pic"><img {...pic(photo)} alt={label} draggable="false" /></div>
      <b>Aakar Kale</b><span>Senior Product Manager</span>
      <em>{photo.label || 'San Francisco'}</em>
    </div>
  );
}
export function Badge({ photos, i, go, scroll, frame }) {
  const n = photos.length;
  const [sides, setSides] = useState([i, i]);
  const turns = useRef(0), cards = useRef([]), straps = useRef([]), flip = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, ropes: [], spin: 0, v: 0, left: 0, held: null, grab: null }).current;
  useEffect(() => {
    if (sides[turns.current % 2] === i) return;
    turns.current += 1;
    setSides((s) => { const next = [...s]; next[turns.current % 2] = i; return next; });
    wake();
  }, [i]);
  const others = Array.from({ length: n - 1 }, (_, k) => (i + 1 + k) % n).slice(0, 4);
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, V = view();
    const s = ease(clamp01((st.p - 0.02) / 0.34)), seen = st.p * H;
    const some = narrow ? Math.min(others.length, 2) : others.length, row = some + 1, mine = narrow ? some >> 1 : row - 1;
    const ch = fh - (narrow ? 44 : 20), cw = ch * (narrow ? 0.76 : 0.66), arm0 = ch * 0.46;
    const small = Math.min(1, (W / row) * 0.84 / cw, (V * 0.5) / ch);
    st.v += ((turns.current - st.spin) * 90 - st.v * 13) * dt; st.spin += st.v * dt;
    flip.current.style.transform = `rotateY(${(st.spin * 180).toFixed(2)}deg)`;
    let busy = Math.abs(turns.current - st.spin) + Math.abs(st.v) > 0.002 || !!st.held;
    st.left = Math.min(0.05, st.left + dt);
    const steps = Math.floor(st.left / STEP); st.left -= steps * STEP;
    for (let k = 0; k <= some; k++) {
      const el = cards.current[k], strap = straps.current[k];
      if (!el) continue;
      if (k && !s) { el.style.visibility = 'hidden'; strap.style.visibility = 'hidden'; st.ropes[k] = null; continue; }
      const place = k === 0 ? mine : k - 1 < mine ? k - 1 : k;
      const slot = ((place + 0.5) / row) * W, in1 = k ? ease(clamp01(s * 1.7 - 0.16 * k)) : s;
      const ax = k ? slot : lerp(fx + fw / 2, slot, s), home = narrow ? fy : -24;
      const ay = k ? seen - 30 - (1 - in1) * V : Math.max(home, lerp(home, seen - 30, s));
      const long = k ? V * (0.2 + 0.07 * (place % 2)) : lerp(fy + (narrow ? 34 : 14) - home, V * (0.2 + 0.07 * (place % 2)), s);
      const size = k ? small : lerp(1, small, s), arm = arm0 * size;
      if (!st.ropes[k] || Math.abs(st.ropes[k][0].y - ay) > V) st.ropes[k] = hang(ax, ay, long, arm);
      const pts = st.ropes[k];
      let fast = 0;
      for (let q = 0; q < steps; q++) fast = swing(pts, ax, ay, long, arm, k ? null : st.held);
      if (!steps || fast > 0.03) busy = true;
      const e = pts[LINKS], a = pts[LINKS + 1];
      el.style.visibility = strap.style.visibility = 'visible';
      el.style.width = `${cw}px`; el.style.height = `${ch}px`;
      el.style.transform = `translate(${(e.x - cw / 2).toFixed(2)}px, ${e.y.toFixed(2)}px) rotate(${(-Math.atan2(a.x - e.x, a.y - e.y)).toFixed(4)}rad) scale(${size.toFixed(3)})`;
      let d = `M${pts[0].x} ${pts[0].y}`;
      for (let q = 1; q < LINKS; q++) d += `Q${pts[q].x.toFixed(1)} ${pts[q].y.toFixed(1)} ${((pts[q].x + pts[q + 1].x) / 2).toFixed(1)} ${((pts[q].y + pts[q + 1].y) / 2).toFixed(1)}`;
      d += `L${e.x.toFixed(1)} ${(e.y + 6 * size).toFixed(1)}`;
      strap.style.setProperty('--w', `${(15 * size).toFixed(1)}px`);
      for (const path of strap.children) path.setAttribute('d', d);
    }
    fade(s * 1.6);
    return busy;
  });
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const at = (e) => { const r = frame.current.parentElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const drag = useDrag({
    start(e) { const a = st.ropes[0] && st.ropes[0][LINKS + 1]; if (!a) return; const [x, y] = at(e); st.grab = [a.x - x, a.y - y]; st.held = { x: a.x, y: a.y }; wake(); },
    drag({ e }) { if (!st.held) return; const [x, y] = at(e); st.held = { x: x + st.grab[0], y: y + st.grab[1] }; wake(); },
    end(d) { st.held = null; const step = d.tapped ? 0 : swiped(d, 420); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover(e) { const r = st.ropes[0]; if (r) { r[LINKS + 1].px -= Math.max(-0.7, Math.min(0.7, e.movementX * 0.03)); wake(); } },
  });
  return (
    <div className="hp-stage-box">
      <svg className="hp-stage-svg" aria-hidden="true">
        {[i, ...others].map((_, k) => <g key={k} className="hp-strap" ref={(el) => { straps.current[k] = el; }}><path /><path /></g>)}
      </svg>
      {others.map((k, at2) => (
        <div key={at2} className="hp-badge" ref={(el) => { cards.current[at2 + 1] = el; }} aria-hidden="true"><div className="hp-badge-flip"><BadgeFace photo={photos[k]} label="" /></div></div>
      ))}
      <div className="hp-badge hp-grab" ref={(el) => { cards.current[0] = el; }} {...drag}>
        <div className="hp-badge-flip" ref={flip}>
          {[0, 1].map((side) => <BadgeFace key={side} photo={photos[sides[side]] || photos[i]} label={sides[side] === i ? alt(photos, i) : ''} />)}
        </div>
      </div>
    </div>
  );
}

// ─── 14 · Magazine ──────────────────────────────────────────────────
export function Magazine({ photos, i, go, scroll, frame, theme, projects = 12 }) {
  const n = photos.length, canvas = useRef(null), fx2 = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ pos: i, v: 0, to: i, p: 0, lift: 0, want: 0, from: null }).current;
  const wake = useLoop(frame, (dt) => {
    if (!fx2.current) return false;
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    if (st.from === null) { st.v += ((st.to - st.pos) * 46 - st.v * 12.5) * dt; st.pos += st.v * dt; }
    st.lift = chase(st.lift, st.want, 9, dt);
    const still = st.from === null && Math.abs(st.to - st.pos) < 0.002 && Math.abs(st.v) < 0.01;
    if (still) { st.pos = st.to; st.v = 0; }
    const s = ease(clamp01((st.p - 0.01) / 0.24)), leaf = clamp01((st.p - 0.2) / 0.7) * (n - 1);
    // Let each page rest a moment before the next one goes.
    const turned = Math.floor(leaf) + ease(clamp01(((leaf % 1) - 0.12) / 0.76));
    const h0 = Math.min(fh, (fw * 0.98) / 0.75), w0 = pageWidth(h0);
    const h1 = narrow ? Math.min(H * 0.62, (W * 0.84) / 0.75) : Math.min(H * 0.76, (W * 0.84) / 1.5), w1 = pageWidth(h1);
    const h = lerp(h0, h1, s), x = lerp(fx + (fw - w0) / 2, narrow ? (W - w1) / 2 : W / 2, s), y = lerp(fy + (fh - h0) / 2, (H - h1) / 2 + 24, s);
    const whole = Math.floor(st.pos + 1e-6), part = st.pos - whole;
    fx2.current.draw({ x, y, h, top: s ? mod(Math.round(st.pos), n) : mod(whole, n), turn: s ? 0 : Math.max(part, st.lift * 0.3 * (part < 0.02 ? 1 : 0)), turned: s ? turned : 0, W, H, dpr: Math.min(2, window.devicePixelRatio || 1) });
    fade(s * 1.7);
    return !still || Math.abs(st.lift - st.want) > 0.004;
  });
  useEffect(() => {
    fx2.current = mountMagazine(canvas.current, photos, projects, () => wake()); wake();
    return () => { fx2.current.destroy(); fx2.current = null; };
  }, [photos, theme]);
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; st.want = 0; st.lift = 0; },
    drag({ dx }) { st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / (frame.current.offsetWidth * 0.95))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to = Math.round(st.to) + step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover() { st.want = 1; wake(); }, leave() { st.want = 0; wake(); },
  });
  return (
    <div className="hp-stage-box">
      <img className="hp-img hp-ghost" {...pic(photos[i])} alt={alt(photos, i)} />
      <canvas ref={canvas} className="hp-stage-canvas" aria-hidden="true" />
      <div className="hp-hit hp-grab" {...drag} />
    </div>
  );
}

// ─── 15 · Boarding pass ─────────────────────────────────────────────
const BARS = /* @__PURE__ */ Array.from({ length: 46 }, (_, k) => 1 + ((k * 7 + 3) % 5) * 0.7);
function PassTop({ photo, no, label }) {
  return (
    <div className="hp-pass-top">
      <div className="hp-pass-band"><b>Boarding pass</b><span>AK {String(no + 1).padStart(2, '0')}</span></div>
      <div className="hp-pass-pic"><img {...pic(photo)} alt={label} draggable="false" /></div>
      <div className="hp-pass-route"><div><b>BOM</b><span>Mumbai</span></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 13.500 22 5l-5.500 15-4-6.500z" /></svg><div><b>SFO</b><span>San Francisco</span></div></div>
      <dl><div><dt>Passenger</dt><dd>Kale / Aakar</dd></div><div><dt>Class</dt><dd>Product</dd></div></dl>
    </div>
  );
}
const PassStub = ({ photo }) => (
  <div className="hp-pass-stub"><div><span>Now boarding</span><b>{photo.label || 'Next product'}</b></div><i aria-hidden="true">{BARS.map((w, k) => <u key={k} style={{ flexGrow: w }} />)}</i></div>
);
export function Pass({ photos, i, go, scroll, frame }) {
  const n = photos.length;
  const [shown, setShown] = useState(i), [feed, setFeed] = useState(0);
  const body = useRef(null), stub = useRef(null), planes = useRef([]), trail = useRef(null), path = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, tear: 0, want: 0, gone: 0, v: 0, next: i, out: false }).current;
  st.next = i;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    const s = clamp01((st.p - 0.02) / 0.6), h = body.current.offsetHeight, w = body.current.offsetWidth;
    // The stub: hangs, flaps, tears off and falls.
    let busy = false;
    if (st.out) {
      st.v += 3400 * dt; st.gone += st.v * dt; busy = true;
      if (st.gone > H) { st.out = false; st.gone = st.v = st.tear = st.want = 0; setShown(st.next); setFeed((f) => f + 1); }
    } else { st.tear = chase(st.tear, st.want, 12, dt); if (Math.abs(st.tear - st.want) > 0.003) busy = true; }
    const g = st.gone;
    stub.current.style.transform = `translate(${g * 0.12}px, ${g}px) rotate(${(st.tear * 15 + g * 0.06).toFixed(2)}deg)`;
    body.current.style.setProperty('--drop', st.out ? `${Math.max(0, g - 160) * 1.05}px` : '0px');
    // The pass becomes a paper plane.
    fade((s - 0.1) * 3);
    body.current.style.visibility = s > 0 ? 'hidden' : '';
    trail.current.style.opacity = s > 0 ? 1 : 0;
    if (s > 0) {
      const key = `${W}x${H}x${fx}x${fy}`;
      if (st.key !== key) {
        st.key = key; const x = fx + fw / 2, y = fy + fh / 2;
        path.current.setAttribute('d', narrow
          ? `M${x} ${y} C${W * 0.95} ${y + H * 0.1} ${W * 0.95} ${H * 0.62} ${W * 0.6} ${H * 0.62} S${W * 0.1} ${H * 0.5} ${W * 0.3} ${H * 0.72} S${W * 0.9} ${H * 0.86} ${W * 1.3} ${H * 0.74}`
          : `M${x} ${y} C${x + W * 0.12} ${y + H * 0.2} ${W * 0.74} ${H * 0.86} ${W * 0.56} ${H * 0.74} S${W * 0.46} ${H * 0.54} ${W * 0.38} ${H * 0.74} S${W * 0.2} ${H * 0.94} ${-W * 0.14} ${H * 0.74}`);
        trail.current.setAttribute('d', path.current.getAttribute('d')); st.len = path.current.getTotalLength();
      }
      const flaps = ease(clamp01(s / 0.2)), wings = ease(clamp01((s - 0.14) / 0.2));
      planes.current.forEach((el, k) => {
        if (!el) return;
        const fly = clamp01((s - 0.26 - k * 0.075) / 0.62), u = fly * st.len;
        if (k && !fly) { el.style.visibility = 'hidden'; return; }
        const a = path.current.getPointAtLength(u), b = path.current.getPointAtLength(Math.min(st.len, u + 6)), c = path.current.getPointAtLength(Math.min(st.len, u + 70));
        const head = Math.atan2(b.y - a.y, b.x - a.x), bend = Math.sin(Math.atan2(c.y - a.y, c.x - a.x) - head);
        const go1 = ease(clamp01((s - 0.2 - k * 0.075) / 0.12)), size = lerp(1, (narrow ? 165 : 250) / h, k ? 1 : go1) * (k ? 0.72 : 1);
        el.style.visibility = 'visible';
        el.style.width = `${w}px`; el.style.height = `${h}px`; el.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`; el.style.setProperty('--a', `${w / 2}px`);
        el.style.transform = `translate(${(a.x - fx - fw / 2).toFixed(1)}px, ${(a.y - fy - fh / 2).toFixed(1)}px) perspective(1400px) scale(${size.toFixed(3)}) rotateZ(${((head + Math.PI / 2) * (k ? 1 : go1)).toFixed(3)}rad) rotateX(${(24 * go1).toFixed(1)}deg) rotateY(${(-bend * 50 * go1).toFixed(1)}deg)`;
        const turn = Math.cos((k ? 1 : flaps) * Math.PI); el.style.setProperty('--up', Math.max(0, turn).toFixed(3)); el.style.setProperty('--over', Math.max(0, -turn).toFixed(3)); el.style.setProperty('--wing', `${(k ? 1 : wings) * 30}deg`);
        // The second fold: from a house shape to a narrow dart.
        const edge = lerp(w / 2, h, k ? 1 : wings); el.style.setProperty('--cut', `${edge}px`); el.style.setProperty('--pt', w / 2 / edge);
        if (!k) { trail.current.style.strokeDasharray = `${Math.max(0, u - h * size * 0.5)} ${st.len * 2}`; }
      });
    } else planes.current.forEach((el) => { if (el) el.style.visibility = 'hidden'; });
    return busy;
  });
  useEffect(() => { if (i !== shown && !st.out) { st.out = true; st.gone = 0; st.v = 120; wake(); } }, [i, shown]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    drag({ dx }) { st.want = st.tear = Math.max(-1, Math.min(1.3, dx / 90)); wake(); },
    end(d) { st.want = 0; const step = d.tapped ? 0 : swiped(d, 360); if (step) go(i + step); wake(); },
    tap() { st.want = 1; go(i + 1); },
    hover() { st.want = 0.28; wake(); }, leave() { st.want = 0; wake(); },
  });
  const half = (ph, k, side) => (
    <div className={`hp-half is-${side}`}>
      {k ? <img {...pic(ph)} alt="" /> : <div className="hp-pass-sheet"><PassTop photo={ph} no={shown} label="" /></div>}
      <i />
    </div>
  );
  return (
    <div className="hp-stage-box">
      <svg className="hp-stage-svg" aria-hidden="true"><defs><mask id="hp-trail" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="9000" height="9000"><path ref={trail} className="hp-trail-mask" /></mask></defs><path ref={path} className="hp-trail" mask="url(#hp-trail)" /></svg>
      <div className="hp-pass-feed">
        <div className="hp-pass hp-grab" key={feed} data-fed={feed || undefined} ref={body} {...drag}>
          <PassTop photo={photos[shown] || photos[i]} no={shown} label={alt(photos, Math.min(shown, n - 1))} />
          <div className="hp-pass-tear" ref={stub}><PassStub photo={photos[shown] || photos[i]} /></div>
        </div>
      </div>
      {Array.from({ length: n }, (_, k) => mod(shown + k, n)).map((q, k) => (
        <div key={k} className="hp-plane" ref={(el) => { planes.current[k] = el; }} aria-hidden="true">{half(photos[q], k, 'l')}{half(photos[q], k, 'r')}</div>
      ))}
    </div>
  );
}

// ─── 16 · Trading card ──────────────────────────────────────────────
function CardFace({ photo, no, of, label }) {
  return (
    <div className="hp-holo">
      <div className="hp-holo-head"><b>Aakar Kale</b><span>PM</span></div>
      <div className="hp-holo-art">
        <img className="hp-holo-bg" {...pic(photo)} alt={label} draggable="false" />
        <i className="hp-holo-foil" />
        {photo.cut && <img className="hp-holo-cut" {...cutout(photo)} alt="" draggable="false" />}
      </div>
      <p><b>Evolved from Founder</b></p>
      <p><b>Clarity</b> Turns ambiguity into outcomes.</p>
      <small><span>{photo.label || 'San Francisco'}</span><span>{no + 1}/{of}</span></small>
      <i className="hp-holo-glare" />
    </div>
  );
}
export function Card({ photos, i, go, scroll, frame }) {
  const n = photos.length, main = useRef(null), rest = useRef([]), fade = useCopyFade(frame);
  const [face, setFace] = useState(i);
  const st = useRef({ p: 0, pos: i, v: 0, to: i, rx: 0, ry: 0, tx: 0, ty: 0, from: null, face: i, sway: 2.4 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    if (st.from === null) { st.v += ((st.to - st.pos) * 52 - st.v * 12) * dt; st.pos += st.v * dt; }
    const still = st.from === null && Math.abs(st.to - st.pos) < 0.001 && Math.abs(st.v) < 0.01;
    if (still) { st.pos = st.to; st.v = 0; }
    // After each turn the card sways once, so the foil catches the light
    // on phones too, where there is no cursor.
    st.sway = Math.max(0, st.sway - dt);
    const idle = st.held || st.hover ? 0 : Math.sin((2.4 - st.sway) * 2.618) * Math.min(1, st.sway);
    st.rx = chase(st.rx, st.ty, 9, dt); st.ry = chase(st.ry, st.tx + idle * 0.8, 9, dt);
    const near = Math.round(st.pos); if (near !== st.face) { st.face = near; setFace(near); }
    const s = ease(clamp01((st.p - 0.02) / 0.36)), ch = main.current.offsetHeight, cw = main.current.offsetWidth;
    const arc = Math.min(narrow ? 13 : 11, 62 / n), size = narrow ? Math.min(0.62, (W * 0.4) / cw) : 0.68, R = ch * size * (narrow ? 1.9 : 2.3);
    const hx = W / 2 - fx - fw / 2, hy = Math.min(H - ch * size * 0.34, st.p * H + view() * (narrow ? 0.56 : 0.5)) - fy - fh / 2;
    const here = mod(near, n);
    const put = (el, k, turn) => {
      const a = (k - (n - 1) / 2) * arc * s, r = (a * Math.PI) / 180;
      const x = (hx + Math.sin(r) * R) * s, y = (hy + (1 - Math.cos(r)) * R) * s;
      el.style.zIndex = k + 1;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotateZ(${a.toFixed(2)}deg) scale(${lerp(1, size, s).toFixed(3)}) rotateX(${(-st.rx * 17).toFixed(2)}deg) rotateY(${(st.ry * 21 + turn).toFixed(2)}deg)`;
      const shine = s ? ((st.p * 3 + k * 0.18) % 1.4) - 0.2 : 0;
      el.style.setProperty('--mx', lerp(0.5 + st.ry * 0.5, shine, s).toFixed(3)); el.style.setProperty('--my', (0.5 + st.rx * 0.5).toFixed(3));
      el.style.setProperty('--hot', Math.min(1, 0.35 + Math.hypot(st.rx, st.ry) * 0.9 + s * 0.4).toFixed(3));
    };
    put(main.current, here, (st.pos - near) * 360);
    main.current.style.setProperty('--dx', (-st.ry * 9).toFixed(1)); main.current.style.setProperty('--dy', (-st.rx * 7).toFixed(1));
    rest.current.forEach((el, k) => { if (!el) return; el.style.visibility = s && k !== here ? 'visible' : 'hidden'; if (s && k !== here) put(el, k, 0); });
    fade(s * 1.6);
    return !still || st.sway > 0 || Math.abs(st.rx - st.ty) + Math.abs(st.ry - st.tx) > 0.003;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); st.sway = 2.4; wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  useTilt((x, y) => { if (!st.held) { st.tx = x; st.ty = y; st.hover = true; wake(); } });
  const lean = (e) => { const r = frame.current.getBoundingClientRect(); st.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)); st.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)); };
  const drag = useDrag({
    start() { st.from = st.pos; st.held = true; },
    drag({ dx, e }) { const turn = dx / (frame.current.offsetWidth * 1.15); st.pos = st.from - Math.max(-0.95, Math.min(0.95, turn)); st.v = 0; lean(e); wake(); },
    end(d) { st.from = null; st.held = false; if (!st.hover) st.tx = st.ty = 0; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover(e) { st.hover = true; lean(e); wake(); }, leave() { st.hover = false; st.tx = st.ty = 0; wake(); },
  });
  return (
    <div className="hp-cards hp-grab" {...drag}>
      {photos.map((ph, k) => <div key={k} className="hp-holo-pos" ref={(el) => { rest.current[k] = el; }} aria-hidden="true"><CardFace photo={ph} no={k} of={n} label="" /></div>)}
      <div className="hp-holo-pos" ref={main}><CardFace photo={photos[mod(face, n)]} no={mod(face, n)} of={n} label={alt(photos, mod(face, n))} /><div className="hp-holo-back"><b>AK</b></div></div>
    </div>
  );
}

// ─── 17 · Photo cube ────────────────────────────────────────────────
const AXIS = [-1, 0, 1];
const PIECES = AXIS.flatMap((y) => AXIS.flatMap((x) => AXIS.map((z) => ({ x, y, z })))).filter(({ x, y, z }) => x || y || z);
// Which column of side f's picture a piece shows: front, right, back, left.
const COLUMN = [({ x }) => x + 1, ({ z }) => 1 - z, ({ x }) => 1 - x, ({ z }) => z + 1];
const ON = [({ z }) => z === 1, ({ x }) => x === 1, ({ z }) => z === -1, ({ x }) => x === -1];
const chance = (k, a) => { const v = Math.sin(k * 91.7 + a * 47.3) * 43758.5; return (v - Math.floor(v)) * 2 - 1; };
export function Cube({ photos, i, go, scroll, frame }) {
  const n = photos.length, cube = useRef(null), layers = useRef([]), pieces = useRef([]), floor = useRef(null), fade = useCopyFade(frame);
  const [turn, setTurn] = useState(i);
  const st = useRef({ p: 0, pos: [i, i, i], v: [0, 0, 0], to: i, turn: i, from: null, rx: 0, ry: 0, tx: 0, ty: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    let busy = false;
    const spring = [[95, 15], [62, 12.5], [40, 10.5]];
    AXIS.forEach((_, l) => {
      const goal = st.from === null ? st.to : st.now, [k, c] = spring[l];
      st.v[l] += ((goal - st.pos[l]) * k - st.v[l] * c) * dt; st.pos[l] += st.v[l] * dt;
      if (Math.abs(goal - st.pos[l]) + Math.abs(st.v[l]) > 0.002) busy = true; else st.pos[l] = goal;
    });
    st.rx = chase(st.rx, st.ty, 8, dt); st.ry = chase(st.ry, st.tx, 8, dt);
    const near = Math.round(st.pos[1]); if (near !== st.turn) { st.turn = near; setTurn(near); }
    const size = Math.min(fw * 0.7, fh * 0.66), c = size / 3;
    const mix = ease(clamp01((st.p - 0.02) / 0.3)), burst = ease(clamp01((st.p - 0.2) / 0.42));
    cube.current.style.setProperty('--c', `${c.toFixed(2)}px`);
    const dx = (W / 2 - fx - fw / 2) * mix, dy = Math.max(0, Math.min(H - size * 0.85, st.p * H + view() * 0.5) - fy - fh / 2) * mix;
    cube.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotateX(${(-21 - st.rx * 16).toFixed(2)}deg) rotateY(${(-27 + st.ry * 22 + mix * 42 + burst * 30).toFixed(2)}deg)`;
    floor.current.style.opacity = 1 - mix; fade(mix * 1.6);
    const scramble = [90, -90, 180];
    layers.current.forEach((el, l) => { if (el) el.style.transform = `rotateY(${(-90 * st.pos[l] + scramble[l] * mix).toFixed(2)}deg)`; });
    if (burst || st.burst) pieces.current.forEach((el, k) => {
      const q = PIECES[k], far = burst * (narrow ? 0.62 : 1.15);
      el.style.transform = `translate3d(${((q.x * (1 + far) + chance(k, 1) * far * 0.34) * c).toFixed(1)}px, ${((q.y * (1 + far) + chance(k, 2) * far * 0.34) * c).toFixed(1)}px, ${((q.z * (1 + far * 0.7)) * c).toFixed(1)}px) rotateX(${(chance(k, 3) * 34 * burst).toFixed(1)}deg) rotateY(${(chance(k, 4) * 34 * burst).toFixed(1)}deg)`;
    });
    st.burst = burst;
    return busy || Math.abs(st.rx - st.ty) + Math.abs(st.ry - st.tx) > 0.003;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  useTilt((x, y) => { st.tx = x * 0.7; st.ty = y * 0.7; wake(); });
  const drag = useDrag({
    start() { st.from = st.to; st.now = st.to; },
    drag({ dx }) { st.now = st.from - dx / (frame.current.offsetWidth * 0.62); wake(); },
    end(d) { const k = Math.round(st.now - d.v * 0.5); st.from = null; if (!d.tapped && !d.cancelled) { st.to = k; go(k); } wake(); },
    tap() { go(i + 1); },
    hover(e) { const r = frame.current.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width) * 2 - 1; st.ty = ((e.clientY - r.top) / r.height) * 2 - 1; wake(); },
    leave() { st.tx = st.ty = 0; wake(); },
  });
  // Four sides, any number of photos: each side holds the picture for the turn
  // it will next face you, and changes while it is out of sight.
  const shows = [0, 1, 2, 3].map((f) => { let t = turn - 1; while (mod(t, 4) !== f) t += 1; return photos[mod(t, n)]; });
  return (
    <div className="hp-cube-rig hp-grab" {...drag}>
      <span className="hp-cube-floor" ref={floor} />
      <img className="hp-img hp-ghost" {...pic(photos[i])} alt={alt(photos, i)} />
      <div className="hp-cube" ref={cube} aria-hidden="true">
        {AXIS.map((y, l) => (
          <div key={l} className="hp-cube-layer" ref={(el) => { layers.current[l] = el; }}>
            {PIECES.map((q, k) => q.y === y && (
              <div key={k} className="hp-piece" ref={(el) => { pieces.current[k] = el; }} style={{ transform: `translate3d(calc(var(--c) * ${q.x}), calc(var(--c) * ${q.y}), calc(var(--c) * ${q.z}))` }}>
                {[0, 1, 2, 3].map((f) => (
                  <i key={f} style={{ transform: `rotateY(${f * 90}deg) translateZ(calc(var(--c) / 2))` }}>
                    {ON[f](q) && <b style={{ backgroundImage: `url(${shows[f].src})`, '--col': COLUMN[f](q), '--row': q.y + 1, '--up': Math.max(0, Math.min(0.75, (shows[f].face || [0.5, 0.3])[1] * 3.75 - 1.3)) }} />}
                  </i>
                ))}
                <i style={{ transform: 'rotateX(90deg) translateZ(calc(var(--c) / 2))' }}>{y === -1 && <b className="is-top" />}</i>
                <i style={{ transform: 'rotateX(-90deg) translateZ(calc(var(--c) / 2))' }}>{y === 1 && <b className="is-low" />}</i>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
