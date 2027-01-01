// React hooks shared by the photo hero mock-ups.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clamp01, loop } from './hero-kit.js';

// A frame loop that always sees the latest props, and redraws on resize.
export function useLoop(frame, step) {
  const latest = useRef(step); latest.current = step;
  const ref = useRef(null);
  if (!ref.current) ref.current = loop((dt, now) => latest.current(dt, now));
  useEffect(() => {
    const ro = new ResizeObserver(() => ref.current.wake());
    ro.observe(frame.current); ro.observe(frame.current.parentElement);
    return () => { ro.disconnect(); ref.current.stop(); };
  }, []);
  return ref.current.wake;
}
export function useScroll(scroll, fn) {
  const latest = useRef(fn); latest.current = fn;
  useEffect(() => {
    scroll.current.on = (p) => latest.current(p);
    return () => { scroll.current.on = null; };
  }, []);
}
export function usePrevious(i) {
  const [was, setWas] = useState(null);
  const prev = useRef(i);
  useLayoutEffect(() => { if (prev.current !== i) setWas(prev.current); prev.current = i; }, [i]);
  return was;
}
export const isMouse = (e) => e.pointerType === 'mouse';
export const box = (frame) => {
  const f = frame.current, host = f.parentElement;
  return { fx: f.offsetLeft, fy: f.offsetTop, fw: f.offsetWidth, fh: f.offsetHeight, W: host.clientWidth, H: host.clientHeight };
};
export const local = (e, frame) => { const r = frame.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

// One gesture for mouse and finger: drag sideways, or tap. Pair it with
// `touch-action: pan-y` (.hp-grab) so the page still scrolls up and down.
//   start(e)  drag({ dx, dy, e })  end({ dx, v, cancelled })  tap(e)
//   hover(e) and leave() are mouse only
export function useDrag(on) {
  const latest = useRef(on); latest.current = on;
  const held = useRef(null);
  return useMemo(() => {
    const call = (name, arg) => latest.current[name] && latest.current[name](arg);
    const end = (e, cancelled) => {
      const g = held.current;
      if (!g || e.pointerId !== g.id) return;
      held.current = null;
      const stale = e.timeStamp - g.t > 90;
      call('end', { dx: e.clientX - g.x, v: stale ? 0 : g.v, cancelled, tapped: !cancelled && g.far < 8 });
      if (!cancelled && g.far < 8) call('tap', e);
    };
    return {
      onPointerDown(e) {
        if (e.button || held.current || e.target.closest('a, button')) return;
        held.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, t: e.timeStamp, v: 0, far: 0 };
        e.currentTarget.setPointerCapture(e.pointerId);
        call('start', e);
      },
      onPointerMove(e) {
        const g = held.current;
        if (!g) { if (isMouse(e)) call('hover', e); return; }
        if (e.pointerId !== g.id) return;
        const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = Math.max(1, e.timeStamp - g.t);
        g.far = Math.max(g.far, Math.hypot(dx, dy));
        g.v += ((e.clientX - g.last) / dt - g.v) * 0.5; g.last = e.clientX; g.t = e.timeStamp;
        call('drag', { dx, dy, e });
      },
      onPointerUp: (e) => end(e, false),
      onPointerCancel: (e) => end(e, true),
      onPointerLeave: (e) => { if (!held.current && isMouse(e)) call('leave'); },
    };
  }, []);
}
// +1 or -1 if the drag was far or fast enough to turn a picture, else 0.
export const swiped = ({ dx, v, cancelled }, w) => (!cancelled && (Math.abs(dx) > w * 0.2 || Math.abs(v) > 0.45) ? -Math.sign(dx) : 0);

// Tilting a phone, where the browser allows it without asking first.
export function useTilt(fn) {
  const latest = useRef(fn); latest.current = fn;
  useEffect(() => {
    const D = window.DeviceOrientationEvent;
    if (!D || D.requestPermission || !window.matchMedia('(pointer: coarse)').matches) return undefined;
    let zero = null;
    const on = (e) => {
      if (e.gamma === null || e.beta === null) return;
      zero = zero || [e.gamma, e.beta];
      const lim = (v) => Math.max(-1, Math.min(1, v / 22));
      latest.current(lim(e.gamma - zero[0]), lim(e.beta - zero[1]));
    };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, []);
}

// Scenes that hold the page still fade the copy themselves: returns fade(0 to 1).
export function useCopyFade(frame) {
  const wrap = useRef(null);
  useEffect(() => () => { if (wrap.current) wrap.current.style.filter = ''; }, []);
  return (v) => {
    wrap.current = wrap.current || frame.current.closest('.hero-stage').querySelector('.hero-wrap');
    wrap.current.style.filter = v > 0 ? `opacity(${(1 - clamp01(v)).toFixed(3)})` : '';
  };
}

// Loads the pictures once and calls back as each one arrives.
export function useImages(photos, field, done) {
  const images = useRef([]);
  useEffect(() => {
    let live = true;
    images.current = [];
    photos.forEach((ph, k) => { if (!ph[field]) return; const im = new Image(); im.onload = () => { if (live) { images.current[k] = im; done(k); } }; im.src = ph[field]; });
    return () => { live = false; };
  }, [photos]);
  return images;
}
