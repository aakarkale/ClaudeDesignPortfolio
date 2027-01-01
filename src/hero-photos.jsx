// ====================================================================
// Photo hero — mock-ups of a frame that slides through pictures. The first
// four are here; the rest are in hero-photos-more.jsx (5 to 12),
// hero-photos-objects.jsx (13 to 17), hero-photos-toys.jsx (18 to 22),
// hero-photos-papers.jsx (23 to 27) and hero-photos-screens.jsx (28 to 32).
//   dots     halftone portrait; the cursor develops it, scroll drops it
//   prints   a deck of prints; hover fans it, scroll deals it out
//   window   slatted slider; hover ruffles it, scroll opens it full screen
//   camera   a viewfinder; hover focuses, click shoots, scroll shuts the iris
// They all share the timer, the picture picker and the pause button. In the
// quick view, or with reduced motion, each one is a plain still frame.
// Preview builds only until one is chosen (see preview-lab.jsx).
// ====================================================================
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isCalm } from './view.js';
import { mountPhotoDots } from './photo-dots.js';
import { alt, clamp01, ease, pic } from './hero-kit.js';
import { Bubbles, Carousel, Film, Flip, Letters, Peel, Phone, Water } from './hero-photos-more.jsx';
import { Badge, Card, Cube, Magazine, Pass } from './hero-photos-objects.jsx';
import { Desktop, Drone, Globe, Record, Tv } from './hero-photos-toys.jsx';
import { Booth, Passport, Postcard, Receipt, Wallet } from './hero-photos-papers.jsx';
import { Board, Call, Paint, Player, Snake } from './hero-photos-screens.jsx';

function Still({ photos, i }) {
  return <img className="hp-img" {...pic(photos[i])} alt={alt(photos, i)} />;
}

// ─── 1 · Dots ───────────────────────────────────────────────────────
function Dots({ photos, i, theme, scroll, frame }) {
  const canvas = useRef(null);
  const photo = useRef(null);
  const fx = useRef(null);
  const open = useRef(false);

  useEffect(() => {
    fx.current = mountPhotoDots(canvas.current, frame.current, photo.current, { light: theme === 'light' });
    if (!fx.current) { photo.current.classList.remove('hp-lens'); return undefined; }
    fx.current.show(photos[i], true);
    scroll.current.on = (p) => fx.current && fx.current.scroll(clamp01((p - 0.03) / 0.55));
    return () => { scroll.current.on = null; fx.current.destroy(); fx.current = null; };
  }, [theme]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    open.current = false;
    if (fx.current) fx.current.show(photos[i]);
  }, [i, photos]);

  useEffect(() => {
    const el = frame.current;
    if (!fx.current) return undefined;
    const radius = () => Math.min(150, el.offsetWidth * 0.36);
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const move = (e) => { if (e.pointerType === 'mouse' && !open.current) fx.current.lens(...at(e), radius()); };
    const leave = (e) => { if (e.pointerType === 'mouse') { open.current = false; fx.current.lens(null, null, 0); } };
    const click = (e) => {
      open.current = !open.current;
      const rest = window.matchMedia('(hover: hover)').matches ? radius() : 0;
      fx.current.lens(...at(e), open.current ? Math.hypot(el.offsetWidth, el.offsetHeight) * 1.25 : rest);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('click', click);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); el.removeEventListener('click', click); };
  }, []);

  return (
    <>
      <img ref={photo} className="hp-img hp-lens" {...pic(photos[i])} alt={alt(photos, i)} />
      <canvas ref={canvas} className="hp-dots-canvas" aria-hidden="true" />
    </>
  );
}

// ─── 2 · Prints ─────────────────────────────────────────────────────
const TILT = [-3, 4, -6, 5, -2, 6, -4];
function Prints({ photos, i, go, scroll, frame }) {
  const n = photos.length;
  const cards = useRef([]);
  const drag = useRef(null);
  const [thrown, setThrown] = useState(null);
  const prev = useRef(i);

  useEffect(() => {
    if (prev.current !== i && (prev.current + 1) % n === i) setThrown(prev.current);
    prev.current = i;
  }, [i, n]);

  // Scroll deals the deck out into a row along the bottom of the hero.
  useEffect(() => {
    scroll.current.on = (p) => {
      const s = ease(clamp01((p - 0.02) / 0.4));
      const host = frame.current.parentElement, f = frame.current;
      const W = host.clientWidth, H = host.clientHeight;
      cards.current.forEach((el, k) => {
        if (!el) return;
        const w = el.offsetWidth, h = el.offsetHeight;
        const size = W < 700 ? 0.56 : 0.86;
        const gap = Math.min(w * size * 1.04, (W - w * size - 32) / (n - 1));
        const dx = W / 2 + (k - (n - 1) / 2) * gap - (f.offsetLeft + f.offsetWidth / 2);
        const dy = H - h * size * 0.5 - 26 - (f.offsetTop + f.offsetHeight / 2);
        el.style.transform = s ? `translate(${dx * s}px, ${dy * s}px) scale(${1 + (size - 1) * s})` : '';
        el.style.setProperty('--loose', 1 - s);
      });
    };
    return () => { scroll.current.on = null; };
  }, [n]);

  const down = (e, k) => { if (k === i) { drag.current = { x: e.clientX, y: e.clientY, el: e.currentTarget, dx: 0 }; e.currentTarget.setPointerCapture(e.pointerId); } };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    d.dx = e.clientX - d.x;
    d.el.style.transition = 'none';
    d.el.style.translate = `${d.dx}px ${(e.clientY - d.y) * 0.35}px`;
    d.el.style.rotate = `${d.dx * 0.05}deg`;
  };
  const up = (e, k) => {
    const d = drag.current; drag.current = null;
    if (!d) { go(k); return; }
    d.el.style.transition = ''; d.el.style.translate = ''; d.el.style.rotate = '';
    if (Math.abs(d.dx) > 60 || Math.abs(d.dx) < 5) go((i + 1) % n);
  };

  return (
    <div className="hp-deck">
      {photos.map((ph, k) => {
        const p = (k - i + n) % n;
        return (
          <div key={k} className="hp-card-pos" ref={(el) => { cards.current[k] = el; }} style={{ zIndex: thrown === k ? undefined : n - p }}
               data-thrown={thrown === k || undefined}>
            <div className={`hp-card${thrown === k ? ' is-thrown' : ''}`}
                 style={{ '--p': p, '--fan': (n - 1) / 2 - p, '--tilt': `${TILT[k % TILT.length]}deg`, '--last': n - 1 }}
                 onAnimationEnd={() => setThrown(null)}
                 onPointerDown={(e) => down(e, k)} onPointerMove={move} onPointerUp={(e) => up(e, k)}
                 onPointerCancel={() => { const d = drag.current; drag.current = null; if (d) { d.el.style.transition = ''; d.el.style.translate = ''; d.el.style.rotate = ''; } }}>
              <img {...pic(ph)} alt={p === 0 ? alt(photos, k) : ''} draggable="false" />
              <span className="hp-card-label">{ph.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── 3 · Window ─────────────────────────────────────────────────────
const SLATS = 9;
function Window({ photos, i, scroll, frame }) {
  const [was, setWas] = useState(null);
  const prev = useRef(i);
  const slats = useRef([]);
  useLayoutEffect(() => {
    if (prev.current !== i) setWas(prev.current);
    prev.current = i;
  }, [i]);

  // Scroll grows the frame from its slot to the whole screen (the stage is
  // sticky meanwhile, so the page waits until the picture is open).
  // Halfway there the other pictures come in on both sides, so it opens onto
  // a wall of upright photos rather than one portrait cropped to a wide screen.
  const wall = useRef(null);
  useEffect(() => {
    scroll.current.on = (p) => {
      frame.current.parentElement.style.setProperty('--open', ease(clamp01(p / 0.72)).toFixed(4));
      const w = clamp01((p - 0.2) / 0.52);
      wall.current.style.visibility = w ? 'visible' : 'hidden';
      wall.current.style.setProperty('--wall', ease(w).toFixed(4));
    };
    return () => { scroll.current.on = null; };
  }, []);

  useEffect(() => {
    const el = frame.current;
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * SLATS - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      slats.current.forEach((s, k) => s && s.style.setProperty('--lift', `${(Math.exp(-((k - x) ** 2) / 3.2) * (y < 0 ? 34 : -34)).toFixed(1)}px`));
    };
    const leave = () => slats.current.forEach((s) => s && s.style.setProperty('--lift', '0px'));
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);

  return (
    <>
    <div className="hp-slats" role="img" aria-label={alt(photos, i)}>
      {Array.from({ length: SLATS }, (_, k) => (
        <div key={k} className="hp-slat" ref={(el) => { slats.current[k] = el; }} style={{ '--k': k, '--n': SLATS, '--dir': k % 2 ? -1 : 1 }}>
          <div className="hp-slat-in">
            {was !== null && was !== i && photos[was] && <img key={`o${was}-${i}`} className="is-out" {...pic(photos[was])} alt="" />}
            <img key={`i${i}`} className={was === null ? '' : 'is-in'} {...pic(photos[i])} alt="" />
          </div>
        </div>
      ))}
    </div>
    <div className="hp-wall" ref={wall} aria-hidden="true">
      {photos.map((ph, k) => (
        <div key={k} className={k === i ? 'is-now' : Math.abs(k - i) > 1 ? 'is-far' : ''}><img {...pic(ph)} alt="" /></div>
      ))}
    </div>
    </>
  );
}

// ─── 4 · Camera ─────────────────────────────────────────────────────
function Camera({ photos, i, go, scroll, frame }) {
  const [was, setWas] = useState(null);
  const prev = useRef(i);
  const lens = useRef(null);
  const clock = useRef(null);
  const flash = useRef(null);
  useLayoutEffect(() => {
    if (prev.current !== i) setWas(prev.current);
    prev.current = i;
  }, [i]);

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      if (clock.current) clock.current.textContent = `00:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Scroll closes a six-blade iris, turning as it shuts.
  useEffect(() => {
    scroll.current.on = (p) => {
      const f = frame.current, s = clamp01((p - 0.03) / 0.36);
      f.style.setProperty('--iris', s.toFixed(4));
      f.style.opacity = 1 - clamp01((p - 0.38) / 0.12);
      f.style.transform = s ? `translateY(${(p * f.parentElement.clientHeight * 0.42).toFixed(1)}px)` : '';
      if (!s) { lens.current.style.clipPath = ''; return; }
      const w = f.offsetWidth, h = f.offsetHeight;
      const r = (Math.hypot(w, h) / 2 / Math.cos(Math.PI / 6)) * (1 - ease(s)), turn = s * 1.5;
      lens.current.style.clipPath = `polygon(${Array.from({ length: 6 }, (_, k) => {
        const a = turn + (k * Math.PI) / 3;
        return `${(w / 2 + r * Math.cos(a)).toFixed(1)}px ${(h / 2 + r * Math.sin(a)).toFixed(1)}px`;
      }).join(',')})`;
    };
    return () => { scroll.current.on = null; };
  }, []);

  const aim = (e) => {
    const f = frame.current, r = f.getBoundingClientRect();
    f.style.setProperty('--ax', `${(e.clientX - r.left).toFixed(1)}px`);
    f.style.setProperty('--ay', `${(e.clientY - r.top).toFixed(1)}px`);
    f.dataset.aim = 'on';
  };
  const shoot = (e) => {
    aim(e);
    flash.current.getAnimations().forEach((a) => a.cancel());
    flash.current.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    setTimeout(() => go((i + 1) % photos.length), 120);
    if (!window.matchMedia('(hover: hover)').matches) setTimeout(() => { if (frame.current) delete frame.current.dataset.aim; }, 1000);
  };

  return (
    <div className="hp-cam" onPointerMove={(e) => e.pointerType === 'mouse' && aim(e)} onPointerLeave={() => { delete frame.current.dataset.aim; }} onClick={shoot}>
      <div className="hp-cam-lens" ref={lens}>
        {was !== null && was !== i && photos[was] && <img key={`o${was}-${i}`} className="hp-img is-out" {...pic(photos[was])} alt="" />}
        <img key={`i${i}`} className={`hp-img hp-cam-base${was === null ? '' : ' is-in'}`} {...pic(photos[i])} alt={alt(photos, i)} />
        <img className="hp-img hp-cam-sharp" {...pic(photos[i])} alt="" />
      </div>
      <div className="hp-cam-ui" aria-hidden="true">
        <span className="hp-cam-rec"><i />REC <b ref={clock}>00:00:00</b></span>
        <span className="hp-cam-info">f/1.8 · 1/250 · ISO 400</span>
        <em className="c1" /><em className="c2" /><em className="c3" /><em className="c4" />
        <span className="hp-cam-focus" />
      </div>
      <div className="hp-cam-flash" ref={flash} />
    </div>
  );
}

const SCENES = {
  dots: Dots, prints: Prints, window: Window, camera: Camera,
  letters: Letters, water: Water, film: Film, phone: Phone, carousel: Carousel, flip: Flip, peel: Peel, bubbles: Bubbles,
  badge: Badge, magazine: Magazine, pass: Pass, card: Card, cube: Cube, tv: Tv, record: Record, drone: Drone, desktop: Desktop, globe: Globe,
  wallet: Wallet, passport: Passport, postcard: Postcard, receipt: Receipt, booth: Booth,
  call: Call, snake: Snake, player: Player, paint: Paint, board: Board,
};
// These hold the page still (sticky, see hero-lab.css) while they open up.
const HOLDS = ['window', 'letters', 'magazine', 'tv', 'passport', 'postcard', 'receipt', 'booth', 'call', 'snake', 'player', 'paint', 'board'];

// The frame itself sits beside the hero copy, not inside it: the copy fades
// as you scroll and the pictures must not. An empty .hero-slot in the copy
// says where the frame goes, on any screen size.
export function HeroPhotos({ kind, photos, theme }) {
  const root = useRef(null);
  const frame = useRef(null);
  const scroll = useRef({ on: null });
  const calm = isCalm();
  const n = photos.length;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!calm);
  const go = useCallback((k) => setI(((k % n) + n) % n), [n]);
  useEffect(() => { setI(0); }, [photos]);
  const at = Math.min(i, n - 1);

  useLayoutEffect(() => {
    const stage = root.current.parentElement;
    const place = () => {
      const slot = stage.querySelector('.hero-slot'), wrap = stage.querySelector('.hero-wrap');
      if (!slot || !wrap) return;
      const s = root.current.style;
      s.setProperty('--fx', `${slot.offsetLeft + wrap.offsetLeft}px`);
      s.setProperty('--fy', `${slot.offsetTop + wrap.offsetTop}px`);
      s.setProperty('--fw', `${slot.offsetWidth}px`);
      s.setProperty('--fh', `${slot.offsetHeight}px`);
      s.setProperty('--sw', `${stage.clientWidth}px`);
      s.setProperty('--sh', `${stage.clientHeight}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    // Anything in the copy that changes size, padding included, moves the slot.
    const wrap = stage.querySelector('.hero-wrap');
    [stage, wrap, ...wrap.children].forEach((el) => ro.observe(el, { box: 'border-box' }));
    return () => ro.disconnect();
  }, [theme]);

  useEffect(() => {
    if (calm) return undefined;
    const tell = (self) => {
      if (scroll.current.on) scroll.current.on(self.progress);
      root.current.toggleAttribute('data-away', self.progress > 0.12);
    };
    const st = ScrollTrigger.create({
      trigger: '#home', start: 0, end: HOLDS.includes(kind) ? 'bottom bottom' : 'bottom top', onUpdate: tell, onRefresh: tell,
    });
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(id); st.kill(); };
  }, [kind, calm]);

  const Scene = calm ? Still : SCENES[kind];
  return (
    <div ref={root} className={`hp hp-in-${calm ? 'still' : kind}`} data-playing={playing || undefined}>
      <div ref={frame} className="hp-frame" data-cursor={kind === 'prints' ? 'on' : undefined}>
        <Scene photos={photos} i={at} go={go} theme={theme} scroll={scroll} frame={frame} />
      </div>
      <div className="hp-bar" role="group" aria-label="Photos">
        {photos.map((ph, k) => (
          <button key={k} type="button" className="hp-tick" aria-label={`Show photo ${k + 1} of ${n}`} aria-current={k === at || undefined} onClick={() => go(k)}>
            <span><i onAnimationEnd={() => go(at + 1)} /></span>
          </button>
        ))}
        {!calm && (
          <button type="button" className="hp-play" aria-label={playing ? 'Pause the photos' : 'Play the photos'} onClick={() => setPlaying((v) => !v)}>
            <svg viewBox="0 0 12 12" width="11" height="11" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M2 1h3v10H2zM7 1h3v10H7z" /> : <path d="M2.5 1l8 5-8 5z" />}
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
