// ====================================================================
// Photo flip board — a picture made of tiles, like an old departures board.
//   show(k, x, y)   tiles turn over to picture k in a wave from x, y
//   peek(x, y)      tiles under the cursor show the next picture (null to stop)
//   scroll(p)       tiles come loose, turn to the site's colours and fly off
// ====================================================================
import { clamp01, crop, ease, loop } from './hero-kit.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const TURN = 0.46; // seconds for one tile to turn over

export function mountFlip(canvas, frame, photos) {
  const g = canvas.getContext('2d');
  const images = [], faces = [];
  let W = 0, H = 0, fx = 0, fy = 0, fw = 0, fh = 0, dpr = 1, cols = 0, rows = 0, tw = 0, th = 0;
  let cur = 0, next = 0, turning = false, fly = 0, alive = true, colours = [], dirty = false;
  let tiles = [], cursor = null;

  const board = loop((dt, now) => {
    if (!alive || !fw || !faces[cur]) return false;
    let busy = false, left = 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fly || dirty) g.clearRect(0, 0, W, H); else g.clearRect(fx - 12, fy - 12, fw + 24, fh + 24);
    dirty = fly > 0;
    if (cursor && !turning && !fly) {
      for (const t of tiles) if (Math.hypot((t.c + 0.5) * tw - cursor[0], (t.r + 0.5) * th - cursor[1]) < tw * 1.35) t.peek = now + 520;
    }
    for (const t of tiles) {
      if (t.wait > 0) { t.wait -= dt; busy = true; }
      const want = (turning && t.wait <= 0) || now < t.peek ? 1 : 0;
      if (t.turn !== want) {
        t.turn = want ? Math.min(1, t.turn + dt / TURN) : Math.max(0, t.turn - dt / TURN);
        busy = true;
      }
      if (now < t.peek) busy = true;
      if (turning && t.turn < 1) left++;
      const a = clamp01((fly - t.late) / 0.5);
      if (a >= 1) continue;
      const angle = ease(t.turn) * Math.PI + a * Math.PI * (2 + t.spin);
      const c = Math.cos(angle), face = c >= 0 ? faces[cur] : faces[next] || faces[cur];
      // Loose tiles stream up and across the page like a flock.
      const x = fx + (t.c + 0.5) * tw - ease(a) * (fx + fw * 0.4) * (0.55 + t.rnd * 0.6);
      const y = fy + (t.r + 0.5) * th + fly * H * 0.4 * (a > 0 ? 1 : 0.35) - Math.sin(a * 2.6 + t.rnd * 1.4) * a * 190 + a * 60;
      const k = (1 + Math.sin(ease(t.turn) * Math.PI) * 0.07) * (1 - a * 0.55);
      const w = tw * k, h = Math.max(0.6, th * k * Math.abs(c));
      g.globalAlpha = 1 - clamp01((a - 0.75) / 0.25);
      g.save(); g.translate(x, y); g.rotate(a * (t.rnd - 0.5) * 2.4);
      if (a > 0.16) {
        g.fillStyle = colours[t.hue]; g.fillRect(-w / 2, -h / 2, w, h);
      } else {
        g.drawImage(face, t.c * tw * dpr, t.r * th * dpr, tw * dpr, th * dpr, -w / 2, -h / 2, w, h);
      }
      // A thin seam, so it reads as a board and not one flat picture.
      g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(-w / 2, h / 2 - 1, w, 1); g.fillRect(w / 2 - 1, -h / 2, 1, h);
      const dark = (1 - Math.abs(c)) * 0.5;
      if (dark > 0.01) { g.fillStyle = `rgba(0,0,0,${dark.toFixed(3)})`; g.fillRect(-w / 2, -h / 2, w, h); }
      g.restore();
    }
    g.globalAlpha = 1;
    if (turning && !left) {
      turning = false; cur = next; next = (cur + 1) % faces.length;
      for (const t of tiles) { t.turn = 0; t.peek = 0; }
      busy = true;
    }
    return busy;
  });

  const cut = () => images.forEach((im, k) => { if (im.complete && im.naturalWidth) faces[k] = crop(im, fw * dpr, fh * dpr, photos[k].x); });
  const resize = () => {
    const host = frame.parentElement, css = getComputedStyle(document.documentElement);
    W = host.clientWidth; H = host.clientHeight;
    fx = frame.offsetLeft; fy = frame.offsetTop; fw = frame.offsetWidth; fh = frame.offsetHeight;
    if (!fw) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    colours = ['--accent', '--accent-2', '--accent-3'].map((v) => css.getPropertyValue(v).trim() || '#888');
    cols = Math.max(6, Math.round(fw / 54)); tw = fw / cols; rows = Math.round(fh / tw); th = fh / rows;
    tiles = Array.from({ length: cols * rows }, (_, i) => {
      const c = i % cols, r = Math.floor(i / cols), rnd = hash(i);
      return { c, r, rnd, turn: 0, wait: 0, peek: 0, hue: Math.floor(hash(i + 0.4) * 3), spin: Math.round(rnd * 2), late: 0.02 + 0.36 * ((c / cols + r / rows) / 2) + rnd * 0.1 };
    });
    if (turning) { turning = false; cur = next; next = (cur + 1) % images.length; }
    cut(); dirty = true; board.wake();
  };
  photos.forEach((ph, k) => {
    const im = new Image();
    im.onload = () => { if (alive && fw) { faces[k] = crop(im, fw * dpr, fh * dpr, photos[k].x); board.wake(); } };
    im.src = ph.src; images[k] = im;
  });
  next = photos.length > 1 ? 1 : 0;
  const ro = new ResizeObserver(resize);
  ro.observe(frame); ro.observe(frame.parentElement);
  resize();

  return {
    show(k, x = 0, y = fh) {
      if (k === (turning ? next : cur)) return;
      if (turning) { cur = next; for (const t of tiles) t.turn = 0; }
      next = k; turning = true;
      for (const t of tiles) t.wait = Math.hypot((t.c + 0.5) * tw - x, (t.r + 0.5) * th - y) / 820 + t.rnd * 0.05;
      board.wake();
    },
    peek(x, y) {
      cursor = x === null ? null : [x, y];
      board.wake();
    },
    scroll(p) { if (p !== fly) { fly = p; board.wake(); } },
    destroy() { alive = false; board.stop(); ro.disconnect(); },
  };
}
