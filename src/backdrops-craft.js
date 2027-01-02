// Page-long backgrounds that are made by hand as you scroll: a Paithani loom,
// rangoli, and an orrery with the projects for planets. See backdrop-kit.js.
import { TAU, clamp, mix, smooth, mod, hash, ease, sheet, inside, stage } from './backdrop-kit.js';
import { AK_DATA } from './data.js';

// ─── 20 · Paithani loom ─────────────────────────────────────────────
// The page is cloth on a loom. What you have read is woven, with a zari border
// and a row of peacocks at every section; the rest is bare warp you can strum.
const PEACOCK = ['..............y.y...', '...............b....', '..............bbb...', '..............bwbyy.', '..............bbb...', '..gg.gg.......bb....', '.gygggygg....bb.....', 'ggpgggpggg..bbb.....', '.ggggggggggbbbbb....', '..ggygggygbbbbbb....', '...gggpgggbbbbb.....', '.....ggggggbbb......', '...........y.y......', '..........yy.yy.....'];
const LOTUS = ['......p......', '.....ppp.....', '..p..ppp..p..', '..pp.pwp.pp..', 'p.pppwwwppp.p', 'pp.pwwywwp.pp', '.ppppwywpppp.', '..ppppppppp..', '....ggggg....', '......g......'];
const PAISLEY = ['...yy..', '..yppy.', '.yppppy', '.ypgppy', '.yppppy', '..yppy.', '...yy..', '..y....'];

export function loom(s) {
  const THREAD = { y: '#dba83a', p: '#e2578c', g: '#2f9d68', b: '#2f86d6', w: '#fbf3e2', m: '#6b1440' };
  let u = 6, bw = 12, edge = null, band = null, weave = null, bands = [], fell = 0, was = 0, strings = [], fly = 0; const buds = new Map();
  const cells = (cw, ch, get) => { const q = s.dpr || 1, c = sheet(cw * u * q, ch * u * q), g = c.getContext('2d'); g.scale(q, q); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const k = get(x, y); if (!k) continue; g.fillStyle = THREAD[k]; g.fillRect(x * u, y * u, u - 0.6, u - 0.6); g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.14)'; g.fillRect(x * u, y * u + ((x + y) % 2 ? 0 : u * 0.55), u - 0.6, u * 0.4); } return c; };
  const pick = (art, x, y) => { const r = art[y]; const k = r && r[x]; return k && k !== '.' ? k : null; };
  const motif = (c, art, x, y, z, a) => { c.globalAlpha = a; art.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { c.fillStyle = THREAD[r[i]]; c.fillRect(x + (i - r.length / 2) * z, y + (j - art.length / 2) * z, z - 0.4, z - 0.4); } }); c.globalAlpha = 1; };
  return {
    quiet: 0.82, veil: 0.95, steps: 2,
    press(x, y) { for (const r of strings) { const d = Math.abs(r.x - x); if (y + s.sy > fell && d < 220) { r.amp = 15 * (1 - d / 220); r.at = s.t + d * 0.0012; } } fly = 1; },
    layout() {
      const { W } = s; u = s.small ? 4 : 6; bw = s.small ? 4 : 12; const big = s.small ? 14 : 20;
      edge = cells(bw, 24, (x, y) => { if (s.small) return x === 0 ? 'y' : x === 3 ? (y % 4 < 2 ? 'y' : null) : y % 6 < 3 ? 'p' : 'm'; if (x === 0 || x === 10) return 'y'; if (x === 1 || x === 9) return 'm'; if (x === 11) return y % 4 < 2 ? 'y' : null; const d = Math.abs((y % 8) - 3.5) + Math.abs(x - 5); return d < 1.3 ? 'p' : d < 2.6 ? 'y' : d < 3.7 ? 'm' : 'g'; });
      const cw = Math.ceil(W / u), gap = 46, off = Math.round((cw % gap) / 2); band = cells(cw, big, (x, y) => {
        if (y === 0 || y === big - 1) return (x % 4) < 2 ? 'y' : null; if (y === 1 || y === big - 2) return 'y'; const top = s.small ? 0 : 3, v = y - top, q = mod(x - off, gap), flip = Math.floor((x - off) / gap) % 2;
        if (s.small) return pick(LOTUS, mod(x, 20) - 3, y - 2) || (mod(x, 20) > 17 && y % 3 === 0 ? 'y' : null); return pick(PEACOCK, flip ? 25 - q : q - 5, v) || pick(LOTUS, q - 30, v - 2) || (y > 2 && y < big - 3 && (x + y) % 2 === 0 && hash(x, y) > 0.95 ? 'y' : null) || 'm';
      });
      const g = (weave = sheet(24, 24)).getContext('2d'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = s.ink((x + y) % 2 ? 0.07 : 0.035); g.fillRect(x * 6 + 0.5, y * 6 + 1, 5, (x + y) % 2 ? 1.2 : 3.4); }
      bands = s.marks.slice(1).map((m, k) => m.mid + s.sy - (big * u) / 2 - (k === 4 ? (s.small ? 7 : 16) : 0)); const step = s.small ? 11 : 13; strings = Array.from({ length: Math.ceil(W / step) + 1 }, (_, k) => ({ x: k * step + 2, k, amp: 0, at: 0 }));
    },
    frame(c) {
      const { W, H, sy, t, dt } = s; if (!edge) return false; const goal = sy + H * (s.tight ? 0.962 : 0.77); fell = s.still || !fell ? goal : ease(fell, goal, 5, dt); const F = fell - sy, side = bw * u, big = s.small ? 14 : 20;
      // Cloth already woven.
      c.save(); c.beginPath(); c.rect(0, 0, W, Math.max(0, F)); c.clip(); c.fillStyle = s.acc(s.dark ? 0.035 : 0.045); c.fillRect(0, 0, W, F); const tile = c.createPattern(weave, 'repeat'); c.save(); c.translate(0, -mod(sy, 24)); c.fillStyle = tile; c.fillRect(0, 0, W, F + 24); c.restore();
      const gx = s.small ? 92 : 150, gy = s.small ? 104 : 132; for (let r = Math.floor(sy / gy) - 1; r <= (sy + F) / gy; r++) for (let q = 0; q <= W / gx; q++) { // small motifs, embroidered brighter where the cursor is
        const x = (q + (mod(r, 2) ? 0.75 : 0.25)) * gx, y = (r + 0.5) * gy - sy, key = r * 64 + q; if (x < side + 12 || x > W - side - 12) continue; const to = s.on * clamp(1.25 - Math.hypot(x - s.x, y - s.y) / 210); let v = buds.get(key) || 0; v = ease(v, to, to > v ? 9 : 1.6, dt); if (v > 0.01) buds.set(key, v); else buds.delete(key); motif(c, mod(r + q, 3) ? PAISLEY : LOTUS, x, y, (s.small ? 1.5 : 2.3) * (1 + v * 0.8), 0.2 + v * 0.8);
      }
      const tall = 24 * u; for (let y = -mod(sy, tall); y < F; y += tall) { c.drawImage(edge, 0, y, side, tall); c.save(); c.translate(W, y); c.scale(-1, 1); c.drawImage(edge, 0, 0, side, tall); c.restore(); }
      for (const b of bands) { const y = b - sy; if (y > -big * u && y < F) c.drawImage(band, 0, y, Math.ceil(W / u) * u, big * u); } c.restore();
      // Bare warp below: threads part round the cursor and ring when it crosses them.
      const inWarp = s.on > 0.3 && s.y > F; for (const r of strings) {
        const d = r.x - s.x; if (inWarp && Math.abs(s.vx) > 60 && Math.sign(r.x - was) !== Math.sign(d) && was > -900) { r.amp = clamp(Math.abs(s.vx) / 90, 3, 11); r.at = t; } const age = t - r.at, amp = age >= 0 && age < 2.4 ? r.amp * Math.exp(-age * 2.3) * Math.sin(age * (26 + (r.k % 7) * 3)) : 0, open = inWarp ? s.on * 20 * Math.exp(-((d / 46) ** 2)) * (Math.sign(d) || 1) : 0, near = s.on * Math.exp(-((d / 90) ** 2)) * (inWarp ? 1 : 0);
        c.strokeStyle = r.k % 6 === 0 ? `rgba(219,168,58,${0.5 + near * 0.5})` : near > 0.06 || Math.abs(amp) > 0.4 ? s.col(r.k, 0.35 + Math.max(near, Math.min(1, Math.abs(amp) / 4)) * 0.6) : s.ink(0.17); c.lineWidth = r.k % 6 === 0 ? 1.6 : 1.1; c.beginPath(); c.moveTo(r.x, F); const y = inWarp ? s.y : (F + H) / 2; if (F < H) { c.quadraticCurveTo(r.x + (open + amp) * 0.9, mix(F, y, 0.5), r.x + open + amp, y); c.quadraticCurveTo(r.x + (open + amp) * 0.9, mix(y, H + 40, 0.5), r.x, H + 40); } c.stroke();
      } was = s.on > 0.3 ? s.x : -999;
      if (F > H + 30) return true; // the reed, the last loose rows and the shuttle
      const beat = mod(t * (0.34 + Math.min(0.9, Math.abs(s.vel) / 900) * 0.4) + (fly = ease(fly, 0, 1.2, dt)), 2), run = beat < 1 ? smooth(beat) : 1 - smooth(beat - 1), dir = beat < 1 ? 1 : -1, sx = mix(-50, W + 50, run), z = s.small ? 0.62 : 1;
      c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.strokeStyle = [THREAD.p, THREAD.y, THREAD.g, THREAD.b][k]; c.globalAlpha = 0.8 - k * 0.16; c.beginPath(); for (let x = 0; x <= W; x += 12) c.lineTo(x, F + k * 4 * z + Math.sin(x * 0.5 + k) * 1.1); c.stroke(); } c.globalAlpha = 1;
      const ry = F + (26 + Math.max(0, Math.sin(beat * Math.PI)) * 16) * z; c.fillStyle = s.dark ? '#8a5c34' : '#b07a45'; c.strokeStyle = s.dark ? '#c08a55' : '#7d5228'; c.lineWidth = 1; c.beginPath(); c.roundRect(-8, ry, W + 16, 9 * z, 4); c.fill(); c.stroke(); c.globalAlpha = 0.5; c.beginPath(); for (let x = 3; x < W; x += s.small ? 11 : 13) { c.moveTo(x + 5, ry); c.lineTo(x + 5, ry - 15 * z); } c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = THREAD.y; c.lineWidth = 2; c.beginPath(); c.moveTo(dir > 0 ? 0 : W, F + 6 * z); c.quadraticCurveTo((sx + (dir > 0 ? 0 : W)) / 2, F + 15 * z, sx - dir * 26 * z, F + 14 * z); c.stroke();
      c.save(); c.translate(sx, F + 14 * z); c.scale(dir * z, z); c.fillStyle = s.dark ? '#c48b52' : '#a5682f'; c.strokeStyle = s.dark ? '#f0cf9f' : '#5d3917'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-18, -12, 18, -9); c.lineTo(42, 0); c.lineTo(18, 9); c.quadraticCurveTo(-18, 12, -40, 0); c.fill(); c.stroke(); c.fillStyle = THREAD.y; c.beginPath(); c.roundRect(-16, -4.5, 29, 9, 4); c.fill(); c.strokeStyle = 'rgba(90,50,10,.5)'; c.lineWidth = 1; c.beginPath(); for (let x = -12; x < 12; x += 4) { c.moveTo(x, -4); c.lineTo(x + 2, 4); } c.stroke(); c.restore();
      return true;
    },
  };
}

// ─── 21 · Rangoli ───────────────────────────────────────────────────
// Patterns laid down in coloured powder as each section arrives, ringed with
// lamps. The cursor pours powder too, mirrored round the nearest pattern.
export function rangoli(s) {
  let plots = [], lamp = null; const dust = []; let px = -99, py = 0, hue = 0;
  const FOLD = [8, 6, 10, 8, 12, 8, 6];
  const grainsFor = (n, r, seed) => { // every layer lists its grains in the order a hand would pour them
    const out = [], TONE = [0, 1, 2, 3, 4].map((k) => (k * (1 + (seed % 2)) + seed) % 5); let layer = 0;
    const put = (a, d, tone, order, spread = 1) => { for (let q = 0; q < n; q++) { const b = (q / n) * TAU + a - Math.PI / 2, j = (hash(out.length, 3) + hash(out.length, 5) - 1) * 1.9 * spread, k = (hash(out.length, 7) + hash(out.length, 9) - 1) * 1.9 * spread; out.push([Math.cos(b) * d * r + j, Math.sin(b) * d * r + k, tone, layer + order, 1 + hash(out.length, 11) * 1.25]); } };
    const long = (d) => Math.max(8, Math.round((d * r * TAU) / n / 1.5)), W = Math.PI / n;
    const ring = (d, tone) => { const m = long(d); for (let k = 0; k < m; k++) put(-W + (k / m) * W * 2, d, tone, k / m); layer++; };
    const petal = (d0, d1, wide, turn, tone, rim) => { const m = Math.round(((d1 - d0) * r) / 0.9); for (let k = 0; k < m; k++) { const t = k / m, h = Math.sin(Math.PI * t ** 0.8) * wide * W, d = mix(d0, d1, t); for (const q of [-1, 1]) put(turn * W + h * q, d, rim, t, 0.7); const f = Math.ceil((h * d * r) / 1.45); for (let i = 0; i < f; i++) put(turn * W + h * (hash(k, i + seed) * 1.7 - 0.85), d, tone, 0.3 + t * 0.7, 1.4); } layer++; };
    const dots = (d, size, per, tone, shift = 0) => { for (let p = 0; p < per; p++) for (let k = 0; k < size * size * 2.2; k++) { const a = hash(k, p) * TAU, q = Math.sqrt(hash(k, p + 9)) * size; put(((p + shift) / per - 0.5) * W * 2 + (Math.cos(a) * q) / (d * r), d + (Math.sin(a) * q) / r, tone, p / per, 0.4); } layer++; };
    const scallop = (d, h, per, tone) => { const m = long(d) * 1.4; for (let k = 0; k < m; k++) { const t = k / m; put(-W + t * W * 2, d + Math.abs(Math.sin(t * Math.PI * per)) * h, tone, t); } layer++; };
    const z = r / 200;
    dots(0.045, 7 * z + 2, 1, TONE[0]); petal(0.08, 0.34, 0.72, 0, TONE[1], 5); dots(0.37, 3.6 * z + 0.8, 1, TONE[0], 0.5); petal(0.2, 0.58, 0.62, 1, TONE[2], 5); ring(0.61, 5); scallop(0.63, 0.07, 2, TONE[3]); petal(0.66, 0.86, 0.5, 0, TONE[4], 5); petal(0.66, 0.86, 0.5, 1, TONE[0], 5); ring(0.885, TONE[1]); dots(0.935, 3 * z + 0.7, 2, 5, 0.5); scallop(0.97, 0.05, 2, TONE[3]);
    return out.sort((a, b) => a[3] - b[3]);
  };
  return {
    quiet: 0.88, veil: 0.96, steps: 1,
    press(x, y) { hue++; for (let k = 0; k < 110; k++) { const a = Math.random() * TAU, v = 40 + Math.random() * 300; dust.push({ x, y: y + s.sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, tone: (hue + (k % 2)) % 5, t: -Math.random() * 0.2, r: 1.2 + Math.random() * 1.8 }); } },
    layout() {
      const { W, H } = s, tops = s.marks.map((m) => m.mid + s.sy), k = s.small, list = k ? [[W * 1.02, H * 0.215, 62], [-6, H * 0.72, 58]] : [[W * 0.385, H * 1.02, Math.min(W * 0.2, 270)], [W * 1.005, H * 0.1, 170], [-10, H * 0.62, 92]];
      const at = k ? [0.86, 0.85, 0.87, 0.85, 0.86] : [0.865, 0.94, 0.86, 0.865, 0.93]; tops.slice(1).forEach((y, n) => { list.push([W * at[n], y + (k ? [-6, -10, -4, -6, -16][n] : [96, -66, 120, 104, -70][n]), k ? 62 : n === 1 || n === 4 ? 112 : 178]); });
      if (!k) for (let y = H * 1.72, n = 0; y < s.doc - 500; y += 760, n++) if (!tops.some((v) => Math.abs(v - y) < 260)) list.push([n % 2 ? W + 8 : -8, y, 88]);
      plots = list.map(([x, y, r], n) => { const old = plots[n]; if (old && old.r === r && old.dark === s.dark && old.font === s.head) { old.x = x; old.y = y; return old; } return { x, y, r, n, drawn: 0, t: 0, dark: s.dark, font: s.head, grains: null, fold: FOLD[n % 7], art: null }; });
      lamp = sheet(64, 64); const g = lamp.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, s.dark ? 'rgba(255,190,80,.62)' : 'rgba(255,160,40,.4)'); d.addColorStop(0.4, s.dark ? 'rgba(255,150,50,.2)' : 'rgba(255,160,40,.13)'); d.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    },
    frame(c) {
      const { W, H, sy, t, dt } = s, q = s.dpr || 1, tone = (k, a) => (k > 4 ? s.ink(s.dark ? 0.85 * a : 0.62 * a) : s.col(k, a));
      let near = null, far = s.small ? 190 : 430;
      for (const p of plots) {
        const y = p.y - sy; if (y < -p.r - 60 || y > H + p.r + 60) { if (y > H + p.r + 240) { p.drawn = 0; p.t = 0; p.art = null; } continue; }
        p.grains = p.grains || grainsFor(p.fold, p.r, p.n); p.t += dt; const first = p.y < H * 1.1, to = s.still ? 1 : Math.min(first ? clamp(p.t / 3.4) : clamp((H * 1.02 - y) / (H * 0.42)), p.t / 1.1), upto = Math.floor(p.grains.length * to);
        if (!p.art) { p.art = sheet((p.r * 2 + 30) * q, (p.r * 2 + 30) * q); p.drawn = 0; p.g = p.art.getContext('2d'); p.g.setTransform(q, 0, 0, q, (p.r + 15) * q, (p.r + 15) * q); }
        if (upto > p.drawn) { for (let k = p.drawn; k < upto; k++) { const g = p.grains[k]; p.g.fillStyle = tone(g[2], 0.5 + hash(k, 2) * 0.45); p.g.fillRect(g[0], g[1], g[4], g[4]); } p.drawn = upto; }
        const size = p.r * 2 + 30; c.drawImage(p.art, p.x - size / 2, y - size / 2, size, size); const d = Math.hypot(p.x - s.x, y - s.y); if (d < far) { far = d; near = p; }
        const lit = clamp((p.drawn / p.grains.length - 0.7) / 0.3); if (lit > 0.02) for (let k = 0; k < p.fold; k++) { // clay lamps round the rim
          const a = ((k + 0.5) / p.fold) * TAU - Math.PI / 2, x = p.x + Math.cos(a) * p.r * 1.11, v = y + Math.sin(a) * p.r * 1.11, z = s.small ? 0.5 : 0.95, dx = x - s.x, dy = v - s.y, e = s.on * clamp(1 - Math.hypot(dx, dy) / 130), lean = Math.sign(dx) * e * 7 + Math.sin(t * 7 + k * 2) * 1, high = (11 + Math.sin(t * 11 + k * 3.1) * 1.6 + e * 6) * z * lit; if (x < -20 || x > W + 20) continue;
          const g = (64 + e * 40) * z; c.globalAlpha = lit * (0.85 + 0.15 * Math.sin(t * 9 + k)); c.drawImage(lamp, x - g / 2, v - 6 * z - g / 2, g, g); c.globalAlpha = 1; c.fillStyle = s.dark ? '#b0603a' : '#b9633a'; c.beginPath(); c.moveTo(x - 8 * z, v - 2 * z); c.quadraticCurveTo(x, v + 10 * z, x + 8 * z, v - 2 * z); c.closePath(); c.fill(); c.fillStyle = '#ffb52e'; c.beginPath(); c.moveTo(x - 2.8 * z, v - 3 * z); c.quadraticCurveTo(x - 3.4 * z, v - high * 0.6, x + lean * z, v - 3 * z - high); c.quadraticCurveTo(x + 3.4 * z, v - high * 0.6, x + 2.8 * z, v - 3 * z); c.fill(); c.fillStyle = '#fff3c4'; c.beginPath(); c.ellipse(x, v - 5.4 * z, 1.2 * z, 2.6 * z * lit, 0, 0, TAU); c.fill();
        }
      }
      if (s.on > 0.4 && Math.hypot(s.x - px, s.y + sy - py) > 5) { // pour, mirrored
        if (px > -50) { hue += 0.02; const n = near ? near.fold : 1, x0 = near ? near.x : 0, y0 = near ? near.y : 0; for (let m = 0, long = Math.min(9, Math.hypot(s.x - px, s.y + sy - py) / 3.2); m < long; m++) { const f = Math.random(), x = mix(px, s.x, f) - x0, y = mix(py, s.y + sy, f) - y0; for (let k = 0; k < n; k++) { const a = (k / n) * TAU, cs = Math.cos(a), sn = Math.sin(a); dust.push({ x: x0 + x * cs - y * sn + (Math.random() - 0.5) * 5, y: y0 + x * sn + y * cs + (Math.random() - 0.5) * 5, vx: 0, vy: 0, tone: Math.floor(hue) % 5, t: 0, r: 1 + Math.random() * 1.5 }); } } } px = s.x; py = s.y + sy; }
      if (dust.length > 3000) dust.splice(0, dust.length - 3000); let keep = 0; for (const d of dust) { d.t += dt; if (d.t > 6.5) continue; dust[keep++] = d; if (d.vx || d.vy) { d.vx *= 0.93; d.vy *= 0.93; d.x += d.vx * dt; d.y += d.vy * dt; } const y = d.y - sy; if (y < -5 || y > H + 5) continue; c.globalAlpha = clamp((6.5 - d.t) / 2.5) * 0.85; c.fillStyle = s.col(d.tone, 1); c.fillRect(d.x, y, d.r, d.r); } dust.length = keep; c.globalAlpha = 1;
      return true;
    },
  };
}

// ─── 23 · Orrery ────────────────────────────────────────────────────
// A brass model of the solar system, except the planets are the projects.
// Scrolling winds it, hovering a planet names it, a click gives it a spin.
export function orrery(s) {
  const all = AK_DATA.projects.map((p, k) => ({ name: p.title, k, a: hash(k, 1) * TAU, size: 6 + hash(k, 2) * 8, kind: [0, 2, 1, 3, 4, 1, 0, 3, 2, 4, 1, 3][k % 12], on: 0, x: 0, y: 0 })), n = all.length;
  let wind = 0, kick = 0, cur = null; const stars = Array.from({ length: 130 }, (_, k) => [hash(k, 21), hash(k, 22), hash(k, 23)]);
  const gear = (c, x, y, r, teeth, turn, tilt) => { c.beginPath(); for (let k = 0; k < teeth * 4; k++) { const a = turn + (k / (teeth * 4)) * TAU, d = k % 4 < 2 ? r : r * 0.86; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d * tilt); } c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x, y, r * 0.62, r * 0.62 * tilt, 0, 0, TAU); for (let k = 0; k < 5; k++) { const a = turn + (k / 5) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62 * tilt); } c.stroke(); };
  return {
    quiet: 0.88, veil: 0.9, steps: 4,
    press() { kick = 1; },
    frame(c) {
      const { W, H, t, dt } = s, want = stage(s, s.small
        ? [[W * 0.5, H * 0.52, W * 0.66, 0.9], [W * 0.84, H * 0.45, W * 0.6, 0.42], [W * 0.5, H * 0.6, W * 0.72, 0.5], [W * 0.86, H * 0.42, W * 0.6, 0.42], [W * 0.5, H * 0.7, W * 0.75, 0.5], [W * 0.78, H * 0.2, W * 0.48, 0.42]]
        : [s.tight ? [W * 0.5, H * 0.52, W * 0.66, 0.9] : [W * 0.35, H * 0.87, W * 0.5, 0.34], [W * 0.8, H * 0.68, W * 0.32, 0.4], [W * 0.5, H * 0.6, W * 0.56, 0.5], [W * 0.8, H * 0.72, W * 0.34, 0.4], [W * 0.78, H * 0.6, W * 0.4, 0.44], [W * 0.78, H * 0.27, W * 0.27, 0.36]]);
      cur = !cur || s.still ? want : cur.map((v, k) => ease(v, want[k], 5, dt)); const [x0, y0, R, tilt] = cur, lean = -0.13, cs = Math.cos(lean), sn = Math.sin(lean); kick = ease(kick, 0, 0.8, dt); wind += dt * (0.1 + kick * 2.6) + s.dy * 0.0011;
      const spot = (a, r) => { const u = Math.cos(a) * r, v = Math.sin(a) * r * tilt; return [x0 + u * cs - v * sn, y0 + u * sn + v * cs]; }, brass = s.dark ? (a) => `rgba(224,178,98,${a})` : (a) => `rgba(150,98,28,${a})`, z = s.small ? 0.72 : 1;
      c.fillStyle = s.ink(0.5); for (const [u, v, r] of stars) { const y = mod(v * H * 1.3 - s.sy * 0.06 * (0.4 + r), H * 1.3) - 20; c.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(t * 0.6 + r * 40)); c.fillRect(u * W, y, 1 + r * 1.1, 1 + r * 1.1); } c.globalAlpha = 1;
      // Who is under the cursor; with no cursor, each planet is introduced in turn.
      let pick = null, best = 64; for (const p of all) { const r = R * (0.2 + 0.8 * ((p.k + 0.4) / n)), a = p.a + wind * (1.5 / (0.5 + p.k * 0.2)); [p.x, p.y] = spot(a, r); p.r = r; p.turn = a; p.near = Math.sin(a); const d = Math.hypot(p.x - s.x, p.y - s.y); if (s.on > 0.3 && !s.touch && d < best) { best = d; pick = p; } }
      if (!pick && (s.on < 0.3 || s.touch)) { const seen = all.filter((p) => p.x > 60 && p.x < W - 60 && p.y > 80 && p.y < H - 40 && !s.text.some((b) => inside(b, p.x, p.y, 12)) && !(s.photo && inside(s.photo, p.x, p.y, 10))); pick = seen[Math.floor(t / 2.4) % Math.max(1, seen.length)] || null; }
      for (const p of all) { p.on = s.still ? (p === pick ? 1 : 0) : ease(p.on, p === pick ? 1 : 0, 9, dt); c.strokeStyle = p.on > 0.03 ? s.col(p.k, 0.25 + p.on * 0.7) : brass(s.dark ? 0.24 : 0.3); c.lineWidth = 1 + p.on * 1.4; c.beginPath(); c.ellipse(x0, y0, p.r, p.r * tilt, lean, 0, TAU); c.stroke(); }
      // Outer ring: a scale, with a brass pointer for how far down the page you are.
      const rim = R * 1.06; c.strokeStyle = brass(0.5); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x0, y0, rim, rim * tilt, lean, 0, TAU); for (let k = 0; k < 120; k++) { const a = (k / 120) * TAU, [x1, y1] = spot(a, rim), [x2, y2] = spot(a, rim * (k % 10 ? 1.014 : 1.035)); c.moveTo(x1, y1); c.lineTo(x2, y2); } c.stroke(); const [mx, my] = spot(-2.6 + s.page * 5.4, rim); c.fillStyle = s.acc(1); c.beginPath(); c.arc(mx, my, 5 * z, 0, TAU); c.fill();
      const draw = (p) => {
        c.strokeStyle = brass(0.3 + p.on * 0.6); c.lineWidth = 1.3 + p.on; c.beginPath(); c.moveTo(x0, y0); c.lineTo(p.x, p.y); c.stroke(); const r = p.size * z * (1 + p.on * 0.65) * (1 + p.near * 0.12), away = Math.atan2(p.y - y0, p.x - x0); c.strokeStyle = s.bg(1); c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke();
        c.save(); c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fillStyle = s.col(p.k, 1); c.fill(); c.clip(); if (p.kind === 1) { c.fillStyle = 'rgba(255,255,255,.34)'; for (const q of [-0.5, 0.05, 0.55]) c.fillRect(p.x - r, p.y + q * r, r * 2, r * 0.2); } else if (p.kind === 3) { c.fillStyle = 'rgba(0,0,0,.2)'; for (const [u, v, q] of [[-0.3, -0.2, 0.28], [0.34, 0.24, 0.2], [0.1, -0.56, 0.15]]) { c.beginPath(); c.arc(p.x + u * r, p.y + v * r, q * r, 0, TAU); c.fill(); } } c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(p.x + Math.cos(away) * r * 0.85, p.y + Math.sin(away) * r * 0.85, r, 0, TAU); c.fill(); c.restore();
        if (p.kind === 2) { c.strokeStyle = s.col(p.k + 1, 0.95); c.lineWidth = 2.2 * z; c.beginPath(); c.ellipse(p.x, p.y, r * 1.85, r * 0.55, -0.35, -0.35, Math.PI + 0.35); c.stroke(); } if (p.kind === 4) { const a = t * 1.6 + p.k; c.fillStyle = s.ink(0.85); c.beginPath(); c.arc(p.x + Math.cos(a) * r * 1.9, p.y + Math.sin(a) * r * 0.9, 2.2 * z, 0, TAU); c.fill(); }
        if (p.on > 0.05) { c.globalAlpha = p.on; c.font = `700 ${s.small ? 12 : 15}px ${s.head}`; const w = c.measureText(p.name).width + 20, flip = p.x + r + w + 20 > W, lx = flip ? p.x - r - w - 12 : p.x + r + 12, h = s.small ? 22 : 28; c.fillStyle = s.bg(1, 0.09); c.strokeStyle = s.col(p.k, 1); c.lineWidth = 1.5; c.beginPath(); c.roundRect(lx, p.y - h / 2, w, h, h / 2); c.fill(); c.stroke(); c.fillStyle = s.ink(0.95); c.fillText(p.name, lx + 10, p.y + (s.small ? 4 : 5)); c.globalAlpha = 1; }
      };
      all.forEach((p) => { if (p.near < 0) draw(p); });
      const g = R * 0.1; c.fillStyle = s.dark ? '#2a2114' : '#ecd9b2'; c.strokeStyle = brass(0.95); c.lineWidth = 1.4; gear(c, x0 + g * 1.5, y0 + g * 0.5, g * 0.8, 14, -wind * 2.2, tilt + 0.15); gear(c, x0 - g * 1.2, y0 + g * 0.55, g * 0.6, 10, -wind * 3, tilt + 0.15); gear(c, x0, y0 + g * 0.16, g * 1.1, 22, wind * 1.4, tilt + 0.15);
      const glow = c.createRadialGradient(x0, y0 - g * 0.5, 0, x0, y0 - g * 0.5, g * 2.6); glow.addColorStop(0, s.acc(0.5 + kick * 0.3)); glow.addColorStop(1, s.acc(0)); c.fillStyle = glow; c.beginPath(); c.arc(x0, y0 - g * 0.5, g * 2.6, 0, TAU); c.fill(); c.fillStyle = s.acc(1); c.beginPath(); c.arc(x0, y0 - g * 0.5, g * 0.56, 0, TAU); c.fill(); c.strokeStyle = s.acc(0.9); c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + wind * 0.5, q = k % 2 ? 0.92 : 0.8; c.moveTo(x0 + Math.cos(a) * g * 0.68, y0 - g * 0.5 + Math.sin(a) * g * 0.68); c.lineTo(x0 + Math.cos(a) * g * q, y0 - g * 0.5 + Math.sin(a) * g * q); } c.stroke();
      all.forEach((p) => { if (p.near >= 0) draw(p); });
      return true;
    },
  };
}
