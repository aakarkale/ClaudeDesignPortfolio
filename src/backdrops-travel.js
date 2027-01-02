// Page-long backgrounds about getting somewhere: the road from Mumbai to San
// Francisco, the same trip on a globe, and a sea chart. See backdrop-kit.js.
import { TAU, clamp, mix, smooth, mod, hash, ease, noise, winding, stage } from './backdrop-kit.js';

// ─── 16 · Mumbai to San Francisco ───────────────────────────────────
// One long line drawing of the actual route, in order. Scrolling travels it
// and the ride changes on the way. Whatever you or the cursor pass fills with
// colour. Heights are in drawing units, up from the road.
const SKY = '#8fc3e8', SAND = '#dcb67c', BRICK = '#c9613f', LEAF = '#5f9a5a', WATER = '#4d8fc0', GOLD = '#f2b632', RED = '#d8452b', STONE = '#b9a98f', GLASS = '#7fb3c8', PINK = '#e59ab0', MINT = '#8fc9a8', INK = '#22252b', CREAM = '#f3e7cf';

export function journey(s) {
  // Where the view is centred as each section arrives.
  const GO = [640, 2720, 4880, 6720, 9930, 11480];
  let k = 1, base = 0, cam = null, c = null, lit = 0, plate = '', line = '', els = [], tops = [], lift = 0;
  // Drawing helpers: every shape is paper first, then its colour, then ink.
  const shut = (tone, edge = 1.5) => { c.fillStyle = plate; c.fill(); if (tone && lit > 0.02) { const a = c.globalAlpha; c.globalAlpha = a * lit; c.fillStyle = tone; c.fill(); c.globalAlpha = a; } if (edge) { c.lineWidth = edge; c.stroke(); } };
  const poly = (p, tone, edge) => { c.beginPath(); for (let n = 0; n < p.length; n += 2) c[n ? 'lineTo' : 'moveTo'](p[n], p[n + 1]); c.closePath(); shut(tone, edge); };
  const box = (x, y, w, h, tone, edge) => poly([x, y, x + w, y, x + w, y + h, x, y + h], tone, edge);
  const pen = (p, w = 1.5) => { c.lineWidth = w; c.beginPath(); for (let n = 0; n < p.length; n += 2) c[n ? 'lineTo' : 'moveTo'](p[n], p[n + 1]); c.stroke(); };
  const disc = (x, y, rx, ry, tone, edge) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); shut(tone, edge); };
  const dome = (x, y, r, h, tone) => { c.beginPath(); c.moveTo(x - r, y); c.bezierCurveTo(x - r, y + h * 0.9, x - r * 0.3, y + h, x, y + h); c.bezierCurveTo(x + r * 0.3, y + h, x + r, y + h * 0.9, x + r, y); c.closePath(); shut(tone); };
  const arch = (x, y, w, h, tone) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h - w / 2); c.quadraticCurveTo(x, y + h, x + w / 2, y + h + w * 0.1); c.quadraticCurveTo(x + w, y + h, x + w, y + h - w / 2); c.lineTo(x + w, y); c.closePath(); shut(tone); };
  const panes = (x, y, w, h, gx, gy, seed) => { // windows; more of them come on as the place lights up
    const on = [], off = []; for (let v = y + gy * 0.6, r = 0; v < y + h - gy * 0.5; v += gy, r++) for (let u = x + gx * 0.5, q = 0; u < x + w - gx * 0.4; u += gx, q++) (hash(q + seed, r) < 0.25 + lit * 0.5 ? on : off).push(u, v);
    for (const [l, tone] of [[on, s.dark ? 'rgba(255,214,120,.95)' : 'rgba(226,146,30,.95)'], [off, s.ink(0.2)]]) { c.fillStyle = tone; c.beginPath(); for (let n = 0; n < l.length; n += 2) c.rect(l[n], l[n + 1], gx * 0.42, gy * 0.46); c.fill(); }
  };
  const block = (x, w, h, tone, seed, cap) => { box(x, 0, w, h, tone); panes(x, 0, w, h, 9, 12, seed); if (cap) box(x + w * 0.25, h, w * 0.5, cap, tone); };
  const palm = (x, h, n = 0) => { pen([x, 0, x + 3, h * 0.5, x + 1, h], 3); for (let q = 0; q < 7; q++) { const a = (q / 6) * Math.PI * 1.25 - 0.4 + Math.sin(s.t * 0.9 + n + q) * 0.05, r = h * 0.36; c.beginPath(); c.moveTo(x + 1, h); c.quadraticCurveTo(x + Math.cos(a) * r * 0.6, h + Math.sin(a) * r * 0.8 + 7, x + Math.cos(a) * r, h + Math.sin(a) * r * 0.5 - 5); c.lineWidth = 2; c.stroke(); if (lit > 0.05) { const col = c.strokeStyle; c.strokeStyle = LEAF; c.globalAlpha *= lit; c.lineWidth = 3; c.stroke(); c.globalAlpha /= lit; c.strokeStyle = col; } } };
  const pine = (x, h) => { pen([x, 0, x, h * 0.2], 3); for (let q = 0; q < 3; q++) poly([x - h * (0.24 - q * 0.055), h * (0.16 + q * 0.24), x + h * (0.24 - q * 0.055), h * (0.16 + q * 0.24), x, h * (0.52 + q * 0.24)], '#3f7a55'); };
  const tree = (x, h) => { pen([x, 0, x, h * 0.5], 2.5); disc(x, h * 0.68, h * 0.3, h * 0.32, LEAF); };
  const lamp = (x) => { pen([x, 0, x, 52, x + 9, 56], 1.5); if (lit > 0.1 || s.dark) { c.fillStyle = s.dark ? 'rgba(255,214,120,.9)' : 'rgba(226,146,30,.9)'; c.beginPath(); c.arc(x + 10, 54, 3, 0, TAU); c.fill(); } };
  const ridge = (x, w, h, seed, tone) => { const p = [x, 0]; for (let n = 0; n <= 24; n++) { const u = n / 24; p.push(x + u * w, h * Math.sin(u * Math.PI) ** 0.8 * (0.72 + noise(u * 5, seed) * 0.5)); } p.push(x + w, 0); poly(p, tone); };
  const words = (x, y, text, size, tone, bold) => { c.save(); c.translate(x, y); c.scale(1, -1); c.fillStyle = tone; c.font = `${bold ? 700 : 500} ${size}px ${bold ? s.head : s.mono}`; c.textAlign = 'center'; c.fillText(text, 0, 0); c.restore(); };
  const sign = (title, sub) => () => { const w = Math.max(title.length * 10.5, sub.length * 6.7) + 26; pen([-w * 0.28, 0, -w * 0.28, 44], 2.5); pen([w * 0.28, 0, w * 0.28, 44], 2.5); c.beginPath(); c.roundRect(-w / 2, 40, w, 50, 7); shut('#2f7d5b'); words(0, 67, title, 18, lit > 0.45 ? '#fff' : s.ink(0.92), true); words(0, 51, sub, 11, lit > 0.45 ? 'rgba(255,255,255,.9)' : s.ink(0.7)); };
  const cloud = (r, n) => () => { const x = Math.sin(s.t * 0.12 + n) * 16; c.beginPath(); c.moveTo(x - r, 0); c.bezierCurveTo(x - r * 1.5, r * 0.05, x - r * 1.3, r * 0.62, x - r * 0.72, r * 0.5); c.bezierCurveTo(x - r * 0.6, r * 1.05, x + r * 0.22, r * 1.1, x + r * 0.34, r * 0.62); c.bezierCurveTo(x + r * 0.9, r * 0.95, x + r * 1.5, r * 0.3, x + r, 0); c.closePath(); shut(SKY); };
  const house = (x, h, tone) => { box(x, 0, 42, h, tone); poly([x - 3, h, x + 45, h, x + 21, h + 27], tone); box(x + 6, h * 0.42, 17, h * 0.42, CREAM); pen([x + 14.5, h * 0.42, x + 14.5, h * 0.84]); box(x + 28, 0, 9, 22, BRICK); disc(x + 21, h + 9, 4, 4, GOLD); panes(x + 6, h * 0.42, 17, h * 0.42, 8, 11, x); };
  const sail = (h) => () => { const b = Math.sin(s.t * 1.1 + h) * 2; poly([-h * 0.55, 4 + b, h * 0.55, 4 + b, h * 0.38, -3 + b, -h * 0.38, -3 + b], BRICK); pen([0, 4 + b, 0, h * 1.5 + b]); poly([2, 9 + b, h * 0.5, 9 + b, 2, h * 1.45 + b], CREAM); };

  // [position, width, drawing, depth (1 = on the road), height off the road]
  const cast = [
    // Mumbai: the seafront, the Gateway, a taxi stand, the Sea Link, the airport.
    [-300, 200, () => { block(0, 46, 150, SAND, 1, 12); block(60, 36, 205, STONE, 2, 18); block(110, 54, 120, PINK, 3); }, 0.8], [-40, 190, () => { block(0, 50, 128, CREAM, 4, 10); block(64, 34, 190, GLASS, 5, 16); block(112, 58, 96, SAND, 6, 8); }, 0.9],
    [170, 30, () => palm(0, 92, 1)], [212, 30, () => lamp(0)],
    [250, 184, () => { // the Gateway of India
      box(0, 0, 184, 9, STONE); box(8, 9, 40, 96, SAND); box(136, 9, 40, 96, SAND); box(48, 9, 88, 112, SAND); arch(66, 9, 52, 74, s.bg(1, 0.1)); arch(18, 9, 20, 52, s.bg(1, 0.1)); arch(146, 9, 20, 52, s.bg(1, 0.1)); pen([8, 92, 176, 92]); pen([48, 108, 136, 108]); for (let x = 54; x < 132; x += 9) pen([x, 111, x, 118]);
      for (const [x, y] of [[48, 121], [124, 121], [8, 105], [164, 105]]) { box(x, y, 12, 24, SAND); dome(x + 6, y + 24, 7, 11, CREAM); pen([x + 6, y + 35, x + 6, y + 42]); } dome(92, 121, 22, 20, CREAM);
    }],
    [452, 30, () => palm(0, 104, 2)], [486, 30, () => palm(0, 78, 5)], [560, 130, sign('Mumbai', 'Born and raised')],
    [650, 240, () => { block(0, 44, 176, GLASS, 8, 14); block(58, 40, 236, CREAM, 9, 20); block(112, 60, 142, BRICK, 10); block(184, 42, 198, SAND, 11, 12); }, 0.9], [720, 30, () => lamp(0)], [820, 30, () => palm(0, 96, 7)],
    [1190, 40, () => { // the Bandra-Worli Sea Link
      for (let n = 1; n <= 14; n++) for (const d of [-1, 1]) pen([0, 268 - n * 7, d * n * 21, 58], 0.9); poly([-22, 0, -12, 0, -4, 150, -4, 282, 4, 282, 4, 150, 12, 0, 22, 0, 9, 158, 6, 290, -6, 290, -9, 158], CREAM);
    }],
    [1560, 210, () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.quadraticCurveTo(100, 78, 200, 30); c.lineTo(200, 0); c.closePath(); shut(GLASS); for (let x = 20; x < 196; x += 20) pen([x, 0, x, 33 + Math.sin(((x - 0) / 200) * Math.PI) * 19]); words(100, 12, 'BOM', 20, s.ink(0.9), true); }], [1796, 50, () => { poly([-8, 0, 8, 0, 5, 96, -5, 96], CREAM); poly([-19, 96, 19, 96, 25, 120, -25, 120], GLASS); box(-16, 120, 32, 6, CREAM); pen([0, 126, 0, 148]); }],
    // In the air: open water, clouds, a moon.
    [2130, 60, sail(34), 0.9, -18], [2520, 120, () => { const b = Math.sin(s.t * 0.9) * 2; poly([-62, 14 + b, 70, 14 + b, 54, -6 + b, -50, -6 + b], BRICK); for (const [x, n, q] of [[-44, 2, WATER], [-18, 3, GOLD], [8, 2, LEAF]]) for (let y = 0; y < n; y++) box(x, 14 + y * 11 + b, 24, 11, q); box(42, 14 + b, 18, 30, CREAM); }, 0.8, -14],
    [3080, 90, () => { const b = Math.sin(s.t * 0.7) * 3; c.beginPath(); c.moveTo(-58, -8); c.bezierCurveTo(-50, 34 + b, 20, 36 + b, 44, -8); c.closePath(); shut(WATER); pen([-58, -8, -74, 20 + b, -60, 14 + b, -48, 24 + b, -50, 4]); for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(18, 27 + b); c.quadraticCurveTo(18 + a * 12, 52 + b, 18 + a * 34, 46 + b); c.stroke(); } }, 0.95, -10], [3560, 60, sail(26), 0.85, -16],
    [2010, 120, cloud(44, 1), 0.7, 210], [2390, 120, cloud(62, 2), 1.15, 128], [2760, 120, cloud(38, 3), 0.6, 300], [3060, 120, cloud(56, 4), 0.85, 232], [3390, 120, cloud(70, 5), 1.2, 112], [3740, 120, cloud(44, 6), 0.7, 270],
    [2900, 90, () => { c.beginPath(); c.arc(0, 0, 34, 0.75, 5.0); c.quadraticCurveTo(-3, 0, Math.cos(0.75) * 34, Math.sin(0.75) * 34); c.closePath(); shut(GOLD); for (let n = 0; n < 16; n++) { const x = (hash(n, 1) - 0.5) * 900, y = (hash(n, 2) - 0.4) * 130, r = 1 + hash(n, 3) * 1.5; c.fillStyle = s.ink(0.35 + 0.35 * Math.sin(s.t * 1.4 + n)); c.fillRect(x, y, r, r); } }, 0.35, 330],
    // Santa Clara: the airport, the mission church, a graduation.
    [4180, 210, () => { box(0, 0, 200, 34, CREAM); c.beginPath(); c.moveTo(-8, 34); c.quadraticCurveTo(50, 66, 100, 46); c.quadraticCurveTo(150, 66, 208, 34); c.closePath(); shut(GLASS); words(100, 11, 'SFO', 20, s.ink(0.9), true); }], [4400, 620, () => ridge(0, 620, 96, 3, '#c9b26a'), 0.55], [4560, 30, () => palm(0, 110, 3)],
    [4620, 210, () => { box(0, 0, 44, 122, CREAM); arch(13, 84, 18, 28, s.bg(1, 0.1)); dome(22, 122, 20, 16, BRICK); pen([22, 138, 22, 156]); pen([16, 150, 28, 150]); c.beginPath(); c.moveTo(44, 0); c.lineTo(44, 84); c.quadraticCurveTo(66, 86, 74, 104); c.quadraticCurveTo(94, 128, 114, 104); c.quadraticCurveTo(122, 86, 144, 84); c.lineTo(144, 0); c.closePath(); shut(CREAM); arch(80, 0, 28, 50, BRICK); arch(54, 0, 16, 32, s.bg(1, 0.1)); arch(118, 0, 16, 32, s.bg(1, 0.1)); disc(94, 78, 9, 9, GLASS); box(144, 0, 62, 52, CREAM); poly([140, 52, 210, 52, 200, 70, 150, 70], BRICK); }],
    [4870, 130, sign('Santa Clara', 'Master’s degree')], [4850, 120, () => { for (let n = 0; n < 5; n++) { const u = mod(s.t * 0.32 + n * 0.21, 1), x = -50 + n * 32, y = 110 + Math.sin(u * Math.PI) * 74; c.save(); c.translate(x, y); c.rotate(Math.sin(u * 9 + n) * 0.5); poly([-13, 0, 0, 6, 13, 0, 0, -6], INK); pen([9, -1, 11, -11], 1.2); c.restore(); } }, 1, 24], [5010, 30, () => palm(0, 98, 6)], [5060, 30, () => tree(0, 62)], [5170, 30, () => tree(0, 78)],
    // North to Bellevue: redwoods, Mount Rainier, the lake, rain.
    [5380, 560, () => ridge(0, 560, 120, 8, '#9db07a'), 0.6], [5420, 30, () => pine(0, 110)], [5480, 30, () => pine(0, 150)], [5552, 30, () => pine(0, 124)], [5680, 30, () => pine(0, 168)], [5770, 30, () => pine(0, 118)], [5900, 30, () => pine(0, 142)],
    [6180, 760, () => { poly([0, 0, 170, 120, 250, 168, 330, 250, 372, 262, 420, 240, 500, 150, 610, 96, 760, 0], '#8a93ad'); poly([250, 168, 330, 250, 372, 262, 420, 240, 500, 150, 452, 172, 420, 148, 384, 186, 346, 150, 306, 178], '#ffffff'); }, 0.45],
    [6180, 60, () => { for (const d of [-1, 1]) pen([d * 24, 0, d * 7, 92, d * 13, 166], 2.4); pen([0, 0, 0, 166], 2.4); disc(0, 172, 36, 8, CREAM); disc(0, 181, 21, 5, GOLD); pen([0, 186, 0, 232], 2); }, 0.85], [6290, 260, () => { block(0, 46, 118, GLASS, 21); block(56, 50, 176, STONE, 22, 12); block(116, 44, 146, GLASS, 23, 18); block(172, 56, 98, SAND, 24); }, 0.95],
    [6620, 130, sign('Bellevue', 'Data engineering')], [6760, 30, () => pine(0, 96)], [6810, 30, () => pine(0, 130)], [6900, 170, () => { cloud(56, 9)(); c.lineWidth = 1.4; for (let n = 0; n < 15; n++) { const y = -mod(s.t * 190 + n * 37, 190), x = -62 + n * 9; pen([x, y, x - 4, y - 13], 1.3); } }, 0.9, 212], [7050, 30, () => pine(0, 112)],
    // The East Bay: port cranes and a campus on the hill.
    [7240, 560, () => ridge(0, 560, 108, 12, '#c9b26a'), 0.6], [7360, 120, () => { for (const x of [0, 104]) { pen([x, 0, x + 12, 96, x + 52, 96, x + 64, 0], 2.4); pen([x + 6, 48, x + 58, 48], 2); pen([x - 34, 104, x + 74, 104], 3); pen([x + 32, 96, x + 32, 138, x - 34, 104], 1.5); pen([x + 32, 138, x + 74, 104], 1.5); } }], [7590, 130, sign('East Bay', 'Second master’s')], [7710, 30, () => tree(0, 66)], [7760, 30, () => tree(0, 52)],
    // San Francisco, 2021: up the hill.
    [8190, 60, () => { for (const d of [-20, 0, 20]) pen([d, 0, d * 0.45, 120, d, 246], 2.2); for (const y of [70, 120, 200]) pen([-15, y, 15, y], 1.6); }, 0.6, 40], [8150, 30, () => house(0, 66, PINK)], [8200, 30, () => house(0, 72, MINT)], [8250, 30, () => house(0, 66, GOLD)], [8300, 30, () => house(0, 74, SKY)],
    [8360, 210, () => { block(0, 44, 150, STONE, 31); poly([56, 0, 104, 0, 82, 286, 78, 286], CREAM); for (let y = 20; y < 230; y += 15) pen([56 + y * 0.083, y, 104 - y * 0.083, y], 0.9); c.beginPath(); c.moveTo(122, 0); c.lineTo(122, 232); c.quadraticCurveTo(126, 280, 148, 284); c.quadraticCurveTo(170, 280, 174, 232); c.lineTo(174, 0); c.closePath(); shut(GLASS); panes(122, 0, 52, 236, 8, 12, 34); block(184, 40, 128, BRICK, 35); }, 0.92], [8640, 130, sign('San Francisco', 'Consulting')], [8790, 40, () => { box(-9, 0, 18, 92, CREAM); for (const x of [-4, 0, 4]) pen([x, 66, x, 88], 1); box(-11, 92, 22, 7, CREAM); }], [8860, 30, () => house(0, 64, SKY)], [8910, 30, () => house(0, 70, PINK)],
    // San Jose, 2023: city hall, a campus, a car lot with its pennants out.
    [9420, 620, () => ridge(0, 620, 88, 17, '#c9b26a'), 0.55], [9340, 30, () => palm(0, 104, 4)], [9390, 150, () => { dome(38, 0, 38, 66, GLASS); for (const x of [14, 38, 62]) pen([x, 0, 38, 66], 0.9); block(84, 42, 138, CREAM, 41); }], [9570, 30, () => palm(0, 90, 8)], [9620, 130, sign('San Jose', 'Product management')],
    [9720, 300, () => { box(0, 0, 150, 56, CREAM); for (let x = 8; x < 146; x += 24) box(x, 5, 19, 36, GLASS); box(-6, 56, 162, 8, RED); pen([236, 0, 236, 112], 3); box(214, 92, 44, 26, GOLD); c.beginPath(); c.moveTo(150, 78); c.quadraticCurveTo(194, 62, 236, 92); c.stroke(); for (let n = 0; n < 7; n++) { const u = (n + 0.5) / 7, x = 150 + u * 86, y = (1 - u) ** 2 * 78 + 2 * u * (1 - u) * 62 + u * u * 92; poly([x - 5, y, x + 5, y, x + Math.sin(s.t * 3 + n) * 2, y - 11], [RED, GOLD, WATER][n % 3], 1); } }], [10060, 30, () => palm(0, 100, 9)], [10110, 30, () => palm(0, 82, 10)],
    // Home: the Golden Gate.
    [10330, 560, () => ridge(0, 560, 150, 23, '#9db07a'), 0.85], [11720, 620, () => ridge(0, 620, 170, 29, '#9db07a'), 0.9], [10700, 130, sign('San Francisco', 'Home')],
    [11300, 760, () => { const at = (x) => { const u = Math.abs(x) < 250 ? (Math.abs(x) / 250) ** 2 : 1 - (Math.abs(x) - 250) / 250; return mix(72, 292, clamp(u)); }, top = []; for (let x = -500; x <= 500; x += 20) top.push(x, at(x)); c.strokeStyle = s.dark ? '#ff7a55' : '#c8442a'; for (let x = -480; x < 500; x += 20) pen([x, at(x), x, 60], 0.9); pen(top, 2.6); for (const x of [-250, 250]) { for (const d of [-9, 9]) pen([x + d, 0, x + d, 296], 5); for (const y of [104, 160, 216, 270]) pen([x - 9, y, x + 9, y], 4); } pen([-520, 60, 520, 60], 3.4); pen([-520, 52, 520, 52], 1.4); c.strokeStyle = line; }],
    [11130, 60, sail(30), 1, -14], [11460, 60, sail(22), 1, -16],
  ];
  // The road: flat, except for the two bridges and the hill.
  const ramp = (x, a, b, h, r) => h * smooth((x - a) / r) * smooth((b - x) / r);
  const road = (x) => Math.max(ramp(x, 860, 1520, 58, 120), ramp(x, 10760, 11960, 60, 130), ramp(x, 7480, 8110, 46, 110), ramp(x, 8060, 9180, 104, 430));
  const hill = (x) => ramp(x, 8060, 9180, 104, 430);
  // Wheels up after the airport, down again at SFO.
  const air = (x) => 236 * smooth((x - 1850) / 560) * smooth((4170 - x) / 520);
  const wheel = (x, r) => { disc(x, r, r, r, INK); disc(x, r, r * 0.4, r * 0.4, CREAM, 1); };
  const RIDES = [
    [-999, 48, () => { poly([-34, 8, 36, 8, 36, 19, 20, 22, 12, 34, -17, 34, -26, 22, -34, 20], '#2a2c33'); poly([-15, 24, -12, 32, 9, 32, 16, 24], GLASS, 1); pen([-2, 24, -2, 32], 1); poly([-16, 33, 11, 33, 9, 37, -13, 37], GOLD); box(-6, 37, 8, 4, GOLD); wheel(-20, 7); wheel(22, 7); }],
    [1640, 90, () => { const g = clamp(1 - air(cam + lift) / 60); poly([-14, 16, -44, -14, -34, -14, 14, 15], CREAM); c.beginPath(); c.moveTo(-66, 18); c.quadraticCurveTo(-58, 10, 46, 8); c.quadraticCurveTo(70, 12, 68, 19); c.quadraticCurveTo(62, 28, 40, 29); c.lineTo(-52, 28); c.closePath(); shut(CREAM); poly([-64, 20, -76, 48, -62, 48, -44, 28], RED); for (let x = -36; x < 44; x += 10) disc(x, 22, 2, 2.6, GLASS, 1); poly([-56, 21, -74, 15, -66, 14, -46, 18], CREAM); if (g > 0.05) { pen([34, 9, 34, 9 - 8 * g], 2); pen([-10, 9, -10, 9 - 8 * g], 2); } }],
    [4330, 44, () => { const a = s.sy * 0.05 + s.t; for (const x of [-17, 19]) { c.beginPath(); c.arc(x, 13, 13, 0, TAU); c.lineWidth = 2; c.stroke(); for (let n = 0; n < 3; n++) { const q = a + n * 1.047; pen([x - Math.cos(q) * 12, 13 - Math.sin(q) * 12, x + Math.cos(q) * 12, 13 + Math.sin(q) * 12], 0.8); } } pen([-17, 13, -5, 32, 14, 32, 1, 12, -17, 13], 2); pen([1, 12, -6, 35], 2); pen([19, 13, 13, 38, 19, 40], 2); pen([-6, 37, 1, 12 + Math.sin(a) * 5], 3); poly([-10, 36, -2, 36, 7, 58, -3, 60], RED); pen([2, 54, 15, 40], 3); disc(6, 67, 6.5, 6.5, SAND); poly([-14, 44, -5, 44, -3, 58, -12, 58], WATER); }],
    [5300, 52, () => { poly([-38, 8, 40, 8, 40, 18, 24, 21, 13, 34, -22, 34, -30, 21, -38, 19], WATER); poly([-19, 23, -17, 32, -4, 32, -4, 23], GLASS, 1); poly([0, 23, 0, 32, 11, 32, 18, 23], GLASS, 1); box(-16, 35, 13, 9, BRICK); box(-2, 35, 10, 6, GOLD); wheel(-22, 7.5); wheel(25, 7.5); }],
    [7440, 120, () => { for (const x of [-100, -32, 36]) { c.beginPath(); c.roundRect(x, 4, 64, 27, 5); shut(CREAM); box(x, 9, 64, 5, WATER, 0.8); for (let u = 7; u < 58; u += 14) box(x + u, 17, 9, 8, GLASS, 1); } poly([92, 31, 100, 31, 108, 12, 104, 4, 92, 4], GLASS); }],
    [8150, 60, () => { box(-38, 6, 76, 7, BRICK); box(-34, 13, 24, 25, RED); box(-10, 13, 44, 11, GOLD); for (const x of [-10, 5, 20, 34]) pen([x, 13, x, 38], 1.5); poly([-41, 38, 41, 38, 35, 44, -35, 44], CREAM); box(-22, 44, 44, 4, RED); box(-30, 18, 16, 13, GLASS, 1); disc(36, 30, 3, 3, GOLD, 1); wheel(-20, 4); wheel(20, 4); pen([0, 6, 0, -4], 2); }],
    [9230, 52, () => RIDES[3][2]()], [10640, 44, () => RIDES[2][2]()],
  ];

  return {
    get quiet() { return s.small ? 0.66 : 0.8; }, steps: 70,
    get veil() { return s.tight ? 1.06 : 0.6; },
    layout() {
      const { W, H } = s; k = clamp(H / 900, 0.72, 1.15) * (s.small ? 0.68 : 1.02); base = H * (s.small ? 0.95 : s.tight ? 0.972 : 0.87);
      tops = s.marks.map((m, n) => (n ? Math.max(1, Math.min(m.y + s.sy - H * 0.42, s.doc - H)) : 0));
      if (!els.length) els = cast.map(([x, w, draw, deep = 1, up = 0]) => ({ x, w, draw, deep, up, on: 0, rise: 0, v: 0 })).sort((a, b) => a.deep - b.deep);
      if (!W) return;
    },
    frame(ctx) {
      c = ctx; const { W, H, dt, t } = s; plate = s.bg(1, s.dark ? 0.035 : 0.02); line = s.ink(s.dark ? 0.62 : 0.72);
      let n = 0; while (n < tops.length - 2 && s.sy > tops[n + 1]) n++;
      const to = mix(GO[n], GO[n + 1], clamp((s.sy - tops[n]) / Math.max(1, tops[n + 1] - tops[n])));
      cam = cam === null ? to : ease(cam, to, 6, dt);
      // The ride sits left of centre in the hero, clear of the photo, and centres later.
      lift = ((mix(s.small ? 0.3 : 0.2, 0.44, smooth(s.hero * 1.2)) - 0.5) * W) / k;
      const me = cam + lift, X = (x, deep = 1) => W / 2 + (x - cam) * deep * k, meX = X(me);
      // Contact has a bridge of its own, so the drawing hands over to it.
      const end = s.marks[s.marks.length - 1], last = end ? smooth((H * 0.72 - end.y) / (H * 0.4)) : 0;
      c.strokeStyle = line; const show = 1 - last * 0.96; if (show < 0.05) return true;
      // Water under the open stretches.
      c.globalAlpha = show; c.lineWidth = 1.2;
      for (let q = Math.floor((cam - W / k) / 46); q < (cam + W / k) / 46; q++) { const x = q * 46 + hash(q, 1) * 30, wet = (x > 860 && x < 1520) || (x > 1900 && x < 4130) || (x > 6230 && x < 6290) || (x > 10860 && x < 11900); if (!wet) continue; for (let r = 0; r < 3; r++) { const y = base + (10 + r * 17 + hash(q, r) * 9) * k, u = X(x + r * 17) + Math.sin(t * 0.8 + q + r) * 5; c.beginPath(); c.moveTo(u, y); c.quadraticCurveTo(u + 8 * k, y - 4, u + 16 * k, y); c.quadraticCurveTo(u + 24 * k, y + 4, u + 32 * k, y); c.strokeStyle = s.col(3, 0.28); c.stroke(); } }
      c.strokeStyle = line;
      const place = (e) => {
        const x = X(e.x, e.deep); if (x > W + 700 * k || x < -900 * k) { if (x > W) { e.rise = 0; e.v = 0; } e.on = 0; return; }
        const go = x < W * 0.98 || s.still ? 1 : 0, mid = x + (e.w * k) / 2 * (e.w > 100 && e.w !== 130 && e.w !== 120 ? 1 : 0);
        e.v += ((go - e.rise) * 130 - e.v * 13) * dt; e.rise = s.still ? 1 : Math.max(0, e.rise + e.v * dt); // springs up as it comes in
        const high = base - (e.up + (e.deep === 1 ? hill(e.x) : 0)) * k, span = Math.max(70, e.w * 0.5) * k;
        const byRide = clamp(1.25 - Math.abs(mid - meX) / (span + 110 * k)), byHand = s.on * clamp(1.3 - Math.abs(mid - s.x) / (span + 70)) * clamp(1.5 - Math.abs(s.y - (high - 90 * k)) / (210 * k));
        e.on = s.still ? byRide : ease(e.on, Math.max(byRide, byHand), Math.max(byRide, byHand) > e.on ? 6 : 1.3, dt);
        if (e.rise < 0.02) return;
        lit = e.on * 0.92; c.save(); c.globalAlpha = show * clamp(e.rise * 2) * (e.deep < 0.7 ? 0.6 : 1); c.translate(x, high); c.scale(k, -k * e.rise * (1 + byHand * 0.05 * Math.sin(t * 9))); e.draw(); c.restore();
      };
      const near = els.filter((e) => e.deep >= 1);
      els.forEach((e) => { if (e.deep < 1) place(e); });
      // The road itself, with a dashed centre, stopping where the sea begins.
      c.globalAlpha = show; for (const [dy, w, a] of [[0, 2.2, 0.8], [-9, 1, 0.35]]) { c.lineWidth = w; c.strokeStyle = s.ink(a); c.beginPath(); let down = false; for (let x = -10; x <= W + 10; x += 10) { const u = cam + (x - W / 2) / k; if (u > 2010 && u < 4060) { down = false; continue; } const y = base - road(u) * k - dy; if (down) c.lineTo(x, y); else c.moveTo(x, y); down = true; } c.stroke(); }
      c.strokeStyle = line; near.forEach(place);
      // You, and whatever you are riding.
      const ride = RIDES.reduce((a, r) => (me >= r[0] ? r : a), RIDES[0]), next = RIDES[RIDES.indexOf(ride) + 1], swap = Math.min(smooth((me - ride[0]) / 55), next ? smooth((next[0] - me) / 55) : 1);
      const up = air(me), slope = Math.atan2(road(me + 12) + air(me + 12) - road(me - 12) - up, 24), still = Math.sin(t * 7) * (Math.abs(s.vel) > 20 ? 0.9 : 0.25);
      const flying = ride === RIDES[1], z = (s.small ? 1.05 : 1.25) * mix(0.3, 1, swap);
      lit = 1; c.save(); c.globalAlpha = show * clamp(swap * 1.6); c.translate(meX, base - (road(me) + air(me)) * k); c.rotate(-slope * (flying ? 0.7 : 1)); c.scale(k * z, -k * z); c.translate(0, flying ? Math.sin(t * 1.3) * 2 : still); c.strokeStyle = s.dark ? '#f6efe2' : '#231d17'; ride[2](); c.restore();
      if (flying && up > 120) { // kilometres left, counting down
        const left = Math.round((13500 * (1 - clamp((me - 1900) / 2230))) / 100) * 100; c.globalAlpha = show * smooth((up - 120) / 80); c.fillStyle = s.ink(0.85); c.font = `600 ${s.small ? 11 : 13}px ${s.mono}`; c.textAlign = 'center'; c.fillText(`${left.toLocaleString('en-US')} km to go`, meX, base - (up + 74) * k); c.strokeStyle = s.ink(0.3); c.lineWidth = 1.4; c.setLineDash([2, 9]); c.beginPath(); for (let x = meX - 80 * k; x > meX - 620 * k; x -= 14) { const u = cam + (x - W / 2) / k; if (u < 1860) break; c.lineTo(x, base - (air(u) + 20) * k); } c.stroke(); c.setLineDash([]); }
      c.globalAlpha = 1; c.textAlign = 'left';
      return true;
    },
  };
}

// ─── 17 · Globe route ───────────────────────────────────────────────
// A dotted Earth that turns from Mumbai to San Francisco as the page scrolls.
// The cursor lifts the dots and nudges the globe; a click sends out a ripple.
// Land as one bit per 1.5 degrees, from Natural Earth (public domain).
const LAND = 'AAAAAAAAAP//+f///w8AAPQDAAAAAMADAAAAAAAAAAAAAAAg3Nw//////wcAAB8AAAAAAAA4AAAAAAAAAAAAAAADgOEP/////w8AAAQAAAAAAABwAAAAAAAAAAAAAAD8Y70DAP7//wcAAAAAAMADAPD/DwD4AQAAAAAAAOADAAYAAPz//wMAAAAAAHAAAPz/AwAAAAAAAAAAAPB+8/MTAPj//wEAAAAAABjAwP///z/gAQAAAYABAAD+A+P/AOD/fwEAAAAFADDw/v///3//PwGAAPj/x9/8z47hB9D//wAAAPA/AADj/v///////7d+A/z///8Hx5+hD/D/BwAAAPz/Z/7//f//////////N/T///////+Bf/D/ASAAAP4/x////v//////////GP7//////7/wB+AfAH4AgD9++P//////////////YPD//////48AG8AfAAAAwJ////////////////9/AP7//////wP0AIAPAAAA+M////////////////8fAPyf/////wHwAwAEAAAA+I////////////////ACAPAD+P///wHwMwAAAAAAsA////////////9/YBwAAIACgP///wPgfwAAAABwAAf///////////8fAB4AACAAAP///z/gfwAAAAAwYMP///////////8HAA8AAAQAAP7////5/wMAAADMQOj///////////8HAAcAAAAAAPz////x/wcAAADs+P////////////9/AAMAAAAAAPj////7/wMAAADg/f////////////+/AAEAAAAAAOj/////DwYAAAAQ/v////////////+/AAAAAAAAAOD/////Gx4AAADg//////////////8fAAAAAAAAAOD/////HxAAAACA/////f////////+PAAAAAAAAAOD//////wAAAACA//7P/vj///////8PAAAAAAAAAOD/////EwAAAACAn/0H/Pz////////DAQAAAAAAAOD/////AQAAAAD8g/MD8Pj//////3+gAAAAAAAAAOD/////AAAAAAD8Aeb7/fH//////z8gAAAAAAAAAOD///8/AAAAAAD8AGT+//n//////xJgAAAAAAAAAMD///8/AAAAAAD8AMf8//H/////fzggAAAAAAAAAID///8fAAAAAAAQfgBo/////////zE4AAAAAAAAAAD///8fAAAAAADwfwBB////////fzAfAAAAAAAAAAD+//8HAAAAAAD4fwAA/////////4AHAAAAAAAAAAD8//8DAAAAAAD8/+OA/////////4EAAAAAAAAAAADo//8DAAAAAAD8/+///////////wEAAAAAAAAAAADg/wACAAAAAAD+//////z//////wEAAAAAAAAAAADYfwACAAAAAID///8///n//////wAAAAAAAAAAAACgfwAWAAAAAMD///9//+H//////wAAAAAAAAAAAAAAfwAAAAAAAMD///9//jPg////fwEAAAAAAAAAAAAAfgACAAAAAOD//////H/A////HwEAAAAAAAAAAAAAfAAQAAAAAOD//////f+A/+P/AgAAAAAAAAABAAAA/DAwAAAAAOD/////+T8A/sF/AgAAAAAAAAAAAAAA+B1ACwAAAOD/////8T8A/oB/AQEAAAAAAAAAAAAA4B8AAAAAAOD/////8x8AfoB/AAMAAAAAAAAAAAAAAPwAAAAAAOD/////4wcAHgD+AAEAAAAAAAAAAAAAAPgAAAAAAOD/////7wAAHAD+AQMAAAAAAAAAAAAAAMAAAAAAAOD/////HwAAHAD0AQgAAAAAAAAAAAAAAIDAAwAAAMD/////nwMAGADgAAIAAAAAAAAAAAAAAADBfgAAAID//////wMAOABAAAAAAAAAAAAAAAAAAADw/wEAAID//////wEAIAAEAAwAAAAAAAAAAAAAAADw/wMAAAD+/////wEAIAAIAAgAAAAAAAAAAAAAAADw/x8AAABM8P///wAAAAAZYAAAAAAAAAAAAAAAAADw/z8AAAAAwP//fwAAAAAaMAAAAAAAAAAAAAAAAADw/z8AAAAAwP//PwAAAAAcfAAAAAAAAAAAAAAAAAD4/z8AAAAAwP//HwAAAAAcPicAAAAAAAAAAAAAAAD8//8BAAAAwP//DwAAAAAYPoIBAAAAAAAAAAAAAAD8//8DAAAAwP//BwAAAAA4vgE6AAAAAAAAAAAAAAD8//9/AAAAgP//AwAAAABwAAL8AQAAAAAAAAAAAAD8////AQAAAP//AwAAAABAAADwEQAAAAAAAAAAAAD4////AQAAAP7/AwAAAACABwDwAwEAAAAAAAAAAAD4////AQAAAP7/AwAAAAAAUBPABAAAAAAAAAAAAADw////AAAAAP7/BwAAAAAAAAUACAAAAAAAAAAAAADw//9/AAAAAP7/BwAAAAAAAAABAAAAAAAAAAAAAADg//8/AAAAAP7/BwAAAAAAAIDHAAAAAAAAAAAAAADg//8/AAAAAP//BwEAAAAAANDDAQAAAAAAAAAAAACA//8/AAAAAP//xwEAAAAAAPjPAYAAAAAAAAAAAAAA//8/AAAAAP//4QEAAAAAAPzfAQBAAAAAAAAAAAAA/v8/AAAAAP//wAEAAAAAAP7/AwAAAAAAAAAAAAAA/v8fAAAAAP5/4AAAAAAAgP//ByAAAAAAAAAAAAAA/v8fAAAAAP7/4AAAAAAA8P//DwAAAAAAAAAAAAAA/v8DAAAAAPz/4AAAAAAA8P//HwAAAAAAAAAAAAAA/v8AAAAAAPx/YAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPw/AAAAAAAA8P//PwAAAAAAAAAAAAAA/v8AAAAAAPg/AAAAAAAA8P//PwAAAAAAAAAAAAAA/38AAAAAAPgfAAAAAAAA4P//PwAAAAAAAAAAAAAA/z8AAAAAAPAPAAAAAAAA4P//PwAAAAAAAAAAAAAA/x8AAAAAAPAHAAAAAAAA4A/+PwAAAAAAAAAAAAAA/w8AAAAAAHAAAAAAAAAA4AD0HwAAAAAAAAAAAAAA/wMAAAAAAAAAAAAAAAAAAADwDwAAAAAAAAAAAACA/wMAAAAAAAAAAAAAAAAAAADgDwAQAAAAAAAAAACA/wEAAAAAAAAAAAAAAAAAAACAAgBwAAAAAAAAAACAPwAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAACAHwAAAAAAAAAAAAAAAAAAAAAABgAIAAAAAAAAAADAHwAAAAAAAAAAAAAAAAAAAAAABgAEAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAADABwAAAAAAAAAAAAAAAAAAAAAAAIADAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADABwAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAADAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAgwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export function route(s) {
  const dots = []; const D = Math.PI / 180, vec = (lat, lon) => [Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)];
  const bits = atob(LAND), land = (r, q) => (bits.charCodeAt((r * 240 + q) >> 3) >> ((r * 240 + q) & 7)) & 1;
  for (let r = 0; r < 92; r++) { const lat = 80 - r * 1.5, n = Math.max(8, Math.round(240 * Math.cos(lat * D))); for (let j = 0; j < n; j++) { const q = Math.floor(((j + 0.5) / n) * 240); if (land(r, q)) dots.push({ v: vec(lat, -180 + ((j + 0.5) / n) * 360), up: 0, n: hash(r, j) }); } }
  // Out over India and Japan, across the Pacific.
  const WAY = [[19.1, 72.9], [26, 90], [34, 112], [41, 138], [46, 165], [46, 192], [42, 217], [37.6, 237.6]], path = [];
  for (let n = 0; n < WAY.length - 1; n++) for (let i = 0; i < 20; i++) { const t = i / 20, p = [WAY[n - 1] || WAY[n], WAY[n], WAY[n + 1], WAY[n + 2] || WAY[n + 1]]; path.push([0, 1].map((d) => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t * t + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t * t * t))); } path.push(WAY[7]);
  let lon = null, lat = 0, spin = 0, nod = 0, far = 0, cx = 0, cy = 0, R = 1, turn = null; const rings = [];
  const views = () => {
    const { W, H } = s;
    const first = s.tight ? [W * 0.36, H * 0.965 + W * 0.705, W * 0.92, 50] : [W * 0.3, H * 1.2, H * 0.72, 44];
    return s.small
      ? [first, [W * 0.84, H * 0.42, W * 0.46, 12], [W * 0.72, H * 0.6, W * 0.5, 8], [W * 0.84, H * 0.36, W * 0.46, 10], [W * 0.8, H * 0.6, W * 0.5, 10], [W * 0.8, H * 0.22, W * 0.34, 10]]
      : [first, [W * 0.83, H * 0.64, H * 0.34, 8], [W * 0.84, H * 0.6, H * 0.4, 8], [W * 0.82, H * 0.7, H * 0.36, 8], [W * 0.86, H * 0.62, H * 0.4, 8], [W * 0.83, H * 0.3, H * 0.23, 8]];
  };
  const spin3 = (v) => { const [a, b, q, r] = turn, x = v[0] * a - v[2] * b, z = v[0] * b + v[2] * a; return [x, v[1] * q - z * r, v[1] * r + z * q]; };
  const back = (x, y) => { const u = (x - cx) / R, v = -(y - cy) / R, d = u * u + v * v; if (d > 1) return null; const z = Math.sqrt(1 - d), [a, b, q, r] = turn, y1 = v * q + z * r, z1 = -v * r + z * q; return [u * a + z1 * b, y1, -u * b + z1 * a]; };
  return {
    quiet: 0.9, veil: 0.8, steps: 40,
    press(x, y) { const v = turn && back(x, y); if (v) { rings.push({ v, t: 0 }); if (rings.length > 4) rings.shift(); } },
    frame(c) {
      const { W, H, t, dt } = s, n = s.marks.length - 1, view = stage(s, views());
      const was = far; far = ease(far, s.still ? 0.04 : mix(0.05, 1, clamp(s.sy / Math.max(1, (s.marks[n].y + s.sy) - H * 0.5))), 5, dt);
      const at = (u) => { const q = clamp(u) * (path.length - 1), a = Math.min(path.length - 2, Math.floor(q)); return [0, 1].map((d) => mix(path[a][d], path[a + 1][d], q - a)); }, here = at(far);
      spin = ease(spin, s.on * clamp(s.vx / 900, -1, 1) * 16, 3, dt); nod = ease(nod, s.on * clamp(s.vy / 900, -1, 1) * 9, 3, dt);
      const lonTo = here[1] + Math.sin(t * 0.16) * 3 - spin, latTo = here[0] - view[3] + nod; if (lon === null || s.still) { lon = lonTo; lat = latTo; } lon = ease(lon, lonTo, 6, dt); lat = ease(lat, latTo, 6, dt);
      [cx, cy, R] = view; turn = [Math.cos(lon * D), Math.sin(lon * D), Math.cos(lat * D), Math.sin(lat * D)];
      if (cy - R > H + 20 || cx + R < -20 || cx - R > W + 20) return true;
      const halo = c.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.22); halo.addColorStop(0, s.acc(0)); halo.addColorStop(0.36, s.acc(s.dark ? 0.16 : 0.13)); halo.addColorStop(1, s.acc(0)); c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, R * 1.22, 0, TAU); c.fill();
      c.fillStyle = s.bg(1, s.dark ? 0.045 : 0.035); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.strokeStyle = s.ink(0.24); c.lineWidth = 1.2; c.stroke();
      c.strokeStyle = s.ink(0.085); c.lineWidth = 1; c.beginPath(); // latitude and longitude
      const thread = (get) => { let on = false; for (let q = 0; q <= 48; q++) { const [x, y, z] = spin3(get(q / 48)); if (z < 0) { on = false; continue; } const X = cx + x * R, Y = cy - y * R; if (on) c.lineTo(X, Y); else c.moveTo(X, Y); on = true; } };
      for (let a = -60; a <= 60; a += 30) thread((u) => vec(a, u * 360)); for (let a = 0; a < 360; a += 30) thread((u) => vec(-80 + u * 160, a)); c.stroke();
      const hand = s.on > 0.05 ? back(s.x, s.y) : null, bins = [[], [], [], []], z0 = clamp(R / 330, 0.62, 1.75), sun = vec(10, 150 - far * 120);
      rings.forEach((r) => { r.t += dt; }); while (rings.length && rings[0].t > 2.4) rings.shift();
      for (const d of dots) {
        const [x, y, z] = spin3(d.v); let to = 0;
        if (hand) { const q = d.v[0] * hand[0] + d.v[1] * hand[1] + d.v[2] * hand[2]; to = clamp((q - 0.955) / 0.045) * s.on; }
        for (const r of rings) { const q = Math.acos(clamp(d.v[0] * r.v[0] + d.v[1] * r.v[1] + d.v[2] * r.v[2], -1, 1)); to = Math.max(to, clamp(1 - Math.abs(q - r.t * 1.1) / 0.1) * (1 - r.t / 2.4)); }
        d.up = ease(d.up, to, to > d.up ? 16 : 4, dt); if (z < 0.03 && d.up < 0.05) continue; if (z < -0.1) continue;
        const r = R * (1 + d.up * 0.11), size = (1.5 + d.up * 1.6) * z0 * (0.55 + z * 0.5), night = d.v[0] * sun[0] + d.v[1] * sun[1] + d.v[2] * sun[2] < -0.05;
        bins[d.up > 0.12 || (night && d.n > 0.72) ? 3 : z < 0.3 ? 0 : z < 0.62 ? 1 : 2].push(cx + x * r - size / 2, cy - y * r - size / 2, size);
      }
      [s.ink(0.2), s.ink(0.38), s.ink(0.6), s.acc(0.95)].forEach((tone, q) => { c.fillStyle = tone; c.beginPath(); const l = bins[q]; for (let e = 0; e < l.length; e += 3) c.rect(l[e], l[e + 1], l[e + 2], l[e + 2]); c.fill(); });
      // The flight path, lifted off the surface: flown, then still to fly.
      const spot = (u) => { const [a, b] = at(u), v = spin3(vec(a, b)), r = R * (1 + 0.13 * Math.sin(clamp(u) * Math.PI)); return [cx + v[0] * r, cy - v[1] * r, v[2]]; };
      const trace = (a, b) => { c.beginPath(); let on = false; for (let q = 0; q <= 70; q++) { const [x, y, z] = spot(mix(a, b, q / 70)); if (z < 0.02) { on = false; continue; } if (on) c.lineTo(x, y); else c.moveTo(x, y); on = true; } c.stroke(); };
      c.strokeStyle = s.ink(0.42); c.lineWidth = 1.6; c.setLineDash([3, 8]); trace(far, 1); c.setLineDash([]); c.strokeStyle = s.acc(1); c.lineWidth = 2.8; trace(0, far);
      for (const [u, name] of [[0, 'Mumbai'], [1, 'San Francisco']]) { const [x, y, z] = spot(u); if (z < 0.05) continue; const q = mod(t * 0.7 + u * 0.5, 1); c.strokeStyle = s.acc((1 - q) * 0.8); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 5 + q * 17, 0, TAU); c.stroke(); c.fillStyle = s.acc(1); c.beginPath(); c.arc(x, y, 4.4, 0, TAU); c.fill(); c.fillStyle = s.ink(0.92); c.font = `600 ${s.small ? 12 : 14}px ${s.mono}`; const flip = x > W - 140; c.textAlign = flip ? 'right' : 'left'; c.fillText(name, x + (flip ? -13 : 13), y + (u ? -12 : 20)); c.textAlign = 'left'; }
      const [x, y, z] = spot(far), ahead = spot(Math.min(1, far + 0.012)), behind = spot(far - 0.012); if (z > 0) { c.save(); c.translate(x, y); c.rotate(Math.atan2(ahead[1] - behind[1], ahead[0] - behind[0])); const q = (s.small ? 0.8 : 1.05) * (1 + clamp(Math.abs(far - was) * 20, 0, 0.25)); c.scale(q, q); c.fillStyle = s.dark ? '#fff' : '#201a14'; c.strokeStyle = s.bg(1); c.lineWidth = 2; c.beginPath(); c.moveTo(17, 0); c.quadraticCurveTo(13, -3, 5, -3); c.lineTo(-4, -17); c.lineTo(-8, -17); c.lineTo(-4, -3); c.lineTo(-11, -2.4); c.lineTo(-15, -7); c.lineTo(-18, -7); c.lineTo(-16, 0); c.lineTo(-18, 7); c.lineTo(-15, 7); c.lineTo(-11, 2.4); c.lineTo(-4, 3); c.lineTo(-8, 17); c.lineTo(-4, 17); c.lineTo(5, 3); c.quadraticCurveTo(13, 3, 17, 0); c.closePath(); c.stroke(); c.fill(); c.restore(); }
      return true;
    },
  };
}

// ─── 25 · Sea chart ─────────────────────────────────────────────────
// An old nautical chart. Each section is an island, the ship is your place on
// the page, the compass points at the cursor, and things surface where you look.
export function chart(s) {
  const NAMES = ['', 'Isle of About', 'Cape Work', 'Career Reef', 'Skill Atoll', 'Port Contact'];
  let way = null, isles = [], roses = [], deep = [], sail = 0, needle = 0, tilt = 0, sea = null; const wake = [];
  const coast = (n, r) => Array.from({ length: 44 }, (_, q) => { const a = (q / 44) * TAU, d = r * (0.66 + noise(Math.cos(a) * 1.7 + n * 9, Math.sin(a) * 1.7 + n * 5) * 0.72); return [Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.72]; });
  const loop = (c, pts, grow = 0) => { c.beginPath(); pts.forEach(([x, y], q) => { const l = Math.hypot(x, y) || 1, u = x + (x / l) * grow, v = y + (y / l) * grow; if (q) c.lineTo(u, v); else c.moveTo(u, v); }); c.closePath(); };
  const monsters = [
    (c, u) => { for (const [x, h, a] of [[-26, 30, 0.1], [0, 44, 0.9], [25, 26, 1.9]]) { c.beginPath(); c.moveTo(x - 8, 0); c.bezierCurveTo(x - 8, -h * 1.2 * u, x + 20, -h * 1.1 * u, x + 10 + Math.sin(s.t * 2 + a) * 5, -h * 0.55 * u); c.bezierCurveTo(x + 12, -h * 0.85 * u, x + 3, -h * 0.8 * u, x + 6, 0); c.fill(); c.stroke(); } },
    (c, u) => { c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-36, -50 * u, -8, -50 * u, -12, 0); c.moveTo(2, 0); c.bezierCurveTo(2, -34 * u, 24, -34 * u, 24, 0); c.moveTo(-40, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(40, 0); c.bezierCurveTo(38, -26 * u, 44, -56 * u, 62, -50 * u); c.lineTo(74, -42 * u); c.lineTo(60, -38 * u); c.bezierCurveTo(52, -36 * u, 54, -18 * u, 54, 0); c.fill(); c.stroke(); c.beginPath(); c.arc(61, -45 * u, 1.6, 0, TAU); c.stroke(); },
    (c, u) => { c.beginPath(); c.moveTo(-40, 0); c.bezierCurveTo(-30, -34 * u, 26, -38 * u, 40, 0); c.fill(); c.stroke(); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(14, -28 * u); c.quadraticCurveTo(14 + d * 4, -56 * u, 14 + d * 17, -48 * u); c.stroke(); } c.beginPath(); c.moveTo(-38, -2); c.quadraticCurveTo(-54, -22 * u, -66, -20 * u); c.quadraticCurveTo(-56, -10 * u, -46, 0); c.stroke(); },
  ];
  const ship = (c, z) => {
    c.save(); c.scale(z, z); c.lineWidth = 1.7; c.fillStyle = s.bg(1, 0.06); c.strokeStyle = s.ink(0.92);
    c.fillStyle = s.dark ? '#8a5a34' : '#a06a3c'; c.beginPath(); c.moveTo(-30, -6); c.lineTo(-27, 7); c.quadraticCurveTo(0, 13, 24, 7); c.lineTo(36, -9); c.lineTo(20, -5); c.lineTo(-18, -5); c.lineTo(-20, -12); c.lineTo(-31, -12); c.closePath(); c.fill(); c.stroke();
    for (const [x, h] of [[-12, 42], [9, 50]]) { c.beginPath(); c.moveTo(x, -5); c.lineTo(x, -h); c.stroke(); for (const [y, w, q] of [[-h + 4, 9, 15], [-h + 21, 12, 16]]) { const puff = 6 + clamp(Math.abs(s.vel) / 300) * 6 + Math.sin(s.t * 2 + x) * 1; c.fillStyle = s.dark ? '#f4ecdc' : '#fffaf0'; c.beginPath(); c.moveTo(x - w * 0.5, y); c.quadraticCurveTo(x + w * 0.5 + puff, y + q / 2, x - w * 0.5, y + q); c.lineTo(x - w * 0.5 - 1, y); c.fill(); c.stroke(); } }
    c.fillStyle = s.acc(1); c.beginPath(); c.moveTo(9, -50); c.lineTo(9, -59); c.lineTo(-3 - Math.sin(s.t * 5) * 2, -55); c.closePath(); c.fill(); c.restore();
  };
  return {
    quiet: 0.78, veil: 0.95, steps: 30,
    layout() {
      const { W, H } = s, m = s.small ? 9 : clamp((W - 1200) / 2 * 0.5 + 6, 32, 84), tops = s.marks.map((k) => k.mid + s.sy);
      way = winding(s, m, s.tight ? [[W * 1.08, H * 0.13], [W * 0.9, H * 0.185], [W - m, H * 0.27], [W - m, H * 0.8]] : [[-50, H * 0.77], [W * 0.13, H * 0.84], [W * 0.3, H * 0.8], [W * 0.46, H * 0.91], [W * 0.68, H * 0.97], [W - m, H * 1.12]], 6, 0.62);
      isles = tops.slice(1).map((y, q) => { const right = q % 2 === 1, r = s.small ? 40 : 82; return { x: s.small ? W * (right ? 0.8 : 0.2) : W * (right ? 0.85 : 0.2), y: y + (s.small ? -6 : -8), r, n: q + 1, edge: coast(q + 1, r), name: NAMES[q + 1] }; });
      if (!s.tight) isles.push({ x: W * 0.965, y: H * 0.42, r: 64, n: 8, edge: coast(8, 64), name: '' });
      roses = [[s.small ? W * 0.925 : s.tight ? W * 0.84 : W * 0.405, s.tight ? H * 0.42 : H * 0.84, s.small ? 25 : 62]]; for (let y = H * 1.9, q = 0; y < s.doc; y += H * 1.55, q++) roses.push([q % 2 ? W * 0.9 : W * 0.1, y, s.small ? 26 : 50]);
      deep = Array.from({ length: Math.ceil(s.doc / (s.small ? 330 : 250)) }, (_, q) => ({ x: W * (0.06 + hash(q, 31) * 0.88), y: 250 + q * (s.small ? 330 : 250) + hash(q, 32) * 120, kind: q % 3, up: 0 })); sea = null;
    },
    frame(c) {
      const { W, H, sy, t, dt } = s, tone = s.ink(s.dark ? 0.42 : 0.5); if (!way) return false;
      // Rhumb lines fan out from every compass.
      c.lineWidth = 1; c.strokeStyle = s.ink(s.dark ? 0.085 : 0.11); c.beginPath(); for (const [x, y, r] of roses) { const v = y - sy; if (v < -H || v > H * 2) continue; for (let q = 0; q < 16; q++) { const a = (q / 16) * TAU + 0.02; c.moveTo(x + Math.cos(a) * r, v + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * 2600, v + Math.sin(a) * 2600); } } c.stroke();
      // Waves and soundings; the ones by the cursor roll.
      const g = s.small ? 62 : 84; sea = sea || new Map(); c.lineWidth = 1.3; c.font = `500 10px ${s.mono}`;
      for (let r = Math.floor(sy / g) - 1; r <= (sy + H) / g + 1; r++) for (let q = 0; q <= W / g; q++) { const x = (q + hash(q, r) * 0.8) * g, y = (r + hash(r, q + 9) * 0.8) * g - sy, d = Math.hypot(x - s.x, y - s.y), near = s.on * clamp(1 - d / 190); if (hash(q, r + 3) < 0.2) { c.fillStyle = s.ink(0.2 + near * 0.6); c.fillText(String(3 + Math.floor(hash(q, r + 5) * 60)), x, y); continue; } const b = near * 7 * Math.sin(t * 6 - d * 0.05), w = 7 + near * 4; c.strokeStyle = s.col(3, 0.2 + near * 0.7); c.beginPath(); c.moveTo(x - w * 2, y + b); c.quadraticCurveTo(x - w, y - w * 0.8 + b, x, y + b); c.quadraticCurveTo(x + w, y - w * 0.8 + b, x + w * 2, y + b); c.stroke(); }
      for (const e of isles) { // land, with the coast echoed in the water as old charts do
        const y = e.y - sy; if (y < -180 || y > H + 180) continue; const grow = s.still || e.y < H ? 1 : smooth((H * 1.02 - y) / (H * 0.3)); if (grow < 0.02) continue; const d = s.on * clamp(1 - Math.hypot(e.x - s.x, y - s.y) / (e.r * 1.9));
        c.save(); c.translate(e.x, y); c.scale(grow, grow); for (const [q, a] of [[16, 0.12], [11, 0.2], [6, 0.32]]) { loop(c, e.edge, q + Math.sin(t * 1.5 + q) * 1.4); c.strokeStyle = s.ink(a); c.lineWidth = 1; c.stroke(); } loop(c, e.edge); c.fillStyle = s.bg(1, 0.07); c.fill(); c.fillStyle = s.acc(0.1 + d * 0.3); c.fill(); c.strokeStyle = tone; c.lineWidth = 1.8; c.stroke();
        for (let q = 0; q < 7; q++) { const x = (hash(e.n, q) - 0.5) * e.r * 1.35, v = (hash(e.n, q + 20) - 0.5) * e.r * 0.46 - 2, h = e.r * (0.15 + hash(e.n, q + 40) * 0.13) * (1 + d * 0.5); if (q % 3 === 2) { c.beginPath(); c.moveTo(x, v); c.lineTo(x + 1, v - h); c.stroke(); for (const a of [-1, -0.4, 0.4, 1]) { c.beginPath(); c.moveTo(x + 1, v - h); c.quadraticCurveTo(x + a * h * 0.5, v - h * 1.45, x + a * h * 0.8, v - h * 0.85); c.stroke(); } } else { c.fillStyle = s.bg(1, 0.07); c.beginPath(); c.moveTo(x - h * 0.9, v); c.lineTo(x, v - h); c.lineTo(x + h * 0.9, v); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x, v - h); c.lineTo(x + h * 0.22, v - h * 0.3); c.stroke(); } }
        if (e.name) { c.fillStyle = s.ink(0.88); c.font = `italic 600 ${s.small ? 12 : 16}px Georgia, serif`; c.textAlign = 'center'; c.fillText(e.name, e.r * (e.x < W / 2 ? 0.3 : -0.3), -e.r * 0.62 - (s.small ? 14 : 20)); c.textAlign = 'left'; }
        if (e.n === 5) { c.strokeStyle = s.acc(1); c.lineWidth = 4; c.beginPath(); c.moveTo(-9, -6); c.lineTo(9, 10); c.moveTo(9, -6); c.lineTo(-9, 10); c.stroke(); } c.restore();
      }
      for (const e of deep) { // hidden until you come close
        const y = e.y - sy; if (y < -80 || y > H + 80) { e.up = 0; continue; } const to = s.on * (Math.hypot(e.x - s.x, y - s.y) < 150 ? 1 : 0); e.up = ease(e.up, to, to > e.up ? 5 : 2, dt); if (e.up < 0.02) continue;
        c.save(); c.translate(e.x, y); c.beginPath(); c.rect(-100, -90, 200, 90); c.clip(); c.fillStyle = s.bg(1, 0.1); c.strokeStyle = s.acc(0.95); c.lineWidth = 2; c.translate(0, (1 - e.up) * 46); monsters[e.kind](c, 1); c.restore(); c.strokeStyle = s.col(3, e.up * 0.8); c.lineWidth = 1.5; for (const q of [-1, 0, 1]) { c.beginPath(); c.ellipse(e.x + q * 30, y + 2, 17 + Math.sin(t * 3 + q) * 3, 3.5, 0, 0, TAU); c.stroke(); }
      }
      // The course, dashed: bold where you have been.
      const seen = way.line.filter((p) => p.y > sy - 60 && p.y < sy + H + 60), goal = way.at(sy, s.tight ? W * 0.19 : W * 0.24); sail = s.still || !sail ? goal : ease(sail, goal, 4, dt); const dash = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash([9, 9]); c.lineDashOffset = 0; c.beginPath(); let prev = null; for (const p of seen) { if (p.a < a || p.a > b) { prev = null; continue; } if (prev && p.a - prev.a < 30) c.lineTo(p.x, p.y - sy); else { c.moveTo(p.x, p.y - sy); c.lineDashOffset = p.a; } prev = p; } c.stroke(); c.setLineDash([]); };
      dash(sail, 1e9, s.ink(0.25), 1.5); dash(0, sail, s.acc(0.9), 2.6);
      const P = way.line[Math.min(way.line.length - 1, Math.max(0, Math.round(sail / 6)))];
      for (let q = roses.length - 1; q >= 0; q--) { // the compass: needle to the cursor, or to the ship
        const [x, y, r] = roses[q], v = y - sy; if (v < -r * 2 || v > H + r * 2) continue; const tx = s.on > 0.3 ? s.x : P.x, ty = s.on > 0.3 ? s.y : P.y - sy, want = Math.atan2(ty - v, tx - x); if (!q || Math.abs(v - H / 2) < H * 0.6) { const d = mod(want - needle + Math.PI, TAU) - Math.PI; needle = s.still ? -0.7 : needle + (tilt = ease(tilt, d * 6, 7, dt)) * dt; }
        c.fillStyle = s.bg(1, 0.03); c.strokeStyle = tone; c.lineWidth = 1.5; c.beginPath(); c.arc(x, v, r, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(x, v, r * 0.86, 0, TAU); c.stroke(); c.beginPath(); for (let n = 0; n < 32; n++) { const a = (n / 32) * TAU; c.moveTo(x + Math.cos(a) * r * 0.86, v + Math.sin(a) * r * 0.86); c.lineTo(x + Math.cos(a) * r * (n % 4 ? 0.8 : 0.72), v + Math.sin(a) * r * (n % 4 ? 0.8 : 0.72)); } c.stroke();
        for (let n = 0; n < 8; n++) { const a = (n / 8) * TAU, l = r * (n % 2 ? 0.44 : 0.68); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x, v); c.lineTo(x + Math.cos(a + d * 0.39) * r * 0.2, v + Math.sin(a + d * 0.39) * r * 0.2); c.lineTo(x + Math.cos(a) * l, v + Math.sin(a) * l); c.closePath(); c.fillStyle = d > 0 ? s.ink(0.34) : s.bg(1, 0.05); c.fill(); c.lineWidth = 1; c.stroke(); } }
        c.save(); c.translate(x, v); c.rotate(needle); c.fillStyle = s.acc(1); c.beginPath(); c.moveTo(r * 0.8, 0); c.lineTo(0, -r * 0.09); c.lineTo(0, r * 0.09); c.fill(); c.fillStyle = s.ink(0.75); c.beginPath(); c.moveTo(-r * 0.6, 0); c.lineTo(0, -r * 0.09); c.lineTo(0, r * 0.09); c.fill(); c.restore(); c.fillStyle = s.bg(1, 0.2); c.beginPath(); c.arc(x, v, r * 0.07, 0, TAU); c.fill(); c.stroke();
      }
      const lean = clamp(s.vel / 1600, -0.3, 0.3) + Math.sin(t * 1.3) * 0.05, z = s.small ? 0.6 : 1.06; c.save(); c.translate(P.x, P.y - sy + Math.sin(t * 1.7) * 2); c.scale(P.dx < -0.25 ? -1 : 1, 1); c.rotate(lean); ship(c, z); c.restore();
      if (Math.abs(s.vel) > 30 && !s.still) { const q = wake[wake.length - 1]; if (!q || Math.hypot(q.x - P.x, q.y - P.y) > 16) wake.push({ x: P.x, y: P.y, t }); } while (wake.length && t - wake[0].t > 1.6) wake.shift(); for (const w of wake) { const u = (t - w.t) / 1.6; c.strokeStyle = s.col(3, (1 - u) * 0.6); c.lineWidth = 1.4; c.beginPath(); c.ellipse(w.x, w.y - sy + 8, 6 + u * 20, 2 + u * 5, 0, 0, TAU); c.stroke(); }
      return true;
    },
  };
}
