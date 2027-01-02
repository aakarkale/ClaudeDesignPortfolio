// Page-long backgrounds full of things that move on their own: a drone light
// show, a koi pond, a marathon from above and a beach. See backdrop-kit.js.
import { TAU, clamp, mix, smooth, mod, hash, ease, noise, sheet, walk, curve, winding } from './backdrop-kit.js';

// ─── 18 · Drone show ────────────────────────────────────────────────
// A few hundred lights that fly into a new picture for every section. Some
// leave to circle the cursor; a click in the hero calls up the next picture.
export function drones(s) {
  const N = s.small ? 190 : 400, fleet = [];
  const ring = (x, y, r, a = 0, b = 1, n = 30) => Array.from({ length: n + 1 }, (_, k) => { const q = mix(a, b, k / n) * TAU; return [x + Math.cos(q) * r, y + Math.sin(q) * r]; });
  const wave = (y, a = -1, b = 1) => Array.from({ length: 31 }, (_, k) => [mix(a, b, k / 30), y + Math.sin((k / 30) * TAU * 2.5) * 0.06]);
  // [tone, points]: 0-4 are the five colours, 5 is white.
  const PICTURES = {
    plane: [[5, [[1.9, -0.72], [0.1, 0.02], [0.62, 0.3], [1.9, -0.72]]], [3, [[1.9, -0.72], [0.62, 0.3], [0.7, 0.74], [0.98, 0.44]]], [3, [[0.98, 0.44], [1.32, 0.6], [1.9, -0.72]]], [0, curve([[0.02, 0.42], [-0.45, 0.72], [-0.95, 0.5], [-1.08, 0.02], [-0.78, -0.24], [-0.5, 0.04], [-0.72, 0.5], [-1.3, 0.8], [-1.95, 0.62]], 10)]],
    sun: [[0, ring(0, 0.12, 0.44, 0.5, 1)], [0, [[-0.44, 0.12], [0.44, 0.12]]], ...[0, 1, 2, 3, 4, 5, 6].map((k) => { const a = Math.PI * (1 + k / 6); return [1, [[Math.cos(a) * 0.6, 0.12 + Math.sin(a) * 0.6], [Math.cos(a) * 0.88, 0.12 + Math.sin(a) * 0.88]]]; }), [3, wave(0.36)], [3, wave(0.6, -0.8, 0.8)], [3, wave(0.84, -0.55, 0.55)]],
    rocket: [[5, curve([[-0.3, 0.42], [-0.36, -0.2], [0, -1], [0.36, -0.2], [0.3, 0.42]], 9)], [5, [[-0.3, 0.42], [0.3, 0.42]]], [3, ring(0, -0.26, 0.15)], [1, [[-0.34, 0], [-0.66, 0.36], [-0.62, 0.66], [-0.3, 0.42]]], [1, [[0.34, 0], [0.66, 0.36], [0.62, 0.66], [0.3, 0.42]]], [0, curve([[-0.2, 0.52], [-0.14, 0.78], [0, 1.06], [0.14, 0.78], [0.2, 0.52]], 7)], [0, [[0, 0.52], [0, 0.82]]]],
    bars: [...[[-0.74, 0.34, 3], [-0.3, 0.06, 2], [0.14, -0.2, 4], [0.58, -0.5, 1]].map(([x, y, k]) => [k, [[x, 0.84], [x, y], [x + 0.28, y], [x + 0.28, 0.84], [x, 0.84]]]), [0, [[-0.84, 0], [-0.3, -0.3], [0.1, -0.5], [0.72, -0.94]]], [0, [[0.44, -0.96], [0.74, -0.95], [0.66, -0.66]]]],
    bulb: [[0, curve([[-0.24, 0.42], [-0.34, 0.14], [-0.58, -0.22], [-0.42, -0.74], [0, -0.94], [0.42, -0.74], [0.58, -0.22], [0.34, 0.14], [0.24, 0.42]], 8)], [5, [[-0.24, 0.5], [0.24, 0.5]]], [5, [[-0.22, 0.64], [0.22, 0.64]]], [5, [[-0.12, 0.78], [0.12, 0.78]]], [1, curve([[-0.16, 0.38], [-0.2, -0.1], [-0.06, -0.24], [0, -0.02], [0.06, -0.24], [0.2, -0.1], [0.16, 0.38]], 6)], ...[-0.88, 0.88].map((x) => [0, [[x, -0.32], [x * 1.14, -0.36]]])],
    smile: [[0, ring(0, 0, 0.9)], [5, ring(-0.32, -0.24, 0.1)], [5, ring(0.32, -0.24, 0.1)], [1, ring(0, 0.06, 0.52, 0.04, 0.46)]],
    heart: [[1, curve([[0, 0.86], [-0.62, 0.34], [-0.94, -0.2], [-0.72, -0.68], [-0.3, -0.72], [0, -0.36], [0.3, -0.72], [0.72, -0.68], [0.94, -0.2], [0.62, 0.34], [0, 0.86]], 8)]],
    bridge: [[1, [[-1.1, 0.8], [-1.1, -0.78]]], [1, [[1.1, 0.8], [1.1, -0.78]]], [1, [[-1.95, 0.42], [1.95, 0.42]]], [0, Array.from({ length: 31 }, (_, k) => { const x = mix(-1.1, 1.1, k / 30); return [x, 0.3 - 1.06 * (x / 1.1) ** 2]; })], [0, [[-1.1, -0.76], [-1.95, 0.4]]], [0, [[1.1, -0.76], [1.95, 0.4]]], ...[-0.66, -0.22, 0.22, 0.66].map((x) => [5, [[x, 0.42], [x, 0.3 - 1.06 * (x / 1.1) ** 2]]]), [3, wave(0.72, -1.9, 1.9)]],
  };
  const SHOW = ['plane', 'sun', 'rocket', 'bars', 'bulb', 'smile'], ENCORE = ['plane', 'bridge', 'smile', 'heart', 'rocket'], made = {}; let call = 0;
  const spots = (name) => { // the picture as N evenly spaced lights, sorted so flights rarely cross
    if (made[name]) return made[name]; const long = PICTURES[name].reduce((a, [, p]) => a + p.reduce((q, v, k) => q + (k ? Math.hypot(v[0] - p[k - 1][0], v[1] - p[k - 1][1]) : 0), 0), 0), out = [];
    for (const [tone, p] of PICTURES[name]) for (const v of walk(p, long / (N * 0.97))) out.push({ x: v.x, y: v.y, tone }); while (out.length < N) out.push({ ...out[out.length % 7] }); out.length = N;
    return (made[name] = out.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)));
  };
  for (let k = 0; k < N; k++) fleet.push({ x: s.W * hash(k, 1), y: s.H * hash(k, 2), vx: 0, vy: 0, k: 20 + hash(k, 3) * 26, a: hash(k, 4) * TAU, z: hash(k, 5) - 0.5, lit: 0 });
  let glow = [];
  return {
    quiet: 0.95, veil: 0.9, steps: 170,
    press() { if (s.hero < 0.5) call++; },
    layout() { glow = [0, 1, 2, 3, 4, 5].map((k) => { const g = sheet(32, 32), x = g.getContext('2d'), tone = (a) => (k < 5 ? s.col(k, a) : s.ink(a)), d = x.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, tone(1)); d.addColorStop(0.2, tone(1)); d.addColorStop(0.27, tone(s.dark ? 0.3 : 0.2)); d.addColorStop(1, tone(0)); x.fillStyle = d; x.fillRect(0, 0, 32, 32); return g; }); },
    frame(c) {
      const { W, H, t, dt } = s, step = Math.min(dt, 0.034); let show = null;
      if (s.hero < 0.52) { const p = s.tight && s.photo; show = { name: ENCORE[call % ENCORE.length], frame: call % ENCORE.length === 0 ? p : null, x: s.tight ? W * 0.5 : W * 0.3, y: (s.tight ? H * 0.5 : H * 0.79) - s.sy, r: s.tight ? W * 0.2 : Math.min(H * 0.135, W * 0.1) }; }
      const DY = s.tight ? [0, 0, -4, 0, 0, -6] : [0, 100, -84, 120, 96, -96];
      s.marks.forEach((m, k) => { const y = m.mid + DY[k]; if (k && y > H * 0.06 && y < H * 0.98 && (k < 5 || y > H * 0.3)) show = { name: SHOW[k], x: W * (s.small ? 0.76 : 0.85), y, r: s.small ? 50 : s.tight ? 72 : k === 2 || k === 5 ? 88 : 124 }; });
      const set = show && spots(show.name), yaw = show ? Math.sin(t * 0.45) * 0.24 + s.on * clamp((s.x - show.x) / W, -1, 1) * 0.8 : 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const edge = show && show.frame, loop = edge && 2 * (edge.w + edge.h + 52);
      fleet.forEach((d, i) => {
        let tx, ty, tone = 5, to = 0.34; const escort = !s.small && s.on > 0.35 && i % 17 === 0;
        if (escort) { const a = t * 1.7 + (i / 17) * (TAU / Math.ceil(N / 17)); tx = s.x + Math.cos(a) * 52; ty = s.y + Math.sin(a) * 52; tone = 0; to = 1; } else if (edge) { // phones have no room to spare, so the lights frame the photo
          let q = mod((i / N) * loop + t * 16, loop); const w = edge.w + 26, h = edge.h + 26, x = edge.x - 13, y = edge.y - 13; if (q < w) { tx = x + q; ty = y; } else if ((q -= w) < h) { tx = x + w; ty = y + q; } else if ((q -= h) < w) { tx = x + w - q; ty = y + h; } else { tx = x; ty = y + h - (q - w); } tone = Math.floor((i / N) * 5); to = 0.95;
        } else if (set) { const p = set[i]; tx = show.x + (p.x * cs + d.z * 0.3 * sn) * show.r; ty = show.y + (p.y + d.z * 0.05) * show.r + Math.sin(t * 1.3 + d.a) * 1.3; tone = p.tone; to = 1; } else { // between shows they hang in the sky, most of them off to the sides
          const side = i % 3, u = hash(i, 7); tx = W * (side === 0 ? u * 0.09 : side === 1 ? 1 - u * 0.09 : u) + Math.sin(t * 0.3 + d.a) * 14; ty = mod(hash(i, 8) * H * 1.2 - s.sy * (0.1 + hash(i, 9) * 0.25), H * 1.2) - H * 0.1 + Math.cos(t * 0.24 + d.a) * 12; if (Math.abs(ty - d.y) > H * 0.7) d.y = ty; tone = i % 9 === 0 ? i % 5 : 5; }
        let ax = (tx - d.x) * d.k - d.vx * 9, ay = (ty - d.y) * d.k - d.vy * 9; const dx = d.x - s.x, dy = d.y - s.y, r = Math.hypot(dx, dy) || 1;
        if (!escort && s.on > 0.1 && r < 105) { const f = (1 - r / 105) * 3400 * s.on; ax += (dx / r) * f; ay += (dy / r) * f; to = 1; }
        d.vx += ax * step; d.vy += ay * step; const v = Math.hypot(d.vx, d.vy), most = 1500; if (v > most) { d.vx *= most / v; d.vy *= most / v; } d.x += d.vx * step; d.y += d.vy * step; d.lit = ease(d.lit, to, 4, dt);
        if (d.y < -20 || d.y > H + 20) return; const size = (s.small ? 12 : 17) * (0.8 + d.lit * 0.3); c.globalAlpha = d.lit * (0.82 + 0.18 * Math.sin(t * 5 + d.a)); c.drawImage(glow[tone], d.x - size / 2, d.y - size / 2, size, size);
        if (v > 170) { c.strokeStyle = tone < 5 ? s.col(tone, 0.4) : s.ink(0.3); c.lineWidth = 1.2; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - d.vx * 0.045, d.y - d.vy * 0.045); c.stroke(); }
      });
      c.globalAlpha = 1; return true;
    },
  };
}

// ─── 19 · Koi pond ──────────────────────────────────────────────────
// Koi that come to the cursor, lily pads that drift off it. A click drops food.
export function koi(s) {
  const KINDS = [['#f7f1e6', ['#e4472c', '#e4472c']], ['#f08a24', ['#f7b04a']], ['#f7f1e6', ['#e4472c', '#23252b']], ['#2a2c33', ['#e4472c', '#f7f1e6']], ['#f3c04a', []], ['#8fa3b8', ['#e8763a']], ['#f7f1e6', ['cap']], ['#ec5f2f', ['#f7f1e6']], ['#f7f1e6', ['#f08a24', '#f08a24']]];
  const fish = KINDS.slice(0, s.small ? 5 : 9).map((kind, k) => { const size = (s.small ? 7.5 : 13) * (0.8 + hash(k, 1) * 0.5), x = s.W * (0.2 + hash(k, 2) * 0.6), y = s.H * (0.25 + hash(k, 3) * 0.6), a = hash(k, 4) * TAU; return { kind, size, x, y, a, v: 50, ph: k * 2, n: k, dart: 0, spine: Array.from({ length: 11 }, (_, i) => [x - Math.cos(a) * i * size * 0.62, y - Math.sin(a) * i * size * 0.62]) }; });
  const WIDE = [0.34, 0.72, 0.95, 1, 0.97, 0.88, 0.74, 0.57, 0.4, 0.25, 0.15]; let pads = [], rings = [], food = [], far = 0, lx = 0, ly = 0;
  const outline = (c, l, r) => { c.beginPath(); c.moveTo(...l[0]); for (let i = 1; i < l.length - 1; i++) c.quadraticCurveTo(l[i][0], l[i][1], (l[i][0] + l[i + 1][0]) / 2, (l[i][1] + l[i + 1][1]) / 2); c.lineTo(...l[l.length - 1]); c.lineTo(...r[r.length - 1]); for (let i = r.length - 2; i > 0; i--) c.quadraticCurveTo(r[i][0], r[i][1], (r[i][0] + r[i - 1][0]) / 2, (r[i][1] + r[i - 1][1]) / 2); c.lineTo(...r[0]); c.quadraticCurveTo(2 * l[0][0] - l[1][0] * 0.5 - r[1][0] * 0.5 + (r[0][0] - l[0][0]) / 2, 2 * l[0][1] - l[1][1] * 0.5 - r[1][1] * 0.5 + (r[0][1] - l[0][1]) / 2, l[0][0], l[0][1]); c.closePath(); };
  return {
    quiet: 0.85, veil: 0.95, steps: 90,
    press(x, y) { for (let k = 0; k < 7; k++) food.push({ x: x + (hash(k, s.t) - 0.5) * 60, y: y + s.sy + (hash(k, s.t + 1) - 0.5) * 60, t: 0 }); rings.push({ x, y: y + s.sy, t: 0, big: 1 }); if (food.length > 28) food = food.slice(-28); },
    layout() {
      const { W, H } = s, tops = s.marks.map((m) => m.mid + s.sy), R = s.small ? 20 : 44; pads = [];
      const add = (x, y, r, bloom) => pads.push({ x, y, r, a: hash(x, y) * TAU, bloom, ox: 0, oy: 0, spin: 0 });
      if (s.small) { add(W * 0.95, H * 0.24, 22, 1); add(W * 0.04, H * 0.66, 18, 0); add(W * 0.96, H * 0.9, 24, 0); } else { add(W * 0.05, H * 0.72, 52, 1); add(W * 0.115, H * 0.86, 38, 0); add(W * 0.035, H * 0.93, 34, 0); add(W * 0.5, H * 0.9, 42, 0); add(W * 0.545, H * 0.97, 30, 1); add(W * 0.965, H * 0.22, 46, 0); add(W * 0.93, H * 0.08, 28, 1); }
      tops.slice(1).forEach((y, k) => { const d = k % 2 ? 0 : 1; for (let n = 0; n < (s.small ? 3 : 5); n++) { const u = 0.06 + n * (s.small ? 0.13 : 0.075) + hash(k, n) * 0.03; add(W * (d ? 1 - u : u), y + (hash(n, k) - 0.5) * (s.small ? 60 : 110), R * (0.55 + hash(k, n + 9) * 0.6), n === 1); } });
      if (!s.small) for (let y = H * 1.7, k = 0; y < s.doc - 200; y += 420, k++) add(k % 2 ? W - 30 - hash(k, 3) * 40 : 30 + hash(k, 3) * 40, y, 22 + hash(k, 4) * 24, k % 3 === 0);
    },
    frame(c) {
      const { W, H, t, dt, sy } = s;
      // Light moving on the water.
      c.lineWidth = 1.2; c.strokeStyle = s.col(3, s.dark ? 0.13 : 0.17); c.beginPath(); const g = s.small ? 120 : 190; for (let r = Math.floor(sy / g) - 1; r <= (sy + H) / g + 1; r++) for (let q = -1; q <= W / g + 1; q++) { const a = hash(q, r) * TAU, x = (q + hash(r, q)) * g, y = (r + hash(q + 5, r)) * g - sy, w = Math.sin(t * 0.7 + a) * 12; c.moveTo(x - 46, y + w); c.bezierCurveTo(x - 20, y - 16 - w, x + 16, y + 18 + w, x + 46, y - w); } c.stroke();
      far += Math.hypot(s.x - lx, s.y - ly); lx = s.x; ly = s.y; if (s.on > 0.4 && far > 46) { far = 0; rings.push({ x: s.x, y: s.y + sy, t: 0, big: 0 }); }
      rings.forEach((r) => { r.t += dt; }); rings = rings.filter((r) => r.t < 1.7).slice(-26); food.forEach((f) => { f.t += dt; });
      for (const r of rings) for (const q of r.big ? [0, 0.16, 0.32] : [0]) { const u = (r.t - q) / 1.5; if (u < 0 || u > 1) continue; c.strokeStyle = s.ink((1 - u) * (r.big ? 0.42 : 0.3)); c.lineWidth = 1.3; c.beginPath(); c.arc(r.x, r.y - sy, 4 + u * (r.big ? 92 : 44), 0, TAU); c.stroke(); }
      for (const f of food) { c.fillStyle = s.dark ? '#d9a35b' : '#8a5a24'; c.beginPath(); c.arc(f.x + Math.sin(t + f.x) * 2, f.y - sy, 2.6, 0, TAU); c.fill(); }
      for (const f of fish) {
        const drift = clamp(f.y - s.dy * 0.72, -96, H + 96) - f.y; f.y += drift; for (const q of f.spine) q[1] += drift; // the scroll is the current
        let want = f.a + (noise(t * 0.32 + f.n * 9, f.n) - 0.5) * 2.6, speed = 46, hunt = null, d0 = 620; for (const m of food) { const d = Math.hypot(m.x - f.x, m.y - sy - f.y); if (d < d0) { d0 = d; hunt = m; } }
        const go = (x, y) => Math.atan2(y - f.y, x - f.x);
        if (hunt) { want = go(hunt.x, hunt.y - sy); speed = 190; if (d0 < f.size * 1.2) { rings.push({ x: hunt.x, y: hunt.y, t: 0.2, big: 0 }); food.splice(food.indexOf(hunt), 1); } } else if (s.on > 0.3) { const a = t * 0.5 + f.n * (TAU / fish.length), r = 62 + (f.n % 3) * 44, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r, d = Math.hypot(x - f.x, y - f.y); want = go(x, y); speed = clamp(d * 1.1, 44, 210); } else if (!s.small && s.hero < 0.3 && f.x > W * 0.62) want = go(W * 0.34, H * 0.8);
        if (f.y < 90 || f.y > H - 30 || f.x < 10 || f.x > W - 10) { want = go(W * (0.3 + hash(f.n, 8) * 0.4), H * (0.45 + hash(f.n, 9) * 0.35)); speed = Math.max(speed, f.y < -60 || f.y > H + 60 ? 330 : 90); }
        for (const o of fish) { const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy); if (o !== f && d < 46 && d > 0.1) { f.x += (dx / d) * 20 * dt; f.y += (dy / d) * 20 * dt; } }
        const turn = mod(want - f.a + Math.PI, TAU) - Math.PI; f.a += clamp(turn, -1, 1) * Math.min(1, dt * (speed > 120 ? 4.4 : 1.9)); f.v = ease(f.v, speed, 2.4, dt); f.ph += dt * (3 + f.v * 0.055); f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
        const p = f.spine, gap = f.size * 0.62; p[0] = [f.x, f.y]; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], d = Math.hypot(dx, dy) || 1; p[i] = [p[i - 1][0] + (dx / d) * gap, p[i - 1][1] + (dy / d) * gap]; }
        if (f.y < -120 || f.y > H + 120) continue;
        const L = [], R = [], mid = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, nx = -(a[1] - b[1]) / l, ny = (a[0] - b[0]) / l, w = Math.sin(f.ph - i * 0.62) * f.size * 0.052 * i, m = [q[0] + nx * w, q[1] + ny * w], h = WIDE[i] * f.size * 0.62; L.push([m[0] + nx * h, m[1] + ny * h]); R.push([m[0] - nx * h, m[1] - ny * h]); return [...m, nx, ny]; });
        const [base, marks] = f.kind, z = f.size, end = mid[10], e0 = mid[8], ta = Math.atan2(end[1] - e0[1], end[0] - e0[0]), flick = Math.sin(f.ph - 7.4) * 0.45;
        c.save(); c.translate(z * 0.7, z * 1.1); outline(c, L, R); c.fillStyle = s.dark ? 'rgba(0,0,0,.5)' : 'rgba(60,40,20,.13)'; c.fill(); c.restore();
        c.strokeStyle = s.dark ? 'rgba(0,0,0,.35)' : 'rgba(40,26,14,.35)'; c.lineWidth = 1; c.fillStyle = base; c.globalAlpha = 0.72;
        for (const q of [-1, 1]) { const a = ta + q * 0.42 + flick; c.beginPath(); c.moveTo(end[0], end[1]); c.quadraticCurveTo(end[0] + Math.cos(a + q * 0.35) * z * 1.1, end[1] + Math.sin(a + q * 0.35) * z * 1.1, end[0] + Math.cos(a) * z * 2, end[1] + Math.sin(a) * z * 2); c.quadraticCurveTo(end[0] + Math.cos(a - q * 0.3) * z, end[1] + Math.sin(a - q * 0.3) * z, end[0], end[1]); c.fill(); c.stroke();
          const [fx, fy, nx, ny] = mid[2], h = z * 0.52, sw = 0.5 + Math.sin(f.ph * 0.6 + q) * 0.16, bx = mid[4][0] - fx, by = mid[4][1] - fy; c.beginPath(); c.moveTo(fx + nx * h * q, fy + ny * h * q); c.quadraticCurveTo(fx + nx * z * 1.45 * q, fy + ny * z * 1.45 * q, fx + nx * z * 1.35 * q + bx * sw * 1.5, fy + ny * z * 1.35 * q + by * sw * 1.5); c.quadraticCurveTo(fx + nx * z * 0.8 * q + bx * 0.7, fy + ny * z * 0.8 * q + by * 0.7, mid[3][0] + nx * h * q, mid[3][1] + ny * h * q); c.fill(); c.stroke(); }
        c.globalAlpha = 1; outline(c, L, R); c.fillStyle = base; c.fill(); c.save(); c.clip(); marks.forEach((tone, n) => { if (tone === 'cap') { c.fillStyle = '#e4472c'; c.beginPath(); c.arc(mid[1][0], mid[1][1], z * 0.34, 0, TAU); c.fill(); return; } c.fillStyle = tone; for (let q = 0; q < 3; q++) { const i = Math.min(9, 1 + n * 2 + q * 3), o = (hash(f.n, q + n * 5) - 0.5) * z * 0.6; c.beginPath(); c.ellipse(mid[i][0] + mid[i][2] * o, mid[i][1] + mid[i][3] * o, z * (0.38 + hash(q, f.n + n) * 0.3), z * (0.28 + hash(q + 3, f.n) * 0.22), Math.atan2(mid[i][3], mid[i][2]) + 1.57, 0, TAU); c.fill(); } }); c.restore(); outline(c, L, R); c.stroke();
        c.strokeStyle = s.dark ? 'rgba(0,0,0,.3)' : 'rgba(40,26,14,.25)'; c.lineWidth = z * 0.1; c.beginPath(); c.moveTo(mid[3][0], mid[3][1]); c.quadraticCurveTo(mid[5][0], mid[5][1], mid[7][0], mid[7][1]); c.stroke(); c.fillStyle = base === '#2a2c33' ? '#f7f1e6' : '#1b1c20'; for (const q of [-1, 1]) { c.beginPath(); c.arc(mid[1][0] + mid[1][2] * z * 0.34 * q, mid[1][1] + mid[1][3] * z * 0.34 * q, z * 0.085, 0, TAU); c.fill(); }
      }
      for (const p of pads) { // pads give way and come back
        const y = p.y - sy; if (y < -90 || y > H + 90) continue; const dx = p.x + p.ox - s.x, dy = y + p.oy - s.y, d = Math.hypot(dx, dy) || 1, f = s.on * clamp(1 - d / (p.r + 70)); p.ox = ease(p.ox, f * (dx / d) * 60, 3, dt); p.oy = ease(p.oy, f * (dy / d) * 60, 3, dt); p.spin = ease(p.spin, f * 1.2, 2, dt); const a = p.a + p.spin + Math.sin(t * 0.3 + p.x) * 0.08, x = p.x + p.ox, v = y + p.oy + Math.sin(t * 0.8 + p.y) * 1.5;
        c.fillStyle = s.dark ? 'rgba(0,0,0,.5)' : 'rgba(60,40,20,.12)'; c.beginPath(); c.arc(x + 5, v + 8, p.r, 0, TAU); c.fill(); c.fillStyle = s.dark ? '#24523a' : '#8dbb86'; c.strokeStyle = s.dark ? '#3f7d5a' : '#5f9560'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, v); c.arc(x, v, p.r, a + 0.24, a + TAU - 0.24); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 1; c.beginPath(); for (let n = 1; n < 9; n++) { const q = a + 0.24 + (n / 9) * (TAU - 0.48); c.moveTo(x + Math.cos(q) * p.r * 0.12, v + Math.sin(q) * p.r * 0.12); c.lineTo(x + Math.cos(q) * p.r * 0.86, v + Math.sin(q) * p.r * 0.86); } c.stroke();
        if (p.bloom) { const open = 0.62 + 0.38 * clamp(f * 1.6 + 0.35); for (const [n, r, tone] of [[9, 0.66, '#f0a5bd'], [7, 0.44, '#f9cdd8']]) for (let q = 0; q < n; q++) { const b = (q / n) * TAU + r + p.a, l = p.r * r * open; c.fillStyle = tone; c.strokeStyle = 'rgba(160,60,90,.4)'; c.beginPath(); c.moveTo(x, v); c.quadraticCurveTo(x + Math.cos(b - 0.4) * l * 0.8, v + Math.sin(b - 0.4) * l * 0.8, x + Math.cos(b) * l, v + Math.sin(b) * l); c.quadraticCurveTo(x + Math.cos(b + 0.4) * l * 0.8, v + Math.sin(b + 0.4) * l * 0.8, x, v); c.fill(); c.stroke(); } c.fillStyle = '#f2b632'; c.beginPath(); c.arc(x, v, p.r * 0.13, 0, TAU); c.fill(); }
      }
      return true;
    },
  };
}

// ─── 22 · Marathon ──────────────────────────────────────────────────
// The course from a drone. The field streams past, you are the one in the
// accent vest, and the miles count up to 26.2 by the time you reach Contact.
export function marathon(s) {
  let way = null, R = 30, me = 0, run = 0, boost = 0, done = 0; const bits = [], SKIN = ['#f0c8a0', '#d9a066', '#a9683b', '#7a4a2a'], HAIR = ['#1d1a18', '#3b2a1e', '#6b4a2c', '#c79a4c'];
  const at = (a) => way.line[clamp(Math.round(a / 6), 0, way.line.length - 1)];
  const party = (x, y, n) => { for (let k = 0; k < n; k++) bits.push({ x, y, vx: (Math.random() - 0.5) * 420, vy: -120 - Math.random() * 330, t: 0, k, r: Math.random() * TAU }); if (bits.length > 240) bits.splice(0, bits.length - 240); };
  const runner = (c, x, y, a, z, ph, shirt, n, cheer) => {
    const q = Math.sin(ph), cs = Math.cos(a) * z, sn = Math.sin(a) * z, P = (u, v) => [x + u * cs - v * sn, y + u * sn + v * cs], skin = SKIN[n % 4];
    c.fillStyle = s.dark ? 'rgba(0,0,0,.45)' : 'rgba(60,40,20,.16)'; c.beginPath(); c.ellipse(x + 3 * z, y + 4 * z, 5 * z, 7 * z, a, 0, TAU); c.fill();
    c.lineCap = 'round'; c.strokeStyle = s.dark ? '#e9e5dd' : '#2b2f38'; c.lineWidth = 2.6 * z; c.beginPath(); c.moveTo(...P(q * 7, 2.4)); c.lineTo(...P(q * 2, 2.4)); c.moveTo(...P(-q * 7, -2.4)); c.lineTo(...P(-q * 2, -2.4)); c.stroke();
    c.strokeStyle = skin; c.lineWidth = 2.2 * z; c.beginPath(); const up = cheer * 5; c.moveTo(...P(0, 6)); c.lineTo(...P(-q * 5 * (1 - cheer) + up, 6.6 + up * 0.5)); c.moveTo(...P(0, -6)); c.lineTo(...P(q * 5 * (1 - cheer) + up, -6.6 - up * 0.5)); c.stroke();
    c.fillStyle = shirt; c.beginPath(); c.ellipse(x, y, 3.6 * z, 6.6 * z, a, 0, TAU); c.fill(); c.fillStyle = HAIR[(n * 7) % 4]; c.beginPath(); c.arc(x + cs * 0.8, y + sn * 0.8, 3.1 * z, 0, TAU); c.fill();
  };
  return {
    quiet: 0.82, veil: 1, steps: 2,
    press(x, y) { boost = 1; party(x, y + s.sy, 26); },
    layout() { const { W, H } = s, m = s.small ? 8 : clamp((W - 1200) / 4, 26, 62); R = s.small ? 7.5 : Math.min(32, m - 4); way = winding(s, m, s.tight ? [[W * 0.5, -40], [W * 0.84, H * 0.03], [W - m, H * 0.13], [W - m, H * 0.8]] : [[-60, H * 0.73], [W * 0.12, H * 0.78], [W * 0.3, H * 0.85], [W * 0.5, H * 0.93], [W * 0.72, H * 0.985], [W - m, H * 1.14]], 6, 0.68); },
    frame(c) {
      if (!way) return false; const { W, H, sy, t, dt } = s, line = way.line, long = way.long, z = s.small ? 0.62 : 1.16;
      const goal = way.at(sy, s.small ? 300 : s.tight ? W * 0.8 : W * 0.3); me = s.still || !me ? goal : ease(me, goal, 5, dt); boost = ease(boost, 0, 0.9, dt); run += dt * (52 + boost * 150);
      const trace = (off, from = 0) => { c.beginPath(); let on = false; for (let k = from; k < line.length; k += 2) { const p = line[k], y = p.y - sy; if (y < -60 || y > H + 60) { on = false; continue; } const x = p.x - p.dy * off, v = y + p.dx * off; if (on) c.lineTo(x, v); else c.moveTo(x, v); on = true; } c.stroke(); };
      c.lineCap = 'butt'; c.strokeStyle = s.ink(s.dark ? 0.09 : 0.075); c.lineWidth = R * 2; trace(0); c.strokeStyle = s.ink(0.34); c.lineWidth = 1.5; trace(R); trace(-R); if (!s.small) { c.strokeStyle = s.ink(0.2); c.setLineDash([16, 18]); trace(0); c.setLineDash([]); }
      c.strokeStyle = s.acc(0.85); c.lineWidth = s.small ? 1.5 : 2.4; c.beginPath(); let on = false; for (let a = Math.max(0, me - 2600); a < me; a += 12) { const p = at(a), y = p.y - sy; if (y < -40 || y > H + 40) { on = false; continue; } const x = p.x + p.dy * R, v = y - p.dx * R; if (on) c.lineTo(x, v); else c.moveTo(x, v); on = true; } c.stroke(); c.lineCap = 'round';
      const mile = (a) => (clamp(a / long) * 26.2);
      way.stops.forEach(([, a], k) => { // a gantry and a crowd at every section
        const p = at(a), y = p.y - sy, end = k === way.stops.length - 1; if (y < -90 || y > H + 90) return; const tilt = Math.atan2(p.dy, p.dx);
        for (let n = 0; n < (s.small ? 16 : 46); n++) { const u = a + (n - (s.small ? 8 : 23)) * (s.small ? 11 : 13), sd = n % 2 ? 1 : -1, q = at(u - (end ? 60 : 0)), off = (R + (s.small ? 7 : 12) + hash(n, k) * (s.small ? 3 : 9)) * sd, x = q.x - q.dy * off, v = q.y - sy + q.dx * off, near = s.on * clamp(1 - Math.hypot(x - s.x, v - s.y) / 150), hop = Math.abs(Math.sin(t * (3 + near * 7) + n * 1.9)) * (2 + near * 9) * z; c.fillStyle = s.col(n, 0.85); c.beginPath(); c.arc(x, v - hop, (s.small ? 2.2 : 4.2), 0, TAU); c.fill(); }
        c.save(); c.translate(p.x, y); c.rotate(tilt); const h = R + (s.small ? 3 : 6), w = s.small ? 7 : 13; if (end) { const g = (h * 2) / 8; for (let q = 0; q < 8; q++) for (let r = 0; r < 3; r++) { c.fillStyle = (q + r) % 2 ? '#15161a' : '#f6f2ea'; c.fillRect(r * g * 0.8, -h + q * g, g * 0.8, g); } } else { c.fillStyle = s.acc(1); c.fillRect(-w / 2, -h, w, h * 2); c.fillStyle = s.ink(0.85); c.fillRect(-w / 2 - 2, -h - 4, w + 4, 5); c.fillRect(-w / 2 - 2, h - 1, w + 4, 5); } c.restore();
        c.fillStyle = s.ink(0.92); c.font = `700 ${s.small ? 11 : 14}px ${s.mono}`; c.textAlign = 'center'; c.fillText(end ? 'Finish · 26.2' : `Mile ${Math.round(mile(a))}`, p.x, y - h - (s.small ? 16 : 30)); c.textAlign = 'left';
        if (end && me > a - 30 && !done && !s.still) { done = 1; party(p.x, p.y, 70); } if (end && me < a - 400) done = 0;
      });
      const gap = s.small ? 15 : 17, count = Math.floor(long / gap);
      for (let n = 0; n < count; n++) { // no runner keeps state, so a crowd of a thousand costs nothing off screen
        const a = mod(n * gap + run + Math.sin(t * 0.21 + n * 2.3) * 24, long), p = at(a), y0 = p.y - sy; if (y0 < -40 || y0 > H + 40) continue; if (Math.abs(a - me) < (s.small ? 10 : 22)) continue;
        const lane = ((hash(n, 1) - 0.5) * 2 * 0.8 + Math.sin(t * 0.4 + n) * 0.06) * (R - 4 * z); let x = p.x - p.dy * lane, y = y0 + p.dx * lane; const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy) || 1, f = s.on * clamp(1 - d / (s.small ? 44 : 84)), push = f * f * (s.small ? 26 : 62); x += (dx / d) * push; y += (dy / d) * push;
        const turn = f > 0.05 ? f * 0.7 * Math.sign(dx * -p.dy + dy * p.dx || 1) : 0; runner(c, x, y, Math.atan2(p.dy, p.dx) + turn, z * (0.9 + hash(n, 3) * 0.2), t * (9 + boost * 9) + n * 1.7, n % 6 === 5 ? (s.dark ? '#f4f1ea' : '#ffffff') : s.col(n, 1), n, clamp(f * 2));
      }
      const p = at(me), x = p.x, y = p.y - sy, pulse = (Math.sin(t * 4) + 1) / 2, moving = Math.abs(goal - me) > 2; c.fillStyle = s.acc(0.24); c.beginPath(); c.arc(x, y, (s.small ? 12 : 21) + pulse * 4, 0, TAU); c.fill(); runner(c, x, y, Math.atan2(p.dy, p.dx), z * 1.5, t * (moving ? 15 : 7), s.acc(1), 1, me > long - 40 ? 1 : 0);
      c.font = `700 ${s.small ? 11 : 14}px ${s.mono}`; const label = `${mile(me).toFixed(1)} mi`, tw = c.measureText(label).width + 16, flip = x > W - tw - 50, lx = flip ? x - tw - (s.small ? 16 : 28) : x + (s.small ? 16 : 28), th = s.small ? 20 : 25; c.fillStyle = s.acc(1); c.beginPath(); c.roundRect(lx, y - th / 2, tw, th, th / 2); c.fill(); c.fillStyle = s.dark ? '#14130f' : '#fff'; c.fillText(label, lx + 8, y + (s.small ? 4 : 5));
      for (let k = bits.length - 1; k >= 0; k--) { const b = bits[k]; b.t += dt; if (b.t > 2.4) { bits.splice(k, 1); continue; } b.vy += 520 * dt; b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx * dt; b.y += b.vy * dt; c.save(); c.translate(b.x, b.y - sy); c.rotate(b.r + b.t * 6); c.globalAlpha = clamp((2.4 - b.t) * 2); c.fillStyle = s.col(b.k, 1); c.fillRect(-4, -2.5, 8, 5 * Math.abs(Math.cos(b.t * 9 + b.k))); c.restore(); } c.globalAlpha = 1;
      return true;
    },
  };
}

// ─── 24 · Low tide ──────────────────────────────────────────────────
// A beach from above. Waves reach across the gaps between sections, footprints
// follow your scroll, and the sea glows where the cursor stirs it.
export function tide(s) {
  let tops = [], props = [], crabs = [], path = [], sand = null, me = 0; const sparks = [], prints = []; let px = -99, py = -99, foot = 1;
  const reach = (y) => { let v = 0; for (const m of tops) { const d = (y - m.y) / m.w; if (d > -3.2 && d < 3.2) v = Math.max(v, m.far * Math.exp(-d * d)); } return v; };
  const coast = (y, t, k = 0) => { const { W } = s, edge = s.small ? 0.975 : 0.945, swash = Math.sin(t * 0.55 + y * 0.0016 - k * 0.75) * (s.small ? 9 : 26); return W * edge - reach(y) * W * (0.94 + 0.06 * Math.sin(t * 0.55)) + swash + (noise(y * 0.011, k * 7 + t * 0.05) - 0.5) * (s.small ? 30 : 84) + Math.sin(y * 0.045 + t * 0.6) * 3 + k * (s.small ? 13 : 34); };
  return {
    quiet: 0.85, veil: 0.95, steps: 3,
    press(x, y) { for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU, v = 50 + Math.random() * 130; sparks.push({ x, y: y + s.sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, r: 1 + Math.random() * 2.4 }); } },
    layout() {
      const { W, H } = s, y = s.marks.map((m) => m.mid + s.sy), k = s.small;
      tops = [{ y: k ? H * 1.02 : H * 0.95, w: k ? 46 : 84, far: k ? 0.5 : 0.42 }, ...y.slice(1).map((v, n) => ({ y: v, w: k ? 40 : 70, far: n === 4 ? 0.42 : 0.56 + (n % 2) * 0.06 }))];
      const m = k ? 9 : clamp((W - 1200) / 4, 22, 58), pts = k ? [[W * 0.3, -30], [m, H * 0.14], [m, H * 0.6]] : [[W * 0.05, -40], [m, H * 0.3], [m * 1.1, H * 0.6], [W * 0.09, H * 0.79], [W * 0.17, H * 0.86], [W * 0.11, H * 0.98], [m, H * 1.12]];
      y.slice(1).forEach((v, n) => { const last = pts[pts.length - 1][1]; for (let q = last + 260; q < v - (k ? 90 : 210); q += 280) pts.push([m + Math.sin(q) * m * 0.25, q]); pts.push([m, v - (k ? 60 : 120)], [W * (k ? 0.09 : 0.13), v - (k ? 18 : 34)], [W * (k ? 0.1 : 0.15), v + (k ? 12 : 22)], [m, v + (k ? 64 : 120)]); if (n === 4) pts.push([m, s.doc]); });
      path = walk(curve(pts, 14), 6);
      const r = k ? 17 : 40; props = [...(s.tight ? [] : [['sun', W * 0.255, H * 0.9, 44, 1], ['towel', W * 0.305, H * 0.935, 34, 3], ['star', W * 0.43, H * 0.8, 11, 1]]), ...y.slice(1).flatMap((v, n) => [['sun', W * (k ? 0.24 : 0.24), v - (k ? 6 : 12), r, n + 2], ['towel', W * (k ? 0.345 : 0.288), v + (k ? 8 : 16), r * 0.8, n], [n % 2 ? 'board' : 'star', W * (k ? 0.16 : 0.345), v - (k ? 22 : 34), r * (n % 2 ? 0.8 : 0.28), n + 1]])].map(([kind, x, v, q, tone], n) => ({ kind, x, y: v, r: q, tone, open: 0, spin: hash(n, 2) * TAU }));
      crabs = [...(s.tight ? [] : [[W * 0.35, H * 0.82]]), ...y.slice(1).map((v, n) => [W * (k ? 0.3 : 0.37), v + (n % 2 ? -1 : 1) * (k ? 18 : 40)])].map(([x, v]) => ({ x, home: x, y: v, go: 0, ph: 0 }));
      const tile = sheet(320, 320), g = tile.getContext('2d'); for (let n = 0; n < 900; n++) { g.fillStyle = n % 11 ? s.ink(0.05 + hash(n, 3) * 0.16) : s.col(0, 0.4); const q = hash(n, 4) > 0.93 ? 2 : 1.1; g.fillRect(hash(n, 1) * 320, hash(n, 2) * 320, q, q); } sand = tile;
    },
    frame(c) {
      const { W, H, sy, t, dt } = s; if (!sand) return false;
      for (let y = -mod(sy, 320); y < H; y += 320) for (let x = 0; x < W; x += 320) c.drawImage(sand, x, y);
      // You, as a trail of footprints and a straw hat.
      const goal = s.still || sy < 4 ? (s.small ? 150 : 820) : (() => { let k = 0; while (k < path.length - 1 && path[k].y < sy + H * (s.small ? 0.5 : 0.62)) k++; return Math.max(s.small ? 150 : 820, k * 6); })(); me = s.still || !me ? goal : ease(me, goal, 5, dt);
      const step = s.small ? 15 : 27, print = (x, y, a, side, al) => { const z = s.small ? 0.5 : 1; c.save(); c.translate(x - Math.sin(a) * side * 6.5 * z, y + Math.cos(a) * side * 6.5 * z); c.rotate(a + side * 0.1); c.scale(z, z); c.fillStyle = s.ink(al); c.beginPath(); c.ellipse(3.4, 0, 5, 3.9, 0, 0, TAU); c.ellipse(-5.6, 0, 3.8, 3, 0, 0, TAU); c.rect(-5.6, -2.1, 8, 4.2); c.fill(); c.beginPath(); for (let k = 0; k < 5; k++) { const q = (k - 2) * 1.75 * side; c.moveTo(11.4 - k * 0.75, q); c.arc(10.2 - k * 0.75, q, 1.35 - k * 0.12, 0, TAU); } c.fill(); c.restore(); };
      for (let a = step, n = 0; a < me - step * 0.6; a += step, n++) { const p = path[Math.round(a / 6)]; if (!p || p.y - sy < -20 || p.y - sy > H + 20) continue; print(p.x, p.y - sy, Math.atan2(p.dy, p.dx), n % 2 ? 1 : -1, mix(0.17, 0.42, clamp(1 - (me - a) / 1500))); }
      if (s.on > 0.4 && Math.hypot(s.x - px, s.y + sy - py) > 30) { if (px > -50) { const a = Math.atan2(s.y + sy - py, s.x - px); if (s.x < coast(s.y + sy, t) - 8) { prints.push({ x: s.x, y: s.y + sy, a, side: foot, t: 0 }); foot = -foot; } } px = s.x; py = s.y + sy; } for (const p of prints) { p.t += dt; print(p.x, p.y - sy, p.a, p.side, 0.5 * clamp(1 - p.t / 7)); } while (prints.length && (prints[0].t > 7 || prints.length > 70)) prints.shift();
      for (const p of props) {
        const y = p.y - sy; if (y < -80 || y > H + 80) continue; const near = s.on * clamp(1.3 - Math.hypot(p.x - s.x, y - s.y) / (p.r * 2.4)); p.open = s.still ? 1 : ease(p.open, y < H * 0.97 ? 1 : 0.1, 4, dt); p.spin += near * dt * 2.4; c.save(); c.translate(p.x, y);
        if (p.kind === 'sun') { const r = p.r * p.open; c.fillStyle = s.dark ? 'rgba(0,0,0,.5)' : 'rgba(70,46,20,.18)'; c.beginPath(); c.ellipse(r * 0.28, r * 0.38, r, r * 0.96, 0, 0, TAU); c.fill(); c.rotate(p.spin); for (let n = 0; n < 8; n++) { c.fillStyle = n % 2 ? '#fbf4e6' : s.col(p.tone, 1); c.beginPath(); c.moveTo(0, 0); const a = (n / 8) * TAU, b = ((n + 1) / 8) * TAU; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(Math.cos((a + b) / 2) * r * 0.97, Math.sin((a + b) / 2) * r * 0.97, Math.cos(b) * r, Math.sin(b) * r); c.fill(); } c.strokeStyle = s.dark ? 'rgba(0,0,0,.3)' : 'rgba(74,50,32,.45)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * 0.985, 0, TAU); c.stroke(); c.fillStyle = s.dark ? '#14130f' : '#4a3220'; c.beginPath(); c.arc(0, 0, r * 0.06, 0, TAU); c.fill(); } else if (p.kind === 'towel') { c.rotate(0.3 + p.tone); const r = p.r; c.fillStyle = s.col(p.tone, 0.95); c.fillRect(-r, -r * 0.46, r * 2, r * 0.92); c.fillStyle = 'rgba(255,255,255,.75)'; for (const u of [-0.8, -0.1, 0.6]) c.fillRect(r * u, -r * 0.46, r * 0.2, r * 0.92); } else if (p.kind === 'board') { c.rotate(-0.7 + near * 0.3); c.fillStyle = s.col(p.tone, 1); c.beginPath(); c.ellipse(0, 0, p.r * 1.35, p.r * 0.34, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-p.r * 1.3, 0); c.lineTo(p.r * 1.3, 0); c.stroke(); } else { c.rotate(p.spin); c.fillStyle = s.col(1, 1); c.beginPath(); for (let n = 0; n < 10; n++) { const a = (n / 10) * TAU, r = n % 2 ? p.r * 0.45 : p.r; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); } c.restore();
      }
      for (const b of crabs) { // crabs run for it, sideways
        const y = b.y - sy; if (y < -30 || y > H + 30) continue; const d = Math.hypot(b.x - s.x, y - s.y), flee = s.on > 0.3 && d < 120, to = flee ? Math.sign(b.x - s.x || 1) * 230 : clamp(b.home - b.x, -34, 34); b.go = ease(b.go, to, 7, dt); b.x = clamp(b.x + b.go * dt, 20, W * 0.52); b.ph += Math.abs(b.go) * dt * 0.34; const z = s.small ? 0.62 : 1; c.save(); c.translate(b.x, y); c.scale(z, z); c.strokeStyle = '#d9472b'; c.fillStyle = '#e8613f'; c.lineWidth = 2; c.beginPath(); for (const q of [-1, 1]) { for (let n = 0; n < 3; n++) { const l = Math.sin(b.ph + n * 2 + q) * 2.4; c.moveTo(q * 7, n * 3 - 2); c.lineTo(q * 13, n * 4 - 4 + l); c.lineTo(q * 15, n * 5 + l); } c.moveTo(q * 7, -4); c.lineTo(q * 12, -11); } c.stroke(); c.beginPath(); c.ellipse(0, 0, 10, 7, 0, 0, TAU); c.fill(); for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 13, -13, 3.8, q > 0 ? 2.2 : 2.6, q > 0 ? 7 : 7.4); c.fill(); } c.fillStyle = '#16130f'; for (const q of [-3, 3]) { c.beginPath(); c.arc(q, -6, 1.3, 0, TAU); c.fill(); } c.restore();
      }
      // The sea: wet sand, then three sheets of water, each with its own foam.
      const fill = (k, tone) => { c.fillStyle = tone; c.beginPath(); c.moveTo(W + 20, -20); for (let y = -20; y <= H + 20; y += 9) c.lineTo(coast(y + sy, t, k), y); c.lineTo(W + 20, H + 20); c.closePath(); c.fill(); }; fill(-0.55, s.ink(0.05)); [0, 1, 2].forEach((k) => fill(k, s.col(3, s.dark ? 0.13 + k * 0.05 : 0.17 + k * 0.05)));
      for (const k of [0, 1, 2]) { const edge = (off, w, tone) => { c.strokeStyle = tone; c.lineWidth = w; c.beginPath(); for (let y = -20; y <= H + 20; y += 9) { const x = coast(y + sy, t, k) + off + (noise((y + sy) * 0.07, k + off) - 0.5) * 7; if (y > -20) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }; edge(0, k ? 1.6 : 3, s.dark ? `rgba(226,244,255,${k ? 0.34 : 0.8})` : `rgba(255,255,255,${k ? 0.7 : 1})`); edge(s.small ? 4 : 9, 1.2, s.dark ? 'rgba(190,226,255,.3)' : s.col(3, 0.34)); }
      c.fillStyle = s.dark ? 'rgba(226,244,255,.55)' : 'rgba(255,255,255,.95)'; c.beginPath(); for (let y = Math.floor(sy / 7) * 7; y < sy + H; y += 7) { const n = y / 7, x = coast(y, t) + 4 + hash(n, 1) * (s.small ? 14 : 34), r = 0.8 + hash(n, 2) * 2.1; c.moveTo(x + r, y - sy); c.arc(x, y - sy, r, 0, TAU); } c.fill();
      // Stir the water and it lights up.
      const wet = s.on > 0.2 && s.x > coast(s.y + sy, t); if (wet && s.speed > 30) for (let k = 0; k < 3; k++) sparks.push({ x: s.x + (Math.random() - 0.5) * 34, y: s.y + sy + (Math.random() - 0.5) * 34, vx: s.vx * 0.12 + (Math.random() - 0.5) * 40, vy: s.vy * 0.12 + (Math.random() - 0.5) * 40, t: 0, r: 0.8 + Math.random() * 2.4 }); while (sparks.length > 260) sparks.shift();
      const glow = s.dark ? '86,232,255' : '20,150,196'; if (wet) { const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, 90); g.addColorStop(0, `rgba(${glow},${0.34 * s.on})`); g.addColorStop(1, `rgba(${glow},0)`); c.fillStyle = g; c.fillRect(s.x - 90, s.y - 90, 180, 180); }
      if (s.on > 0.05) { const from = Math.max(-20, s.y - 130); for (const k of [0, 1, 2]) { c.lineWidth = 3.4; for (let y = from; y < s.y + 130; y += 10) { const x = coast(y + sy, t, k), d = Math.hypot(x - s.x, y - s.y), a = s.on * clamp(1 - d / 130); if (a < 0.03) continue; c.strokeStyle = `rgba(${glow},${a})`; c.beginPath(); c.moveTo(x, y); c.lineTo(coast(y + 10 + sy, t, k), y + 10); c.stroke(); } } }
      for (let k = sparks.length - 1; k >= 0; k--) { const p = sparks[k]; p.t += dt; if (p.t > 1.9) { sparks.splice(k, 1); continue; } p.vx *= 0.96; p.vy *= 0.96; p.x += p.vx * dt; p.y += p.vy * dt; const a = clamp(1 - p.t / 1.9); c.fillStyle = `rgba(${glow},${a * 0.28})`; c.beginPath(); c.arc(p.x, p.y - sy, p.r * 3.2, 0, TAU); c.fill(); c.fillStyle = s.dark ? `rgba(216,252,255,${a})` : `rgba(${glow},${a})`; c.beginPath(); c.arc(p.x, p.y - sy, p.r, 0, TAU); c.fill(); }
      const h = path[clamp(Math.round(me / 6), 0, path.length - 1)], z = s.small ? 0.55 : 1.05, sway = Math.sin(t * (Math.abs(goal - me) > 3 ? 9 : 1.6)) * 0.08; c.save(); c.translate(h.x, h.y - sy); c.rotate(sway); c.scale(z, z); c.fillStyle = s.dark ? 'rgba(0,0,0,.5)' : 'rgba(70,46,20,.2)'; c.beginPath(); c.arc(5, 7, 19, 0, TAU); c.fill(); c.fillStyle = '#e9c27a'; c.beginPath(); c.arc(0, 0, 19, 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,76,24,.45)'; c.lineWidth = 1; for (const r of [15.5, 12.5]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } c.fillStyle = s.acc(1); c.beginPath(); c.arc(0, 0, 10.6, 0, TAU); c.fill(); c.fillStyle = '#f1d193'; c.beginPath(); c.arc(0, 0, 8.4, 0, TAU); c.fill(); c.stroke(); c.restore();
      return true;
    },
  };
}
