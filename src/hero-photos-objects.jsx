// ====================================================================
// Photo hero, options 13 and 15: things you can hold. Each one works with a
// swipe and a tap; hover is a bonus.
//   badge     a conference badge on a lanyard; scroll hangs the whole team up
//   pass      a boarding pass; tear the stub, scroll folds it into a plane
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, ease, lerp, mod, pic } from './hero-kit.js';
import { box, swiped, useCopyFade, useDrag, useLoop, useScroll } from './hero-hooks.js';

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
