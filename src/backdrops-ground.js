// Page-long backgrounds on the ground: metro map, flyover. See backdrop-kit.js.
import { TAU, clamp, mix, smooth, mod, hash, ease, noise } from './backdrop-kit.js';

// ── Metro map ─────────────────────────────────────────────────────────
// The page as a transit map: every section is an interchange and the
// accent train is you. Hover near a line and it diverts to pick you up.
export function metro(s) {
  let lines = [], stops = [], hubs = [], you = 0; const bend = { line: -1, seg: 0, a: 0, h: 0, to: 0 };
  const TONES = [() => s.acc(1), () => s.col(3, 1), () => s.col(4, 1), () => s.col(2, 1)];
  const at = (l, a) => { // where distance `a` along a line is, diversion included
    let k = 1; while (k < l.len.length - 1 && l.len[k] < a) k++;
    const u = clamp((a - l.len[k - 1]) / (l.len[k] - l.len[k - 1] || 1)), [x0, y0] = l.pts[k - 1], [x1, y1] = l.pts[k], L = l.len[k] - l.len[k - 1] || 1, dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    let x = mix(x0, x1, u), y = mix(y0, y1, u);
    if (l.id === bend.line && k === bend.seg && bend.h) { const h = Math.abs(bend.h), off = clamp((h + 26 - Math.abs(a - bend.a)) , 0, h) * Math.sign(bend.h); x -= dy * off; y += dx * off; }
    return [x, y, dx, dy];
  };
  return {
    quiet: 0.8,
    steps: 1,
    layout() {
      const { W, H } = s, g = s.small ? 4 : 13, edge = s.small ? 4 : clamp((W - 1200) / 2 - 62, 16, 60), tops = s.marks.map((m) => m.mid + s.sy), end = s.doc + 40;
      // Hero legs first, then a bundle that swaps sides at each section.
      const start = s.small
        ? [[[-10, H * 0.085], [W * 0.5, H * 0.085], [W * 0.5 + 40, H * 0.085 + 40]], [[W * 0.34, -10], [W * 0.34, H * 0.5], [W * 0.34 + 70, H * 0.5 + 70]], [[W + 10, H * 0.57], [W * 0.75, H * 0.57], [W * 0.75 - 60, H * 0.57 + 60]], [[-10, H * 0.66], [W * 0.18, H * 0.66], [W * 0.18 + 60, H * 0.66 + 60]]]
        : [[[W * 0.06, H * 0.9], [W * 0.3, H * 0.9], [W * 0.3 + 90, H * 0.9 - 90], [W * 0.545, H * 0.9 - 90], [W * 0.545 + 110, H * 0.9 + 20]], [[W * 0.52, -20], [W * 0.52, H * 0.18], [W * 0.6, H * 0.18 + W * 0.08], [W * 0.6, H * 0.84]], [[-20, H * 0.78], [W * 0.42, H * 0.78], [W * 0.42 + 120, H * 0.78 + 120], [W * 0.7, H * 0.78 + 120]], [[-20, H * 0.14], [W * 0.38, H * 0.14], [W * 0.38 + 90, H * 0.14 + 90], [W * 0.38 + 90, H * 0.66], [W * 0.38 + 210, H * 0.66 + 120]]];
      lines = start.map((first, id) => {
        const pts = first.map((p) => [...p]); let side = 1;
        const wall = (d) => (d > 0 ? W - edge - (3 - id) * g : edge + id * g);
        // Join the margin at 45 degrees, always heading down.
        const last = pts[pts.length - 1], x = wall(1), room = (tops[1] || end) - (s.small ? 56 : 96) + id * g * 0.5 - last[1], d = clamp(room, 8, Math.min(s.small ? 90 : 150, Math.max(8, x - last[0])));
        pts.push([x - d, last[1]], [x, last[1] + d]);
        for (let k = 1; k < tops.length; k++) {
          const y = tops[k] + (id - 1.5) * g, from = wall(side), to = wall(-side), cut = s.small ? 26 : 46, dir = Math.sign(to - from);
          if (k > 1 && id === (k % 3) + 1) { continue; } // one line stays on its side, so the bundle reweaves
          pts.push([from, y - cut], [from + dir * cut, y], [to - dir * cut, y], [to, y + cut]); side = -side;
        }
        pts.push([wall(side), end]);
        const len = [0]; for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
        return { id, pts, len, total: len[len.length - 1] };
      });
      stops = lines.flatMap((l) => { const out = []; for (let a = 120 + l.id * 60; a < l.total; a += s.small ? 190 : 230) out.push({ l, a }); return out; });
      const names = ['Home', 'About', 'Work', 'Experience', 'Skills', 'Contact'];
      hubs = tops.slice(1).map((y, k) => ({ y, name: names[k + 1], x: W * (s.small ? 0.5 : k % 2 ? 0.34 : 0.66), h: g * 3 }));
    },
    frame(c) {
      const { W, H, sy, t, dt } = s;
      // The nearest straight that has room bows towards the cursor.
      let best = null; const px = s.x, py = s.y + sy;
      if (s.on > 0.3) for (const l of lines) for (let k = 1; k < l.pts.length; k++) {
        const [x0, y0] = l.pts[k - 1], [x1, y1] = l.pts[k], L = l.len[k] - l.len[k - 1]; if (L < 200) continue;
        const dx = (x1 - x0) / L, dy = (y1 - y0) / L, u = (px - x0) * dx + (py - y0) * dy, h = (py - y0) * dx - (px - x0) * dy, m = Math.abs(h) + 30;
        if (u < m || u > L - m || Math.abs(h) > (s.small ? 60 : 130)) continue;
        const score = Math.abs(h) - (l.id === bend.line ? 30 : 0); if (!best || score < best.score) best = { score, line: l.id, seg: k, a: l.len[k - 1] + u, h };
      }
      if (best && (best.line === bend.line && best.seg === bend.seg || Math.abs(bend.h) < 2)) { bend.line = best.line; bend.seg = best.seg; bend.a = best.a; bend.to = best.h; } else bend.to = 0;
      bend.h = ease(bend.h, bend.to, 11, dt); if (!bend.to && Math.abs(bend.h) < 0.5) { bend.h = 0; bend.line = -1; }
      const w = s.small ? 3 : 5.5, dim = s.dark ? 0.55 : 0.55;
      const trace = (l, a0, a1) => { c.beginPath(); let [x, y] = at(l, a0); c.moveTo(x, y - sy); const cuts = [...l.len.filter((v) => v > a0 && v < a1)]; if (l.id === bend.line && bend.h) { const h = Math.abs(bend.h); for (const d of [-h - 26, -26, 26, h + 26]) if (bend.a + d > a0 && bend.a + d < a1) cuts.push(bend.a + d); } cuts.sort((p, q) => p - q); let prev = [x, y]; cuts.push(a1); for (let n = 0; n < cuts.length - 1; n++) { const p = at(l, cuts[n]), q = at(l, cuts[n + 1]); const r = Math.min(s.small ? 9 : 20, Math.hypot(p[0] - prev[0], p[1] - prev[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2); c.arcTo(p[0], p[1] - sy, q[0], q[1] - sy, r); prev = p; } [x, y] = at(l, a1); c.lineTo(x, y - sy); c.stroke(); };
      // Only the part of each line that is on screen.
      const span = (l) => { let a0 = l.total, a1 = 0; for (let k = 1; k < l.pts.length; k++) { const y0 = l.pts[k - 1][1] - sy, y1 = l.pts[k][1] - sy; if (Math.max(y0, y1) < -80 || Math.min(y0, y1) > H + 80) continue; a0 = Math.min(a0, l.len[k - 1]); a1 = Math.max(a1, l.len[k]); } return a1 > a0 ? [a0, a1] : null; };
      // You: as far along line one as you have read.
      const me = lines[0]; let goal = 0; const line = s.still ? 0 : sy + H * 0.6;
      if (sy < 6 || s.still) goal = me.len[2] * 0.7; else for (let k = 1; k < me.pts.length; k++) { const y0 = me.pts[k - 1][1], y1 = me.pts[k][1]; if (k < 4 || Math.max(y0, y1) < line) goal = me.len[k]; else { if (y1 > y0) goal = mix(me.len[k - 1], me.len[k], clamp((line - y0) / (y1 - y0))); break; } }
      const gap = goal - you; you += clamp(gap, -1, 1) * Math.min(Math.abs(gap), Math.max(900, Math.abs(gap) * 3) * dt); if (s.still) you = goal;
      c.lineWidth = w;
      for (const l of lines) { const sp = span(l); if (!sp) continue; c.globalAlpha = l.id ? dim : dim * 0.6; c.strokeStyle = TONES[l.id](); trace(l, sp[0], sp[1]); if (!l.id && you > sp[0]) { c.globalAlpha = 1; trace(l, sp[0], Math.min(you, sp[1])); } }
      c.globalAlpha = 1;
      const plate = s.bg(1);
      for (const { l, a } of stops) { const [x, y] = at(l, a); if (y - sy < -20 || y - sy > H + 20) continue; const near = s.on * Math.exp(-((x - s.x) ** 2 + (y - sy - s.y) ** 2) / 5200); c.fillStyle = plate; c.strokeStyle = TONES[l.id](); c.globalAlpha = !l.id && a < you ? 1 : 0.6 + near * 0.4; c.lineWidth = s.small ? 1.6 : 2.4; c.beginPath(); c.arc(x, y - sy, (s.small ? 3 : 5) + near * 4, 0, TAU); c.fill(); c.stroke(); }
      c.globalAlpha = 1;
      for (const l of lines) for (let n = 0; n < Math.ceil(l.total / 1500); n++) { // the other trains
        if (!l.id) continue; const a = mod(n * 1500 + t * (52 + l.id * 9) * (l.id === 2 ? -1 : 1) + l.id * 400, l.total), [x, y, dx, dy] = at(l, a); if (y - sy < -30 || y - sy > H + 30) continue;
        const [x2, y2] = at(l, Math.min(l.total, a + 6)); c.save(); c.translate(x, y - sy); c.rotate(Math.hypot(x2 - x, y2 - y) > 1 ? Math.atan2(y2 - y, x2 - x) : Math.atan2(dy, dx)); c.fillStyle = TONES[l.id](); const q = s.small ? 0.6 : 1; c.beginPath(); c.roundRect(-17 * q, -5.5 * q, 34 * q, 11 * q, 5 * q); c.fill(); c.fillStyle = plate; for (const v of [-10, -2, 6]) c.fillRect(v * q, -2.2 * q, 5 * q, 4.4 * q); c.restore();
      }
      for (const h of hubs) { const y = h.y - sy; if (y < -60 || y > H + 60) continue; const here = smooth((H * 0.72 - y) / 120), r = s.small ? 6 : 10; c.fillStyle = plate; c.strokeStyle = s.ink(0.9); c.lineWidth = s.small ? 2 : 3; c.beginPath(); c.roundRect(h.x - r, y - h.h / 2 - r, r * 2, h.h + r * 2, r); c.fill(); c.stroke(); if (here > 0.01) { c.fillStyle = s.acc(here); c.beginPath(); c.arc(h.x, y, (s.small ? 3 : 5) * here, 0, TAU); c.fill(); } c.fillStyle = s.ink(0.85); c.font = `600 ${s.small ? 11 : 14}px ${s.mono}`; c.textAlign = 'left'; c.fillText(h.name, h.x + r + 9, y - h.h / 2 - r - 2); }
      const [x, y] = at(me, you), pulse = (Math.sin(t * 3) + 1) / 2; c.fillStyle = s.acc(0.16 + 0.1 * pulse); c.beginPath(); c.arc(x, y - sy, (s.small ? 11 : 18) + pulse * 5, 0, TAU); c.fill(); c.fillStyle = s.acc(1); c.strokeStyle = plate; c.lineWidth = 3; c.beginPath(); c.arc(x, y - sy, s.small ? 6 : 9.5, 0, TAU); c.fill(); c.stroke();
      if (bend.line >= 0 && Math.abs(bend.h) > 6 && bend.to) { const [bx, by] = at(lines[bend.line], bend.a); c.fillStyle = plate; c.strokeStyle = TONES[bend.line](); c.lineWidth = 3; c.beginPath(); c.arc(bx, by - sy, 8, 0, TAU); c.fill(); c.stroke(); c.fillStyle = s.ink(0.9); c.font = `600 ${s.small ? 11 : 13}px ${s.mono}`; const flip = bx > s.W - 100; c.textAlign = flip ? 'right' : 'left'; c.fillText('Your stop', bx + (flip ? -16 : 16), by - sy - 12); c.textAlign = 'left'; }
    },
  };
}

// ── Flyover ───────────────────────────────────────────────────────────
// A city from the air at dusk. The cursor is a drone with a searchlight:
// buildings light up and rise to it, and scrolling flies you on across.
export function city(s) {
  let w = 92, h = 46; const raised = new Map(), d = { x: 0, y: 0, lean: 0, ready: false };
  return {
    quiet: 0.68,
    steps: 30,
    layout() { w = s.small ? 62 : 94; h = w / 2; },
    frame(c) {
      const { W, H, t, dt } = s, go = s.still ? 0 : s.sy * 0.5 + t * 5, gx = go * 0.55, gy = go; // one slow diagonal
      const at = (i, j) => [((i - j) * w) / 2 - gx, ((i + j) * h) / 2 - gy];
      if (!d.ready) { d.x = W * 0.5; d.y = H * 0.4; d.ready = true; }
      const ox = d.x; d.x = ease(d.x, s.x > -900 ? s.x : W * 0.5, 7, dt); d.y = ease(d.y, s.x > -900 ? s.y : H * 0.4, 7, dt); d.lean = ease(d.lean, clamp((d.x - ox) / dt / 1400, -0.35, 0.35), 8, dt);
      const spot = [d.x, d.y + (s.small ? 74 : 118)], reach = s.small ? 118 : 205;
      const top = s.dark ? ['#1d1e22', '#131418', '#0d0e11'] : ['#fdf9f0', '#f0e8d9', '#e7ddc9'], edge = s.ink(s.dark ? 0.13 : 0.13), dusk = mix(s.dark ? 0.2 : 0.1, 0.5, s.page);
      const dim = [], warm = [];
      const sum0 = Math.floor((gy * 2) / h) - 2, sum1 = Math.ceil(((gy + H) * 2) / h) + 6, dif = Math.ceil(W / w) + 2, mid = Math.round((gx * 2) / w);
      c.lineWidth = 1; c.strokeStyle = edge;
      for (let sum = sum0; sum <= sum1; sum++) for (let q = mid - 2; q <= mid + dif * 2; q++) {
        if (mod(sum + q, 2)) continue; const i = (sum + q) / 2, j = (sum - q) / 2, [x, y] = at(i, j); if (x < -w || x > W + w) continue;
        const street = mod(i, 4) === 0 || mod(j, 5) === 0, near = s.on * clamp(1 - Math.hypot(x - spot[0], (y - spot[1]) * 1.7) / reach), key = i * 4096 + j;
        if (street) { // empty road, with the odd pair of headlights
          const lane = mod(i, 4) === 0 ? j : i, car = mod(hash(mod(i, 4) === 0 ? i : j, 9) * 20 + t * 1.3 - lane, 9); if (car < 1 && !(mod(i, 4) === 0 && mod(j, 5) === 0)) { const u = 1 - car - 0.5, ex = mod(i, 4) === 0 ? -1 : 1; warm.push(x + ex * u * w * 0.5 - 2, y + u * h * 0.5 - 2, 4, 4); }
          if (near > 0.02) { c.fillStyle = s.acc(near * 0.13); c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y); c.lineTo(x, y + h / 2); c.lineTo(x - w / 2, y); c.fill(); }
          continue;
        }
        const r0 = hash(i, j), park = r0 < 0.13; let up = raised.get(key) || 0; up = ease(up, near, near > up ? 9 : 2.6, dt); if (up > 0.004) raised.set(key, up); else raised.delete(key);
        const k = w / 94, tall = park ? 3 : (14 + r0 * r0 * 104 + (noise(i * 0.16, j * 0.16) > 0.62 ? 46 : 0)) * k * (1 + up * 0.35), a = w * 0.41, b = h * 0.41;
        if (y - tall > H + 20 || y < -20) continue;
        const face = (pts, fill) => { c.beginPath(); pts.forEach(([u, v], n) => (n ? c.lineTo(u, v) : c.moveTo(u, v))); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
        if (park) { face([[x, y - b - 3], [x + a, y - 3], [x, y + b - 3], [x - a, y - 3]], s.dark ? '#16231a' : '#cfdcae'); c.fillStyle = s.dark ? '#2c4a33' : '#8fae66'; for (const [u, v] of [[-0.4, 0], [0.1, -0.3], [0.35, 0.15]]) { c.beginPath(); c.arc(x + u * a, y + v * b - 7, 6 * k, 0, TAU); c.fill(); } continue; }
        face([[x - a, y], [x, y + b], [x, y + b - tall], [x - a, y - tall]], top[1]); face([[x + a, y], [x, y + b], [x, y + b - tall], [x + a, y - tall]], top[2]); face([[x, y - b - tall], [x + a, y - tall], [x, y + b - tall], [x - a, y - tall]], top[0]);
        if (up > 0.02) { c.fillStyle = s.acc(up * 0.3); c.beginPath(); c.moveTo(x, y - b - tall); c.lineTo(x + a, y - tall); c.lineTo(x, y + b - tall); c.lineTo(x - a, y - tall); c.fill(); }
        for (let f = 9 * k; f < tall - 6 * k; f += 11 * k) for (let n = 0; n < 3; n++) for (const sd of [-1, 1]) { const q2 = hash(key * 0.13 + n * 3 + sd, Math.round(f / k)); const on = q2 < dusk * 0.55 || q2 < up * 1.1; if (!on) continue; const u = (n + 0.65) / 3.3; (up > 0.12 ? warm : dim).push(x + sd * a * u - 1.6, y + b * (1 - u) - f - 3.4, 3.2 * k, 4.4 * k); }
      }
      const paint = (l, tone) => { c.fillStyle = tone; c.beginPath(); for (let n = 0; n < l.length; n += 4) c.rect(l[n], l[n + 1], l[n + 2], l[n + 3]); c.fill(); };
      paint(dim, s.dark ? 'rgba(255,214,120,.5)' : 'rgba(196,112,30,.55)'); paint(warm, s.dark ? 'rgba(255,228,150,1)' : 'rgba(214,92,20,1)');
      if (s.on < 0.04 && !s.still) return;
      const z = s.small ? 0.66 : 1, al = s.still ? 1 : s.on; c.globalAlpha = al;
      const beam = c.createLinearGradient(0, d.y, 0, spot[1]); beam.addColorStop(0, s.dark ? 'rgba(255,236,170,.42)' : 'rgba(255,200,90,.5)'); beam.addColorStop(1, s.dark ? 'rgba(255,236,170,.03)' : 'rgba(255,200,90,.08)');
      c.fillStyle = beam; c.beginPath(); c.moveTo(d.x - 5, d.y + 6); c.lineTo(d.x + 5, d.y + 6); c.lineTo(spot[0] + reach * 0.5, spot[1]); c.ellipse(spot[0], spot[1], reach * 0.5, reach * 0.24, 0, 0, Math.PI); c.closePath(); c.fill();
      c.save(); c.translate(d.x, d.y + Math.sin(t * 3) * 2); c.rotate(d.lean); c.scale(z, z); c.strokeStyle = s.dark ? '#e9e5dd' : '#2a221a'; c.fillStyle = c.strokeStyle; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-34, -8); c.lineTo(-10, 0); c.lineTo(10, 0); c.lineTo(34, -8); c.stroke(); c.beginPath(); c.roundRect(-13, -7, 26, 13, 6); c.fill();
      c.lineWidth = 2; for (const x of [-34, 34]) { const v = 17 * Math.abs(Math.cos(t * 40)) + 4; c.globalAlpha = al * 0.8; c.beginPath(); c.moveTo(x - v, -13); c.lineTo(x + v, -13); c.stroke(); c.globalAlpha = al; c.fillRect(x - 1.5, -13, 3, 6); } c.fillStyle = s.acc(1); c.beginPath(); c.arc(0, 5, 3.6, 0, TAU); c.fill(); c.restore(); c.globalAlpha = 1;
    },
  };
}
