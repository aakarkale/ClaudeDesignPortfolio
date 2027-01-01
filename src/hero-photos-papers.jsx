// ====================================================================
// Photo hero, options 23 to 27: paper and plastic with a name on it. Same
// props as the rest (hero-photos.jsx). Swipe and tap first; hover is a bonus.
//   wallet    one card per thing Aakar is; scroll tips the wallet over
//   passport  swipe turns the page; scroll stamps every city so far
//   postcard  tossed like a coin; scroll turns it over and writes the message
//   receipt   prints a portrait; scroll prints the whole career
//   booth     pull the curtain for the next pose; scroll drops the strips
// The facts on them come from src/data.js. Keep the two in step.
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, dither, ease, lerp, mod, nearestTurn, pic, rnd, spots, two } from './hero-kit.js';
import { box, swiped, useCopyFade, useDrag, useImages, useLoop, useScroll } from './hero-hooks.js';

const view = () => window.innerHeight;
// A springy position that follows st.to, or the finger while st.from is set.
function settle(st, dt, k = 52, c = 12) {
  if (st.from === null) { st.v += ((st.to - st.pos) * k - st.v * c) * dt; st.pos += st.v * dt; }
  const still = st.from === null && Math.abs(st.to - st.pos) < 0.001 && Math.abs(st.v) < 0.01;
  if (still) { st.pos = st.to; st.v = 0; }
  return still;
}

// ─── 23 · Wallet ────────────────────────────────────────────────────
const ROLES = [
  ['Product manager', '10+ years in tech', '#ffd84d'], ['Ex-founder', 'Bookmarked, 2014 to 2017', '#ff7a59'],
  ['Drone pilot', 'FAA Part 107', '#7cc6ff'], ['Marathon runner', '26.2 miles at a time', '#8fe3b0'],
  ['Videographer', 'Find me on YouTube', '#c9a7ff'], ['Data engineer', 'T-Mobile, 2019', '#ffb3c7'], ['Student', 'Two master’s degrees', '#f2e6c9'],
];
// Where a card sits behind the pocket, by how far back it is: x, y, turn.
const POSE = [[0, 0, 0], [0.13, 0.035, 9], [-0.13, 0.04, -9], [0.05, 0.05, 4], [-0.05, 0.06, -4]];
const pose = (r) => { const at = (k) => POSE[Math.min(POSE.length - 1, k)], a = at(Math.floor(r)), b = at(Math.floor(r) + 1); return a.map((v, k) => lerp(v, b[k], r % 1)); };
const fall = (t) => (t < 0.72 ? (t / 0.72) ** 2 : 1 - 0.07 * Math.sin(((t - 0.72) / 0.28) * Math.PI));
export function Wallet({ photos, i, go, scroll, frame }) {
  const n = photos.length, cards = useRef([]), clip = useRef(null), pocket = useRef(null), behind = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, pos: i, v: 0, to: i, from: null, lift: 0, want: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, V = view();
    const still = settle(st, dt, 44, 11.5);
    st.lift = chase(st.lift, st.want, 10, dt);
    const s = clamp01((st.p - 0.02) / 0.44), tip = ease(clamp01(s / 0.36)), turn = tip * 2.6;
    const ch = fh * 0.85, cw = Math.min(fw * 0.86, ch * 0.82);
    // The wallet swings up to the middle and turns over; its cards go with it.
    const ox = fx + fw / 2, oy = fy + fh * 0.84, wx = lerp(ox, W / 2, tip), wy = lerp(oy, st.p * H + V * 0.2, tip), small = lerp(1, narrow ? 0.62 : 0.66, tip);
    for (const el of [pocket.current, behind.current]) el.style.transform = `translate(${(wx - ox).toFixed(1)}px, ${(wy - oy).toFixed(1)}px) rotate(${turn.toFixed(3)}rad) scale(${small.toFixed(3)})`;
    clip.current.style.clipPath = s ? 'none' : '';
    const land = spots(n, W, narrow), size = Math.min(narrow ? 0.66 : 0.72, (land[0].wide * (narrow ? 0.96 : 0.92)) / cw);
    cards.current.forEach((el, k) => {
      if (!el || k >= n) return;
      const rel = mod(k - st.pos, n), leaving = rel > n - 1 ? n - rel : 0, back = leaving ? Math.max(0, n - 1) * leaving : rel;
      const [px, py, pr] = pose(Math.min(back, 4)), open = 1 + st.lift * 0.5, first = Math.max(0, 1 - back);
      const x0 = px * cw * open, y0 = py * fh - fh * 0.395 - first * st.lift * fh * 0.045 + Math.sin(Math.PI * leaving) * ch;
      const a = Math.cos(turn), b = Math.sin(turn), sx = wx + (x0 * a - y0 * b) * small, sy = wy + (x0 * b + y0 * a) * small;
      const q = Math.round(mod(k - st.to, n)), t = clamp01((s - 0.3 - q * 0.055) / 0.44), d = fall(t), at = land[q];
      const ly = H - ch * size * (at.rows > 1 ? (at.row ? 0.56 : 1.34) : 0.62) - 18;
      el.style.width = `${cw}px`; el.style.height = `${ch}px`;
      el.style.zIndex = leaving && leaving < 0.5 ? 60 : 50 - Math.round(back * 10) + (t ? 20 + q : 0);
      el.style.transform = `translate(${(lerp(sx, at.x, ease(t)) - fx - cw / 2).toFixed(1)}px, ${(lerp(sy, ly, d) - fy - ch / 2).toFixed(1)}px) rotate(${lerp(pr * open + (turn * 180) / Math.PI, (rnd(q, 3) - 0.5) * 22 + 360 * Math.round(tip), ease(t)).toFixed(2)}deg) scale(${lerp(small, size, t).toFixed(3)})`;
      el.style.visibility = back > 4.5 && !s ? 'hidden' : 'visible';
    });
    const empty = clamp01((s - 0.6) / 0.16); pocket.current.style.opacity = behind.current.style.opacity = 1 - empty;
    fade(s * 2.6);
    return !still || Math.abs(st.lift - st.want) > 0.004;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; },
    drag({ dx }) { st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / (frame.current.offsetWidth * 0.9))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover() { st.want = 1; wake(); }, leave() { st.want = 0; wake(); },
  });
  return (
    <div className="hp-rig hp-grab" {...drag}>
      <div className="hp-wallet-back" ref={behind} />
      <div className="hp-wallet-cards" ref={clip}>
        {photos.map((ph, k) => {
          const [role, note, tone] = ROLES[k % ROLES.length];
          return (
            <div key={k} className="hp-wcard" ref={(el) => { cards.current[k] = el; }} style={{ '--tone': tone }} aria-hidden={k !== i || undefined}>
              <div className="hp-wcard-head"><b>{role}</b><span>{two(k)}</span></div>
              <div className="hp-wcard-pic"><img {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" /></div>
              <div className="hp-wcard-foot"><b>Aakar Kale</b><span>{note}</span></div>
            </div>
          );
        })}
      </div>
      <div className="hp-wallet" ref={pocket}><b>AK</b></div>
    </div>
  );
}

// ─── 24 · Passport ──────────────────────────────────────────────────
// Every city so far, oldest first: city, what for, year, ink, shape.
const CITIES = [
  ['Mumbai', 'Founder', '2014', '#e4572e', 'round'], ['Mumbai', 'Project manager', '2017', '#3f86e8', 'box'],
  ['Santa Clara', 'Master’s degree', '2018', '#2c9f72', 'eight'], ['Bellevue', 'Data engineering', '2019', '#9a6cf0', 'round'],
  ['San Francisco', 'Consultant', '2021', '#e4572e', 'box'], ['San Jose', 'Product manager', '2023', '#3f86e8', 'eight'],
];
const LATEST = [4, 5, 3, 2, 0, 1];
function Stamp({ city, hold, className = '' }) {
  const [name, why, year, ink, shape] = city;
  return (
    <svg ref={hold} className={`hp-stamp ${className}`} viewBox="0 0 240 160" style={{ color: ink }} aria-hidden="true">
      {shape === 'round' && <><ellipse cx="120" cy="80" rx="113" ry="74" /><ellipse cx="120" cy="80" rx="104" ry="65" className="is-thin" /></>}
      {shape === 'box' && <><rect x="7" y="12" width="226" height="136" rx="12" /><rect x="15" y="20" width="210" height="120" rx="7" className="is-thin" /></>}
      {shape === 'eight' && <><path d="M48 8h144l40 40v64l-40 40H48L8 112V48z" /><path d="M52 17h136l35 35v56l-35 35H52l-35-35V52z" className="is-thin" /></>}
      <text x="120" y="50">{why}</text>
      <text x="120" y={80 + Math.min(36, 320 / name.length) * 0.36} className="is-big" style={{ fontSize: Math.min(36, 320 / name.length) }}>{name}</text>
      <text x="120" y="124">{year}</text>
    </svg>
  );
}
const ROUTE = [[0.17, 0.28], [0.12, 0.55], [0.27, 0.79], [0.73, 0.79], [0.88, 0.55], [0.83, 0.28]];
const ROUTE_PHONE = [[0.27, 0.15], [0.72, 0.21], [0.28, 0.285], [0.72, 0.72], [0.28, 0.785], [0.72, 0.86]];
export function Passport({ photos, i, go, scroll, frame }) {
  const n = photos.length, pages = useRef([]), cover = useRef(null), book = useRef(null), stamps = useRef([]), path = useRef(null), dots = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, pos: i, v: 0, to: i, from: null, lift: 0, want: 0, pop: CITIES.map(() => 0) }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    const still = settle(st, dt, 40, 12);
    st.lift = chase(st.lift, st.want, 9, dt);
    const base = Math.floor(st.pos + 1e-4), part = clamp01(st.pos - base), bend = Math.max(part, part < 0.02 ? st.lift * 0.14 : 0);
    pages.current.forEach((el, k) => {
      if (!el || k >= n) return;
      const top = k === mod(base, n), under = k === mod(base + 1, n) && !top;
      el.style.visibility = top || (under && bend > 0.001) ? 'visible' : 'hidden';
      el.style.zIndex = top ? 2 : 1;
      el.style.transform = top && n > 1 ? `perspective(1500px) rotateY(${(-bend * 112).toFixed(2)}deg)` : '';
      el.style.opacity = top ? 1 - clamp01((bend - 0.78) / 0.2) : 1;
      el.style.setProperty('--shade', top ? (bend * 0.7).toFixed(3) : ((1 - bend) * 0.4).toFixed(3));
      // The ink lands once the page is flat, and comes off when it lifts.
      el.toggleAttribute('data-inked', top && part < 0.05);
    });
    const s = ease(clamp01((st.p - 0.02) / 0.24)), shut = ease(clamp01((st.p - 0.04) / 0.2)), pw = book.current.offsetWidth;
    const size = lerp(1, Math.min((H * (narrow ? 0.34 : 0.56)) / fh, (W * 0.5) / pw), s);
    book.current.style.transform = `translate(${((W / 2 - fx - fw / 2) * s).toFixed(1)}px, ${((H * (narrow ? 0.505 : 0.5) - fy - fh / 2) * s).toFixed(1)}px) scale(${size.toFixed(3)}) rotate(${(-4 * s).toFixed(2)}deg)`;
    cover.current.style.visibility = shut ? 'visible' : 'hidden';
    cover.current.style.transform = `perspective(1500px) rotateY(${(-110 * (1 - shut)).toFixed(2)}deg)`;
    const route = narrow ? ROUTE_PHONE : ROUTE, key = `${W} ${H}`;
    if (st.key !== key) {
      st.key = key;
      const pts = route.map(([x, y]) => [x * W, y * H]);
      path.current.setAttribute('d', pts.slice(1).reduce((d, [x, y], k) => { const [a, b] = pts[k]; return `${d}S${((a + x) / 2).toFixed(0)} ${(y + (b - y) * 0.1).toFixed(0)} ${x} ${y}`; }, `M${pts[0]}`));
      dots.current.setAttribute('d', path.current.getAttribute('d')); st.len = path.current.getTotalLength();
    }
    let busy = false;
    const reach = (st.p - 0.2) / 0.6 * CITIES.length;
    st.pop.forEach((was, k) => {
      const goal = reach > k + 0.25 ? 1 : 0, el = stamps.current[k];
      st.pop[k] = chase(was, goal, goal ? 17 : 12, dt);
      if (Math.abs(goal - st.pop[k]) > 0.004) busy = true; else st.pop[k] = goal;
      const v = st.pop[k], [x, y] = route[k];
      el.style.visibility = v > 0.02 ? 'visible' : 'hidden'; el.style.opacity = clamp01(v * 1.3);
      el.style.transform = `translate(${(x * W).toFixed(1)}px, ${(y * H).toFixed(1)}px) translate(-50%, -50%) rotate(${((rnd(k, 5) - 0.5) * 30).toFixed(1)}deg) scale(${lerp(2.1, 1, v).toFixed(3)})`;
    });
    dots.current.style.opacity = s;
    path.current.style.strokeDashoffset = (1 - clamp01((reach - 0.2) / (CITIES.length - 1))) * st.len; path.current.style.strokeDasharray = st.len;
    fade(s * 1.7);
    return !still || busy || Math.abs(st.lift - st.want) > 0.004;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; st.want = 0; st.lift = 0; },
    drag({ dx }) { st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / (frame.current.offsetWidth * 0.95))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover() { st.want = 1; wake(); }, leave() { st.want = 0; wake(); },
  });
  return (
    <div className="hp-stage-box">
      <svg className="hp-stage-svg" aria-hidden="true"><defs><mask id="hp-route" maskUnits="userSpaceOnUse" x="-500" y="-500" width="9000" height="9000"><path className="hp-trail-mask is-route" ref={path} /></mask></defs><path ref={dots} className="hp-trail" mask="url(#hp-route)" /></svg>
      <div className="hp-book hp-grab" ref={book} {...drag}>
        <i className="hp-book-back" />
        {photos.map((ph, k) => (
          <div key={k} className="hp-visa" ref={(el) => { pages.current[k] = el; }} aria-hidden={k !== i || undefined}>
            <div className="hp-visa-head"><b>Passport</b><span>AK {two(k)}</span></div>
            <div className="hp-visa-pic"><img {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" /></div>
            <dl><div><dt>Name</dt><dd>Aakar Kale</dd></div></dl>
            <p aria-hidden="true">P&lt;KALE&lt;&lt;AAKAR&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;<br />SENIOR&lt;PRODUCT&lt;MANAGER&lt;&lt;SF&lt;&lt;</p>
            <Stamp city={CITIES[LATEST[k % LATEST.length]]} className="is-page" />
          </div>
        ))}
        <div className="hp-book-cover" ref={cover} aria-hidden="true"><span>San Francisco</span><b>AK</b><span>Passport</span></div>
      </div>
      {CITIES.map((c, k) => <Stamp key={k} city={c} className="is-loose" hold={(el) => { stamps.current[k] = el; }} />)}
    </div>
  );
}

// ─── 25 · Postcard ──────────────────────────────────────────────────
const NOTE = ['Hi there!', 'Ten years in tech,', 'six in product. I turn', 'ambiguity into outcomes.', 'Wish you were hiring.', 'Aakar'];
const DEEP = /* @__PURE__ */ Array.from({ length: 7 }, (_, k) => 7 - k);
export function Postcard({ photos, i, go, scroll, frame }) {
  const n = photos.length, rig = useRef(null), lines = useRef([]), pen = useRef(null), stuck = useRef(null), mark = useRef(null), fade = useCopyFade(frame);
  const [face, setFace] = useState(i), [day] = useState(() => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' }));
  const st = useRef({ p: 0, pos: i, v: 0, to: i, from: null, face: i, rx: 0, ry: 0, tx: 0, ty: 0 }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    const still = settle(st, dt, 34, 10);
    st.rx = chase(st.rx, st.ty, 9, dt); st.ry = chase(st.ry, st.tx, 9, dt);
    const near = Math.round(st.pos); if (near !== st.face) { st.face = near; setFace(near); }
    const s = ease(clamp01((st.p - 0.02) / 0.24)), w0 = Math.min(fw, fh * 0.8), toss = Math.sin(Math.PI * clamp01(Math.abs(st.pos - near) * 2));
    const w1 = narrow ? W * 0.9 : Math.min(W * 0.62, 860, H * 1.02), h1 = narrow ? Math.min(H * 0.62, w1 * 1.36) : w1 * 0.64;
    const w = lerp(w0, w1, s), h = lerp(fh, h1, s), el = rig.current;
    el.style.width = `${w.toFixed(1)}px`; el.style.height = `${h.toFixed(1)}px`; el.style.margin = `${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px`;
    el.style.transform = `translate(${((W / 2 - fx - fw / 2) * s).toFixed(1)}px, ${((H * 0.52 - fy - fh / 2) * s - toss * fh * 0.1).toFixed(1)}px) perspective(1500px) scale(${(1 + toss * 0.05).toFixed(3)}) rotateX(${((st.pos - near) * 360 + 180 * s - st.rx * 12).toFixed(2)}deg) rotateY(${(st.ry * 16).toFixed(2)}deg) rotateZ(${(lerp(-2.5, 2, s)).toFixed(2)}deg)`;
    // Written a line at a time; out of sight on the back until then.
    const wrote = st.p < 0.03 ? NOTE.length : clamp01((st.p - 0.25) / 0.5) * NOTE.length, at = Math.min(NOTE.length - 1, Math.floor(wrote));
    lines.current.forEach((line, k) => { line.style.clipPath = `inset(-30% ${((1 - clamp01(wrote - k)) * 100).toFixed(1)}% -30% -5%)`; });
    const line = lines.current[at], busy = s > 0.9 && wrote < NOTE.length;
    pen.current.style.opacity = busy ? 1 : 0;
    if (busy) pen.current.style.transform = `translate(${(line.parentElement.offsetLeft + line.offsetLeft + line.offsetWidth * (wrote - at)).toFixed(1)}px, ${(line.parentElement.offsetTop + line.offsetTop + line.offsetHeight * (0.62 + Math.sin(wrote * 46) * 0.13)).toFixed(1)}px)`;
    stuck.current.toggleAttribute('data-on', st.p < 0.03 || st.p > 0.77); mark.current.toggleAttribute('data-on', st.p < 0.03 || st.p > 0.84);
    fade(s * 1.7);
    return !still || Math.abs(st.rx - st.ty) + Math.abs(st.ry - st.tx) > 0.003;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.from = st.pos; },
    drag({ dx }) { st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / (frame.current.offsetWidth * 1.15))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
    hover(e) { const r = frame.current.getBoundingClientRect(); st.tx = ((e.clientX - r.left) / r.width) * 2 - 1; st.ty = ((e.clientY - r.top) / r.height) * 2 - 1; wake(); },
    leave() { st.tx = st.ty = 0; wake(); },
  });
  const at = mod(face, n), ph = photos[at];
  return (
    <div className="hp-rig">
      <div className="hp-post hp-grab" ref={rig} {...drag}>
        <div className="hp-post-front">
          <img {...pic(ph)} alt={alt(photos, at)} draggable="false" />
          <svg viewBox="0 0 400 150" aria-hidden="true">
            <defs><linearGradient id="hp-sunset" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffe36b" /><stop offset=".55" stopColor="#ff8a4c" /><stop offset="1" stopColor="#e8385f" /></linearGradient></defs>
            <text className="is-script" x="12" y="14">Greetings from</text>
            {DEEP.map((d) => <text key={d} className="is-deep" x={10 + d} y={134 + d} textLength="370" lengthAdjust="spacingAndGlyphs">THE BAY</text>)}
            <text className="is-face" x="10" y="134" textLength="370" lengthAdjust="spacingAndGlyphs">THE BAY</text>
          </svg>
        </div>
        <div className="hp-post-back">
          <div className="hp-post-note">{NOTE.map((t, k) => <span key={k} ref={(el) => { lines.current[k] = el; }}>{t}</span>)}</div>
          <div className="hp-post-side">
            <div className="hp-post-stamp" ref={stuck}><img {...pic(photos[mod(at + 1, n)])} alt="" /></div>
            <svg className="hp-post-mark" ref={mark} viewBox="0 0 200 90" aria-hidden="true"><circle cx="45" cy="45" r="41" /><circle cx="45" cy="45" r="27" /><text x="45" y="42">San Francisco</text><text x="45" y="54">{day}</text>{[20, 34, 48, 62].map((y) => <path key={y} d={`M92 ${y}q9-8 18 0t18 0 18 0 18 0 18 0 18 0`} />)}</svg>
            <address><span>Whoever has</span><span>the right problem</span><span>San Francisco, CA</span></address>
          </div>
          <svg className="hp-post-pen" ref={pen} viewBox="0 0 60 60" aria-hidden="true"><path d="M1 59 7 41 43 5q5-5 11 1t1 11L19 53z" /><path d="M1 59l6-18 12 12z" className="is-tip" /></svg>
        </div>
      </div>
    </div>
  );
}

// ─── 26 · Receipt ───────────────────────────────────────────────────
const ITEMS = (projects) => [
  ['Years in tech', '10+'], ['Years in product', '6'], ['Users served', '3M+'], ['Industries', '5'], ['Side projects', String(projects)], ['Patents filed', '1'], ['Drone license', '1'], ['Ambiguity', '0'],
];
const BARS = /* @__PURE__ */ Array.from({ length: 52 }, (_, k) => 1 + ((k * 7 + 3) % 5) * 0.7);
// A printed picture: one-bit, drawn small and shown with hard pixels.
function Print({ image, x, wide, tall }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!image) return;
    const c = ref.current; c.width = wide; c.height = tall;
    c.getContext('2d').drawImage(dither(image, wide, tall, x), 0, 0);
  }, [image, wide, tall]);
  return <canvas ref={ref} aria-hidden="true" />;
}
export function Receipt({ photos, i, go, scroll, frame, projects = 12 }) {
  const n = photos.length, [shown, setShown] = useState(i), [roll, setRoll] = useState(0), [ready, setReady] = useState(0);
  const rig = useRef(null), paper = useRef(null), shot = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, pull: 0, want: 0, gone: 0, v: 0, feed: 1, next: i, out: false }).current;
  st.next = i;
  const images = useImages(photos, 'src', () => setReady((v) => v + 1));
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, s = ease(clamp01((st.p - 0.02) / 0.2));
    const w = rig.current.offsetWidth, grow = narrow ? Math.min((W * 0.88) / w, 1.7) : Math.min(1.35, (H * 0.5) / w);
    const size = lerp(1, grow, s), mouth = rig.current.offsetHeight - 46;
    let busy = false;
    if (st.out) { // torn off: up and away, then the next one prints
      st.v += 4200 * dt; st.gone += st.v * dt; busy = true; paper.current.style.height = `${mouth}px`;
      if (st.gone > H * 0.9) { st.out = false; st.gone = st.v = st.pull = st.want = 0; st.feed = 0; st.key = ''; setShown(st.next); setRoll((r) => r + 1); }
    } else {
      st.pull = chase(st.pull, st.want, 12, dt); if (Math.abs(st.pull - st.want) > 0.003) busy = true;
      if (st.feed < 1) { st.feed = Math.min(1, st.feed + dt / 0.75); busy = true; }
    }
    // The paper comes up out of the printer in jerks, a line at a time.
    if (!st.out) paper.current.style.height = '';
    const full = paper.current.offsetHeight, more = clamp01((st.p - 0.14) / 0.74) * Math.max(0, full - mouth), line = 17;
    const feed = Math.min(full, mouth * st.feed) + more + st.pull * 16, step = st.feed < 1 || more ? Math.round(feed / line) * line : feed;
    paper.current.style.transform = `translate(${(st.gone * 0.1).toFixed(1)}px, ${(mouth - step - st.gone).toFixed(1)}px) rotate(${(st.pull * 1.6 + st.gone * 0.02).toFixed(2)}deg)`;
    rig.current.style.transform = `translate(${((W / 2 - fx - fw / 2) * s).toFixed(1)}px, ${((H - fy - fh - 8) * s).toFixed(1)}px) scale(${size.toFixed(3)})`;
    rig.current.toggleAttribute('data-busy', busy || st.p > 0.14);
    fade(s * 1.8);
    return busy;
  });
  useEffect(() => { if (i !== shown && !st.out) { st.out = true; st.gone = 0; st.v = 200; wake(); } }, [i, shown]);
  useEffect(() => { wake(); }, [ready, roll]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    drag({ dx }) { st.want = st.pull = Math.max(-3, Math.min(3, dx / 46)); wake(); },
    end(d) { st.want = 0; const step = d.tapped ? 0 : swiped(d, 340); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover() { st.want = 1; wake(); }, leave() { st.want = 0; wake(); },
  });
  const ph = photos[shown] || photos[i], rest = photos.map((_, k) => k).filter((k) => k !== shown).slice(0, 4);
  return (
    <div className="hp-rig">
      <div className="hp-till hp-grab" ref={rig} {...drag}>
        <div className="hp-till-clip">
          <div className="hp-slip" ref={paper}>
            <div className="hp-slip-top" ref={shot}>
              <b>Aakar Kale</b><span>Senior Product Manager</span>
              <div className="hp-slip-pic"><Print image={images.current[shown]} x={ph.x} wide={190} tall={196} /></div>
              <p><span>1 x {ph.label || 'Product manager'}</span><span>{two(shown)}/{two(n - 1)}</span></p>
            </div>
            <div className="hp-slip-rest" aria-hidden="true">
              <hr />{ITEMS(projects).map(([a, b]) => <p key={a}><span>{a}</span><i /><span>{b}</span></p>)}<hr />
              <p className="is-total"><span>Total</span><span>1 PM</span></p>
              {rest.length > 1 && <div className="hp-slip-more">{rest.map((k) => <Print key={k} image={images.current[k]} x={photos[k].x} wide={84} tall={104} />)}</div>}
              <em>{BARS.map((w, k) => <u key={k} style={{ flexGrow: w }} />)}</em>
              <strong>Customer copy</strong><small>Please pass this on to<br />your hiring manager.</small>
            </div>
          </div>
        </div>
        <div className="hp-till-body"><i /><span>AK-80</span></div>
      </div>
    </div>
  );
}

// ─── 27 · Photo booth ───────────────────────────────────────────────
const LOOKS = ['', 'is-mono', 'is-warm', 'is-mono', 'is-cool'];
export function Booth({ photos, i, go, scroll, frame }) {
  const n = photos.length, [shown, setShown] = useState(i);
  const curtain = useRef(null), flash = useRef(null), rig = useRef(null), strips = useRef([]), fade = useCopyFade(frame);
  const st = useRef({ p: 0, cover: 1, v: 0, next: i, shown: i, held: false, rest: 0.15, sway: 0, in: [0, 0, 0, 0, 0] }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, was = st.cover;
    const swap = st.next !== st.shown;
    if (!st.held) {
      if (swap) st.cover = Math.min(1, st.cover + dt * 3.6); else st.cover = chase(st.cover, st.rest, 7, dt);
      if (swap && st.cover >= 1) {
        st.shown = st.next; setShown(st.next);
        flash.current.getAnimations().forEach((a) => a.cancel());
        flash.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' });
      }
    }
    st.sway = chase(st.sway, Math.max(-1, Math.min(1, ((st.cover - was) / Math.max(dt, 0.001)) * 0.35)), 8, dt);
    curtain.current.style.width = `${(st.cover * 100).toFixed(2)}%`; curtain.current.style.setProperty('--sway', `${(st.sway * 9).toFixed(2)}deg`);
    // The strips drop out of the booth and hang across the screen.
    const s = clamp01((st.p - 0.03) / 0.72), m = narrow ? 3 : 5, tall = H * (narrow ? 0.7 : 0.8), wide = Math.min((tall / 4) * 0.98, (W / m) * 0.86);
    let busy = false;
    strips.current.forEach((el, k) => {
      if (!el) return;
      if (k >= m || !s) { el.style.visibility = 'hidden'; st.in[k] = 0; return; }
      const order = Math.abs(k - (m - 1) / 2) * 2 + (k > (m - 1) / 2 ? 1 : 0), goal = ease(clamp01((s * 1.5 - order * 0.11) / 0.62));
      st.in[k] = chase(st.in[k], goal, 9, dt); if (Math.abs(st.in[k] - goal) > 0.001) busy = true;
      const lag = (goal - st.in[k]) * 46, x = ((k + 0.5) / m) * W, y = lerp(-tall - 60, H * (0.12 + 0.05 * (k % 2)), st.in[k]);
      el.style.visibility = 'visible'; el.style.width = `${wide.toFixed(1)}px`; el.style.height = `${tall.toFixed(1)}px`;
      el.style.transform = `translate(${(x - wide / 2).toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((rnd(k, 2) - 0.5) * 7 + lag).toFixed(2)}deg)`;
    });
    rig.current.style.opacity = 1 - clamp01((s - 0.18) / 0.3); rig.current.style.transform = `scale(${(1 - s * 0.16).toFixed(3)})`;
    fade(s * 3);
    return busy || swap || st.held || Math.abs(st.cover - st.rest) > 0.002 || Math.abs(st.sway) > 0.004;
  });
  useEffect(() => { st.next = i; wake(); }, [i]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    start() { st.held = true; wake(); },
    drag({ dx }) { st.cover = Math.min(1, st.rest + Math.abs(dx) / (frame.current.offsetWidth * 0.8)); wake(); },
    end(d) { st.held = false; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
    hover() { st.rest = 0.05; wake(); }, leave() { st.rest = 0.15; wake(); },
  });
  const ph = photos[shown] || photos[i];
  return (
    <div className="hp-stage-box">
      <div className="hp-booth hp-grab" ref={rig} {...drag}>
        <div className="hp-booth-sign"><i /><b>Photos</b><i /></div>
        <div className="hp-booth-win">
          <img {...pic(ph)} alt={alt(photos, Math.min(shown, n - 1))} draggable="false" />
          <b className="hp-booth-flash" ref={flash} />
          <div className="hp-booth-curtain" ref={curtain} />
          <span className="hp-booth-rail" />
        </div>
        <div className="hp-booth-base"><span>Pose {shown + 1} of {n}</span><i /></div>
      </div>
      {LOOKS.map((_, k) => (
        <div key={k} className="hp-strip" ref={(el) => { strips.current[k] = el; }} aria-hidden="true">
          {[0, 1, 2, 3].map((q) => <img key={q} className={LOOKS[(k + q) % LOOKS.length]} {...pic(photos[(k * 2 + q) % n])} alt="" />)}
        </div>
      ))}
    </div>
  );
}
