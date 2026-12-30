// ====================================================================
// Dot art — one live dot-matrix artwork per project.
// A single renderer draws a grid of dots whose radius follows a "field":
// a small function of position and time that sketches what the project is
// about (a rising chart, a voice waveform, a heartbeat …). Only the open
// project animates; the rest hold a still frame.
// ====================================================================
const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const bump = (d, w) => Math.exp(-(d * d) / (w * w));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = clamp01(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
};

// Fields take x in [0, a] (a = aspect ratio), y in [0, 1] from the top, u =
// x / a, and t in seconds. They return a dot size from 0 to 1. The subject
// stays in the upper two thirds, since the copy sits along the bottom.
const NODES = [[0.16, 0.3], [0.36, 0.14], [0.4, 0.5], [0.6, 0.3], [0.8, 0.16], [0.84, 0.48], [0.58, 0.62]];
const LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [2, 6], [6, 5]];
const PLATES = [[0.2, 0.26, 0.15], [0.47, 0.2, 0.11], [0.74, 0.28, 0.17], [0.34, 0.56, 0.12], [0.6, 0.57, 0.14], [0.9, 0.6, 0.1]];

const FIELDS = {
  // Money lining up: a line that climbs, with the gains filled beneath it.
  alignmoney: (x, y, u, a, t) => {
    const line = 0.66 - 0.48 * Math.pow(u, 1.5) + 0.045 * Math.sin(u * 15 + t * 0.9) + 0.02 * Math.sin(u * 37 - t);
    return bump(y - line, 0.035) + (y > line ? 0.42 * (1 - smooth(0, 0.42, y - line)) : 0);
  },
  // A voice, mid-answer.
  archly: (x, y, u, a, t) => {
    const col = Math.round(x * 26);
    const amp = (0.05 + 0.3 * noise(col * 0.42, t * 1.5)) * Math.pow(Math.sin(Math.PI * clamp01(u)), 0.7);
    return col % 2 ? 0 : 1 - smooth(amp * 0.82, amp, Math.abs(y - 0.36));
  },
  // A heartbeat sweeping across the monitor.
  biotracker: (x, y, u, a, t) => {
    const trace = (at) => {
      const p = (at * 2.4) % 1;
      return 0.4 - 0.05 * bump(p - 0.3, 0.05) + 0.07 * bump(p - 0.42, 0.018)
        - 0.29 * bump(p - 0.48, 0.022) + 0.13 * bump(p - 0.54, 0.02) - 0.07 * bump(p - 0.72, 0.06);
    };
    // Cover the whole span the trace crosses within this column of dots, so
    // the steep spikes stay joined up.
    const p = trace(u - 0.009), q = trace(u), r = trace(u + 0.009);
    const off = Math.max(0, Math.min(p, q, r) - y, y - Math.max(p, q, r));
    const behind = ((t * 0.24) % 1.25) - u;
    return bump(off, 0.026) * (behind >= 0 ? 0.42 + 0.58 * Math.exp(-behind * 3) : 0.42) * 1.1;
  },
  // Plates on a shared table.
  potluck: (x, y, u, a, t) => {
    let v = 0;
    for (let i = 0; i < PLATES.length; i++) {
      const [px, py, r] = PLATES[i];
      const d = Math.hypot(x - px * a, y - py);
      const rr = r * (1 + 0.05 * Math.sin(t * 1.3 + i * 1.7));
      v = Math.max(v, bump(d - rr, 0.018), d < rr * 0.62 ? 0.62 - 0.3 * (d / rr) : 0);
    }
    return v;
  },
  // Places that matter, still sending out ripples.
  been: (x, y, u, a, t) => {
    let v = 0;
    const pins = [[0.26, 0.42], [0.62, 0.24], [0.84, 0.56]];
    for (let i = 0; i < 3; i++) {
      const d = Math.hypot(x - pins[i][0] * a, y - pins[i][1]);
      v = Math.max(v, bump(d, 0.035) * 1.2, (0.5 + 0.5 * Math.sin(d * 46 - t * 2.4 + i)) * Math.exp(-d * 4.6) * 0.95);
    }
    return v;
  },
  // Notes wired into one brain, with signals running along the links.
  interviewbrain: (x, y, u, a, t) => {
    let v = 0;
    for (let i = 0; i < LINKS.length; i++) {
      const p = NODES[LINKS[i][0]], q = NODES[LINKS[i][1]];
      const [d, s] = segDist(x, y, p[0] * a, p[1], q[0] * a, q[1]);
      const pulse = bump(s - ((t * 0.42 + i * 0.29) % 1.2), 0.1);
      v = Math.max(v, bump(d, 0.016) * (0.3 + 0.9 * pulse));
    }
    for (const n of NODES) v = Math.max(v, 1.1 * bump(Math.hypot(x - n[0] * a, y - n[1]), 0.045));
    return v;
  },
  // The hearth itself: one flame with a hotter core, leaning as it burns.
  hearth: (x, y, u, a, t) => {
    const flame = (height, width, phase) => {
      const s = (0.72 - y) / (height * (1 + 0.05 * Math.sin(t * 3.1 + phase)));
      if (s < 0 || s > 1) return 0;
      const half = width * Math.pow(s + 0.03, 0.42) * Math.pow(1 - s, 0.85) * 1.75;
      const lean = 0.075 * s * s * Math.sin(t * 1.7 + phase + s * 2.6);
      return 1 - smooth(0.72, 1, Math.abs(x - a * 0.55 - lean) / Math.max(0.001, half));
    };
    const outer = flame(0.64, 0.23, 0), core = flame(0.36, 0.115, 1.4);
    return Math.max(outer * 0.5, core);
  },
  // Open (solid) against closed (outlined) models on one scatter plot.
  openvsclosed: (x, y, u, a, t) => {
    let v = x < 0.05 || y > 0.78 ? 0.16 : 0;
    for (let i = 0; i < 18; i++) {
      const k = (i + 0.6 * hash(i, 3)) / 18, px = (0.1 + 0.86 * k) * a;
      const py = 0.62 - 0.4 * k + (hash(i, 9) - 0.5) * 0.36 + 0.008 * Math.sin(t * 1.4 + i);
      const r = 0.014 + 0.024 * hash(i, 5), d = Math.hypot(x - px, y - py);
      v = Math.max(v, i % 2 ? bump(Math.max(0, d - r), 0.014) : bump(d - r - 0.016, 0.012) * 0.8);
    }
    return v;
  },
  // A cloud with deals moving through it.
  dealercloud: (x, y, u, a, t) => {
    const cx = a * 0.55 + 0.03 * Math.sin(t * 0.5);
    let d = 9;
    for (const [ox, oy, r] of [[-0.25, 0.44, 0.13], [-0.07, 0.31, 0.19], [0.15, 0.37, 0.155], [0.29, 0.46, 0.115]]) {
      d = Math.min(d, Math.hypot(x - cx - ox, y - oy) - r);
    }
    if (y > 0.5 && y < 0.572 && Math.abs(x - cx - 0.02) < 0.32) d = Math.min(d, -0.02);
    if (d > 0) return bump(d, 0.02) * 0.6;
    return 0.4 + 0.6 * (0.5 + 0.5 * Math.sin((x - y * 0.6) * 24 - t * 2));
  },
  // A contact sheet being tagged.
  photocloud: (x, y, u, a, t) => {
    const s = 0.19, cx = Math.floor(x / s), cy = Math.floor(y / s);
    const fx = x / s - cx, fy = y / s - cy;
    if (fx < 0.14 || fy < 0.14 || cy > 3) return 0;
    const b = 0.5 + 0.5 * Math.sin(t * 0.9 + hash(cx, cy) * TAU);
    return 0.16 + 0.84 * b * b * (0.65 + 0.35 * fx);
  },
  // Rings settling into focus.
  aurafocus: (x, y, u, a, t) => {
    const dx = x - a * 0.56, dy = y - 0.38, d = Math.hypot(dx, dy);
    const sweep = 0.5 + 0.5 * Math.cos(Math.atan2(dy, dx) - t * 0.9);
    return bump(d, 0.05) * 1.2 + Math.pow(0.5 + 0.5 * Math.cos(d * 62), 2) * (0.22 + 0.8 * sweep * sweep) * (1 - smooth(0.26, 0.36, d));
  },
  // The light that costs you.
  traffic: (x, y, u, a, t) => {
    const phase = Math.floor(t * 0.7) % 3;
    let v = 0;
    for (let i = 0; i < 3; i++) {
      const d = Math.hypot(x - a * 0.55 - (i - 1) * 0.34, y - 0.34);
      const on = i === phase;
      v = Math.max(v, d < 0.135 ? (on ? 1 : 0.2) : 0, on ? bump(d - 0.135, 0.09) * 0.45 : 0);
    }
    const dash = (x * 4 + t * 0.6) % 1;
    return Math.max(v, Math.abs(y - 0.64) < 0.016 && dash < 0.6 ? 0.55 : 0);
  },
  secret: (x, y, u, a, t) => Math.pow(noise(x * 7 + Math.floor(t * 3) * 3.1, y * 7), 2.2) * 1.4,
};

const STEP = 11;       // px between dots
const MAX_R = 4.7;
const FRAME = 1000 / 30;

export function mountDotArt(canvas, id, color) {
  const ctx = canvas.getContext('2d');
  const field = FIELDS[id] || FIELDS.been;
  let w = 0, h = 0, raf = 0, last = 0, time = 4 + hash(id.length, 2) * 3;
  let px = -1, py = -1, press = 0;

  const draw = () => {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    const a = w / h, cols = Math.floor(w / STEP), rows = Math.floor(h / STEP);
    const faint = new Path2D(), lit = new Path2D();
    for (let j = 0; j <= rows; j++) {
      const cy = (j + 0.5) * STEP, y = cy / h;
      for (let i = 0; i <= cols; i++) {
        const cx = (i + 0.5) * STEP, u = cx / w;
        let v = field(u * a, y, u, a, time);
        if (press > 0.01) v += press * 0.6 * bump(Math.hypot(cx - px, cy - py), 62);
        const r = clamp01(v) * MAX_R;
        const path = r < 0.9 ? faint : lit, rr = r < 0.9 ? 0.9 : r;
        path.moveTo(cx + rr, cy);
        path.arc(cx, cy, rr, 0, TAU);
      }
    }
    ctx.globalAlpha = 0.24; ctx.fill(faint);
    ctx.globalAlpha = 1; ctx.fill(lit);
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < FRAME) return;
    time += Math.min(0.1, (now - last) / 1000);
    last = now;
    press += ((px >= 0 ? 1 : 0) - press) * 0.18;
    draw();
  };

  const ro = new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  });
  ro.observe(canvas);

  return {
    play() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } },
    pause() { cancelAnimationFrame(raf); raf = 0; px = -1; },
    point(x, y) { px = x; py = y; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
