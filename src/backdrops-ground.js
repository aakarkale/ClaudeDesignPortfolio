// Backdrops on the ground: metro map, poppies, zen garden, festoon lights, flyover.
import { TAU, clamp, mix, smooth, mod, hash, ease, noise, inside, sheet } from './backdrop-kit.js';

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

// ── Poppies ───────────────────────────────────────────────────────────
// California poppies. They grow where you move, open in daylight and close
// at night until the cursor warms them, and a bee keeps you company.
export function poppies(s) {
  let rows = []; const sown = [], petals = []; let walked = 0; const bee = { x: -60, y: 200, a: 0 };
  const plant = (x, y, n, tall) => ({ x, y, h: tall * (0.6 + hash(n, 1) * 0.75), n, g: 0, b: 0, open: 0, lean: (hash(n, 2) - 0.5) * 0.5, tone: hash(n, 5), size: 0.75 + hash(n, 6) * 0.5, wait: hash(n, 7) * 0.5 });
  const bloom = (c, x, y, a, z, o, tone) => {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z);
    const back = tone > 0.82 ? '#ffc93c' : '#e8701a', front = tone > 0.82 ? '#ffdc6b' : '#ff9a2e', w = mix(4.5, 15, o), h = mix(19, 15, o);
    c.fillStyle = back; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(d * w * 1.5, -2, d * w * 1.25, -h, d * w * 0.3, -h * 1.06); c.bezierCurveTo(-d * 2, -h * 0.8, 0, -4, 0, 2); c.fill(); }
    if (o > 0.25) { c.fillStyle = '#7a3206'; c.beginPath(); c.ellipse(0, -h * 0.48, w * 0.3, 2.6, 0, 0, TAU); c.fill(); }
    c.fillStyle = front; c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-w * 1.25, 1, -w * 1.15, -h * 0.66, -w * 0.8, -h * 0.74); c.quadraticCurveTo(0, -h * mix(0.95, 0.3, o), w * 0.8, -h * 0.74); c.bezierCurveTo(w * 1.15, -h * 0.66, w * 1.25, 1, 0, 3); c.fill();
    c.restore();
  };
  return {
    quiet: 0.9,
    steps: 60,
    layout() {
      const { W, H } = s, tops = s.marks.map((m) => m.y + s.sy), old = new Map(rows.flat().map((p) => [p.n, p.g]));
      rows = [H + 4, ...tops.slice(1).map((y) => y + (s.small ? 30 : 46))].map((y, k) => { const n = Math.round(W / (s.small ? 21 : 25)); return Array.from({ length: n }, (_, i) => { const id = k * 1000 + i, p = plant(((i + hash(id, 3)) / n) * W, y + hash(id, 4) * 14, id, k ? (s.small ? 58 : 88) : (s.small ? 74 : 128)); p.g = old.get(id) || 0; return p; }); });
    },
    frame(c) {
      const { W, H, sy, t, dt } = s, gust = clamp(s.vel / 2400, -0.9, 0.9);
      walked += s.speed * dt; // sow as you go, on open ground only
      if (!s.still && s.on > 0.5 && walked > (s.small ? 190 : 120)) { walked = 0; const x = s.x + (Math.random() - 0.5) * 40, y = s.y + 26; if (!s.text.some((b) => inside(b, x, y, 12)) && !s.ledges.some((b) => inside(b, x, y - 20, 8))) { sown.push(plant(x, y + sy, 9000 + Math.floor(Math.random() * 9999), 52)); if (sown.length > 46) sown.shift(); } }
      const light = s.dark ? 0.42 : 1, stem = s.dark ? 'rgba(122,168,112,' : 'rgba(74,118,62,';
      const grow = (p) => {
        const y = p.y - sy; if (y < -20 || y - p.h > H + 30) return;
        if (p.g < 1) { p.wait -= dt; if (p.wait < 0) p.g = Math.min(1, p.g + dt * 1.25); }
        const g = smooth(p.g), h = p.h * g, e = s.on * Math.exp(-((p.x - s.x) ** 2 + (y - h * 0.8 - s.y) ** 2) / 13000);
        p.b = ease(p.b, clamp(p.lean * 0.5 + Math.sin(t * 1.25 + p.x * 0.011 + p.n) * 0.1 + e * clamp((p.x - s.x) / 70 + s.vx / 900, -1, 1) * 0.75 - gust * 0.35 * Math.sin(p.n + 1), -1.1, 1.1), 7, dt);
        p.open = ease(p.open, clamp(light + e * 1.2) * smooth((p.g - 0.45) * 2.2), 4, dt);
        const tx = p.x + Math.sin(p.b) * h, ty = y - Math.cos(p.b) * h, mx = p.x + Math.sin(p.b * 0.25) * h * 0.55, my = y - h * 0.55;
        c.strokeStyle = `${stem}.85)`; c.lineWidth = 1.7 * p.size; c.beginPath(); c.moveTo(p.x, y); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
        c.fillStyle = `${stem}.55)`; for (const [d, v] of [[-1, 0.18], [1, 0.3]]) { const ly = y - h * v, L = 20 * g * p.size; c.beginPath(); c.moveTo(p.x, ly); c.quadraticCurveTo(p.x + d * L * 0.4, ly - L * 0.9, p.x + d * L, ly - L * 0.85); c.quadraticCurveTo(p.x + d * L * 0.6, ly - L * 0.2, p.x, ly); c.fill(); }
        if (p.g > 0.4) bloom(c, tx, ty, p.b * 1.15, p.size * smooth((p.g - 0.4) * 1.7) * (s.small ? 0.82 : 1), p.open, p.tone);
        if (!s.still && Math.abs(s.vel) > 700 && p.open > 0.3 && Math.random() < dt * 0.5 && petals.length < 70) petals.push({ x: tx, y: ty + sy, vx: (Math.random() - 0.5) * 60, a: Math.random() * TAU, t: 0, tone: p.tone });
      };
      for (const row of rows) for (const p of row) grow(p);
      for (const p of sown) grow(p);
      for (let n = petals.length - 1; n >= 0; n--) { const p = petals[n]; p.t += dt; p.x += (p.vx + Math.sin(p.t * 3 + n) * 50) * dt; p.y += (70 + Math.cos(p.t * 2.2) * 30) * dt + s.dy * 0.45; p.a += dt * 2; if (p.t > 6 || p.y - sy > H + 30 || p.y < sy - 200) { petals.splice(n, 1); continue; } c.save(); c.translate(p.x, p.y - sy); c.rotate(p.a); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(p.t * 3))); c.fillStyle = `rgba(255,150,46,${clamp(6 - p.t)})`; c.beginPath(); c.ellipse(0, 0, 7, 5, 0, 0, TAU); c.fill(); c.restore(); }
      if (s.still) return;
      const bx = (s.x > -900 ? s.x : W * 0.5) + Math.sin(t * 2.1) * 62, by = (s.x > -900 ? s.y : H * 0.7) + Math.sin(t * 4.2) * 26 - 30, ox = bee.x;
      bee.x = ease(bee.x, bx, 2.6, dt); bee.y = ease(bee.y, by, 2.6, dt) - s.dy * 0.3; bee.a = ease(bee.a, bee.x < ox ? -1 : 1, 8, dt);
      c.save(); c.translate(bee.x, bee.y); c.scale(bee.a * (s.small ? 0.9 : 1.15), s.small ? 0.9 : 1.15); c.rotate(-0.15);
      c.fillStyle = s.dark ? 'rgba(255,255,255,.5)' : 'rgba(120,150,190,.5)'; const f = Math.sin(t * 62) * 0.5; c.beginPath(); c.ellipse(-2, -7, 4, 7.5, -0.5 + f, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3, -7, 4, 7.5, 0.4 - f, 0, TAU); c.fill();
      c.fillStyle = '#ffc62e'; c.beginPath(); c.ellipse(0, 0, 9, 6, 0, 0, TAU); c.fill(); c.strokeStyle = '#2a1a08'; c.lineWidth = 2.2; for (const v of [-4, 0]) { c.beginPath(); c.moveTo(v, -5); c.lineTo(v, 5); c.stroke(); } c.fillStyle = '#2a1a08'; c.beginPath(); c.arc(7.5, -0.5, 3.6, 0, TAU); c.fill(); c.restore();
    },
  };
}

// ── Zen garden ────────────────────────────────────────────────────────
// Raked sand that flows round stones and around your photo. The cursor is
// the rake; what it draws stays a while, then the wind smooths it over.
export function zen(s) {
  let stones = []; const marks = []; let cur = null; const head = { x: 0, y: 0, a: 0 }; let field = null;
  const rake = (gap, shade, shine, look) => {
    const { W, H, sy, dpr } = s, spare = Math.round(H * 0.35), h = H + spare * 2, top = Math.round(sy - spare + Math.sign(s.vel) * spare * 0.8), art = sheet(W * dpr, h * dpr), g = art.getContext('2d');
    const near = stones.filter((p) => p.y > top - 140 && p.y < top + h + 140), box = s.photo && { x: s.photo.x + s.photo.w / 2, y: s.photo.y + sy + s.photo.h / 2, w: s.photo.w / 2, h: s.photo.h / 2 };
    const lift = (x, y) => { // lines bend round the stones and the photo
      let d = Math.sin(x * 0.0052 + y * 0.004) * 7 + Math.sin(x * 0.0021 - y * 0.0061) * 9;
      for (const p of near) { const dy = (y - p.y) / (p.r * 1.5); if (dy > 5 || dy < -5) continue; const dx = (x - p.x) / (p.r * 2.1); d += Math.sign(dy || 1) * p.r * 0.95 * Math.exp(-dx * dx - Math.abs(dy) * 1.1); }
      if (box) { const ex = Math.max(0, Math.abs(x - box.x) - box.w) / 70, v = y - box.y, dy = Math.abs(v) / (box.h + 40); d += Math.sign(v || 1) * 34 * Math.exp(-ex * ex - dy * dy * 1.4); }
      return y + d - top;
    };
    const lines = []; for (let r = Math.floor((top - 70) / gap); r * gap < top + h + 70; r++) { const row = []; for (let x = -10; x <= W + 20; x += 20) row.push(lift(x, r * gap)); lines.push(row); }
    g.scale(dpr, dpr); g.lineJoin = 'round'; g.lineWidth = s.small ? 1.5 : 2;
    for (const [tone, off] of [[shine, 2], [shade, 0]]) { g.strokeStyle = tone; g.beginPath(); for (const row of lines) row.forEach((v, k) => (k ? g.lineTo(k * 20 - 10, v + off) : g.moveTo(-10, v + off))); g.stroke(); }
    return { art, top, h, look };
  };
  const pebble = (c, p, y) => {
    c.save(); c.translate(p.x, y); c.rotate(p.a);
    c.fillStyle = s.dark ? 'rgba(0,0,0,.55)' : 'rgba(90,66,40,.3)'; c.beginPath(); c.ellipse(4, 8, p.r * 1.05, p.r * 0.74, 0, 0, TAU); c.fill();
    const g = c.createRadialGradient(-p.r * 0.35, -p.r * 0.35, p.r * 0.1, 0, 0, p.r * 1.1); const t = s.dark ? ['#6f6c69', '#3a3836', '#1f1e1d'] : ['#8d8780', '#5e5852', '#3d3833']; g.addColorStop(0, t[0]); g.addColorStop(0.55, t[1]); g.addColorStop(1, t[2]);
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.72, 0, 0, TAU); c.fill();
    c.fillStyle = s.dark ? 'rgba(122,150,92,.5)' : 'rgba(92,124,60,.55)'; c.beginPath(); c.ellipse(p.r * 0.3, p.r * 0.2, p.r * 0.46, p.r * 0.24, 0.4, 0, TAU); c.fill(); c.restore();
  };
  return {
    quiet: 0.85,
    steps: 1,
    layout() {
      field = null;
      const { W, H } = s, z = s.small ? 0.58 : 1, tops = s.marks.map((m) => m.mid + s.sy);
      stones = [[W * (s.small ? 0.88 : W < 1000 ? 0.84 : 0.5), H * (s.small ? 0.635 : 0.8), 40], [W * (s.small ? 0.7 : W < 1000 ? 0.91 : 0.545), H * (s.small ? 0.985 : 0.865), 24], [W * (s.small ? 0.1 : 0.955), H * (s.small ? 0.6 : 0.3), 27], ...tops.slice(1).flatMap((y, k) => [[W * (k % 2 ? 0.24 : 0.78), y, 42 - k * 2], [W * (k % 2 ? 0.24 : 0.78) + 66 * z, y + 24 * z, 21]])].map(([x, y, r], n) => ({ x, y, r: r * z, a: (hash(n, 3) - 0.5) * 0.7, n }));
    },
    frame(c) {
      const { W, H, sy, t, dt } = s, gap = s.small ? 10 : 12.5, shade = s.dark ? 'rgba(255,255,255,.17)' : 'rgba(122,88,48,.34)', shine = s.dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.95)';
      const round = stones.filter((p) => p.y - sy > -140 && p.y - sy < H + 140).map((p) => ({ ...p, y: p.y - sy }));
      // The raked field is drawn once, taller than the screen, and slides with the page.
      const look = `${W} ${H} ${s.dark} ${s.photo ? [s.photo.x, s.photo.y + sy, s.photo.w, s.photo.h].map((v) => Math.round(v / 6)) : ''}`;
      if (!field || look !== field.look || sy < field.top || sy + H > field.top + field.h) field = rake(gap, shade, shine, look);
      c.drawImage(field.art, 0, field.top - sy, W, field.h);
      c.lineWidth = s.small ? 1.5 : 2;
      const groove = (draw) => { c.strokeStyle = shine; c.save(); c.translate(0, 2); draw(); c.restore(); c.strokeStyle = shade; draw(); };
      for (const p of round) { // rings round each stone, drawn in as it arrives
        const in01 = s.still || p.n < 3 ? 1 : smooth((H * 0.95 - p.y) / (H * 0.4)), E = p.r * 0.78;
        c.globalCompositeOperation = 'destination-out'; c.globalAlpha = in01; c.fillStyle = '#000'; c.beginPath(); c.ellipse(p.x, p.y, p.r + gap * 3.7, E + gap * 3.5, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
        groove(() => { for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(p.x, p.y, p.r + gap * k * 1.02, E + gap * k, 0, -2, -2 + TAU * clamp(in01 * 1.5 - k * 0.13)); c.stroke(); } });
      }
      // The rake: seven tines, kept as a trail in page coordinates.
      if (s.on > 0.4 && s.speed > 30 && !s.still) {
        const q = cur && cur.pts[cur.pts.length - 1];
        if (!cur || t - cur.end > 0.25 || cur.pts.length > 90) { cur = { pts: q && t - cur.end <= 0.25 ? [q] : [], end: t }; marks.push(cur); if (marks.length > 14) marks.shift(); }
        const last = cur.pts[cur.pts.length - 1]; if (!last || Math.hypot(last[0] - s.x, last[1] - s.y - sy) > 9) cur.pts.push([s.x, s.y + sy]); cur.end = t;
      }
      const tine = s.small ? 7 : 9.5;
      for (let n = marks.length - 1; n >= 0; n--) {
        const m = marks[n], left = clamp((13 - (t - m.end)) / 4); if (left <= 0) { marks.splice(n, 1); continue; }
        const P = m.pts.map(([x, y]) => [x, y - sy]); if (P.length < 3 || P.every(([, y]) => y < -80 || y > H + 80)) continue;
        const N = P.map((_, k) => { const a = P[Math.max(0, k - 2)], b = P[Math.min(P.length - 1, k + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
        const path = (o) => { c.beginPath(); P.forEach(([x, y], k) => { const u = x + N[k][0] * o, v = y + N[k][1] * o; if (k) c.lineTo(u, v); else c.moveTo(u, v); }); };
        c.globalCompositeOperation = 'destination-out'; c.globalAlpha = left; c.strokeStyle = '#000'; c.lineCap = 'butt'; c.lineWidth = tine * 7; path(0); c.stroke(); c.globalCompositeOperation = 'source-over'; c.lineWidth = s.small ? 1.6 : 2.1;
        groove(() => { for (let k = -3; k <= 3; k++) { path(k * tine); c.stroke(); } }); c.globalAlpha = 1; c.lineCap = 'round';
      }
      for (const p of round) pebble(c, p, p.y);
      if (s.on > 0.05 && !s.still && s.x > -900) { // the rake head turns with the stroke
        if (s.speed > 60) { const to = Math.atan2(s.vy, s.vx), d = mod(to - head.a + Math.PI, TAU) - Math.PI; head.a += d * clamp(dt * 9); }
        c.save(); c.translate(s.x, s.y); c.rotate(head.a); c.globalAlpha = s.on; c.strokeStyle = s.dark ? '#b98f5c' : '#8a5f34'; c.lineWidth = 3; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(0, k * tine); c.lineTo(8, k * tine); c.stroke(); } c.lineWidth = 6; c.beginPath(); c.moveTo(8, -3.3 * tine); c.lineTo(8, 3.3 * tine); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(8, 0); c.lineTo(s.small ? 54 : 96, 0); c.stroke(); c.restore();
      }
      return marks.length > 0 || s.on > 0.01;
    },
  };
}

// ── Festoon lights ────────────────────────────────────────────────────
// Strings of bulbs hung across the page. Brush past to light and swing
// them; each section strings up its own. Click to switch the lot on.
export function lights(s) {
  let strings = [], glow = null; let all = 0, flick = -9;
  const N = 27;
  const hang = (y0, y1, sag, n) => { const pts = []; for (let k = 0; k < N; k++) { const u = k / (N - 1), x = mix(-30, s.W + 30, u), y = mix(y0, y1, u) + sag * 4 * u * (1 - u); pts.push({ x, y, ox: x, oy: y, lit: 0 }); } let L = 0; for (let k = 1; k < N; k++) L += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); return { pts, rest: L / (N - 1), n, came: -1 }; };
  return {
    quiet: 0.85,
    steps: 30,
    press() { all = all ? 0 : 1; flick = s.t; },
    layout() {
      const { H } = s, tops = s.marks.map((m) => m.mid + s.sy), z = s.small ? 0.5 : 1;
      strings = [hang(s.small ? 62 : 70, s.small ? 104 : 250, 90 * z, 0), hang(H * (s.small ? 0.53 : 0.44), H * (s.small ? 0.5 : 0.3), 150 * z, 1), hang(H * (s.small ? 0.84 : 0.66), H * 0.86, 120 * z, 2), ...tops.slice(1).flatMap((y, k) => [hang(y - 66 * z, y - 10 * z, 74 * z, k + 3), hang(y + 30 * z, y - 70 * z, 92 * z, k + 9)])];
      glow = document.createElement('canvas'); glow.width = glow.height = 128;
    },
    frame(c) {
      const { W, H, sy, t, dt } = s, h = Math.min(dt, 1 / 50);
      for (const g of strings) {
        const P = g.pts, y = P[0].y - sy; if (Math.min(y, P[N - 1].y - sy) > H + 60 || Math.max(y, P[N - 1].y - sy) + 190 < 0) { g.came = -1; continue; }
        if (g.came < 0) g.came = t + (g.n > 2 ? 0.15 : 0.4 + g.n * 0.35);
        for (let k = 1; k < N - 1; k++) {
          const p = P[k], vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985; p.ox = p.x; p.oy = p.y;
          let ax = Math.sin(t * 0.9 + k * 0.5 + g.n) * 16, ay = 900 - clamp(s.vel * 0.55, -850, 850) * (0.7 + 0.3 * Math.sin(k + g.n));
          const dx = p.x - s.x, dy = p.y - sy - s.y, d = Math.hypot(dx, dy) || 1; if (s.on > 0.3 && d < 74) { const f = (1 - d / 74) * s.on; ax += s.vx * 7 * f + (dx / d) * 900 * f; ay += s.vy * 7 * f + (dy / d) * 900 * f; }
          p.x += vx + ax * h * h; p.y += vy + ay * h * h;
        }
        for (let q = 0; q < 14; q++) for (let k = 1; k < N; k++) { const a = P[k - 1], b = P[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - g.rest) / d, wa = k === 1 ? 0 : k === N - 1 ? 1 : 0.5; a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * (k === N - 1 ? 0 : 1 - wa); b.y -= dy * f * (k === N - 1 ? 0 : 1 - wa); }
        c.strokeStyle = s.ink(s.dark ? 0.42 : 0.5); c.lineWidth = s.small ? 1.3 : 1.8; c.beginPath(); c.moveTo(P[0].x, P[0].y - sy); for (let k = 1; k < N - 1; k++) c.quadraticCurveTo(P[k].x, P[k].y - sy, (P[k].x + P[k + 1].x) / 2, (P[k].y + P[k + 1].y) / 2 - sy); c.lineTo(P[N - 1].x, P[N - 1].y - sy); c.stroke();
        for (let k = 1; k < N - 1; k += s.small ? 2 : 1) {
          const p = P[k], x = p.x, y = p.y - sy; if (x < -20 || x > W + 20) continue;
          const d = Math.hypot(x - s.x, y + 10 - s.y), near = s.on * clamp(1.25 - d / (s.small ? 110 : 170)), since = t - g.came - k * 0.055, chase = since > 0 ? Math.exp(-since * 0.75) : 0;
          const on = all && t - flick > (k + g.n * 3) * 0.02 ? 1 : 0, to = clamp(Math.max(near, chase, on, 0.13));
          p.lit = ease(p.lit, to, to > p.lit ? 16 : 1.1, dt); if (s.still) p.lit = 0.85;
          const a = Math.atan2(P[k + 1].y - P[k - 1].y, P[k + 1].x - P[k - 1].x) * 0.5 - clamp((p.x - p.ox) * 0.16, -0.7, 0.7), z = s.small ? 0.72 : 1, tone = s.dark ? [k + g.n] : [k + g.n];
          c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z);
          if (p.lit > 0.05) { const r = 52, q = c.createRadialGradient(0, 15, 2, 0, 15, r); q.addColorStop(0, s.col(tone[0], (s.dark ? 0.5 : 0.34) * p.lit)); q.addColorStop(0.35, s.col(tone[0], (s.dark ? 0.16 : 0.12) * p.lit)); q.addColorStop(1, s.col(tone[0], 0)); c.fillStyle = q; c.fillRect(-r, 15 - r, r * 2, r * 2); }
          c.fillStyle = s.dark ? '#4a4744' : '#3a322a'; c.fillRect(-3.4, 0, 6.8, 7);
          c.beginPath(); c.moveTo(-3.6, 7); c.bezierCurveTo(-10, 12, -8.5, 24, 0, 25); c.bezierCurveTo(8.5, 24, 10, 12, 3.6, 7); c.closePath(); c.fillStyle = s.bg(1, 0.14); c.fill(); c.fillStyle = s.col(tone[0], 0.22 + 0.78 * p.lit); c.fill();
          if (p.lit > 0.3) { c.fillStyle = `rgba(255,252,238,${(p.lit - 0.3) * 1.1})`; c.beginPath(); c.ellipse(0, 15, 3.4, 5.4, 0, 0, TAU); c.fill(); }
          c.restore();
        }
      }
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
