// ====================================================================
// Photo heroes — a frame that slides through pictures. This is the shell they
// share: the timer, the picture picker and the pause button. The scenes are in
// hero-photos-more.jsx (film, letters), hero-photos-objects.jsx (badge,
// boarding pass) and hero-photos-toys.jsx (paint, drone, desktop). In the
// quick view, or with reduced motion, each one is a plain still frame.
// The live site takes turns with four (see rotation.js); the prototype has
// all seven.
// ====================================================================
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isCalm } from './view.js';
import { alt, pic } from './hero-kit.js';
import { Film, Letters } from './hero-photos-more.jsx';
import { Badge, Pass } from './hero-photos-objects.jsx';
import { Desktop, Drone, Paint } from './hero-photos-toys.jsx';

function Still({ photos, i }) {
  return <img className="hp-img" {...pic(photos[i])} alt={alt(photos, i)} />;
}

const SCENES = __PREVIEW__
  ? { letters: Letters, film: Film, badge: Badge, pass: Pass, drone: Drone, desktop: Desktop, paint: Paint }
  : { film: Film, badge: Badge, pass: Pass, paint: Paint };
// These hold the page still (sticky, see hero.css) while they open up.
const HOLDS = ['letters', 'paint'];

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
      <div ref={frame} className="hp-frame">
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
