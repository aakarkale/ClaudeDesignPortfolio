// Backdrops you can play: word hunt, stadium crowd, dominoes, bug sweep, knitwear.
import { AK_DATA } from './data.js';
import { TAU, clamp, mix, smooth, mod, hash, ease, noise, inside, walk, curve, sheet } from './backdrop-kit.js';

// ── Word hunt ─────────────────────────────────────────────────────────
// A word search the length of the page. Scrolling shuffles every letter
// except the hidden words, so they are the ones that hold still.
export function words(s) {
  const plain = (v) => v.toUpperCase().replace(/[^A-Z]/g, '');
  const lists = () => [
    ['PRODUCT', 'MUMBAI', 'DRONE', 'MARATHON', 'SANFRANCISCO', 'CAMERA', 'HELLO', 'LABYRINTH', 'CURIOUS'],
    ['CURIOUS', 'BUILDER', 'RUNNER', 'PILOT', 'MUMBAI', 'STORY', 'USERS', 'SHIPPED'],
    AK_DATA.projects.map((p) => plain(p.title || p.name || '')).filter((w) => w.length > 3 && w.length < 15),
    ['ROADMAP', 'DISCOVERY', 'LAUNCH', 'METRICS', 'STRATEGY', 'RESEARCH', 'BACKLOG', 'PATENT', 'SPRINT', 'VISION'],
    ['FIGMA', 'JIRA', 'NOTION', 'TABLEAU', 'CURSOR', 'REPLIT', 'VERCEL', 'MIXPANEL', 'AIRTABLE', 'GITHUB'],
    ['SAYHI', 'COFFEE', 'EMAIL', 'LINKEDIN', 'COLLAB', 'THANKS'],
  ];
  const ABC = 'ABCDEFGHIJKLMNOPRSTUVWYZ';
  let cell = 36, cols = 0, x0 = 0, placed = [], owner = new Map(), last = 's', settle = 0, tip = 0;
  const key = (r, c) => r * 400 + c;
  const spot = (w, k) => [x0 + (w.c + w.dc * k + 0.5) * cell, (w.r + w.dr * k + 0.5) * cell - s.sy];
  const find = (w) => { if (!w.at) w.at = s.t; };
  const clearOf = (w) => { let hit = 0; for (let k = 0; k < w.text.length; k++) { const [x, y] = spot(w, k); if (x < 8 || x > s.W - 8 || y < 80 || y > s.H - 40) return 9; if (s.text.some((b) => inside(b, x, y, 16)) || s.ledges.some((b) => inside(b, x, y, 6)) || (s.photo && inside(s.photo, x, y, 34))) hit++; } return hit / w.text.length; };
  return {
    quiet: 0.72,
    steps: 60,
    layout() {
      cell = s.small ? 30 : 38; cols = Math.ceil(s.W / cell) + 1; x0 = (s.W - cols * cell) / 2;
      const had = new Map(placed.filter((w) => w.at).map((w) => [`${w.text}${w.sec}${w.n}`, w.at]));
      placed = []; owner = new Map();
      const all = lists();
      s.marks.forEach((m, sec) => {
        const r0 = Math.ceil((m.y + s.sy) / cell) + (sec ? 0 : 2), r1 = Math.floor((sec === 0 ? Math.min(m.h, s.H) : m.h) / cell) + Math.ceil((m.y + s.sy) / cell) - 1;
        const count = Math.round((r1 - r0) / (s.small ? 4.5 : 3)) + (sec ? 0 : 2);
        for (let n = 0; n < count; n++) {
          const text = all[sec][n % all[sec].length];
          let best = null;
          for (let q = 0; q < 26; q++) {
            const h = (v) => hash(n * 7.3 + q * 1.7 + sec * 31, v), [dr, dc] = [[0, 1], [1, 0], [1, 1], [0, 1], [-1, 1]][Math.floor(h(1) * 5)];
            const L = text.length - 1, spanC = L * dc, spanR = Math.abs(L * dr), room = cols - 2 - spanC, tall = r1 - r0 - spanR;
            if (room < 1 || tall < 1) continue;
            const c = 1 + Math.floor(h(2) * room), r = (dr < 0 ? r0 + spanR : r0) + Math.floor(h(3) * tall);
            let ok = true; for (let k = 0; k <= L; k++) if (owner.has(key(r + dr * k, c + dc * k))) { ok = false; break; }
            if (!ok) continue;
            const w = { text, r, c, dr, dc, sec, n }, bad = sec ? 0 : clearOf(w);
            if (!best || bad < best.bad) best = { w, bad };
            if (bad === 0) break;
          }
          if (!best || (sec === 0 && best.bad > 0.4)) continue;
          best.w.at = had.get(`${text}${sec}${n}`) || 0;
          placed.push(best.w);
          for (let k = 0; k < text.length; k++) owner.set(key(best.w.r + best.w.dr * k, best.w.c + best.w.dc * k), [best.w, k]);
        }
      });
    },
    frame(c) {
      const { W, H, sy, dt } = s, r0 = Math.floor(sy / cell) - 1, r1 = r0 + Math.ceil(H / cell) + 2;
      settle = Math.abs(s.vel) < 40 ? settle + dt : 0;
      const mc = Math.floor((s.x - x0) / cell), mr = Math.floor((s.y + sy) / cell), under = s.on > 0.5 && owner.get(key(mr, mc));
      if (under) find(under[0]);
      // One is circled for you in each section: a hint, and what phones see.
      if (settle > 0.35 && settle < 2 && s.sec !== last && s.t > 1) { const near = placed.filter((w) => !w.at).map((w) => [clearOf(w), w]).filter((q) => q[0] < 0.5).sort((a, b) => a[0] - b[0]); if (near.length) { last = s.sec; find(near[0][1]); } }
      let moving = Math.abs(s.vel) > 2 || s.t < 2.5 || settle < 0.6;
      for (const w of placed) {
        if (!w.at) continue;
        const u = smooth((s.t - w.at) / 0.6); if (u < 1) moving = true;
        const a = spot(w, 0), z = spot(w, w.text.length - 1), bx = mix(a[0], z[0], u), by = mix(a[1], z[1], u);
        if (Math.max(a[1], z[1]) < -60 || Math.min(a[1], z[1]) > H + 60) continue;
        const g = Math.atan2(z[1] - a[1], z[0] - a[0]), q = cell * 0.47;
        c.beginPath(); c.arc(a[0], a[1], q, g + Math.PI / 2, g + Math.PI * 1.5); c.arc(bx, by, q, g - Math.PI / 2, g + Math.PI / 2); c.closePath();
        c.fillStyle = s.acc(0.1); c.fill(); c.strokeStyle = s.acc(0.85); c.lineWidth = 1.6; c.stroke();
      }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 ${Math.round(cell * 0.44)}px ${s.mono}`;
      const churn = sy * 0.022, near = [];
      c.fillStyle = s.ink(s.dark ? 0.27 : 0.34);
      for (let r = r0; r <= r1; r++) for (let q = 0; q < cols; q++) {
        const o = owner.get(key(r, q)), x = x0 + (q + 0.5) * cell, y = (r + 0.5) * cell - sy, h = hash(r, q);
        const ch = o ? o[0].text[o[1]] : ABC[Math.floor(h * 24 + Math.floor(churn * (0.4 + hash(q, r)) + h * 9)) % 24];
        const e = s.on * Math.exp(-((x - s.x) ** 2 + (y - s.y) ** 2) / 9000), on = o && o[0].at && s.t - o[0].at > (o[1] / o[0].text.length) * 0.5;
        if (e > 0.06 || on) near.push([ch, x, y, e, on, o]); else c.fillText(ch, x, y);
      }
      for (const [ch, x, y, e, on, o] of near) { const z = 1 + e * 0.5; c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = on ? s.acc(1) : s.ink(0.28 + e * (o ? 0.72 : 0.46)); c.fillText(ch, 0, 0); c.restore(); }
      c.textBaseline = 'alphabetic';
      return moving || s.speed > 4;
    },
  };
}

// ── Stadium ───────────────────────────────────────────────────────────
// A full stand of fans with cards. Move and they do a wave; scroll and the
// next section's name comes up through the crowd.
const GLYPHS = { A: '0111010001100011111110001', B: '1111010001111101000111110', C: '0111110000100001000001111', E: '1111110000111101000011111', H: '1000110001111111000110001', I: '1111100100001000010011111', K: '1000110010111001001010001', L: '1000010000100001000011111', N: '1000111001101011001110001', O: '0111010001100011000101110', R: '1111010001111101001010001', S: '0111110000011100000111110', T: '1111100100001000010000100', U: '1000110001100011000101110', W: '1000110001101011101110001', Y: '1000101010001000010000100', ' ': '0000000000000000000000000' };
export function crowd(s) {
  const NAMES = ['HELLO', 'ABOUT', 'WORK', 'CAREER', 'SKILLS', 'SAY HI'];
  let cell = 18, cols = 0, rows = 0, x0 = 0, up = null, hue = null, stand = null, bold = 1; const waves = []; let walked = 0;
  const wave = (x, y, k = 1) => { waves.push({ x, y, t: s.t, k }); if (waves.length > 7) waves.shift(); };
  return {
    quiet: 0.8,
    steps: 26,
    press: (x, y) => wave(x, y, 1.6),
    layout() {
      cell = s.small ? 9.6 : 17; cols = Math.ceil(s.W / cell); rows = Math.ceil(s.H / cell) + 1; x0 = (s.W - cols * cell) / 2; bold = s.small ? 1 : 2;
      up = new Float32Array(cols * rows); hue = new Uint8Array(cols * rows);
      stand = document.createElement('canvas'); stand.width = s.W * s.dpr; stand.height = s.H * s.dpr;
      const g = stand.getContext('2d'); g.scale(s.dpr, s.dpr); g.fillStyle = s.ink(s.dark ? 0.15 : 0.19); g.beginPath();
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { // everyone's head and shoulders
        const x = x0 + (q + 0.5) * cell, y = (r + 0.5) * cell, z = cell / 17;
        g.moveTo(x + 2.9 * z, y - 2 * z); g.arc(x, y - 2 * z, 2.9 * z, 0, TAU); g.moveTo(x + 5 * z, y + 7 * z); g.arc(x, y + 7 * z, 5 * z, 0, Math.PI, true);
      }
      g.fill();
      if (!waves.length) { wave(-40, s.H * 0.7, 1.2); waves[0].t = s.t + 0.5; }
    },
    frame(c) {
      const { W, H, t, dt } = s, big = cell * 5.6, fast = clamp(Math.abs(s.vel) / 1500);
      walked += s.speed * dt * s.on; if (walked > 260) { walked = 0; wave(s.x, s.y, 0.85); }
      c.drawImage(stand, 0, 0, W, H);
      // Section names run through the crowd as the page moves under them.
      const signs = s.marks.map((m, k) => {
        if (!k) return null;
        const text = NAMES[k], z = k === 1 ? bold : 1, w = text.length * 6 * z - z, h = 5 * z; // only the first gap is tall enough for the big letters
        return { text, z, w, h, c0: Math.round((cols - w) / 2), r0: Math.round(m.mid / cell - h / 2) };
      }).filter((g) => g && g.r0 < rows + 2 && g.r0 + g.h > -2);
      const hello = s.hero < 0.3 ? smooth((t - 1) * 1.4) * smooth((4.6 - t) * 1.4) : 0;
      if (!s.small && (hello > 0.05 || s.still)) { // centred in the room left of the photo, if there is one
        const side = s.photo && s.photo.x > W * 0.4, room = side ? s.photo.x / cell : cols, z = room > 62 ? 2 : 1, w = 29 * z;
        signs.push({ text: 'HELLO', z, w, h: 5 * z, c0: Math.round((room - w) / 2), r0: Math.round(rows * (s.small ? 0.95 : 0.82)) - 3 * z });
      }
      let busy = fast > 0.01 || t < 5; const sets = [[], [], [], []];
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const i = r * cols + q, x = x0 + (q + 0.5) * cell, y = (r + 0.5) * cell; let to = 0, tone = 0;
        for (const w of waves) { const age = t - w.t; if (age < 0) continue; const d = Math.hypot(x - w.x, y - w.y) - age * 560, f = Math.exp(-(d * d) / 1500) * clamp(1.5 - age * 0.62) * w.k; if (f > to) to = f; }
        if (s.on > 0.05) { const d = Math.hypot(x - s.x, y - s.y); if (d < big) { to = Math.max(to, (1 - d / big) * 1.5 * s.on); tone = 3; } }
        if (fast > 0.05) { const b = Math.sin((y + s.sy * 0.9) / 62 + Math.sin(x / 210) * 0.8); if (b > 0.55) to = Math.max(to, (b - 0.4) * 1.3 * fast); }
        for (const g of signs) {
          const gr = Math.floor((r - g.r0) / g.z), gq = Math.floor((q - g.c0) / g.z);
          if (r < g.r0 - 1 || r > g.r0 + g.h || q < g.c0 - 1 || q > g.c0 + g.w) continue;
          to *= 0.25; if (gr < 0 || gr > 4 || gq < 0 || r < g.r0 || q < g.c0) continue;
          const ch = g.text[Math.floor(gq / 6)], col = gq % 6; if (ch && col < 5 && GLYPHS[ch][gr * 5 + col] === '1') { to = 1.15; tone = 1; }
        }
        to = clamp(to, 0, 1.15); const was = up[i]; up[i] = ease(was, to, to > was ? 17 : 8, dt); if (Math.abs(up[i] - was) > 0.002) busy = true;
        if (to > was || tone === 1) hue[i] = tone === 1 ? 1 : tone === 3 ? 3 : hash(r * 3, q) > 0.86 ? 2 : 0;
        if (up[i] > 0.05) sets[hue[i]].push(x, y, up[i]);
      }
      const fills = [s.ink(s.dark ? 0.5 : 0.42), s.acc(1), s.col(1, 0.9), s.acc(0.9)];
      sets.forEach((list, k) => { // a raised card swings up from below
        if (!list.length) return; c.fillStyle = fills[k]; c.beginPath();
        for (let n = 0; n < list.length; n += 3) { const f = list[n + 2], w = cell * 0.8, h = cell * 0.84 * Math.min(1, f); c.rect(list[n] - w / 2, list[n + 1] + cell * 0.36 - h - cell * 0.16 * f, w, h); }
        c.fill();
      });
      return busy || waves.some((w) => t - w.t < 2.6);
    },
  };
}

// ── Dominoes ──────────────────────────────────────────────────────────
// One run from the top of the page to the bottom. Scrolling is the push:
// scroll back and they stand up again. Nudge them with the cursor too.
export function dominoes(s) {
  let run = [], front = 0, gap = 17, size = 1; const pokes = [];
  return {
    quiet: 0.8,
    steps: 1,
    press(x, y) { let b = null; run.forEach((d, i) => { const e = Math.hypot(d.x - x, d.y - s.sy - y); if (e < 90 && (!b || e < b[1])) b = [i, e]; }); if (b) pokes.push({ i: b[0], t: s.t }); },
    layout() {
      const { W, H } = s, m = s.small ? 7 : clamp((W - 1200) / 2 * 0.5 + 8, 34, 90), tops = s.marks.map((k) => k.mid + s.sy);
      size = s.small ? 0.74 : 1; gap = 17 * size;
      const pts = s.small ? [[W * 0.5, 70], [W - 22, H * 0.16], [W - 20, H * 0.5], [W * 0.62, H * 0.575], [20, H * 0.63], [20, H * 0.86], [W * 0.4, H * 0.985]]
        : [[W * 0.43, -40], [W * 0.5, H * 0.1], [W * 0.66, H * 0.19], [W * 0.6, H * 0.45], [W * 0.5, H * 0.6], [W * 0.62, H * 0.8], [W * 0.45, H * 0.93], [W * 0.24, H * 0.845], [m, H * 0.93]];
      let side = s.small ? 1 : -1;
      const wall = (d) => (d > 0 ? W - m : m), end = s.doc - 120;
      for (let k = 1; k < tops.length; k++) {
        const T = tops[k], from = pts[pts.length - 1][1];
        const B = s.small ? 26 : 62; side = k === 1 && s.small ? 1 : side;
        if (T - 160 > from) for (let y = from + 190; y < T - 170; y += 210) pts.push([wall(side) + Math.sin(y * 0.01) * (s.small ? 3 : 11), y]);
        pts.push([mix(wall(side), W / 2, 0.06), T - B - 46], [mix(wall(side), W / 2, 0.5), T - B * 0.35], [W / 2, T], [mix(wall(-side), W / 2, 0.5), T + B * 0.35], [mix(wall(-side), W / 2, 0.06), T + B + 46]);
        side = -side;
      }
      for (let y = pts[pts.length - 1][1] + 200; y < end; y += 210) pts.push([wall(side), y]);
      run = walk(curve(pts), gap).filter((d) => d.y < end);
      let deep = -1e9; run.forEach((d) => { deep = Math.max(deep, d.y); d.reach = deep; d.w = d.w || 0; });
    },
    frame(c) {
      const { H, sy, t, dt } = s, line = s.still ? 0 : sy + H * 0.64 * smooth(sy / 260);
      let goal = 0; while (goal < run.length && run[goal].reach < line) goal++;
      if (sy < 4) goal = 0;
      const pace = Math.max(95, Math.abs(goal - front) * 3.4) * dt; front = goal > front ? Math.min(goal, front + pace) : Math.max(goal, front - pace);
      let busy = Math.abs(goal - front) > 0.01;
      for (let k = pokes.length - 1; k >= 0; k--) if (t - pokes[k].t > 4.2) pokes.splice(k, 1);
      if (pokes.length) busy = true;
      const big = 30 * size, half = 9.5 * size, thick = 5.5 * size, view = [];
      run.forEach((d, i) => { if (d.y > sy - 50 && d.y < sy + H + 60) view.push([d, i]); });
      view.sort((a, b) => a[0].y - b[0].y);
      const face = s.dark ? '#3b3a3c' : '#fffdf8', edge = s.dark ? '#1d1d1f' : '#ddd0ba', pip = s.ink(s.dark ? 0.75 : 0.7), rim = s.ink(s.dark ? 0.42 : 0.45);
      for (const [d, i] of view) {
        const x = d.x, y = d.y - sy; let f = smooth((front - i) / 5);
        for (const p of pokes) { const n = i - p.i, age = t - p.t; if (n >= 0 && n < 46) f = Math.max(f, smooth((age * 52 - n) / 5) * (1 - smooth((age * 30 - 55 - n) / 6))); }
        if (s.on > 0.3) { const e = Math.hypot(x - s.x, y - 14 - s.y); if (e < 20 && s.speed > 60 && f < 0.1 && !pokes.some((p) => t - p.t < 1.2 && Math.abs(p.i - i) < 30)) pokes.push({ i, t }); d.to = e < 74 ? (1 - e / 74) * Math.sin(t * 16 + i) * 0.13 * clamp(s.speed / 300) : 0; } else d.to = 0;
        d.w = ease(d.w, d.to, 12, dt); if (Math.abs(d.w) > 0.003) busy = true;
        const th = f * 1.24 + d.w, sn = Math.sin(th), cs = Math.cos(th), nx = -d.dy * half, ny = d.dx * half * 0.8;
        const ux = d.dx * big * sn, uy = d.dy * big * sn * 0.8 - big * cs, bx = -d.dx * thick * cs, by = -d.dy * thick * cs * 0.8 - thick * sn;
        const F = [[x + nx, y + ny], [x - nx, y - ny], [x - nx + ux, y - ny + uy], [x + nx + ux, y + ny + uy]], B = F.map(([a, b]) => [a + bx, b + by]);
        const poly = (q, fill) => { c.beginPath(); q.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); };
        c.strokeStyle = rim; c.lineWidth = 1;
        const seen = d.dy * cs - sn > 0, hot = i % 12 === 5;
        const near = seen ? F : B, far = seen ? B : F, tint = hot ? s.acc(1) : face;
        poly(far, edge); poly([F[3], F[2], B[2], B[3]], edge); poly(d.dx > 0 === d.dy * nx < 0 ? [F[0], F[3], B[3], B[0]] : [F[1], F[2], B[2], B[1]], edge); poly(near, tint);
        const at = (u, v) => [mix(mix(near[0][0], near[1][0], u), mix(near[3][0], near[2][0], u), v), mix(mix(near[0][1], near[1][1], u), mix(near[3][1], near[2][1], u), v)];
        c.strokeStyle = hot ? 'rgba(0,0,0,.45)' : pip; c.beginPath(); c.moveTo(...at(0.16, 0.5)); c.lineTo(...at(0.84, 0.5)); c.stroke();
        c.fillStyle = hot ? 'rgba(0,0,0,.65)' : pip;
        for (const [n, v] of [[1 + (i % 3), 0.75], [1 + ((i * 7) % 3), 0.25]]) for (let q = 0; q < n; q++) { const [a, b] = at(n === 1 ? 0.5 : mix(0.26, 0.74, q / (n - 1)), v + (n === 1 ? 0 : mix(-0.1, 0.1, q / (n - 1)))); c.beginPath(); c.arc(a, b, 1.35 * size, 0, TAU); c.fill(); }
      }
      return busy || s.on > 0.01;
    },
  };
}

// ── Bug sweep ─────────────────────────────────────────────────────────
// Minesweeper, except they are bugs and nobody loses. Hover to clear safe
// tiles, pass over a bug to flag it, click the flag and it runs for it.
export function bugs(s) {
  const open = new Map(), flag = new Map(), runners = []; let cell = 36, cols = 0, x0 = 0, home = 0, lastKey = '';
  const K = (r, q) => r * 300 + q, isBug = (r, q) => q >= 0 && q < cols && hash(r * 1.31 + 5, q * 2.17) < 0.15;
  const count = (r, q) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && isBug(r + a, q + b)) n++; return n; };
  const clear = (r, q, wait = 0) => { // opening a blank tile opens its neighbours, as it should
    const seen = new Set([K(r, q)]), line = [[r, q, 0]];
    while (line.length && seen.size < 90) { const [a, b, d] = line.shift(), k = K(a, b); if (!open.has(k)) open.set(k, s.t + wait + d * 0.045); if (count(a, b)) continue; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const n = K(a + u, b + v); if (b + v < 0 || b + v >= cols || seen.has(n) || isBug(a + u, b + v)) continue; seen.add(n); line.push([a + u, b + v, d + 1]); } }
  };
  return {
    quiet: 0.72,
    steps: 40,
    layout() { const w = s.small ? 30 : 38; if (w !== cell || !cols) { open.clear(); flag.clear(); } cell = w; cols = Math.ceil(s.W / cell); x0 = (s.W - cols * cell) / 2; home = Math.ceil(s.H / cell); if (!open.size) for (const [u, v] of [[0.5, 0.82], [0.9, 0.9], [0.2, 0.96], [0.56, 0.3]]) { const r = Math.floor(home * v), q = Math.floor(cols * u); for (let e = 0; e < 6; e++) if (!isBug(r, q + e) && !count(r, q + e)) { clear(r, q + e, 0.6 + u); break; } } },
    press(x, y) { const r = Math.floor((y + s.sy) / cell), q = Math.floor((x - x0) / cell), k = K(r, q); if (isBug(r, q)) { if (!open.has(k)) { open.set(k, s.t); runners.push({ x, y: y + s.sy, a: Math.random() * TAU, t: 0 }); } } else clear(r, q); },
    frame(c) {
      const { W, H, sy, t, dt } = s, r0 = Math.floor(sy / cell) - 1, r1 = r0 + Math.ceil(H / cell) + 2; let busy = Math.abs(s.vel) > 2 || t < 2.5;
      const mr = Math.floor((s.y + sy) / cell), mq = Math.floor((s.x - x0) / cell), at = `${mr} ${mq}`;
      if (s.on > 0.5 && at !== lastKey) { lastKey = at; const k = K(mr, mq); if (isBug(mr, mq)) { if (!flag.has(k)) flag.set(k, t); } else if (!open.has(k)) clear(mr, mq); busy = true; }
      const G = cell * 0.5, tiles = [], nums = [], pops = [], flags = [];
      for (let r = r0; r <= r1; r++) for (let q = 0; q < cols; q++) {
        const k = K(r, q), x = x0 + q * cell + G, y = r * cell + G - sy, bug = isBug(r, q);
        if (r > home && y < H * 0.84 && !open.has(k) && !bug && noise(r * 0.17 + 9, q * 0.17) > 0.56) { open.set(k, t + hash(r, q) * 0.5); busy = true; }
        const o = open.get(k), age = o === undefined ? -1 : t - o;
        if (age < 0) { tiles.push(x, y, s.on * Math.exp(-((x - s.x) ** 2 + (y - s.y) ** 2) / 7000)); if (o !== undefined) busy = true; } else { if (age < 0.3) { pops.push(x, y, age / 0.3); busy = true; } if (bug) nums.push([x, y, -1]); else { const n = count(r, q); if (n) nums.push([x, y, n]); } }
        const f = flag.get(k); if (f !== undefined && age < 0) { flags.push([x, y, clamp((t - f) / 0.35)]); if (t - f < 0.4) busy = true; }
      }
      const E = cell * 0.44, R = cell * 0.16; // covered tiles, with a lit top edge
      c.beginPath(); for (let n = 0; n < tiles.length; n += 3) c.roundRect(tiles[n] - E, tiles[n + 1] - E, E * 2, E * 2, R); c.fillStyle = s.ink(s.dark ? 0.055 : 0.06); c.fill();
      c.beginPath(); for (let n = 0; n < tiles.length; n += 3) { const x = tiles[n], y = tiles[n + 1]; c.moveTo(x - E, y + E - R); c.lineTo(x - E, y - E + R); c.quadraticCurveTo(x - E, y - E, x - E + R, y - E); c.lineTo(x + E - R, y - E); } c.strokeStyle = s.dark ? s.ink(0.22) : 'rgba(255,255,255,.95)'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); for (let n = 0; n < tiles.length; n += 3) { const x = tiles[n], y = tiles[n + 1]; c.moveTo(x + E, y - E + R); c.lineTo(x + E, y + E - R); c.quadraticCurveTo(x + E, y + E, x + E - R, y + E); c.lineTo(x - E + R, y + E); } c.strokeStyle = s.dark ? 'rgba(0,0,0,.8)' : s.ink(0.24); c.stroke();
      for (let n = 0; n < tiles.length; n += 3) if (tiles[n + 2] > 0.04) { c.fillStyle = s.ink(tiles[n + 2] * 0.16); c.beginPath(); c.roundRect(tiles[n] - E, tiles[n + 1] - E - 2 * tiles[n + 2], E * 2, E * 2, R); c.fill(); }
      for (let n = 0; n < pops.length; n += 3) { const u = pops[n + 2], e = E * (1 + u * 0.35); c.strokeStyle = s.acc((1 - u) * 0.7); c.lineWidth = 1.4; c.beginPath(); c.roundRect(pops[n] - e, pops[n + 1] - e, e * 2, e * 2, R); c.stroke(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(cell * 0.42)}px ${s.mono}`;
      for (const [x, y, n] of nums) { if (n < 0) { c.fillStyle = s.col(4, 0.95); c.fillText('✓', x, y + 1); continue; } c.fillStyle = s.col([3, 4, 1, 2, 0][(n - 1) % 5], 0.72); c.fillText(n, x, y + 1); }
      c.textBaseline = 'alphabetic';
      for (const [x, y, u] of flags) { const z = (cell / 38) * (1 + Math.sin(u * Math.PI) * 0.45) * smooth(u * 2.5); c.save(); c.translate(x, y); c.scale(z, z); c.strokeStyle = s.ink(0.85); c.lineWidth = 1.8; c.beginPath(); c.moveTo(-4, 11); c.lineTo(-4, -11); c.stroke(); c.fillStyle = s.acc(1); c.beginPath(); c.moveTo(-4, -11); c.lineTo(9, -6); c.lineTo(-4, -1); c.closePath(); c.fill(); c.restore(); }
      for (let n = runners.length - 1; n >= 0; n--) {
        const b = runners[n]; b.t += dt; busy = true; b.a += Math.sin(b.t * 7 + n) * 3.4 * dt; const v = 190 + b.t * 60; b.x += Math.cos(b.a) * v * dt; b.y += Math.sin(b.a) * v * dt; if (b.t > 7) { runners.splice(n, 1); continue; }
        c.save(); c.translate(b.x, b.y - sy); c.rotate(b.a); c.strokeStyle = s.ink(0.85); c.lineWidth = 1.5; c.beginPath(); for (const q of [-5, 0, 5]) for (const w of [-1, 1]) { c.moveTo(q, w * 4); c.lineTo(q + Math.sin(b.t * 32 + q * w) * 4, w * 12); } c.stroke();
        c.fillStyle = s.acc(1); c.beginPath(); c.ellipse(0, 0, 10, 7, 0, 0, TAU); c.fill(); c.fillStyle = s.dark ? '#f4efe6' : '#221a12'; c.beginPath(); c.arc(10, 0, 4, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(7, 0); c.stroke(); c.restore();
      }
      return busy || s.speed > 4 || s.on > 0.02 && s.on < 0.98;
    },
  };
}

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
