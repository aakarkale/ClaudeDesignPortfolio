// ====================================================================
// Sunset — an ordered-dither sun setting behind the Golden Gate.
// Drawn into a tiny buffer (one pixel per 4 px cell) and scaled up with
// `image-rendering: pixelated`, so a full-width scene costs less than one
// small photo. The sun's height follows scroll progress.
// ====================================================================
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
].map((v) => (v + 0.5) / 64);

const rgba = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const PALETTES = {
  dark:  { hot: rgba(255, 221, 85), warm: rgba(255, 133, 115), cool: rgba(115, 115, 255), bridge: rgba(222, 62, 40), stars: rgba(235, 235, 235) },
  light: { hot: rgba(220, 55, 40),  warm: rgba(226, 118, 62),  cool: rgba(206, 168, 104), bridge: rgba(24, 24, 24), stars: 0 },
};
const FRAME = 1000 / 24;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// `layout()` returns { horizon, sunX, radius, copy } in CSS px, measured from
// the live DOM so the waterline always sits between the copy and the cards
// and nothing is drawn behind the copy ({ right, bottom }).
export function mountSunset(canvas, layout) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, cell = 4, img = null, buf = null, geo = null;
  let raf = 0, last = 0, t = 0, target = 0, sunk = 0;

  const bridgeMask = () => {
    // Side-on Golden Gate: two towers, a deck, the main cable, suspenders.
    const { hy, sx, R } = geo;
    const mask = new Uint8Array(W * hy);
    const set = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < hy) mask[y * W + x] = 1; };
    const half = R * 1.75, deck = hy - Math.max(3, R * 0.3), top = hy - R * 1.55, side = R * 1.7;
    const thick = R > 22 ? 2 : 1;
    for (let x = 0; x < W; x++) {
      if (x < sx - half - side || x > sx + half + side) continue;
      set(x, deck); if (thick > 1) set(x, deck + 1);
      const d = x - sx;
      let cable;
      if (Math.abs(d) <= half) cable = top + (deck - 2 - top) * (1 - Math.pow(d / half, 2));
      else cable = top + (deck - top) * Math.pow((Math.abs(d) - half) / side, 0.92);
      set(x, cable);
      if (x % 4 === 0) for (let y = Math.ceil(cable); y < deck; y++) if (y % 2) set(x, y);
    }
    for (const tx of [sx - half, sx + half]) {
      for (let y = Math.round(top) - 1; y < hy; y++) for (let k = 0; k <= thick; k++) set(tx + k, y);
      for (let k = -1; k <= thick + 1; k++) set(tx + k, deck + 2);
    }
    return mask;
  };

  const measure = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    cell = w < 700 ? 3 : 4;
    W = Math.ceil(w / cell); H = Math.ceil(h / cell);
    canvas.width = W; canvas.height = H;
    img = ctx.createImageData(W, H);
    buf = new Uint32Array(img.data.buffer);
    const l = layout();
    geo = { hy: Math.round(l.horizon / cell), sx: l.sunX / cell, R: l.radius / cell };
    const right = l.copy.right / cell, bottom = l.copy.bottom / cell;
    geo.clearX = Float32Array.from({ length: W }, (_, x) => smooth(right - 2, right + 70, x));
    geo.clearY = Float32Array.from({ length: H }, (_, y) => smooth(bottom + 1, bottom + 30, y));
    geo.bridge = bridgeMask();
    draw();
  };

  const draw = () => {
    if (!geo) return;
    const pal = document.documentElement.getAttribute('data-theme') === 'light' ? PALETTES.light : PALETTES.dark;
    const { hy, sx, R, bridge, clearX, clearY } = geo;
    const sy = hy - R * 1.15 + sunk * R * 1.9;
    const power = 1 - 0.4 * sunk;
    buf.fill(0);
    for (let y = 0; y < H; y++) {
      const by = (y & 7) << 3;
      if (y < hy) {
        const rise = Math.pow(y / hy, 3.2);
        for (let x = 0; x < W; x++) {
          const i = y * W + x, th = BAYER[by | (x & 7)];
          if (bridge[i]) { buf[i] = pal.bridge; continue; }
          const dx = x - sx, dy = y - sy, d = Math.sqrt(dx * dx + dy * dy);
          if (d < R) {
            buf[i] = (dy / R) * 0.55 + 0.25 + sunk * 0.25 > th ? pal.warm : pal.hot;
            continue;
          }
          const fall = Math.exp(-(dx * dx) / (W * W * 0.075));
          const v = (rise * (0.1 + 0.62 * fall) + 0.62 * Math.exp(-(d / R - 1) * 1.25)) * power
            * Math.max(clearX[x], clearY[y]);
          if (v > th) buf[i] = v > 0.5 + th * 0.25 ? pal.hot : v > 0.2 + th * 0.2 ? pal.warm : pal.cool;
          else if (pal.stars && y < hy * 0.72 && clearX[x] > 0.9 && hash(x, y) > 0.9988 && sunk + hash(y, x) * 0.6 > 0.85) buf[i] = pal.stars;
        }
      } else {
        const q = (y - hy) / Math.max(1, H - hy);
        const spread = R * (0.75 + q * 2.4), fade = Math.pow(1 - q, 1.7) * power;
        const roll = Math.sin(y * 1.9 - t * 2.1), sway = Math.sin(y * 0.7 + t * 1.3) * 2.5;
        for (let x = 0; x < W; x++) {
          const dx = x - sx + sway;
          const v = (Math.exp(-(dx * dx) / (spread * spread)) * (0.62 + 0.38 * roll)
            + 0.12 * (0.5 + 0.5 * Math.sin(x * 0.21 + y * 1.3 + t))) * fade;
          const th = BAYER[by | (x & 7)];
          if (v > th) buf[y * W + x] = v > 0.55 ? pal.hot : v > 0.24 ? pal.warm : pal.cool;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < FRAME) return;
    t += Math.min(0.1, (now - last) / 1000);
    last = now;
    sunk += (target - sunk) * 0.14;
    draw();
  };

  const ro = new ResizeObserver(measure);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!e.isIntersecting) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(canvas);

  return {
    set(progress) { target = progress; },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); },
  };
}

// Today's sunset for a place, from the standard sunrise equation (good to a
// minute or two). Returned as a Date so the caller can format any time zone.
export function sunsetTime(date, lat, lon) {
  const rad = Math.PI / 180;
  const n = Math.round(date.getTime() / 86400000 + 2440587.5 - 2451545 + 0.0008 + lon / 360);
  const noon = n - lon / 360;
  const M = (357.5291 + 0.98560028 * noon) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545 + noon + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
  const ha = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad;
  return new Date((transit + ha / 360 - 2440587.5) * 86400000);
}
