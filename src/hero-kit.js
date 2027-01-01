// Small helpers shared by the photo hero mock-ups.
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (t) => t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;
export const mod = (a, n) => ((a % n) + n) % n;
export const chase = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-dt * rate));
export const alt = (photos, k) => photos[k].alt || `Aakar Kale, photo ${k + 1} of ${photos.length}`;
// Props for an <img>: the file, and where to look when the crop is narrow.
export const pic = ({ src, x = 0.5, face = [0.5, 0.3] }) => ({
  src, style: { '--px': `${x * 100}%`, '--fx': face[0], '--fy': face[1] },
});

// The index nearest to `cur` that shows photo i of n, so loops turn the short way.
export const nearestTurn = (cur, i, n) => {
  let d = mod(i - cur, n);
  if (d > n / 2) d -= n;
  return cur + d;
};

// Runs step(dt, now) every frame until it returns false; wake() starts it again.
export function loop(step) {
  let raf = 0, last = 0, on = true;
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    if (step(dt, now) && on) raf = requestAnimationFrame(tick);
  };
  return {
    wake() { if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(tick); } },
    stop() { on = false; cancelAnimationFrame(raf); },
  };
}

// An image cropped to a w × h canvas the way object-fit: cover does, with the
// same focus point the CSS uses for faces.
export function crop(image, w, h, x = 0.5) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d');
  const iw = image.naturalWidth || 4, ih = image.naturalHeight || 5, k = Math.max(c.width / iw, c.height / ih);
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, (c.width - iw * k) * x, (c.height - ih * k) * 0.3, iw * k, ih * k);
  return c;
}

export const two = (k) => String(k + 1).padStart(2, '0');
export const dpr = (most) => Math.min(most, window.devicePixelRatio || 1);
// The same "random" number every time for the same pair.
export const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.545; return v - Math.floor(v); };
// Centres for m things in the hero: one row, or two on a phone.
export const spots = (m, W, narrow) => Array.from({ length: m }, (_, k) => {
  const first = narrow && m > 3 ? m >> 1 : m, row = k < first ? 0 : 1, cols = row ? m - first : first;
  return { x: (((row ? k - first : k) + 0.5) / cols) * W, row, rows: first < m ? 2 : 1, wide: W / Math.max(first, m - first) };
});

// A one-bit print of a picture (Atkinson dithering): ink where it is dark,
// clear everywhere else. Contrast is stretched first so faces stay readable.
export function dither(image, w, h, x = 0.5, ink = [22, 20, 18]) {
  const c = crop(image, w, h, x), g = c.getContext('2d'), d = g.getImageData(0, 0, w, h), v = new Float32Array(w * h);
  for (let k = 0; k < v.length; k++) v[k] = d.data[k * 4] * 0.3 + d.data[k * 4 + 1] * 0.59 + d.data[k * 4 + 2] * 0.11;
  const order = Float32Array.from(v).sort(), low = order[Math.floor(v.length * 0.03)], high = order[Math.floor(v.length * 0.95)];
  for (let k = 0; k < v.length; k++) v[k] = clamp01((v[k] - low) / Math.max(1, high - low)) ** 0.78;
  for (let k = 0; k < v.length; k++) {
    const on = v[k] < 0.5, miss = (v[k] - (on ? 0 : 1)) / 8, col = k % w;
    if (col < w - 1) v[k + 1] += miss;
    if (col < w - 2) v[k + 2] += miss;
    if (col) v[k + w - 1] += miss;
    v[k + w] += miss; v[k + w + 1] += col < w - 1 ? miss : 0; v[k + w * 2] += miss;
    d.data[k * 4] = ink[0]; d.data[k * 4 + 1] = ink[1]; d.data[k * 4 + 2] = ink[2]; d.data[k * 4 + 3] = on ? 255 : 0;
  }
  g.putImageData(d, 0, 0);
  return c;
}
