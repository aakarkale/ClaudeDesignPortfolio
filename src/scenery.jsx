// ====================================================================
// Scenery — visitors pick the world behind the page. Four little windows sit
// in the corner, each showing one of the backgrounds in miniature. Point at
// one and a round hole opens in the page to peek through. Pick it, or drag the
// hole wide, and the whole page opens onto it. On phones and tablets the row
// sits in the hero, under the buttons. Further down only the current window
// stays in the corner, and a tap brings the others back. The choice is
// remembered. In the quick view the backgrounds are still, and just swap.
// ====================================================================
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Backdrop } from './backdrops.jsx';
import { Window } from './scenery-art.jsx';
import { buzz } from './haptics.js';
import { isCalm } from './view.js';

const press = () => (window.matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap');
const LIST = [
  { id: 'journey', name: 'Mumbai to San Francisco', tip: () => 'Scroll to ride along' },
  { id: 'koi', name: 'Koi pond', tip: () => `${press()} the water to feed them` },
  { id: 'loom', name: 'Paithani loom', tip: () => `${press()} the loose threads to strum` },
  { id: 'rangoli', name: 'Rangoli', tip: () => `${press()} to throw colour` },
];
const KEY = 'ak_scenery';
const remembered = () => {
  try { const v = localStorage.getItem(KEY); if (LIST.some((w) => w.id === v)) return v; } catch (e) {}
  return LIST[0].id;
};
const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

// The world behind the page, and at most one more opening in front of it
// through a round hole. Everything about the hole is set by hand, so it can
// follow a finger.
function useIris(calm) {
  const [base, setBase] = useState(remembered);
  const [next, setNext] = useState(null);
  const hole = useRef(null), rim = useRef(null), moved = useRef(false);
  if (next) moved.current = true; // from here on, nothing fades in by itself
  const at = useRef({ id: null, x: 0, y: 0, r: 0, from: 0, ms: 0, done: null, timer: 0 }).current;

  const draw = (r, ms) => {
    if (!hole.current) return;
    const how = ms ? `${ms}ms cubic-bezier(.33,.05,.2,1)` : '';
    hole.current.style.transition = how && `clip-path ${how}`;
    hole.current.style.clipPath = `circle(${r}px at ${at.x}px ${at.y}px)`;
    Object.assign(rim.current.style, { transition: how && `width ${how}, height ${how}`, left: `${at.x}px`, top: `${at.y}px`, width: `${r * 2}px`, height: `${r * 2}px` });
  };
  const wait = () => { clearTimeout(at.timer); if (at.done) at.timer = setTimeout(at.done, at.ms + 40); };
  const size = () => (hole.current ? parseFloat((getComputedStyle(hole.current).clipPath.match(/circle\(([\d.]+)px/) || [0, 0])[1]) : 0);
  const settle = (id) => {
    clearTimeout(at.timer); at.done = null; at.id = null;
    if (id && hole.current) { hole.current.style.transition = ''; hole.current.style.clipPath = ''; }
    if (id) setBase(id);
    setNext(null);
  };

  // A new hole starts shut, or at the size of the one it takes over from.
  useLayoutEffect(() => {
    if (!next) return;
    draw(at.from, 0);
    if (!at.ms) { draw(at.r, 0); return; }
    hole.current.getBoundingClientRect();
    draw(at.r, at.ms);
    wait();
  }, [next]);
  useEffect(() => () => clearTimeout(at.timer), []);

  const open = (id, el, r, ms, done = null) => {
    Object.assign(at, { r, ms, done });
    if (at.id === id) { draw(r, ms); wait(); return; }
    at.from = Math.max(0, size() - 60);
    clearTimeout(at.timer);
    at.id = id;
    [at.x, at.y] = middle(el);
    setNext(id);
  };
  const full = () => Math.ceil(Math.hypot(Math.max(at.x, window.innerWidth - at.x), Math.max(at.y, window.innerHeight - at.y))) + 4;
  return {
    base, next, hole, rim, moved: moved.current,
    peek: (id, el) => { if (at.picking) return; if (id === base) { if (at.id) open(at.id, el, 0, 300, () => settle()); } else open(id, el, Math.max(190, Math.min(430, Math.min(window.innerWidth, window.innerHeight) * 0.44)), 520); },
    pull: (id, el, r) => { if (id !== base && !at.picking) open(id, el, r, 0); },
    shut: () => { if (at.id && !at.picking) { Object.assign(at, { r: 0, ms: 300, done: () => settle() }); draw(0, 300); wait(); } },
    go: (id, el) => {
      const arrive = () => { at.picking = false; settle(id); };
      if (at.picking) { at.picking = false; settle(at.id); } // still opening the one before: it is the floor now
      else if (id === base) { if (at.id) { Object.assign(at, { r: 0, ms: 300, done: () => settle() }); draw(0, 300); wait(); } return; }
      if (calm) { setBase(id); return; }
      at.picking = true;
      if (at.id !== id) [at.x, at.y] = middle(el);
      open(id, el, full(), 950, arrive);
    },
  };
}

export function Scenery({ view }) {
  const calm = isCalm();
  const iris = useIris(calm);
  const [chosen, setChosen] = useState(iris.base);
  const [look, setLook] = useState(null);      // the window being pointed at
  const [fresh, setFresh] = useState(false);   // just picked: say what it does
  const [past, setPast] = useState(false);     // the hero has been scrolled away
  const [asked, setAsked] = useState(false);
  const [dock, setDock] = useState(null);      // the place for the row in the hero, on small screens
  const root = useRef(null), drag = useRef(null), dragged = useRef(false), hover = useRef(0), one = useRef(null);
  const rest = useRef(null), back = useRef(false);
  const open = asked || (!past && !dock), corner = past && !asked;

  useEffect(() => {
    const small = window.matchMedia('(max-width: 999px)'), spot = document.querySelector('.hero-dock'), hero = document.getElementById('home');
    const measure = () => {
      setDock(small.matches ? spot : null);
      // On small screens the corner window takes over once the row nears the top,
      // or as soon as Paint starts clearing the screen for its brush.
      const brush = view === 'full' && hero.dataset.photos === 'paint' && window.scrollY > window.innerHeight * 0.15;
      setPast(small.matches ? brush || spot.getBoundingClientRect().bottom < window.innerHeight * 0.4 : window.scrollY > window.innerHeight * 0.3);
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure); };
  }, [view]);

  useEffect(() => { // opened by hand: put away by a tap elsewhere, Escape or reading on
    if (!asked) return undefined;
    const from = window.scrollY;
    const away = (e) => {
      if (e.type === 'scroll' ? Math.abs(window.scrollY - from) < 240 : e.type === 'keydown' ? e.key !== 'Escape' : root.current.contains(e.target)) return;
      back.current = root.current.contains(document.activeElement);
      setAsked(false);
    };
    const all = ['scroll', 'keydown', 'pointerdown'];
    all.forEach((t) => window.addEventListener(t, away, { passive: true }));
    return () => all.forEach((t) => window.removeEventListener(t, away));
  }, [asked]);
  useEffect(() => { // the keyboard follows the row open, and back to the window that opened it
    const to = asked ? root.current.querySelector('input:checked') : back.current && one.current;
    back.current = false;
    if (to) to.focus({ preventScroll: true });
  }, [asked]);

  useEffect(() => {
    if (!fresh) return undefined;
    const t = setTimeout(() => setFresh(false), 7000);
    return () => clearTimeout(t);
  }, [fresh, chosen]);

  const choose = (id, el) => {
    clearTimeout(hover.current);
    iris.go(id, el);
    setChosen(id); setFresh(true); setLook(null);
    try { localStorage.setItem(KEY, id); } catch (e) {}
    buzz('click');
  };

  const point = (id, e) => {
    if (e.pointerType !== 'mouse' || drag.current) return;
    // The row opened under a resting cursor: that isn't pointing at anything yet.
    if (rest.current && Math.hypot(e.clientX - rest.current[0], e.clientY - rest.current[1]) < 4) return;
    rest.current = null;
    const el = e.currentTarget;
    setLook(id);
    clearTimeout(hover.current);
    hover.current = setTimeout(() => iris.peek(id, el), 110);
  };
  const on = (id) => calm ? {} : {
    onPointerEnter: (e) => point(id, e),
    onPointerLeave: (e) => {
      if (e.pointerType !== 'mouse' || drag.current) return;
      setLook(null);
      clearTimeout(hover.current);
      hover.current = setTimeout(iris.shut, 90);
    },
    onPointerDown: (e) => {
      dragged.current = false;
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId); // from the start: a quick pull leaves the window in one step
      drag.current = { id, x: e.clientX, y: e.clientY, r: 0 };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d) { if (rest.current) point(id, e); return; }
      if (!d.r) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
        clearTimeout(hover.current);
        dragged.current = true; setLook(id);
      }
      const [x, y] = middle(e.currentTarget);
      d.r = 24 + Math.hypot(e.clientX - x, e.clientY - y);
      iris.pull(id, e.currentTarget, d.r);
    },
    onPointerUp: (e) => {
      const d = drag.current; drag.current = null;
      if (!d || !d.r) return;
      if (d.r > Math.min(window.innerWidth, window.innerHeight) * 0.36) choose(id, e.currentTarget);
      else { iris.shut(); setLook(null); }
    },
    onPointerCancel: () => { if (drag.current) { drag.current = null; iris.shut(); setLook(null); } },
    onClick: (e) => { if (dragged.current) { e.preventDefault(); dragged.current = false; } }, // the end of a drag is not a tap
  };

  const now = LIST.find((w) => w.id === (look || chosen)), named = look || fresh;
  const row = (place, shown) => (
    <fieldset className="sc-row" inert={shown ? undefined : ''}>
      <legend>Pick your scenery</legend>
      <p className="sc-text" aria-hidden="true">
        <b>{named ? now.name : 'Pick your scenery'}</b>
        <span>{!named ? now.name : calm ? 'Now behind the page' : now.tip()}</span>
      </p>
      {LIST.map(({ id, name }) => (
        <label key={id} className="sc-pick" {...on(id)}>
          <input type="radio" name={`scenery-${place}`} aria-label={name} checked={chosen === id} onChange={(e) => choose(id, e.target.parentElement)} />
          <Window id={id} />
        </label>
      ))}
    </fieldset>
  );
  return (
    <>
      {[iris.base, iris.next].filter(Boolean).map((id, k) => (
        <div key={`${id} ${view}`} ref={k ? iris.hole : undefined} className={`bd-layer${k ? ' bd-opening' : ''}${calm ? ' is-still' : ''}${iris.moved ? ' is-settled' : ''}`}><Backdrop kind={id} /></div>
      ))}
      {iris.next && <div ref={iris.rim} className="bd-rim" aria-hidden="true" />}
      {dock && createPortal(row('hero', !past), dock)}
      <div ref={root} className="scenery" data-open={open || undefined} data-corner={corner || undefined}>
        {row('corner', open)}
        <button ref={one} type="button" className="sc-one" inert={corner ? undefined : ''} aria-expanded={open} aria-label={`Change the scenery. Now: ${now.name}`} onClick={(e) => { rest.current = [e.clientX, e.clientY]; setAsked(true); }}>
          <Window id={chosen} />
        </button>
      </div>
    </>
  );
}
