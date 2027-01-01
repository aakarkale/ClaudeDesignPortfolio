// Backdrops set in the sky: monsoon, fog, kites, night sky, starlings.
import { TAU, clamp, mix, smooth, mod, hash, ease, noise, sheet } from './backdrop-kit.js';

// ── Monsoon ───────────────────────────────────────────────────────────
// Rain over Mumbai. The cursor holds an umbrella, drops break on the
// headline and the photo, and a paper boat floats across as the page goes.
export function monsoon(s) {
  const drops = [], bits = [], COLS = 90;
  let level = new Float32Array(COLS), speed = new Float32Array(COLS);
  const fresh = (d, top) => Object.assign(d, { x: Math.random() * (s.W + 300) - 150, y: top ? -20 - Math.random() * 120 : Math.random() * s.H, z: 0.35 + Math.random() * 0.65, r: Math.random() });
  const splash = (x, y, n, up = 1) => { for (let k = 0; k < n && bits.length < 260; k++) bits.push({ x, y, vx: (Math.random() - 0.5) * 130, vy: (-60 - Math.random() * 90) * up, life: 0.34 }); };
  const um = { x: -200, y: 0, lean: 0 };
  let wind = -0.14;
  return {
    quiet: 0.75,
    steps: 40,
    layout() {
      const n = Math.round((s.W * s.H) / (s.small ? 3000 : 3300));
      while (drops.length < n) drops.push(fresh({}, false));
      drops.length = n;
    },
    frame(c) {
      const { W, H, dt } = s;
      const blue = (a) => (s.dark ? `rgba(150,190,255,${a})` : `rgba(44,92,150,${a})`);
      wind = ease(wind, -0.14 + clamp(s.vx / 5200, -0.3, 0.3), 2, dt);
      um.x = ease(um.x, s.x, 14, dt); um.y = ease(um.y, s.y, 14, dt);
      um.lean = ease(um.lean, clamp(s.vx / 1800, -0.5, 0.5), 8, dt);
      const R = (s.small ? 44 : 66) * s.on, cx = um.x + 4, cy = um.y - 8;
      const sea = H - mix(16, Math.min(H * 0.17, 150), smooth(s.page));
      const surf = (x) => { const f = clamp(x / W) * (COLS - 1), i = Math.floor(f); return sea + mix(level[i], level[Math.min(COLS - 1, i + 1)], f - i) + Math.sin(x * 0.012 + s.t * 1.3) * 3; };
      const poke = (x, v) => { const i = Math.round(clamp(x / W) * (COLS - 1)); speed[i] += v; };

      c.lineWidth = s.small ? 1.2 : 1.5;
      for (const band of [0, 1, 2]) {
        c.strokeStyle = blue([0.3, 0.5, 0.78][band]);
        c.beginPath();
        for (const d of drops) {
          if (Math.floor((d.z - 0.35) / 0.2167) !== band && !(band === 2 && d.z > 0.99)) continue;
          const v = (620 + d.z * 720) * dt, was = d.y;
          d.y += v - s.dy * (0.25 + d.z * 0.5); d.x += v * wind;
          const len = 10 + d.z * 20;
          if (R > 10 && Math.abs(d.x - cx) < R) { // the canopy keeps the cursor dry
            const roof = cy - Math.sqrt(R * R - (d.x - cx) ** 2) * 0.78;
            if (d.y > roof && was < cy + 210) {
              if (was <= roof + 14) { splash(d.x, roof, 1, 0.6); if (d.r < 0.3) bits.push({ x: cx + Math.sign(d.x - cx) * R, y: cy + 3, vx: um.lean * 40, vy: 40, life: 0.9, drip: 1 }); }
              fresh(d, true); continue;
            }
          }
          if (d.z > 0.55) for (const l of s.ledges) if (d.x > l.x && d.x < l.x + l.w && was <= l.y + 2 && d.y > l.y) { splash(d.x, l.y, 2); d.y = H + 999; break; }
          const top = surf(d.x);
          if (d.y > top) { if (d.y < H + 900 && d.z > 0.5) { poke(d.x, 16); splash(d.x, top, 1, 0.7); } fresh(d, true); continue; }
          if (d.y < -260) { d.y = H * Math.random(); continue; }
          c.moveTo(d.x, d.y); c.lineTo(d.x - wind * len, d.y - len);
        }
        c.stroke();
      }

      c.fillStyle = blue(0.75);
      for (let k = bits.length - 1; k >= 0; k--) {
        const b = bits[k];
        b.life -= dt; b.vy += (b.drip ? 900 : 620) * dt; b.x += b.vx * dt; b.y += b.vy * dt - s.dy;
        if (b.life < 0) { bits.splice(k, 1); continue; }
        c.fillRect(b.x, b.y, b.drip ? 1.6 : 1.5, b.drip ? 5 : 1.5);
      }

      // Water: a row of springs, stirred by drops, the cursor and the scroll.
      if (s.on > 0.5 && s.y > sea - 20) poke(s.x, s.vx * 0.05);
      const next = new Float32Array(COLS);
      for (let i = 0; i < COLS; i++) {
        const l = level[Math.max(0, i - 1)], r = level[Math.min(COLS - 1, i + 1)];
        speed[i] += ((l + r - 2 * level[i]) * 260 - level[i] * 16) * dt; speed[i] *= 1 - 1.5 * dt;
        next[i] = clamp(level[i] + speed[i] * dt, -22, 22);
      }
      level = next;
      speed[Math.floor(Math.random() * COLS)] += clamp(s.vel * 0.02, -30, 30);
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, surf(x));
      c.lineTo(W, H); c.closePath(); c.fillStyle = blue(s.dark ? 0.13 : 0.17); c.fill();
      c.beginPath(); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, surf(x));
      c.strokeStyle = blue(0.55); c.lineWidth = 1.5; c.stroke();

      const bx = mix(W * 0.08, W * 0.9, s.page) + Math.sin(s.t * 0.7) * 6, by = surf(bx), k = s.small ? 0.8 : 1.1;
      c.save(); c.translate(bx, by + 3); c.rotate(Math.atan2(surf(bx + 16) - surf(bx - 16), 32)); c.scale(k, k);
      c.fillStyle = s.dark ? '#f4efe6' : '#fffdf7'; c.strokeStyle = s.dark ? '#8d98ab' : '#56657d'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-26, -9); c.lineTo(26, -9); c.lineTo(14, 4); c.lineTo(-14, 4); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-15, -9); c.lineTo(0, -28); c.lineTo(15, -9); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, -28); c.lineTo(0, -9); c.stroke(); c.restore();

      if (R > 6) { // the umbrella
        c.save(); c.translate(cx, cy); c.rotate(um.lean * 0.6);
        c.strokeStyle = s.ink(0.55); c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(0, -R * 0.78); c.lineTo(0, R * 0.72); c.arc(-R * 0.1, R * 0.72, R * 0.1, 0, Math.PI); c.stroke();
        const rim = [-1, -0.5, 0, 0.5, 1];
        for (let p = 0; p < 4; p++) {
          c.beginPath(); c.moveTo(0, -R * 0.8);
          const e0 = rim[p] * R, e1 = rim[p + 1] * R;
          c.quadraticCurveTo(e0 * 1.04, -R * 0.66, e0, 0); c.quadraticCurveTo((e0 + e1) / 2, -R * 0.17, e1, 0); c.quadraticCurveTo(e1 * 1.04, -R * 0.66, 0, -R * 0.8);
          c.fillStyle = p % 2 ? s.acc(0.95) : s.dark ? '#f4efe6' : '#fffaf0'; c.fill(); c.lineWidth = 1; c.strokeStyle = s.ink(s.dark ? 0.25 : 0.4); c.stroke();
        }
        c.restore();
      }
    },
  };
}

// ── Fog ───────────────────────────────────────────────────────────────
// One road from Mumbai's Sea Link to the Golden Gate, hidden in fog. The
// cursor clears it, and scrolling drives a small car along the road.
export function fog(s) {
  let view = null, VW = 0, base = 0, k = 1, cut = null, clear = null, mist = null, drift = 0, pan = 0;
  const M = 6;
  const draw = () => {
    VW = Math.round(s.W * (s.small ? 4.4 : 3.1)); base = s.H * (s.small ? 0.86 : 0.84); k = clamp(s.H / 900, 0.72, 1.15) * (s.small ? 0.82 : 1);
    view = sheet(VW, s.H);
    const g = view.getContext('2d');
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (pts, w = 1.5, col = s.ink(0.75)) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const Y = (v) => base - v * k, lit = s.dark ? 'rgba(255,214,120,.95)' : 'rgba(214,120,30,.9)';
    const tower = (x, w, h, seed) => {
      line([[x, base], [x, Y(h)], [x + w, Y(h)], [x + w, base]], 1.3, s.ink(0.5));
      g.fillStyle = lit;
      for (let yy = 14; yy < h - 8; yy += 13) for (let xx = 7; xx < w - 5; xx += 10) if (hash(xx + seed, yy) > 0.58) g.fillRect(x + xx, Y(h - yy), 3.4, 4.6);
    };
    // Mumbai: a waterfront of towers, then the cable-stayed Sea Link.
    for (let n = 0; n < 9; n++) tower(s.W * 0.02 + n * 62 * k, (30 + hash(n, 3) * 22) * k, 70 + hash(n, 9) * 190, n);
    for (const at of [0.62, 0.98]) {
      const x = s.W * at * (s.small ? 1.5 : 1), top = Y(330);
      line([[x - 20 * k, base], [x - 5 * k, Y(190)], [x, top], [x + 5 * k, Y(190)], [x + 20 * k, base]], 3.4, s.ink(0.9));
      for (let n = 1; n <= 13; n++) { line([[x, Y(322 - n * 9)], [x - n * 24 * k, Y(62)]], 1, s.ink(0.5)); line([[x, Y(322 - n * 9)], [x + n * 24 * k, Y(62)]], 1, s.ink(0.5)); }
    }
    // Open water in between, with a sun, a plane and two sails.
    const mid = VW * 0.52;
    g.strokeStyle = s.acc(0.9); g.lineWidth = 2; g.beginPath(); g.arc(mid, Y(190), 66 * k, 0, TAU); g.stroke();
    for (let n = 0; n < 5; n++) line([[mid - 66 * k + n * 8, Y(178 - n * 15)], [mid + 66 * k - n * 8, Y(178 - n * 15)]], 2, s.acc(0.55));
    for (const [dx, h] of [[-250, 46], [230, 34]]) { const x = mid + dx * k; line([[x - h * 0.6 * k, Y(8)], [x + h * 0.6 * k, Y(8)]], 2.2); line([[x, Y(12)], [x, Y(12 + h * 1.5)], [x + h * 0.55 * k, Y(16)], [x, Y(16)]], 1.4); }
    const px = mid + 340 * k, py = Y(360);
    line([[px - 34 * k, py + 7], [px + 20 * k, py - 3], [px + 33 * k, py - 7], [px + 20 * k, py + 4], [px - 30 * k, py + 12]], 1.7); line([[px - 4 * k, py + 1], [px - 20 * k, py + 20]], 1.7); line([[px - 32 * k, py + 7], [px - 40 * k, py - 9]], 1.7);
    // San Francisco: headlands, the Golden Gate, Sutro Tower, the pyramid.
    const hills = (x0, x1, h, seed) => { const pts = []; for (let x = x0; x <= x1; x += 14) { const u = (x - x0) / (x1 - x0); pts.push([x, Y(h * Math.sin(u * Math.PI) * (0.75 + noise(x * 0.008, seed) * 0.5))]); } line(pts, 1.5, s.ink(0.5)); };
    const a = VW - s.W * (s.small ? 1.6 : 0.95), b = a + Math.min(s.W * (s.small ? 1.05 : 0.5), 760 * k), red = s.dark ? 'rgba(255,108,70,1)' : 'rgba(206,66,36,1)';
    hills(a - 520 * k, a + 130 * k, 170, 4); hills(b - 60 * k, VW + 200, 130, 7);
    const H0 = 62, TH = 330;
    for (const x of [a, b]) for (const off of [-12, 12]) { line([[x + off * k, base], [x + off * k, Y(TH)]], 3.6, red); if (off > 0) for (const y of [110, 180, 250, 320]) line([[x - 12 * k, Y(y)], [x + 12 * k, Y(y)]], 3, red); }
    const cable = (x) => { const u = x < a ? 1 - (a - x) / (330 * k) : x > b ? 1 - (x - b) / (330 * k) : Math.abs((x - (a + b) / 2) / ((b - a) / 2)) ** 2; return mix(H0 + 12, TH, clamp(u)); };
    const top = []; for (let x = a - 330 * k; x <= b + 330 * k; x += 10) top.push([x, Y(cable(x))]);
    line(top, 2.6, red);
    for (let x = a - 320 * k; x < b + 320 * k; x += 17 * k) line([[x, Y(cable(x))], [x, Y(H0)]], 0.9, red.replace(/[\d.]+\)$/, '.6)'));
    const sx = b + 250 * k; for (const o of [-16, 0, 16]) line([[sx + o * k, Y(120)], [sx + o * 0.55 * k, Y(215)], [sx + o * k, Y(290)]], 1.6); line([[sx - 13 * k, Y(190)], [sx + 13 * k, Y(190)]], 1.4); line([[sx - 15 * k, Y(262)], [sx + 15 * k, Y(262)]], 1.4);
    const tx = b + 400 * k; line([[tx - 30 * k, base], [tx, Y(300)], [tx + 30 * k, base]], 1.8); for (let n = 1; n < 9; n++) line([[tx - 30 * k * (1 - n / 9), Y(n * 32)], [tx + 30 * k * (1 - n / 9), Y(n * 32)]], 0.9, s.ink(0.4));
    for (let n = 0; n < 8; n++) tower(b + (460 + n * 54) * k, (28 + hash(n, 5) * 18) * k, 60 + hash(n, 2) * 120, n + 40);
    // The road that joins them all.
    line([[0, Y(H0)], [VW, Y(H0)]], 3, s.ink(0.9)); line([[0, Y(H0 - 9)], [VW, Y(H0 - 9)]], 1.2, s.ink(0.45));
    for (let x = 30; x < VW; x += 120 * k) line([[x, Y(H0 - 9)], [x, base + 8]], 1.3, s.ink(0.35));
    for (let n = 0; n < VW / 26; n++) { const x = hash(n, 1) * VW, y = base + 14 + hash(n, 2) * (s.H - base - 20); line([[x, y], [x + 14 + hash(n, 3) * 34, y]], 1, s.ink(0.28)); }
  };
  const puffs = Array.from({ length: 17 }, (_, n) => ({ x: hash(n, 1), y: 0.42 + hash(n, 2) * 0.55, r: 0.2 + hash(n, 3) * 0.24, v: 0.004 + hash(n, 4) * 0.012 }));
  return {
    quiet: 0.75, steps: 2,
    get veil() { return s.small ? 0.85 : 0.45; }, // on phones the road runs right behind the words
    layout() {
      draw();
      cut = sheet(s.W, s.H); mist = sheet(s.W / M, s.H / M);
      if (!clear || clear.width !== Math.round(s.W / M)) clear = sheet(s.W / M, s.H / M);
      pan = s.page;
    },
    frame(c) {
      const { W, H, dt } = s;
      drift += dt + Math.abs(s.dy) * 0.004;
      pan = ease(pan, clamp(s.page / 0.9), 6, dt); // the Golden Gate arrives with Skills
      const end = s.marks[s.marks.length - 1], last = end ? smooth((H * 0.9 - end.y) / (H * 0.45)) : 0; // Contact has a bridge of its own
      const off = pan * (VW - W), carX = W * mix(0.24, 0.76, pan), road = base - 62 * k;
      // What has been wiped clear: the cursor's trail, and the car's own lights.
      const m = clear.getContext('2d');
      m.globalCompositeOperation = 'destination-out'; m.fillStyle = `rgba(0,0,0,${clamp(dt * (0.34 + Math.abs(s.vel) * 0.0009))})`; m.fillRect(0, 0, clear.width, clear.height);
      m.globalCompositeOperation = 'source-over';
      const wipe = (x, y, r, a) => { const g = m.createRadialGradient(x / M, y / M, 0, x / M, y / M, r / M); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect((x - r) / M, (y - r) / M, (2 * r) / M, (2 * r) / M); };
      if (s.on > 0.1) wipe(s.x, s.y, s.small ? 130 : 210, 0.3 * s.on);
      wipe(carX + 40, road - 20, s.small ? 130 : 190, s.still ? 0.9 : 0.16);
      if (s.still) wipe(W * 0.5, base - 120, W * 0.4, 0.8);
      // The view shows through only where it is clear.
      const g = cut.getContext('2d');
      const y0 = Math.max(0, Math.floor(base - 376 * k)), vh = H - y0, crop = H / clear.height; // nothing is drawn above the towers
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(clear, 0, y0 / crop, clear.width, vh / crop, 0, y0, W, vh);
      g.save(); g.beginPath(); g.rect(0, y0, W, vh); g.clip(); g.globalCompositeOperation = 'source-in'; g.drawImage(view, off, y0, W, vh, 0, y0, W, vh); g.restore();
      c.globalAlpha = (s.dark ? 0.3 : 0.3) * (1 - last); c.drawImage(view, off, y0, W, vh, 0, y0, W, vh); c.globalAlpha = 1 - last * 0.92; c.drawImage(cut, 0, y0, W, vh, 0, y0, W, vh); c.globalAlpha = 1;
      // The fog itself, drawn small and blown up so it stays soft.
      const f = mist.getContext('2d');
      f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, mist.width, mist.height);
      const tone = s.dark ? '196,206,222' : '255,255,255';
      for (const p of puffs) {
        const r = p.r * Math.max(W, H * 0.9) / M, x = mod(p.x + drift * p.v - pan * 0.7, 1.5) * (W / M) * 1.0 - (W / M) * 0.25, y = (p.y + Math.sin(drift * 0.16 + p.x * 9) * 0.02) * (H / M);
        const q = f.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${tone},${s.dark ? 0.075 : 0.5})`); q.addColorStop(1, `rgba(${tone},0)`);
        f.fillStyle = q; f.fillRect(x - r, y - r, r * 2, r * 2);
      }
      f.globalCompositeOperation = 'destination-out'; f.globalAlpha = 0.85; f.drawImage(clear, 0, 0); f.globalAlpha = 1;
      c.drawImage(mist, 0, 0, W, H);
      // The car.
      const bump = Math.sin(pan * 900) * 0.8;
      c.save(); c.translate(carX, road - 2 + bump); c.scale(s.small ? 0.9 : 1.15, s.small ? 0.9 : 1.15);
      const beam = c.createLinearGradient(18, 0, 120, 0); beam.addColorStop(0, 'rgba(255,224,140,.5)'); beam.addColorStop(1, 'rgba(255,224,140,0)');
      c.fillStyle = beam; c.beginPath(); c.moveTo(17, -8); c.lineTo(124, -24); c.lineTo(124, 8); c.lineTo(17, -3); c.fill();
      c.fillStyle = s.acc(1); c.beginPath(); c.moveTo(-18, -3); c.lineTo(-18, -9); c.lineTo(-11, -10); c.quadraticCurveTo(-7, -18, 1, -18); c.quadraticCurveTo(9, -17, 11, -10); c.lineTo(18, -8); c.lineTo(18, -3); c.closePath(); c.fill();
      c.fillStyle = s.dark ? '#111' : '#2a211a'; for (const x of [-10, 10]) { c.beginPath(); c.arc(x, -3, 4, 0, TAU); c.fill(); }
      c.restore();
    },
  };
}

// ── Kites ─────────────────────────────────────────────────────────────
// Makar Sankranti over the rooftops. The cursor flies a kite on a real
// string; run it into another and that one is cut loose and drifts away.
export function kites(s) {
  const mine = { x: 0, y: 0, vx: 0, vy: 0, a: 0, ready: false }, sky = [], calls = [];
  const spawn = (k, n, fresh) => Object.assign(k, { hx: (n + 0.5 + (hash(n, s.sec + 2) - 0.5) * 0.7) / 8, hy: 0.14 + hash(n, 7) * 0.5, x: null, y: 0, seed: hash(n, 4) * 99, size: 0.62 + hash(n, 5) * 0.5, tone: n + 1, cut: 0, rise: fresh ? 1 : 0, spin: 0 });
  const kite = (c, x, y, a, z, tone, big) => {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z);
    const A = big ? s.acc(1) : s.col(tone, 0.95), B = big ? (s.dark ? '#fff8ea' : '#2a211a') : s.col(tone + 2, 0.95);
    c.fillStyle = A; c.beginPath(); c.moveTo(0, -30); c.lineTo(34, 2); c.lineTo(0, 34); c.lineTo(-34, 2); c.closePath(); c.fill();
    c.fillStyle = B; c.beginPath(); c.moveTo(0, -30); c.lineTo(17, -14); c.lineTo(0, 2); c.lineTo(-17, -14); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(0, 30); c.lineTo(9, 46); c.lineTo(-9, 46); c.closePath(); c.fill();
    c.strokeStyle = s.dark ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.65)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 34); c.moveTo(-34, 2); c.quadraticCurveTo(0, -24, 34, 2); c.stroke();
    c.restore();
  };
  return {
    quiet: 0.7,
    steps: 30,
    layout() { const n = s.small ? 5 : 8; while (sky.length < n) sky.push(spawn({}, sky.length, true)); sky.length = n; },
    frame(c) {
      const { W, H, t, dt } = s, gust = clamp(s.vel / 1600, -1, 1);
      const scale = s.small ? 0.62 : 1;
      for (const [n, k] of sky.entries()) {
        const tx = W * k.hx + Math.sin(t * 0.5 + k.seed) * 46 + Math.sin(t * 1.3 + k.seed * 2) * 12, ty = H * k.hy + Math.cos(t * 0.62 + k.seed) * 30 - gust * 120;
        if (k.x === null) { k.x = tx; k.y = k.rise ? ty : H + 90; k.ox = tx; }
        const wasX = k.x;
        if (k.cut) { // cut loose: it tumbles down the page with you
          k.cut += dt; k.y += (70 + Math.sin(k.cut * 3) * 45) * dt - s.dy * 0.55; k.x += Math.sin(k.cut * 2.1 + k.seed) * 90 * dt + 24 * dt; k.spin += Math.sin(k.cut * 2.6) * 2.4 * dt;
          if (k.y > H + 110 || k.y < -260 || k.cut > 9) spawn(k, n, false);
        } else { k.x = ease(k.x, tx, 1.6, dt); k.y = ease(k.y, ty, 1.5, dt) - s.dy * 0.35; }
        const lean = k.cut ? k.spin : clamp((k.x - wasX) / dt / 260, -0.6, 0.6) + Math.sin(t * 2 + k.seed) * 0.06 + gust * 0.2;
        if (k.x === null) continue;
        c.strokeStyle = s.ink(s.dark ? 0.3 : 0.34); c.lineWidth = 0.9; c.beginPath(); c.moveTo(k.x, k.y);
        if (k.cut) c.bezierCurveTo(k.x - 20, k.y + 60, k.x + 34 * Math.sin(t * 2), k.y + 100, k.x - 10, k.y + 170);
        else { const ax = W * (0.5 + (k.hx - 0.5) * 1.5); c.quadraticCurveTo(mix(k.x, ax, 0.35) + Math.sin(t + k.seed) * 14, mix(k.y, H, 0.68), ax, H + 20); }
        c.stroke();
        kite(c, k.x, k.y, lean, k.size * scale, k.tone);
      }
      // Yours. It leans into the turn, and the string bellies out behind it.
      const tx = s.on > 0.02 && s.x > -900 ? s.x : W * 0.54, ty = s.on > 0.02 && s.x > -900 ? s.y : H * 0.66 + Math.sin(t) * 14;
      if (!mine.ready) { mine.x = tx; mine.y = H + 60; mine.ready = true; }
      const ax = (tx - mine.x) * 62 - mine.vx * 9, ay = (ty - mine.y) * 62 - mine.vy * 9;
      mine.vx += ax * dt; mine.vy += ay * dt; mine.x += mine.vx * dt; mine.y += mine.vy * dt;
      mine.a = ease(mine.a, clamp(mine.vx / 900, -0.9, 0.9) + gust * 0.25 + Math.sin(t * 2.3) * 0.05, 10, dt);
      const hx = W * 0.5, hy = H + 24, bx = mix(mine.x, hx, 0.45) - mine.vx * 0.09, by = mix(mine.y, hy, 0.62) + 20;
      c.strokeStyle = s.dark ? 'rgba(255,255,255,.62)' : 'rgba(40,30,20,.6)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(mine.x, mine.y); c.quadraticCurveTo(bx, by, hx, hy); c.stroke();
      kite(c, mine.x, mine.y, mine.a, 1.15 * scale, 0, true);
      for (const k of sky) {
        if (k.cut || k.x === null || s.still) continue;
        let hit = Math.hypot(k.x - mine.x, k.y - mine.y) < 52 * scale;
        for (let u = 0.1; u < 0.75 && !hit; u += 0.13) { const v = 1 - u, qx = v * v * mine.x + 2 * v * u * bx + u * u * hx, qy = v * v * mine.y + 2 * v * u * by + u * u * hy; hit = Math.hypot(k.x - qx, k.y + 14 - qy) < 20 * scale; }
        if (hit && Math.hypot(mine.vx, mine.vy) > 260) { k.cut = 0.01; k.spin = 0; calls.push({ x: k.x, y: k.y - 46, t: 0 }); }
      }
      for (let n = calls.length - 1; n >= 0; n--) {
        const q = calls[n]; q.t += dt; q.y -= 26 * dt + s.dy; if (q.t > 1.5) { calls.splice(n, 1); continue; }
        c.font = `600 ${s.small ? 15 : 19}px ${s.head}`; c.textAlign = 'center'; c.fillStyle = s.ink(0.85 * clamp((1.5 - q.t) * 2)); c.fillText('Kai po che!', q.x, q.y);
      }
    },
  };
}

// ── Night sky ─────────────────────────────────────────────────────────
// Scrolling turns the whole sky like a long exposure. Every section has a
// constellation of its own, which draws itself when you reach or find it.
const SHAPES = [
  ['The Drone', [[0, 0], [3, 0], [3, 1.4], [0, 1.4], [-1.6, -1.1], [4.6, -1.1], [-1.6, 2.5], [4.6, 2.5]], [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 5], [3, 6], [2, 7]]],
  ['The Runner', [[1.6, -2.3], [1.2, -1.2], [0.4, 0.6], [2.6, -0.5], [-0.6, -0.5], [1.7, 1.5], [1.3, 3.1], [-0.9, 1.7], [-2.1, 2.3]], [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [5, 6], [2, 7], [7, 8]]],
  ['The Roadmap', [[-3, 1.8], [-1.6, 0.6], [-0.3, 1.1], [1, -0.4], [2.4, 0], [3.6, -1.8], [3.6, -3], [4.9, -2.4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 5]]],
  ['The Bridge', [[-3.6, 1.4], [-1.6, 1.4], [1.6, 1.4], [3.6, 1.4], [-1.6, -1.7], [1.6, -1.7], [0, 0.7]], [[0, 1], [1, 2], [2, 3], [0, 4], [4, 6], [6, 5], [5, 3], [1, 4], [2, 5]]],
  ['The Camera', [[-2.6, -1.1], [-1, -1.1], [-0.5, -2], [1, -2], [1.5, -1.1], [2.8, -1.1], [2.8, 1.9], [-2.6, 1.9], [0.25, -0.7], [1.35, 0.4], [0.25, 1.5], [-0.85, 0.4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 9], [9, 10], [10, 11], [11, 8]]],
  ['The Paper Plane', [[-3, 0], [3.4, -2.2], [0.4, 2.2], [-0.8, 0.9], [-0.9, 2.6]], [[0, 1], [1, 2], [2, 3], [3, 0], [3, 1], [3, 4], [4, 2]]],
];
export function stars(s) {
  const TURN = 0.00042, seen = SHAPES.map(() => 0);
  let pole = [0, 0], dots = [], signs = [], slow = null, clock = 0;
  const turn = () => s.sy * TURN + clock;
  return {
    quiet: 0.72,
    steps: 60,
    layout() {
      const { W, H } = s;
      pole = [W * 0.66, -H * 0.18];
      const far = Math.hypot(Math.max(pole[0], W - pole[0]), H - pole[1]) + 40, n = Math.round((far * far * TAU / 2) / (s.small ? 1900 : 3300));
      dots = Array.from({ length: n }, (_, k) => ({ r: Math.sqrt(hash(k, 1)) * far, a: hash(k, 2) * TAU, m: hash(k, 3) ** 3, tw: hash(k, 4) * TAU }));
      const unit = (s.small ? 15 : Math.min(30, W / 48));
      signs = SHAPES.map(([name, pts, edges], k) => {
        const sec = Math.max(0, k - 1), top = s.marks[sec] ? s.marks[sec].y + s.sy : 0;
        // Where it should stand, and how far the sky will have turned by then.
        const spot = k === 0 ? [0.5, 0.79] : k === 1 ? [0.11, 0.84] : [[0.78, 0.26], [0.84, 0.72], [0.8, 0.3], [0.72, 0.24]][k - 2];
        if (s.small) { spot[0] = 0.5 + (spot[0] - 0.5) * 0.8; if (k < 2) spot[1] = k ? 0.93 : 0.5; }
        const x = spot[0] * W - pole[0], y = spot[1] * H - pole[1], then = sec ? (top + H * 0.2) * TURN : 0;
        return { name, edges, sec, r: Math.hypot(x, y), a: Math.atan2(y, x) - then, lean: -then, pts, unit: unit * (k < 2 ? 0.86 : 1.15) };
      });
      if (slow === null) slow = turn();
    },
    frame(c) {
      const { W, H, dt } = s;
      clock += dt * 0.0035;
      const now = turn(); slow = ease(slow, now, 3.4, dt);
      const trail = clamp(now - slow, -0.5, 0.5), [ox, oy] = pole;
      c.lineWidth = 1; c.strokeStyle = s.ink(s.dark ? 0.05 : 0.09);
      for (let r = 220; r < H * 2.2; r += 190) { c.beginPath(); c.arc(ox, oy, r, 0, TAU); c.stroke(); }
      c.beginPath(); for (let k = 0; k < 24; k++) { const a = now + (k / 24) * TAU; c.moveTo(ox + Math.cos(a) * 220, oy + Math.sin(a) * 220); c.lineTo(ox + Math.cos(a) * H * 2.2, oy + Math.sin(a) * H * 2.2); } c.stroke();
      const close = [];
      for (const d of dots) {
        const a = d.a + now, x = ox + Math.cos(a) * d.r, y = oy + Math.sin(a) * d.r;
        if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
        const near = s.on * Math.exp(-((x - s.x) ** 2 + (y - s.y) ** 2) / 15000), size = 0.85 + d.m * 1.8 + near * 1.3;
        const al = clamp((s.dark ? 0.44 : 0.5) + d.m * 0.5 + near * 0.5 + Math.sin(s.t * 1.7 + d.tw) * 0.1);
        if (near > 0.33) close.push([x, y, near]);
        if (Math.abs(trail) * d.r > 2) { c.strokeStyle = d.m > 0.5 ? s.acc(al * 0.85) : s.ink(al * 0.75); c.lineWidth = size * 1.25; c.beginPath(); c.arc(ox, oy, d.r, Math.min(a - trail, a), Math.max(a - trail, a)); c.stroke(); } else { c.fillStyle = d.m > 0.5 ? s.acc(al) : s.ink(al); c.beginPath(); c.arc(x, y, size, 0, TAU); c.fill(); }
      }
      // The stars nearest the cursor join up into one of your own.
      close.sort((p, q) => q[2] - p[2]); close.length = Math.min(close.length, 6);
      if (close.length > 1) { close.sort((p, q) => Math.atan2(p[1] - s.y, p[0] - s.x) - Math.atan2(q[1] - s.y, q[0] - s.x)); c.strokeStyle = s.ink(0.34 * s.on); c.lineWidth = 1; c.beginPath(); close.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
      signs.forEach((g, k) => {
        const a = g.a + now, cx = ox + Math.cos(a) * g.r, cy = oy + Math.sin(a) * g.r, up = now + g.lean;
        const P = g.pts.map(([x, y]) => [cx + (x * Math.cos(up) - y * Math.sin(up)) * g.unit, cy + (x * Math.sin(up) + y * Math.cos(up)) * g.unit]);
        const there = cx > -40 && cx < W + 40 && cy > -40 && cy < H + 40;
        const wanted = there && ((k === 0 && s.t > 0.8 && s.sec === 0) || (g.sec && g.sec === s.sec) || (s.on > 0.4 && Math.hypot(cx - s.x, cy - s.y) < g.unit * 5.2));
        seen[k] = ease(seen[k], wanted ? 1 : 0, wanted ? 2.4 : 1.2, dt);
        if (!there) return;
        const p = seen[k] * g.edges.length;
        c.strokeStyle = s.acc(0.25 + 0.6 * seen[k]); c.lineWidth = 1.5; c.beginPath();
        g.edges.forEach(([i, j], n) => { const u = clamp(p - n * 0.999); if (u > 0.01) { c.moveTo(...P[i]); c.lineTo(mix(P[i][0], P[j][0], u), mix(P[i][1], P[j][1], u)); } });
        c.stroke();
        for (const [x, y] of P) { c.fillStyle = s.acc(0.14 + 0.1 * seen[k]); c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.fillStyle = s.dark ? '#fff8e0' : s.acc(1); c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); }
        if (seen[k] > 0.4) { c.font = `500 ${s.small ? 11 : 13}px ${s.mono}`; c.textAlign = 'center'; c.fillStyle = s.ink((seen[k] - 0.4) * 1.1); c.fillText(g.name, cx, Math.max(...P.map((q) => q[1])) + 26); }
      });
    },
  };
}

// ── Starlings ─────────────────────────────────────────────────────────
// A murmuration. The cursor is the hawk. When the page is still the birds
// come down and sit on your headings, cards and photo; scroll and they go.
export function birds(s) {
  const flock = []; let rest = 0, landed = 0;
  const ledge = (b) => s.ledges.find((l) => l.el === b.on);
  return {
    quiet: 0.85, veil: 0.35,
    steps: 200,
    layout() {
      const n = s.small ? 70 : 150;
      while (flock.length < n) { const a = Math.random() * TAU; flock.push({ x: s.W * 0.55 + Math.cos(a) * 180 * Math.random(), y: s.H * 0.5 + Math.sin(a) * 90 * Math.random(), vx: 90, vy: 0, f: Math.random() * TAU, on: null, u: 0, hop: 0 }); }
      flock.length = n;
    },
    frame(c) {
      const { W, H, t, dt } = s;
      rest = Math.abs(s.vel) < 30 ? rest + dt : 0;
      const gx = W * (0.5 + 0.36 * Math.sin(t * 0.37)), gy = H * (0.44 + 0.27 * Math.sin(t * 0.53 + 1));
      const spots = s.ledges.filter((l) => l.y > 74 && l.y < H - 30 && l.w > 60);
      let sitting = 0; for (const b of flock) if (b.on) sitting++;
      landed -= dt;
      if (rest > 0.5 && landed < 0 && spots.length && sitting < flock.length * 0.45) { // one more comes in to land
        landed = s.still ? 0 : t < 3 ? 0.015 : 0.05;
        const b = flock[Math.floor(Math.random() * flock.length)];
        if (!b.on) {
          const l = spots[Math.floor(Math.random() * spots.length)], u = 8 + Math.floor(Math.random() * Math.floor((l.w - 16) / 15)) * 15;
          if (!flock.some((o) => o.on === l.el && Math.abs(o.u - u) < 12) && Math.hypot(l.x + u - s.x, l.y - s.y) > 150 * s.on) { b.on = l.el; b.u = u; b.sit = false; b.face = Math.random() < 0.5 ? -1 : 1; }
        }
      }
      const body = s.ink(s.dark ? 0.82 : 0.78);
      c.fillStyle = body;
      for (const b of flock) {
        const dxm = b.x - s.x, dym = b.y - s.y, dm = Math.hypot(dxm, dym) || 1;
        if (b.on) {
          const l = ledge(b);
          if (!l || Math.abs(s.vel) > 520 * (0.4 + Math.random()) || (s.on > 0.4 && dm < 105)) { b.on = null; b.vx = (dxm / dm) * 220 + (Math.random() - 0.5) * 120; b.vy = -190 - Math.random() * 120; } else {
            const px = l.x + b.u, py = l.y - 1, d = Math.hypot(px - b.x, py - b.y);
            if (b.sit || d < 5) { b.sit = true; b.x = px; b.y = py; b.hop = Math.max(0, b.hop - dt * 4); if (Math.random() < dt * 0.25) { b.hop = 1; b.face *= Math.random() < 0.4 ? -1 : 1; }
              const y = b.y - Math.sin(b.hop * Math.PI) * 4, q = b.face; // sitting: body, head, tail
              c.beginPath(); c.ellipse(b.x, y - 5, 5.4, 3.6, -0.5 * q, 0, TAU); c.fill(); c.beginPath(); c.arc(b.x + 4.2 * q, y - 9, 2.5, 0, TAU); c.fill();
              c.beginPath(); c.moveTo(b.x + 6 * q, y - 9.6); c.lineTo(b.x + 9.4 * q, y - 8.6); c.lineTo(b.x + 6 * q, y - 8); c.fill(); c.beginPath(); c.moveTo(b.x - 3 * q, y - 4); c.lineTo(b.x - 11 * q, y - 0.4); c.lineTo(b.x - 3.4 * q, y - 1.6); c.fill();
              continue; }
            const v = clamp(d * 3.4, 60, 330); b.vx = ease(b.vx, ((px - b.x) / d) * v, 7, dt); b.vy = ease(b.vy, ((py - b.y) / d) * v, 7, dt);
          }
        }
        if (!b.on) {
          let ax = 0, ay = 0, n = 0, mx = 0, my = 0, qx = 0, qy = 0;
          for (const o of flock) { if (o === b || o.sit) continue; const dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy; if (d2 > 4200) continue; n++; mx += o.vx; my += o.vy; qx += dx; qy += dy; if (d2 < 620) { const f = 15 * (1 - d2 / 620) + 3; ax -= dx * f; ay -= dy * f; } }
          if (n) { ax += (mx / n - b.vx) * 2.4 + (qx / n) * 1.1; ay += (my / n - b.vy) * 2.4 + (qy / n) * 1.1; }
          ax += clamp((gx - b.x) * 0.9, -240, 240); ay += clamp((gy - b.y) * 1.3, -260, 260);
          if (s.on > 0.2 && dm < 190) { const f = (1 - dm / 190) * 2600 * s.on; ax += (dxm / dm) * f; ay += (dym / dm) * f; }
          b.vx += ax * dt; b.vy += ay * dt;
          const v = Math.hypot(b.vx, b.vy) || 1, to = clamp(v, 130, 380); b.vx *= to / v; b.vy *= to / v;
          b.sit = false;
          // Carried off by a long scroll: back in from the nearest edge.
          if (b.y < -70) { b.y = -66; b.vy = Math.abs(b.vy) + 60; } else if (b.y > H + 70) { b.y = H + 66; b.vy = -Math.abs(b.vy) - 60; }
          if (b.x < -90) b.vx = Math.abs(b.vx); else if (b.x > W + 90) b.vx = -Math.abs(b.vx);
        }
        b.x += b.vx * dt; b.y += b.vy * dt - s.dy * 0.1; b.f += dt * (13 + Math.abs(b.vy) * 0.03);
        const a = Math.atan2(b.vy, b.vx), w = Math.sin(b.f) * 5.6, z = s.small ? 0.85 : 1.05, cs = Math.cos(a) * z, sn = Math.sin(a) * z;
        const P = (x, y) => [b.x + x * cs - y * sn, b.y + x * sn + y * cs];
        const tip = 7.5 + w * 0.55; // a slim body and two swept wings, beating
        c.beginPath(); c.moveTo(...P(5.5, 0)); c.lineTo(...P(2, -1.1)); c.lineTo(...P(-4.5, -tip)); c.lineTo(...P(-1.6, -1.2)); c.lineTo(...P(-6.5, -1.4)); c.lineTo(...P(-6.5, 1.4)); c.lineTo(...P(-1.6, 1.2)); c.lineTo(...P(-4.5, tip)); c.lineTo(...P(2, 1.1)); c.closePath(); c.fill();
      }
    },
  };
}
