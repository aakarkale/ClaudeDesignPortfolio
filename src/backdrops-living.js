// Page-long background: a koi pond. See backdrop-kit.js.
import { TAU, clamp, mod, hash, ease, noise } from './backdrop-kit.js';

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
