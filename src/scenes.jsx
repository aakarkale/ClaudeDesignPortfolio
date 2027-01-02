// ====================================================================
// Scroll scenes — one experience per section (view "full" only).
//   About       words light up as you read
//   Work        an accordion that plays by itself, one live dot artwork per project
//   Experience  a year counter that rewinds as you scroll
//   Skills      the stack, exploded into layers
//   Tech reel   marquee that reacts to scroll speed and direction
//   Contact     a dithered San Francisco sunset
// Pinning is plain `position: sticky`; ScrollTrigger only reports
// progress. All text stays in the DOM in reading order.
// ====================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { mountDotArt } from './dot-art.js';
import { mountSunset, sunsetTime } from './sunset.js';

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function useScrollProgress(ref, onProgress, start = 'top top', end = 'bottom bottom') {
  const cb = useRef(onProgress);
  cb.current = onProgress;
  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: ref.current, start, end,
      onUpdate: (self) => cb.current(self.progress, false),
      onRefresh: (self) => cb.current(self.progress, true), // sizes may have changed
    });
    return () => st.kill();
  }, [start, end]);
}

// ─── About: words light up as they cross the reading line ───────────
// The phrases worth remembering light up in the accent colour, so the
// section still works for someone who only skims it.
const KEY_PHRASES = [
  'large language models',
  'millions of people actually use',
  'San Francisco',
  'thinks in data',
  'find the signal, test the hypothesis, ship the thing, measure what happens',
  'consistent hard work almost always beats smart work',
];

function splitPhrases(text) {
  const parts = [];
  let rest = text;
  while (rest) {
    let hit = null;
    for (const k of KEY_PHRASES) {
      const at = rest.indexOf(k);
      if (at >= 0 && (!hit || at < hit.at)) hit = { at, k };
    }
    if (!hit) { parts.push([rest, false]); break; }
    if (hit.at) parts.push([rest.slice(0, hit.at), false]);
    parts.push([hit.k, true]);
    rest = rest.slice(hit.at + hit.k.length);
  }
  return parts;
}

export function ReadingText({ paras }) {
  const ref = useRef(null);
  const words = useRef([]);
  const lit = useRef(0);

  useEffect(() => { words.current = Array.from(ref.current.querySelectorAll('.rw')); }, [paras]);

  useScrollProgress(ref, (p) => {
    const list = words.current;
    const next = Math.round(p * list.length);
    for (let i = Math.min(next, lit.current); i < Math.max(next, lit.current); i++) {
      list[i].classList.toggle('lit', i < next);
    }
    lit.current = next;
  }, 'top 72%', 'bottom 58%');

  return (
    <div className="read" ref={ref}>
      {paras.map((p, i) => (
        <p key={i} className="read-para">
          {splitPhrases(p).map(([chunk, key]) =>
            chunk.split(/(\s+)/).map((w, k) => (/^\s*$/.test(w)
              ? w
              : <span key={`${chunk}-${k}`} className={key ? 'rw rw-key' : 'rw'}>{w}</span>)))}
        </p>
      ))}
    </div>
  );
}

// ─── Dot artwork canvas ─────────────────────────────────────────────
export function DotArt({ id, color, active }) {
  const ref = useRef(null);
  const art = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const a = mountDotArt(canvas, id, color);
    art.current = a;
    const host = canvas.closest('a');
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = canvas.getBoundingClientRect();
      a.point(e.clientX - r.left, e.clientY - r.top);
    };
    const onLeave = () => a.point(-1, -1);
    host?.addEventListener('pointermove', onMove);
    host?.addEventListener('pointerleave', onLeave);
    return () => {
      host?.removeEventListener('pointermove', onMove);
      host?.removeEventListener('pointerleave', onLeave);
      a.destroy();
    };
  }, [id, color]);

  // Animate only while this project is the open one and is on screen.
  useEffect(() => {
    if (!active) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? art.current.play() : art.current.pause()));
    io.observe(ref.current);
    return () => { io.disconnect(); if (art.current) art.current.pause(); };
  }, [active, id, color]);

  return <canvas ref={ref} className="dot-art" aria-hidden="true" />;
}

// ─── Work: an accordion that plays by itself ────────────────────────
// Each project opens for a few seconds, first to last and round again. A
// panel under the cursor opens at once and stays open until the cursor
// leaves. It never touches the scroll, so the page moves straight past.
export const STAY = 3000;

export const PlayIcon = ({ playing }) => (
  <svg viewBox="0 0 12 12" width="11" height="11" fill="currentColor" aria-hidden="true">
    {playing ? <path d="M2 1h3v10H2zM7 1h3v10H7z" /> : <path d="M2.5 1l8 5-8 5z" />}
  </svg>
);

export function WorkAccordion({ projects, head, Face }) {
  const rail = useRef(null);
  const pointer = useRef('');
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState(false); // enough of it is on screen
  const [held, setHeld] = useState(false); // the visitor is on a panel
  const [playing, setPlaying] = useState(true);
  const n = projects.length, running = playing && seen && !held;

  // It waits until it can be seen, and starts from the first project again
  // after it has been scrolled away.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setSeen(e.intersectionRatio >= 0.35);
      if (!e.isIntersecting) { setHeld(false); if (playing) setOpen(0); }
    }, { threshold: [0, 0.35] });
    io.observe(rail.current);
    return () => io.disconnect();
  }, [playing]);

  useEffect(() => {
    if (!running) return undefined;
    const t = setTimeout(() => setOpen((i) => (i + 1) % n), STAY);
    return () => clearTimeout(t);
  }, [running, open, n]);

  // Only a real pointer move opens a panel. Browsers also fire hover events
  // when the page scrolls beneath a resting cursor, and those should not stop
  // anything. This listener runs after the panel's own.
  useEffect(() => {
    const note = (e) => { pointer.current = `${e.clientX},${e.clientY}`; };
    window.addEventListener('pointermove', note, { passive: true });
    return () => window.removeEventListener('pointermove', note);
  }, []);
  const take = (i) => { setHeld(true); setOpen(i); };
  const onMove = (e, i) => {
    if (e.pointerType === 'mouse' && pointer.current !== `${e.clientX},${e.clientY}`) take(i);
  };
  const toggle = () => { setPlaying(!playing || held); setHeld(false); };

  return (
    <div className={`wa${running ? ' is-running' : ''}`} style={{ '--n': n, '--stay': `${STAY}ms` }}>
      <div className="wa-wide">{head}</div>
      <div
        ref={rail}
        className="wa-wide wa-rail"
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHeld(false); }}
        onBlur={(e) => { if (document.hasFocus() && !e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      >
        {projects.map((p, i) => (
          <a
            key={p.id}
            className={`wa-panel ${i === open ? 'is-open' : ''}`}
            href={p.url || '#'}
            target={p.url ? '_blank' : undefined}
            rel={p.url ? 'noreferrer' : undefined}
            style={{ '--accent': p.accent }}
            data-cursor="on"
            onPointerMove={(e) => onMove(e, i)}
            onFocus={(e) => { if (e.target.matches(':focus-visible')) take(i); }}
            onClick={(e) => { if (i !== open || !p.url) e.preventDefault(); take(i); }}
          >
            <div className="wa-stage">
              <DotArt id={p.id} color={p.accent} active={i === open} />
              <Face p={p} big />
            </div>
            <div className="wa-spine" aria-hidden="true">
              <span className="wa-spine-index">{p.index}<i /></span>
              <span className="wa-spine-title">{p.title}</span>
            </div>
          </a>
        ))}
      </div>
      <div className="wa-wide wa-foot">
        <span className="wa-count" aria-hidden="true">{String(open + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
        <button type="button" className="wa-play" aria-label={playing ? 'Pause the projects' : 'Play the projects'} onClick={toggle}>
          <PlayIcon playing={playing} />
        </button>
        <span aria-hidden="true">Hover to open</span>
        <span className="wa-bar" aria-hidden="true">{projects.map((p, i) => <span key={p.id} className={i === open ? 'is-on' : undefined}><i /></span>)}</span>
      </div>
    </div>
  );
}

// ─── Experience: rewinding year counter ─────────────────────────────
const startYear = (period) => Number((period.match(/\d{4}/) || ['2014'])[0]);

export function TimeMachine({ items, Bullet }) {
  const ref = useRef(null);
  const listRef = useRef(null);
  const yearRef = useRef(null);
  const nameRef = useRef(null);
  const shownYear = useRef(0);
  const [active, setActive] = useState(0);
  const years = useMemo(() => items.map((e) => startYear(e.period)), [items]);

  // Each column rolls to its digit and takes that digit's own width, so the
  // year stays as tightly set as normal type.
  const showYear = (year, resized) => {
    if (year === shownYear.current && !resized) return;
    shownYear.current = year;
    String(year).split('').forEach((d, i) => {
      const column = yearRef.current.children[i], strip = column.firstElementChild;
      strip.style.transform = `translateY(${-d * 10}%)`;
      column.style.width = `${strip.children[d].getBoundingClientRect().width}px`;
    });
  };

  const update = (_, resized) => {
    const line = window.innerHeight * 0.5;
    const rows = Array.from(listRef.current.querySelectorAll('.tm-item'), (el) => el.getBoundingClientRect());
    let i = 0;
    rows.forEach((r, k) => { if (r.top <= line) i = k; });
    setActive(i);
    // Hold a role's year while it is being read, then tick through the years
    // in between while the gap before the next role goes by.
    const next = Math.min(i + 1, rows.length - 1);
    const gap = rows[next].top - rows[i].bottom;
    const f = gap > 0 ? clamp01((line - rows[i].bottom) / gap) : 0;
    showYear(Math.round(years[i] + (years[next] - years[i]) * f), resized);
    const box = listRef.current.getBoundingClientRect();
    listRef.current.style.setProperty('--fill', clamp01((line - box.top) / box.height).toFixed(4));
  };
  useScrollProgress(ref, update, 'top bottom', 'bottom top');

  useEffect(() => {
    const tween = gsap.to(nameRef.current, {
      duration: 0.55, ease: 'none',
      scrambleText: { text: items[active].company, chars: 'ABCDEFGHKMNRSTXYZ0123456789', speed: 0.6 },
    });
    return () => tween.kill();
  }, [active, items]);

  return (
    <div className="tm" ref={ref}>
      {/* Repeats what the list says, so screen readers skip it. */}
      <div className="tm-side" aria-hidden="true">
        <div className="tm-year" ref={yearRef}>
          {[0, 1, 2, 3].map((k) => (
            <span key={k} className="tm-digit">
              <span className="tm-strip">{'0123456789'.split('').map((d) => <i key={d}>{d}</i>)}</span>
            </span>
          ))}
        </div>
        <div className="tm-now">
          <div className="tm-name" ref={nameRef} />
          <div className="tm-meta">{items[active].period} · {items[active].place}</div>
        </div>
      </div>
      <div className="tm-list" ref={listRef}>
        <span className="tm-line" aria-hidden="true"><i /></span>
        {items.map((e, i) => (
          <article key={i} className={`tm-item ${i === active ? 'is-on' : ''} ${i <= active ? 'is-past' : ''}`}>
            <span className="tm-dot" aria-hidden="true" />
            <div className="exp-period"><span>{e.period}</span></div>
            <h3 className="exp-role">{e.role}</h3>
            <div className="exp-company">
              <span>{e.company}</span>
              <span className="exp-place">{e.place}</span>
            </div>
            <ul className="exp-bullets">{e.bullets.map((b, j) => <Bullet key={j} b={b} />)}</ul>
          </article>
        ))}
      </div>
    </div>
  );
}

// ─── Skills: the stack, exploded ────────────────────────────────────
// Ordered the way a product is actually layered: what people see on top,
// the infrastructure everything stands on at the bottom.
const LAYERS = ['Product & Design', 'AI/ML & LLM', 'AI Coding', 'Languages', 'Data', 'Cloud'];

export function ExplodedStack({ skills, head }) {
  const ref = useRef(null);
  const [active, setActive] = useState(-1);
  const [hover, setHover] = useState(-1);
  const layers = useMemo(() => {
    const rank = (s) => { const i = LAYERS.indexOf(s.group); return i < 0 ? LAYERS.length : i; };
    return [...skills].sort((a, b) => rank(a) - rank(b));
  }, [skills]);
  const n = layers.length;

  useEffect(() => {
    const el = ref.current;
    const mm = gsap.matchMedia();
    mm.add({ wide: '(min-width: 900px)', narrow: '(max-width: 899px)' }, (ctx) => {
      const { wide } = ctx.conditions;
      gsap.fromTo(el, { '--k': 0 }, {
        '--k': 1, ease: 'none',
        scrollTrigger: wide
          ? { trigger: el, start: 'top 55%', end: 'top+=28% top', scrub: 0.5 }
          : { trigger: el.querySelector('.xs-scene'), start: 'top 80%', end: 'top 18%', scrub: 0.5 },
      });
      ScrollTrigger.create(wide ? {
        trigger: el, start: 'top+=26% top', end: 'bottom bottom',
        onUpdate: (s) => setActive(s.isActive || s.progress > 0 ? Math.min(n - 1, Math.floor(s.progress * n)) : -1),
      } : {
        trigger: el.querySelector('.xs-rows'), start: 'top 62%', end: 'bottom 62%',
        onUpdate: (s) => setActive(s.progress > 0 ? Math.min(n - 1, Math.floor(s.progress * n)) : -1),
      });
    });
    return () => mm.revert();
  }, [n]);

  const on = hover >= 0 ? hover : active;
  return (
    <div className="xs" ref={ref} style={{ '--n': n }}>
      <div className="xs-pin">
        <div className="container xs-grid">
          <div className="xs-head">{head}</div>
          <div className="xs-scene" aria-hidden="true">
            <div className="xs-iso">
              {layers.map((s, i) => (
                <div key={s.group} className={`xs-plate ${i === on ? 'is-on' : ''}`} style={{ '--i': i }}
                     onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(-1)}>
                  <span className="xs-plate-name">{s.group}</span>
                  <span className="xs-pins">{s.items.map((it) => <i key={it} />)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="xs-rows">
            {layers.map((s, i) => (
              <div key={s.group} className={`xs-row ${i === on ? 'is-on' : ''}`} style={{ '--i': i }}
                   onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(-1)}>
                <h3 className="xs-row-name">{s.group}</h3>
                <ul className="xs-row-items">{s.items.map((it) => <li key={it}>{it}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tech reel: marquee driven by scroll velocity ───────────────────
export function useVelocityMarquee(trackRef, enabled) {
  useEffect(() => {
    const track = trackRef.current;
    if (!enabled || !track) return undefined;
    let x = 0, speed = 40, lean = 0, dir = 1, lastY = window.scrollY, half = 0, running = false;
    const measure = () => { half = track.scrollWidth / 2; };
    const tick = (_, dtMs) => {
      const dt = Math.min(0.05, dtMs / 1000), y = window.scrollY;
      const v = dt > 0 ? (y - lastY) / dt : 0;
      lastY = y;
      if (Math.abs(v) > 30) dir = v > 0 ? 1 : -1;
      const want = dir * Math.min(1100, 40 + Math.abs(v) * 0.42);
      speed += (want - speed) * 0.09;
      lean += (Math.max(-14, Math.min(14, v * -0.009)) - lean) * 0.12;
      x = half ? (((x - speed * dt) % half) - half) % half : 0;
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${lean.toFixed(2)}deg)`;
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; lastY = window.scrollY; gsap.ticker.add(tick); }
      else if (!e.isIntersecting && running) { running = false; gsap.ticker.remove(tick); }
    });
    const ro = new ResizeObserver(measure);
    measure(); ro.observe(track); io.observe(track.parentElement);
    track.style.animation = 'none';
    return () => {
      io.disconnect(); ro.disconnect(); gsap.ticker.remove(tick);
      track.style.animation = ''; track.style.transform = '';
    };
  }, [enabled]);
}

// ─── Contact: sunset ────────────────────────────────────────────────
// Sits between the copy and the cards. The canvas behind the section reads
// this element's position and puts the waterline there.
export function Waterline() {
  const [time] = useState(() => {
    try {
      return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' })
        .format(sunsetTime(new Date(), 37.7749, -122.4194));
    } catch (e) { return ''; }
  });

  return (
    <div className="sunset-line">
      {time && <span className="sunset-note">Today’s sunset in San Francisco: {time}</span>}
    </div>
  );
}

export function Sunset() {
  const ref = useRef(null);
  const scene = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const section = canvas.closest('section');
    const layout = () => {
      const box = section.getBoundingClientRect(), w = box.width;
      const range = document.createRange();
      range.selectNodeContents(section.querySelector('.contact-hero'));
      const copy = range.getBoundingClientRect();
      const narrow = w < 700;
      return {
        horizon: section.querySelector('.sunset-line').getBoundingClientRect().top - box.top,
        sunX: w * (narrow ? 0.5 : 0.78),
        radius: narrow ? 58 : Math.min(140, w * 0.095),
        // The sky stays empty behind the copy.
        copy: { right: narrow ? w * 2 : copy.right - box.left, bottom: copy.bottom - box.top },
      };
    };
    scene.current = mountSunset(canvas, layout);
    const st = ScrollTrigger.create({
      trigger: section, start: 'top 60%', end: 'bottom bottom',
      onUpdate: (s) => scene.current.set(s.progress), onRefresh: (s) => scene.current.set(s.progress),
    });
    return () => { st.kill(); scene.current.destroy(); };
  }, []);

  return <canvas ref={ref} className="sunset" aria-hidden="true" />;
}
