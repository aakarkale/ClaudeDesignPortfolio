// ====================================================================
// Photo hero, options 28 to 32: screens. Same props as the rest
// (hero-photos.jsx). Swipe and tap first; hover is a bonus.
//   call    an incoming call; slide to answer, scroll fills the meeting
//   snake   an old phone; the snake eats one photo and leaves the next,
//           scroll lets it out onto the page
//   player  a click wheel; go round it to flick through, scroll opens the covers
//   paint   a paint program; brush the next photo in, scroll writes hello
//   board   a sprint board; drag the ticket to Shipped, scroll runs the sprint
// The facts on them come from src/data.js. Keep the two in step.
// ====================================================================
import React, { useEffect, useRef, useState } from 'react';
import { alt, chase, clamp01, crop, dither, dpr, ease, lerp, mod, nearestTurn, pic, rnd, two } from './hero-kit.js';
import { box, local, swiped, useCopyFade, useDrag, useImages, useLoop, useScroll } from './hero-hooks.js';

function settle(st, dt, k = 52, c = 12) {
  if (st.from === null) { st.v += ((st.to - st.pos) * k - st.v * c) * dt; st.pos += st.v * dt; }
  const still = st.from === null && Math.abs(st.to - st.pos) < 0.001 && Math.abs(st.v) < 0.01;
  if (still) { st.pos = st.to; st.v = 0; }
  return still;
}
// Sizes a canvas to the box, at the screen's resolution. True if it changed.
function fit(c, W, H, r) {
  const w = Math.round(W * r), h = Math.round(H * r);
  if (c.width === w && c.height === h) return false;
  c.width = w; c.height = h; return true;
}

// ─── 28 · Incoming call ─────────────────────────────────────────────
const SEATS = ['Product', 'Engineering', 'Data', 'Design', 'The founder', 'Video', 'Operations'];
const Handset = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.600 10.800a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.250 11.400 11.400 0 0 0 3.600.570 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1 11.400 11.400 0 0 0 .570 3.600 1 1 0 0 1-.250 1z" /></svg>;
export function Call({ photos, i, go, scroll, frame }) {
  const n = photos.length, main = useRef(null), seats = useRef([]), track = useRef(null), knob = useRef(null), bar = useRef(null), over = useRef(null), fade = useCopyFade(frame);
  const [line, setLine] = useState('');
  const st = useRef({ p: 0, k: 0, want: 0, held: false, talk: -1, line: '' }).current;
  const say = (t) => { if (st.line !== t) { st.line = t; setLine(t); } };
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    if (!st.held) st.k = chase(st.k, st.want, st.want ? 15 : 8, dt);
    if (st.want && Math.abs(st.k) > 0.97 && !st.held) { st.want = 0; go(st.move); }
    const room = track.current.offsetWidth - knob.current.offsetWidth - 10;
    knob.current.style.transform = `translateX(${(Math.max(0, st.k) * room).toFixed(1)}px) rotate(${(st.k < 0 ? -st.k * 135 : 0).toFixed(1)}deg)`;
    main.current.style.setProperty('--slid', Math.abs(st.k).toFixed(3)); main.current.toggleAttribute('data-no', st.k < -0.04);
    // The screen shrinks into its seat and the rest of the meeting joins.
    const s = ease(clamp01((st.p - 0.02) / 0.24)), cols = narrow ? (n < 3 ? 1 : 2) : n < 3 ? n : n < 5 ? 2 : n < 7 ? 3 : 4, rows = Math.ceil(n / cols), gap = narrow ? 10 : 16;
    const roomW = Math.min(W - gap * 2, narrow ? 620 : 1240), roomTop = narrow ? (W > 640 ? 100 : 78) : 92, roomH = bar.current.offsetTop - roomTop - gap, tw = (roomW - gap * (cols - 1)) / cols, th = Math.min((roomH - gap * (rows - 1)) / rows, tw * (narrow ? 1.25 : 0.8));
    const wide = Math.min(tw, th * (narrow ? 1.1 : 1.7)), top = roomTop + (roomH - rows * th - gap * (rows - 1)) / 2;
    const seat = (k) => { const row = Math.floor(k / cols), many = row === rows - 1 ? n - row * cols : cols; return [W / 2 + (k % cols - (many - 1) / 2) * (wide + gap) - wide / 2, top + row * (th + gap)]; };
    const w0 = Math.min(fw, fh * 0.72), put = (el, x, y, w, h) => { el.style.width = `${w.toFixed(1)}px`; el.style.height = `${h.toFixed(1)}px`; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    const talk = s > 0.9 ? Math.floor(clamp01((st.p - 0.26) / 0.5) * n * 1.999) % n : -1, left = clamp01((st.p - 0.78) / 0.13) * n;
    photos.forEach((_, k) => {
      const q = mod(k - i, n), el = k === i ? main.current : seats.current[k], [x, y] = seat(q);
      const join = clamp01((st.p - 0.12 - q * 0.035) / 0.1), gone = clamp01(left - (n - 1 - q)), v = k === i ? 1 : ease(join);
      if (k === i) {
        put(el, lerp(fx + (fw - w0) / 2, x, s), lerp(fy, y, s), lerp(w0, wide, s), lerp(fh, th, s));
        el.style.setProperty('--seat', s.toFixed(3)); seats.current[k].style.visibility = 'hidden'; el.style.borderRadius = `${lerp(34, narrow ? 16 : 20, s).toFixed(1)}px`;
      } else { put(el, x, y, wide, th); el.style.visibility = v ? 'visible' : 'hidden'; }
      el.style.opacity = v * (1 - gone); el.style.scale = ((k === i ? 1 : lerp(0.7, 1, v)) * (1 - gone * 0.25)).toFixed(3);
      el.toggleAttribute('data-talk', q === talk);
    });
    bar.current.style.opacity = s * (1 - clamp01((st.p - 0.9) / 0.05)); bar.current.style.transform = `translate(-50%, ${((1 - s) * 90).toFixed(1)}px)`;
    const done = clamp01((st.p - 0.93) / 0.05); over.current.style.opacity = done; over.current.style.transform = `translate(-50%, -50%) scale(${lerp(0.92, 1, done).toFixed(3)})`;
    fade(s * 1.8);
    return st.held || Math.abs(st.k - st.want) > 0.002;
  });
  // Changed by the timer or the ticks: the call picks itself up.
  useEffect(() => { const t = setTimeout(() => say(''), 900); wake(); return () => clearTimeout(t); }, [i]);
  useEffect(() => { wake(); }, [photos]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const answer = (way) => { st.move = i + 1; st.want = way; say(way > 0 ? 'Connected' : 'Declined. Calling back…'); wake(); };
  const drag = useDrag({
    start() { st.held = true; },
    drag({ dx }) { st.k = Math.max(-1, Math.min(1, dx / (track.current.offsetWidth * 0.62))); wake(); },
    end(d) { st.held = false; const step = d.tapped ? 0 : swiped(d, track.current.offsetWidth * 1.4); if (step) answer(-step); wake(); },
    tap() { answer(1); },
  });
  return (
    <div className="hp-stage-box">
      {photos.map((ph, k) => (
        <div key={k} className="hp-seat" ref={(el) => { seats.current[k] = el; }} aria-hidden="true"><img {...pic(ph)} alt="" /><span>Aakar, {SEATS[mod(k - i, n) % SEATS.length]}</span></div>
      ))}
      <div className="hp-call hp-grab" ref={main} {...drag}>
        {photos.map((ph, k) => <img key={k} data-on={k === i || undefined} {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" />)}
        <div className="hp-call-ui">
          <span className="hp-call-state">{line || 'Incoming call'}</span>
          <div>
            <b>Aakar Kale</b><span>Senior Product Manager</span>
            <div className="hp-call-track" ref={track}><em>slide to answer</em><i ref={knob}><Handset /></i></div>
          </div>
        </div>
        <span className="hp-call-tag">Aakar, {SEATS[0]}</span>
      </div>
      <div className="hp-meet-bar" ref={bar} aria-hidden="true">
        <i><svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm6-3a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.900V22h2v-2.100A8 8 0 0 0 20 12z" /></svg></i>
        <i><svg viewBox="0 0 24 24"><path d="M3 6h12a1 1 0 0 1 1 1v3l5-3v10l-5-3v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" /></svg></i>
        <i className="is-end"><Handset /></i>
      </div>
      <p className="hp-meet-over" ref={over} aria-hidden="true"><b>Meeting ended early.</b><span>Everyone agreed.</span></p>
    </div>
  );
}

// ─── 29 · Snake ─────────────────────────────────────────────────────
const KEYS = ['1', '2 abc', '3 def', '4 ghi', '5 jkl', '6 mno', '7 pqrs', '8 tuv', '9 wxyz', '*', '0', '#'];
const CELL = 6, LONG = 11, BANDS = 6; // in screen pixels, steps and rows per sweep
const corners = (W, H, narrow, x0, y0) => { // where it goes once it is out
  const a = W * (narrow ? 0.17 : 0.1), b = W - a, rows = narrow ? [0.31, 0.46, 0.61, 0.76, 0.9] : [0.41, 0.64, 0.87];
  const pts = [[x0, y0], [x0, H * (narrow ? 0.16 : 0.18)]];
  let side = 0;
  pts.push([a, pts[1][1]]);
  rows.forEach((r) => { pts.push([side ? b : a, H * r], [side ? a : b, H * r]); side = 1 - side; });
  pts.push([side ? W + 900 : -900, H * rows[rows.length - 1]]);
  return pts;
};
export function Snake({ photos, i, go, scroll, frame }) {
  const n = photos.length, lcd = useRef(null), body = useRef(null), tiles = useRef([]), food = useRef([]), keys = useRef(null), fade = useCopyFade(frame);
  const st = useRef({ p: 0, t: 0, now: i, next: null, u: 0, held: false, prints: {}, score: 1, tick: 0 }).current;
  const images = useImages(photos, 'src', () => { st.prints = {}; wake(); });
  const print = (k, w, h) => { const im = images.current[k]; if (!im) return null; const key = `${k} ${w} ${h}`; return st.prints[key] = st.prints[key] || dither(im, w, h, photos[k].x, [28, 42, 20]); };
  const count = Math.min(14, n * 3);
  const wake = useLoop(frame, (dt) => {
    const c = lcd.current, cw = c.clientWidth, chh = c.clientHeight; if (!cw) return false;
    const w = 108, h = Math.round((w * chh) / cw / CELL) * CELL, g = c.getContext('2d');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    st.t += dt;
    const iw = w - CELL * 2, ih = h - CELL * 2, steps = iw / CELL, total = steps * BANDS + LONG;
    if (st.next !== null && !st.held) {
      const on = st.next === i; // let go too early and it backs out again
      st.u = on ? Math.min(1, st.u + dt / 1.15) : Math.max(0, st.u - dt * 3);
      if (on && st.u >= 1) { st.now = st.next; st.next = null; st.u = 0; st.score += 1; } else if (!on && !st.u) st.next = null;
    }
    g.fillStyle = '#a9bd83'; g.fillRect(0, 0, w, h);
    const old = print(st.now, iw, ih), fresh = st.next === null ? null : print(mod(st.next, n), iw, ih);
    if (old) g.drawImage(old, CELL, CELL);
    g.fillStyle = '#1c2a14';
    const block = (x, y, bw, bh, head) => { g.fillStyle = '#1c2a14'; g.fillRect(x + 0.5, y + 0.5, bw - 1, bh - 1); if (head) { g.fillStyle = '#a9bd83'; g.fillRect(x + 1.5, y + bh / 2 - 3, 2, 2); g.fillRect(x + 1.5, y + bh / 2 + 1, 2, 2); } };
    if (fresh) { // it goes back and forth, a band at a time
      const head = Math.floor(st.u * total), tall = ih / BANDS;
      for (let b = 0; b < BANDS; b++) {
        const done = Math.max(0, Math.min(steps, head - b * steps)), y = Math.round(b * tall), bh = Math.round((b + 1) * tall) - y, bw = done * CELL, x = b % 2 ? iw - bw : 0;
        if (!bw) continue;
        g.fillStyle = '#a9bd83'; g.fillRect(CELL + x, CELL + y, bw, bh); g.drawImage(fresh, x, y, bw, bh, CELL + x, CELL + y, bw, bh);
      }
      for (let q = 0; q < LONG; q++) {
        const at = head - q; if (at < 0 || at >= steps * BANDS) continue;
        const b = Math.floor(at / steps), col = at % steps, y = Math.round(b * tall), bh = Math.round((b + 1) * tall) - y;
        block(CELL + (b % 2 ? steps - 1 - col : col) * CELL, CELL + y + (q > LONG - 4 ? (q - LONG + 4) : 0), CELL, bh - (q > LONG - 4 ? (q - LONG + 4) * 2 : 0), q === 0);
      }
    } else { // at rest it laps the edge of the screen
      const cols = w / CELL, rows = h / CELL, ring = 2 * (cols + rows) - 4, head = Math.floor(st.t * 11);
      const cell = (k) => { let q = mod(k, ring); if (q < cols) return [q, 0]; q -= cols; if (q < rows - 1) return [cols - 1, q + 1]; q -= rows - 1; if (q < cols - 1) return [cols - 2 - q, rows - 1]; q -= cols - 1; return [0, rows - 2 - q]; };
      for (let q = 0; q < 9 + Math.min(9, st.score); q++) { const [x, y] = cell(head - q); block(x * CELL, y * CELL, CELL, CELL, false); }
      const [fx2, fy2] = cell(Math.ceil(head / 30) * 30 + 6); if (st.t % 0.6 < 0.4) { g.fillStyle = '#1c2a14'; g.fillRect(fx2 * CELL + 1, fy2 * CELL + 1, CELL - 2, CELL - 2); g.fillStyle = '#a9bd83'; g.fillRect(fx2 * CELL + 2.5, fy2 * CELL + 2.5, 1, 1); }
    }
    // Out of the phone: a snake of photos that crosses the page.
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, T = narrow ? Math.min(86, W * 0.2) : Math.min(150, H * 0.165);
    const s = clamp01((st.p - 0.03) / 0.95), key = `${W} ${H} ${fx} ${fy}`;
    if (st.key !== key) { st.key = key; st.pts = corners(W, H, narrow, fx + fw / 2, fy + fh * 0.32); st.legs = st.pts.slice(1).map((q, k) => Math.abs(q[0] - st.pts[k][0]) + Math.abs(q[1] - st.pts[k][1])); st.len = st.legs.reduce((a, b) => a + b, 0) - 900; }
    const along = (d) => { let k = 0; while (k < st.legs.length - 1 && d > st.legs[k]) { d -= st.legs[k]; k += 1; } const a = st.pts[k], b = st.pts[k + 1], t = d / st.legs[k]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; };
    const head = s * (st.len + count * T * 0.6), drop = ease(clamp01((s - 0.06) / 0.2));
    body.current.style.transform = drop ? `translateY(${(drop * (H - fy + 60)).toFixed(1)}px) rotate(${(drop * 9).toFixed(2)}deg)` : '';
    tiles.current.forEach((el, k) => {
      const d = head - k * T * 1.03; if (!el) return;
      if (!s || d <= 0) { el.style.visibility = 'hidden'; return; }
      const [x, y, hx, hy] = along(d), size = Math.min(1, 0.3 + d / (T * 1.4));
      el.style.visibility = 'visible'; el.style.width = el.style.height = `${T.toFixed(1)}px`; el.style.zIndex = count - k;
      el.style.transform = `translate(${(x - T / 2).toFixed(1)}px, ${(y - T / 2).toFixed(1)}px) scale(${size.toFixed(3)})`;
      if (!k) { el.style.setProperty('--hx', hx); el.style.setProperty('--hy', hy); }
    });
    food.current.forEach((el, k) => {
      const d = ((k + 1.2) / 12) * st.len, [x, y] = along(d), on = s > 0 && d > head + T * 0.3;
      el.style.opacity = on ? clamp01(s * 12) : 0; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    fade(s * 7);
    // The idle lap is slow, so it only needs a frame now and then.
    return st.next !== null || st.held || st.t < st.tick;
  });
  useEffect(() => { if (i === st.now && st.next === null) return; if (st.next !== i) { st.next = i; st.u = 0; } const k = keys.current && keys.current.children[rnd(i, 7) * 9 | 0]; if (k) k.animate([{ transform: 'translateY(2px)', filter: 'brightness(.8)' }, {}], { duration: 260 }); wake(); }, [i]);
  useEffect(() => { const id = setInterval(() => { if (st.p < 0.3 && !document.hidden) { st.t += 0.075; wake(); } }, 90); return () => clearInterval(id); }, []);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({
    drag({ dx }) { if (Math.abs(dx) < 8) return; st.held = true; const to = mod(i - Math.sign(dx), n); if (st.next !== to) st.next = to; st.u = Math.min(0.96, Math.abs(dx) / (frame.current.offsetWidth * 0.9)); wake(); },
    end(d) { st.held = false; const step = d.tapped ? 0 : swiped(d, frame.current.offsetWidth); if (step) go(i + step); wake(); },
    tap() { go(i + 1); },
  });
  return (
    <div className="hp-stage-box">
      <div className="hp-brick hp-grab" ref={body} {...drag}>
        <div className="hp-brick-ear" /><b>AAKAR</b>
        <div className="hp-brick-lcd"><canvas ref={lcd} role="img" aria-label={alt(photos, i)} /></div>
        <div className="hp-brick-keys" ref={keys} aria-hidden="true">{KEYS.map((k) => { const [a, b] = k.split(' '); return <i key={k}>{a}<small>{b}</small></i>; })}</div>
      </div>
      {Array.from({ length: 11 }, (_, k) => <i key={k} className="hp-food" ref={(el) => { food.current[k] = el; }} />)}
      {Array.from({ length: count }, (_, k) => (
        <div key={k} className={`hp-snake${k ? '' : ' is-head'}`} ref={(el) => { tiles.current[k] = el; }} aria-hidden="true"><img {...pic(photos[mod(i + k, n)])} alt="" />{!k && <><i /><i /></>}</div>
      ))}
    </div>
  );
}

// ─── 30 · Music player ──────────────────────────────────────────────
export function Player({ photos, i, go, scroll, frame }) {
  const n = photos.length, body = useRef(null), wheel = useRef(null), art = useRef([]), covers = useRef([]), name = useRef(null), fade = useCopyFade(frame);
  const [near, setNear] = useState(i);
  const st = useRef({ p: 0, pos: i, v: 0, to: i, from: null, spin: 0, near: i, wheel: null }).current;
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000;
    const still = settle(st, dt, 60, 13);
    art.current.forEach((el, k) => {
      if (!el) return;
      let d = mod(k - st.pos, n); if (d > n / 2) d -= n;
      el.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden'; el.style.transform = `translateX(${(d * 100).toFixed(2)}%)`;
    });
    wheel.current.style.setProperty('--turn', `${(st.pos * 90).toFixed(1)}deg`);
    const s = ease(clamp01((st.p - 0.02) / 0.22)), at = clamp01((st.p - 0.2) / 0.68) * (n - 1);
    body.current.style.transform = s ? `translateY(${(s * (H - fy + 40)).toFixed(1)}px) rotate(${(s * -7).toFixed(2)}deg)` : '';
    // Cover flow, starting with the song that was on.
    const size = narrow ? Math.min(W * 0.62, H * 0.4) : Math.min(H * 0.52, W * 0.32), y0 = fy + fh * 0.3, flow = Math.floor(at) + ease(clamp01(((at % 1) - 0.1) / 0.8));
    covers.current.forEach((el, q) => {
      if (!el) return;
      const d = q - flow, side = Math.max(-1, Math.min(1, d)), far = Math.max(0, Math.abs(d) - 1);
      const x = W / 2 + side * size * (narrow ? 0.6 : 0.72) + Math.sign(d) * far * size * (narrow ? 0.26 : 0.34);
      el.style.visibility = s > 0.02 ? 'visible' : 'hidden'; el.style.width = el.style.height = `${size.toFixed(1)}px`; el.style.zIndex = 50 - Math.round(Math.abs(d) * 4);
      el.style.opacity = q ? s : clamp01(s * 5);
      el.style.transform = `translate(${(lerp(q ? W / 2 + Math.sign(d) * W * 0.7 : fx + fw / 2, x, s) - size / 2).toFixed(1)}px, ${(lerp(q ? H * 0.45 : y0, H * 0.45, s) - size / 2).toFixed(1)}px) perspective(1100px) translateZ(${(-Math.abs(side) * size * 0.42).toFixed(1)}px) rotateY(${(-side * 62).toFixed(2)}deg) scale(${q ? 1 : lerp(0.5, 1, s).toFixed(3)})`;
    });
    const now = s > 0.5 ? mod(i + Math.round(flow), n) : mod(Math.round(st.pos), n); if (now !== st.near) { st.near = now; setNear(now); }
    name.current.style.opacity = clamp01((s - 0.7) * 4); name.current.style.top = `${(H * 0.45 + size * 0.5 + (narrow ? 26 : 34)).toFixed(0)}px`;
    fade(s * 1.8);
    return !still;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  // On the wheel a finger goes round; on the screen it swipes.
  const around = (e) => { const r = wheel.current.getBoundingClientRect(); return [Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.56]; };
  const drag = useDrag({
    start(e) { const [a, on] = around(e); st.from = st.pos; st.wheel = on ? a : null; },
    drag({ dx, e }) {
      if (st.wheel === null) st.pos = st.from - Math.max(-0.95, Math.min(0.95, dx / (body.current.offsetWidth * 0.95)));
      else { const [a] = around(e); let d = a - st.wheel; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; st.wheel = a; st.pos += d / (Math.PI / 2); }
      st.v = 0; wake();
    },
    end(d) {
      const round = st.wheel !== null; st.from = null; st.wheel = null;
      if (!d.tapped && round) { st.to = Math.round(st.pos + (Math.abs(st.pos - st.to) > 0.22 && Math.abs(st.pos - st.to) < 0.5 ? Math.sign(st.pos - st.to) * 0.3 : 0)); go(st.to); } else if (!d.tapped) { const step = swiped(d, body.current.offsetWidth); if (step) { st.to += step; go(st.to); } }
      wake();
    },
    tap(e) { const r = wheel.current.getBoundingClientRect(); go(around(e)[1] && e.clientX < r.left + r.width * 0.28 ? i - 1 : i + 1); },
  });
  return (
    <div className="hp-stage-box">
      <div className="hp-player hp-grab" ref={body} {...drag}>
        <div className="hp-player-screen">
          <div className="hp-player-top"><span>Now playing</span><i /></div>
          <div className="hp-player-art">{photos.map((ph, k) => <img key={k} ref={(el) => { art.current[k] = el; }} {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" />)}</div>
          <div className="hp-player-song"><div><b>{photos[near % n].label || 'Untitled'}</b><span>Aakar Kale</span></div><em><i /><i /><i /><i /></em></div>
          <div className="hp-player-time" key={i}><i /></div>
        </div>
        <div className="hp-wheel" ref={wheel} aria-hidden="true"><span>Menu</span>
          <svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg><svg viewBox="0 0 24 24"><path d="M3 5v14l9-7zM14 5h2.500v14H14zM18.500 5H21v14h-2.500z" /></svg>
          <b /><u />
        </div>
      </div>
      {photos.map((_, q) => <div key={q} className="hp-cover" ref={(el) => { covers.current[q] = el; }} aria-hidden="true"><img {...pic(photos[mod(i + q, n)])} alt="" /><img className="is-below" {...pic(photos[mod(i + q, n)])} alt="" /></div>)}
      <p className="hp-cover-name" ref={name} aria-hidden="true"><b>{photos[near % n].label || 'Untitled'}</b><span>Aakar Kale</span></p>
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

// ─── 32 · Sprint board ──────────────────────────────────────────────
const TICKETS = ['Turn ambiguity into outcomes', 'Launch DealerCloud', 'Take AcquireCars to launch', 'Build DGDGDash', 'Ship Open vs Closed', 'Found Bookmarked', 'Run a marathon'];
const PARTY = ['#ffd84d', '#ff6b4a', '#4aa8ff', '#5fd39a', '#b48cff'];
export function Board({ photos, i, go, scroll, frame }) {
  const n = photos.length, canvas = useRef(null), cards = useRef([]), notes = useRef([]), cols = useRef([]), rest = useRef(null), done = useRef(null), fade = useCopyFade(frame);
  const [shipped, setShipped] = useState(0);
  const st = useRef({ p: 0, pos: i, v: 0, to: i, from: null, bits: [], best: i, party: false, n: 0 }).current;
  const burst = (x, y, many, push) => { for (let k = 0; k < many; k++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, f = push * (0.4 + Math.random() * 0.8); st.bits.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, r: Math.random() * 6, w: (Math.random() - 0.5) * 16, c: PARTY[k % PARTY.length], s: 5 + Math.random() * 6, t: 0 }); } };
  const wake = useLoop(frame, (dt) => {
    const { fx, fy, fw, fh, W, H } = box(frame), narrow = W < 1000, still = settle(st, dt, 42, 12.5);
    const s = ease(clamp01((st.p - 0.02) / 0.2)), base = Math.floor(st.pos + 1e-4), f = clamp01(st.pos - base);
    const pad = narrow ? 10 : 14, side = fw * 0.27, cw = fw - side - pad * 3, top = fy + 42, ch = fy + fh - pad - top, mini = (side - pad * 0.6) / cw;
    // The same board, opened up: three columns across the screen.
    const gap = narrow ? 8 : 20, colW = Math.min(narrow ? (W - gap * 4) / 3 : 330, (W - gap * 4) / 3), colX = (k) => W / 2 + (k - 1) * (colW + gap), colY = H * (narrow ? 0.14 : 0.15), colH = H * (narrow ? 0.72 : 0.74);
    const rowH = Math.min((colH - 52) / n, narrow ? 150 : 170), tiny = Math.min((rowH - 10) / ch, (colW - 16) / cw), u = clamp01((st.p - 0.2) / 0.62) * (n + 0.1);
    const used = {};
    const put = (k, x, y, size, turn, z, alpha) => { const el = cards.current[k]; if (!el) return; used[k] = 1; el.style.visibility = alpha > 0.01 ? 'visible' : 'hidden'; el.style.opacity = alpha; el.style.width = `${cw.toFixed(1)}px`; el.style.height = `${ch.toFixed(1)}px`; el.style.zIndex = z; el.style.transform = `translate(${(x - cw / 2).toFixed(1)}px, ${(y - ch / 2).toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${size.toFixed(4)})`; };
    const sx = fx + fw - pad - side / 2, slot = (q) => top + 4 + (ch * mini) / 2 + Math.max(0, q) * (ch * mini + 7);
    let left = 0;
    for (let q = 0; q < n && s; q++) { left += q ? ease(clamp01((u - q + 0.5) / 0.45)) : 0; }
    [base, base + 1, base - 1, base - 2, base - 3].forEach((m, order) => {
      const k = mod(m, n); if (used[k] || (order === 1 && n === 1)) return;
      let x, y, size, turn, z, alpha = 1;
      if (m === base) { const e = ease(f); x = lerp(fx + pad + cw / 2, sx, e); y = lerp(top + ch / 2, slot(0), e) - Math.sin(Math.PI * f) * fh * 0.06; size = lerp(1, mini, e); turn = Math.sin(Math.PI * f) * 7; z = 30; cards.current[k].style.setProperty('--done', clamp01((f - 0.25) * 4).toFixed(2)); } else if (m === base + 1) { x = fx + pad + cw / 2; y = top + ch / 2 + (1 - ease(f)) * ch * 0.22; size = lerp(0.9, 1, ease(f)); turn = 0; z = 10; alpha = clamp01(f * 2.2 - 0.3); cards.current[k].style.setProperty('--done', 0); } else { const q = st.pos - 1 - m; x = sx; y = slot(q); size = mini; turn = (rnd(k, 2) - 0.5) * 5; z = 20 - order; alpha = st.n - Math.max(0, st.best - base) >= base - m ? clamp01(3.4 - q) : 0; if (y + (ch * mini) / 2 > fy + fh - 4) alpha = 0; cards.current[k].style.setProperty('--done', 0); }
      if (!s) put(k, x, y, size, turn, z, alpha); else used[k] = 0;
      if (s) st[`r${k}`] = [x, y, size, turn, alpha];
    });
    for (let q = 0; q < n; q++) {
      const k = mod(i + q, n), note = notes.current[k];
      if (!s) { if (!used[k]) cards.current[k].style.visibility = 'hidden'; note.style.visibility = 'hidden'; continue; }
      const a = q ? ease(clamp01((u - q + 0.5) / 0.45)) : 1, b = ease(clamp01((u - q - 0.55) / 0.45)), from = q ? [colX(0), colY + colH / 2, tiny, 0, 0] : (st[`r${k}`] || [fx + pad + cw / 2, top + ch / 2, 1, 0, 1]);
      const shift = narrow ? 0 : (-colW + cw * tiny) / 2 + 10, y = (row) => colY + 46 + rowH * (row + 0.5);
      const x1 = lerp(lerp(colX(0), colX(1), a), colX(2), b) + shift, y1 = lerp(lerp(y(q - 1 - left + (q ? a : 1)), y(0), a), y(q), b);
      put(k, lerp(from[0], x1, s), lerp(from[1], y1, s), lerp(from[2], tiny, s), lerp(from[3], (Math.sin(Math.PI * b) + Math.sin(Math.PI * (q ? a : 0))) * 5, s), 40 + (b > 0 && b < 1 ? 20 : 0) - q, q ? s : 1);
      cards.current[k].style.setProperty('--done', (b * s).toFixed(2));
      note.style.visibility = narrow ? 'hidden' : 'visible'; note.style.opacity = clamp01(s * 3 - 2); note.style.width = `${(colW - cw * tiny - 34).toFixed(0)}px`; note.style.transform = `translate(${(x1 + (cw * tiny) / 2 + 12).toFixed(1)}px, ${y1.toFixed(1)}px) translateY(-50%)`; note.toggleAttribute('data-done', b > 0.9);
    }
    cols.current.forEach((el, k) => { el.style.visibility = s ? 'visible' : 'hidden'; el.style.opacity = s; el.style.width = `${colW.toFixed(1)}px`; el.style.height = `${colH.toFixed(1)}px`; el.style.transform = `translate(${(colX(k) - colW / 2).toFixed(1)}px, ${(colY + (1 - s) * 50 * (k + 1)).toFixed(1)}px)`; });
    rest.current.style.opacity = 1 - clamp01(s * 3);
    const over = clamp01((st.p - 0.84) / 0.08); done.current.style.opacity = over; done.current.style.transform = `translate(-50%, ${((1 - over) * 30).toFixed(1)}px)`;
    if (over > 0.2 && !st.party) { st.party = true; burst(W * 0.5, H * 0.72, 110, H * 1.05); } else if (!over) st.party = false;
    // Landing in Shipped throws a little confetti.
    const landed = Math.floor(st.pos + 0.1);
    if (landed !== st.best && st.from === null) { const up = landed > st.best; st.n = Math.max(0, st.n + landed - st.best); st.best = landed; setShipped(st.n); if (up && !s) burst(sx, slot(0), 26, 420); }
    const c = canvas.current, r = dpr(1.5), g = c.getContext('2d'); fit(c, W, H, r);
    if (st.bits.length || st.drew) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(r, 0, 0, r, 0, 0); st.drew = st.bits.length > 0; }
    st.bits = st.bits.filter((q) => q.t < 2.4 && q.y < H + 20);
    st.bits.forEach((q) => { q.t += dt; q.vy += 1150 * dt; q.vx *= 1 - dt * 0.9; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, Math.cos(q.r * 1.7)); g.globalAlpha = clamp01((2.4 - q.t) * 2); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * 0.66); g.restore(); });
    fade(s * 1.9);
    return !still || st.bits.length > 0 || st.drew;
  });
  useEffect(() => { st.to = nearestTurn(st.to, i, n); wake(); }, [i, n]);
  useScroll(scroll, (p) => { st.p = p; wake(); });
  const drag = useDrag({ // right is forward here: that is where Shipped is
    start() { st.from = st.pos; },
    drag({ dx }) { st.pos = st.from + Math.max(-0.95, Math.min(0.88, dx / (frame.current.offsetWidth * 0.62))); st.v = 0; wake(); },
    end(d) { st.from = null; const step = d.tapped ? 0 : -swiped(d, frame.current.offsetWidth); if (step) { st.to += step; go(st.to); } wake(); },
    tap() { go(i + 1); },
  });
  return (
    <div className="hp-stage-box">
      {['To do', 'In progress', 'Shipped'].map((t, k) => <div key={t} className={`hp-kan-col${k === 2 ? ' is-shipped' : ''}`} ref={(el) => { cols.current[k] = el; }} aria-hidden="true"><b>{t}</b></div>)}
      <div className="hp-kan hp-grab" ref={rest} {...drag}><b>In progress</b><b>Shipped <i key={shipped}>{shipped}</i></b></div>
      {photos.map((ph, k) => (
        <div key={k} className="hp-ticket" ref={(el) => { cards.current[k] = el; }} aria-hidden={k !== i || undefined}>
          <div className="hp-ticket-pic"><img {...pic(ph)} alt={k === i ? alt(photos, k) : ''} draggable="false" /></div>
          <b>{TICKETS[k % TICKETS.length]}</b><p><span>AK-{k + 1}</span><i>AK</i></p><em>Shipped</em>
        </div>
      ))}
      {photos.map((_, k) => <p key={k} className="hp-kan-note" ref={(el) => { notes.current[k] = el; }} aria-hidden="true"><span>AK-{k + 1}</span><b>{TICKETS[k % TICKETS.length]}</b></p>)}
      <canvas ref={canvas} className="hp-stage-canvas is-over" aria-hidden="true" />
      <p className="hp-kan-done" ref={done} aria-hidden="true"><b>Sprint done.</b> What should we ship next?</p>
    </div>
  );
}
