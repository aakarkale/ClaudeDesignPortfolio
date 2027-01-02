// Page-long backgrounds that are made by hand as you scroll: knitwear, a
// Paithani loom and rangoli. See backdrop-kit.js.
import { TAU, clamp, mix, smooth, mod, hash, ease, sheet, walk, curve } from './backdrop-kit.js';

// ── Knitwear ──────────────────────────────────────────────────────────
// The hero is a jumper. Scroll and it unravels row by row; the loose yarn
// runs down the page and knits a new band at the top of every section.
const MOTIFS = [
  ['000010000', '000111000', '001101100', '011000110', '001101100', '000111000', '000010000'],
  ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000', '0000000'],
  ['100010', '110110', '111111', '011100', '001000', '000000', '111111'],
  ['10000001', '11000011', '01100110', '00111100', '00111100', '01100110', '11000011'],
  ['0010000', '0111000', '1111100', '0010000', '0010001', '0000011', '0000111'],
  ['11001100', '11001100', '00110011', '00110011', '11001100', '11001100', '00000000'],
];
export function knit(s) {
  let cw = 16, ch = 13, cols = 0, rows = 0, x0 = 0, route = [], bands = [], jumper = null;
  const colour = (r, q) => { // which yarn each stitch of the jumper uses
    const near = (top, m) => r >= top && r < top + 7 && MOTIFS[m][r - top][mod(q, MOTIFS[m][0].length)] === '1';
    const low = rows - 21;
    if (near(5, 0)) return 1; if (r === 3 || r === 13) return 2; if (near(low, 1)) return 1; if (near(low + 9, 3)) return 3; if (r === low - 2 || r === low + 8 || r === low + 17) return 2;
    return r > 15 && r < low - 3 && mod(r, 6) === 2 && mod(q + (mod(r, 12) === 2 ? 0 : 5), 10) === 0 ? 2 : 0;
  };
  return {
    quiet: 0.82,
    layout() {
      const { W, H } = s; cw = s.small ? 12 : 17; ch = s.small ? 10 : 13.5; cols = Math.ceil(W / cw) + 1; x0 = (W - cols * cw) / 2;
      const tops = s.marks.map((m) => m.mid + s.sy); rows = Math.floor((Math.max(H, tops[1] - 30)) / ch);
      const m = s.small ? 9 : clamp((W - 1200) / 2 * 0.5, 22, 76); let side = 1; route = []; bands = [];
      for (let k = 1; k < tops.length; k++) {
        const top = tops[k] - 4 * ch, from = k === 1 ? null : tops[k - 1] + 5 * ch, pts = [], x = side > 0 ? W - m : m;
        if (from) { pts.push([side > 0 ? W + 10 : -10, from - 6]); for (let y = from + 70; y < top - 60; y += 150) pts.push([x + Math.sin(y * 0.013 + k) * (s.small ? 5 : 20), y]); pts.push([side > 0 ? W + 10 : -10, top + 6]); route.push(walk(curve(pts, 14), 7)); }
        bands.push({ top, k, side }); side = -side;
      }
    },
    frame(c) {
      const { W, H, sy, t } = s, tones = [s.ink(s.dark ? 0.17 : 0.2), s.acc(s.dark ? 0.85 : 0.8), s.ink(s.dark ? 0.44 : 0.42), s.col(2, 0.85)], sets = [[], [], [], []];
      const R2 = s.small ? 5200 : 15000, pull = s.small ? 15 : 27;
      const poke = (x, y) => { if (s.on < 0.02) return [x, y]; const dx = x - s.x, dy = y - s.y, d2 = dx * dx + dy * dy; if (d2 > R2 * 5) return [x, y]; const f = (pull * s.on * Math.exp(-d2 / R2)) / (Math.sqrt(d2) + 6); return [x + dx * f, y + dy * f]; };
      const stitch = (x, y, tone) => { const a = poke(x - cw * 0.34, y - ch * 0.42), b = poke(x, y + ch * 0.42), d = poke(x + cw * 0.34, y - ch * 0.42); sets[tone].push(a[0], a[1], b[0], b[1], d[0], d[1]); };
      // Unravel from the hem up, alternate rows running alternate ways.
      const seenRows = H / ch, left = rows - smooth((sy - 10) / (H * 0.72)) * seenRows * 1.02 - Math.max(0, rows - seenRows) * smooth(sy / 90), whole = Math.floor(left), part = left - whole;
      const thick = s.small ? 3.4 : 4.8;
      const flush = (c) => { c.lineWidth = thick; sets.forEach((l, k) => { if (!l.length) return; c.strokeStyle = tones[k]; c.beginPath(); for (let n = 0; n < l.length; n += 6) { c.moveTo(l[n], l[n + 1]); c.lineTo(l[n + 2], l[n + 3]); c.lineTo(l[n + 4], l[n + 5]); } c.stroke(); l.length = 0; }); };
      if (left > 0 && sy < rows * ch) { // the jumper is knitted once; only the stitches by the cursor are redrawn
        const look = `${W} ${rows} ${tones}`, plain = s.on; if (!jumper || jumper.look !== look) {
          const art = sheet(W * s.dpr, (rows * ch + 8) * s.dpr), g = art.getContext('2d'); g.scale(s.dpr, s.dpr); g.lineCap = 'round'; g.lineJoin = 'round'; s.on = 0;
          for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) stitch(x0 + (q + 0.5) * cw, (r + 0.5) * ch, colour(r, q)); flush(g); s.on = plain; jumper = { art, look };
        }
        const full = Math.min(whole, rows), h = Math.min(full * ch + 1, rows * ch + 8); if (h > sy) c.drawImage(jumper.art, 0, sy * s.dpr, W * s.dpr, (h - sy) * s.dpr, 0, 0, W, h - sy);
        if (whole < rows) { const y = (whole + 0.5) * ch - sy; for (let q = 0; q < cols; q++) if (!(whole % 2 ? q / cols > part : 1 - q / cols > part)) stitch(x0 + (q + 0.5) * cw, y, colour(whole, q)); flush(c); }
        const reach = Math.sqrt(R2 * 4), r0 = Math.max(0, Math.floor((s.y + sy - reach) / ch)), r1 = Math.min(full, Math.ceil((s.y + sy + reach) / ch)), q0 = Math.max(0, Math.floor((s.x - reach - x0) / cw)), q1 = Math.min(cols, Math.ceil((s.x + reach - x0) / cw));
        if (s.on > 0.02 && r1 > r0 && q1 > q0) {
          const bx = x0 + q0 * cw, by = r0 * ch - sy, bw = (q1 - q0) * cw, bh = (r1 - r0) * ch;
          c.save(); c.beginPath(); c.rect(bx, by, bw, bh); c.clip(); c.clearRect(bx, by, bw, bh);
          for (let r = Math.max(0, r0 - 2); r < Math.min(full, r1 + 2); r++) for (let q = Math.max(0, q0 - 2); q < Math.min(cols, q1 + 2); q++) stitch(x0 + (q + 0.5) * cw, (r + 0.5) * ch - sy, colour(r, q));
          flush(c); c.restore();
        }
      }
      const yarn = (pts, tone, w) => { c.strokeStyle = tone; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
      const wiggle = (pts) => pts.map((d) => { const [x, y] = poke(d.x - d.dy * Math.sin(d.a * 0.34) * 3.4, d.y - sy + d.dx * Math.sin(d.a * 0.34) * 3.4); return [x, y]; });
      if (left < rows && left > 0) { // the end being pulled, falling to the next band
        const ex = x0 + (whole % 2 ? part : 1 - part) * cols * cw, ey = (whole + 1) * ch, to = bands[0], tx = W / 2, ty = to.top, sag = 60 + Math.sin(t * 2) * 6 + s.vel * 0.02, pts = [];
        for (let u = 0; u <= 1.001; u += 0.02) { const v = 1 - u; pts.push([v * v * v * ex + 3 * v * v * u * (ex + 20) + 3 * v * u * u * (tx - 200) + u * u * u * tx, v * v * v * ey + 3 * v * v * u * (ey + sag + 60) + 3 * v * u * u * (ty - 30) + u * u * u * ty]); }
        yarn(wiggle(walk(pts, 7)), s.acc(0.95), thick);
      }
      for (const b of bands) { // a fresh band at every section, knitted as it comes into view
        const y0 = b.top - sy; if (y0 > H + 20 || y0 < -12 * ch) continue;
        const done = smooth((H * 0.98 - y0) / (H * 0.42)) * cols * 9, art = MOTIFS[b.k - 1];
        for (let r = 0; r < 9; r++) for (let q = 0; q < cols; q++) { const n = r * cols + (r % 2 === (b.side > 0 ? 0 : 1) ? q : cols - q); if (n > done) continue; stitch(x0 + (q + 0.5) * cw, y0 + (r + 0.5) * ch, r === 0 || r === 8 ? 2 : art[r - 1][mod(q, art[0].length)] === '1' ? (b.k % 2 ? 1 : 3) : 0); }
      }
      const reach = s.still ? 0 : sy + H * 0.86;
      for (const pts of route) { const list = pts.filter((d) => d.y > sy - 30 && d.y < Math.min(reach, sy + H + 30)); if (list.length > 2) yarn(wiggle(list), s.acc(0.9), thick); }
      flush(c);
      return left > 0 && left < rows;
    },
  };
}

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
