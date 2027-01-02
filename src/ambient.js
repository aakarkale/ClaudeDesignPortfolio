// ====================================================================
// Theme lookups for canvas drawing, and the stand-in for a cursor on touch
// screens: tilt steers it, and it wanders when there is no tilt to read.
// ====================================================================
import { isCalm } from './view.js';

const prefersReduced = isCalm;
export const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const rgbOf = (name, fb) => {
  const m = cssVar(name).match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : fb;
};

// Track whether the host is on-screen; cb(visible) on change.
function observeVisible(host, cb) {
  let vis = true;
  const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; cb(vis); });
  io.observe(host);
  return { get: () => vis, stop: () => io.disconnect() };
}

// Continuous rAF that only runs while the host is visible (ambient modes).
function loopWhileVisible(host, frame) {
  let stop = null;
  const start = () => {
    if (stop) return;
    let raf;
    const tick = (t) => { frame(t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    stop = () => cancelAnimationFrame(raf);
  };
  const halt = () => { if (stop) { stop(); stop = null; } };
  const vis = observeVisible(host, (v) => (v ? start() : halt()));
  if (vis.get()) start();
  return () => { halt(); vis.stop(); };
}

// Drive an ambient "virtual pointer" so coarse-pointer (mobile) devices
// still see the hero experiences come alive — there's no cursor to track.
// It calls onMove with a fake { clientX, clientY } in viewport coords, so
// each mode reuses its existing pointer handler unchanged.
//
// Input priority each frame:
//   1. Device gyroscope (deviceorientation events) — tilt the phone to
//      steer the pointer. iOS gates this behind a permission request
//      that must come from an explicit user click on a real interactive
//      element; see GyroPrompt in chrome.jsx. Android grants by default.
//   2. Lissajous fallback — if no tilt data has arrived in the last 2s
//      (no sensor, permission denied, desktop), wander autonomously so
//      the experience never sits still.
//
// Either path bleeds a little scroll position into the pointer so a
// swipe feels intentional. Only runs while the hero is on-screen; skipped
// entirely under reduced motion.

export function ambientDriver(host, onMove) {
  if (prefersReduced()) return () => {};
  const t0 = performance.now();

  // Latest tilt sample and when it arrived. Stays null until the device
  // (on Android) or the user-granted permission flow (iOS) starts
  // delivering orientation events. The neutral position (the angle the
  // phone is at when events first start arriving) is captured from the
  // first ~1s of samples, then locked — so whatever hold the user is in
  // when the experience begins is treated as "level." Tilting AWAY from
  // that neutral (in any direction) steers the ball. This replaces the
  // old hard-coded 35° beta center, which assumed a specific reading
  // angle and made the ball drift up at most natural hand-held holds.
  let tilt = null;        // { gamma: -90..90, beta: -180..180 }
  let tiltAt = 0;
  let neutral = null;     // { beta, gamma, n, locked }
  const onOrient = (e) => {
    if (e.gamma == null && e.beta == null) return;
    tilt = { gamma: e.gamma || 0, beta: e.beta || 0 };
    tiltAt = performance.now();
    if (!neutral) {
      neutral = { beta: tilt.beta, gamma: tilt.gamma, n: 1, locked: false };
    } else if (!neutral.locked) {
      // Running mean over the first ~60 samples (~1s at 60 Hz). Locking
      // after that ignores later motion so the calibration doesn't drift
      // toward whatever the user is actively doing.
      neutral.n += 1;
      neutral.beta += (tilt.beta - neutral.beta) / neutral.n;
      neutral.gamma += (tilt.gamma - neutral.gamma) / neutral.n;
      if (neutral.n >= 60) neutral.locked = true;
    }
  };
  window.addEventListener('deviceorientation', onOrient, { passive: true });

  // Smoothed normalized pointer position (0..1 within the hero rect).
  let cx = 0.5, cy = 0.40;

  const stopLoop = loopWhileVisible(host, (now) => {
    const r = host.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= window.innerHeight) return;

    let tx, ty;
    if (tilt && now - tiltAt < 2000) {
      // Gyro-driven. Center on the calibrated neutral so tiny tilts from
      // any natural hold register; ±25° of additional tilt in gamma/beta
      // saturates the steer. (CAP shrunk from 30→25 now that we're not
      // burning range to bridge a guessed offset.) The virtual pointer
      // parks at the rect CENTER (0.5) at neutral, the correct zero for
      // tilt-as-steering.
      const CAP = 25;
      const cBeta  = neutral ? neutral.beta  : 35;
      const cGamma = neutral ? neutral.gamma : 0;
      const gx = Math.max(-1, Math.min(1, (tilt.gamma - cGamma) / CAP));
      const by = Math.max(-1, Math.min(1, (tilt.beta  - cBeta ) / CAP));
      tx = 0.5 + gx * 0.38;
      ty = 0.5 + by * 0.30;
    } else {
      // Autonomous Lissajous fallback.
      const t = (now - t0) / 1000;
      tx = 0.5 + Math.sin(t * 0.78) * 0.38;
      ty = 0.40 + Math.cos(t * 0.55) * 0.30;
    }

    // Critically-damped smoothing — kills sensor jitter and softens the
    // gyro→Lissajous handoff if events stop arriving mid-wander.
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;

    // Each viewport scrolled past the hero nudges the pointer; capped
    // so a fast flick can't fling the pointer off the field.
    const sBleed = Math.max(-0.18, Math.min(0.18,
      (window.scrollY / Math.max(1, r.height)) * 0.22));

    onMove({
      clientX: r.left + cx * r.width,
      clientY: r.top + (cy + sBleed) * r.height,
    });
  });

  return () => {
    window.removeEventListener('deviceorientation', onOrient);
    stopLoop();
  };
}
