// ====================================================================
// Main entry — mounts the app
// ====================================================================
import React, { useState, useEffect, useLayoutEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { AK_DATA } from './data.js';
import { useTheme, useReveal, CustomCursor, Topbar, Hero, Footer } from './chrome.jsx';
import { HeroPhotos } from './hero-photos.jsx';
import { photos } from './hero-library.js';
import { pickLook } from './rotation.js';
import { Scenery } from './scenery.jsx';
import { About, Work, Experience, Skills, TechReel, Contact } from './sections.jsx';
import { initMotion } from './motion.js';
import { initialView, saveView, osReducedMotion } from './view.js';
import { buzz } from './haptics.js';
import './easter-eggs.js';  // side-effect: sets window.initEasterEggs
// The prototype only (see __PREVIEW__):
import { PreviewLab, useLab } from './preview-lab.jsx';
import { Backdrop } from './backdrops.jsx';

// Lightweight haptic tap on every press of an interactive control —
// theme toggle, nav links, hero CTAs, project cards, chips, etc. Routes
// through buzz('click') in haptics.js, which handles the platform gates
// (Android Chrome/Firefox/Edge only — iOS Safari has no Vibration API).
function useClickHaptics() {
  useEffect(() => {
    const SEL = 'button, a, .btn, .chip, .proj-card, .wc-card, [data-cursor="on"]';
    const onTap = (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (!t.closest(SEL)) return;
      buzz('click');
    };
    document.addEventListener('click', onTap, { passive: true });
    return () => document.removeEventListener('click', onTap);
  }, []);
}

// Distinct three-pulse haptic each time the visitor lands in a new main
// section while scrolling — in either direction. The middle-band IO
// (rootMargin shrinks the root to a 10%-tall slice around the viewport
// midline) treats "currently active" as whichever observed section
// occupies that band; transitioning between sections fires buzz once,
// scrolling within a single section fires nothing. Symmetric for
// scroll-up vs scroll-down — the old "seen-once Set" only fired the
// first time, this re-fires on every land. Per-kind cooldown in
// haptics.js (250ms) absorbs any boundary oscillation.
function useSectionHaptics(view) {
  useEffect(() => {
    const ids = ['about', 'work', 'experience', 'skills', 'contact'];
    let activeId = null;
    const io = new IntersectionObserver((entries) => {
      let best = null;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        if (!best || e.intersectionRatio > best.intersectionRatio) best = e;
      }
      if (!best) return;
      const id = best.target.id;
      if (id !== activeId) { activeId = id; buzz('section'); }
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [view]);
}

// Full view (scroll scenes) or quick view (calm, static). The two have very
// different page heights, so a switch lands on the section being read.
function useView() {
  const [view, setView] = useState(() => {
    const v = initialView();
    document.documentElement.dataset.view = v;
    return v;
  });
  const toggle = useCallback(() => {
    const mid = window.innerHeight / 2;
    const here = Array.from(document.querySelectorAll('main > section')).find((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    const swap = () => {
      const next = document.documentElement.dataset.view === 'quick' ? 'full' : 'quick';
      document.documentElement.dataset.view = next;
      saveView(next);
      flushSync(() => setView(next));
      const target = here && document.getElementById(here.id);
      if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    if (document.startViewTransition) document.startViewTransition(swap);
    else swap();
  }, []);
  return [view, toggle];
}

function App() {
  const [theme, toggleTheme] = useTheme();
  const [view, toggleView] = useView();
  const full = view === 'full';
  const [konami, setKonami] = useState(false);
  const [konamiToast, setKonamiToast] = useState(false);
  const [lpToast, setLpToast] = useState('');
  const [logoHover, setLogoHover] = useState(false);
  // The hero and the fonts change on every refresh (see rotation.js). Decided
  // before the first render, so nothing flickers. `landing` gates the one-time
  // "refresh for a new look" hint. The prototype picks with its options bar.
  const [look] = useState(() => {
    if (__PREVIEW__) return null;
    const l = pickLook();
    document.documentElement.dataset.font = l.font;
    return l;
  });
  const data = AK_DATA;
  const lab = __PREVIEW__ ? useLab() : null; // constant per build, so hook order is stable
  const shown = __PREVIEW__ ? lab : { ...look, photos, set: '' };

  useReveal();
  useSectionHaptics(view);
  useClickHaptics();

  // useLayoutEffect so GSAP stamps the hero entrance's initial state
  // before the browser's first paint — avoids the rest-position flash
  // that useEffect (post-paint) would let through.
  useLayoutEffect(() => initMotion(), [view]);

  useEffect(() => {
    const seq = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let i = 0;
    const onKey = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === seq[i]) {
        i++;
        if (i === seq.length) {
          i = 0;
          setKonami(true);
          setKonamiToast(true);
          buzz('egg');
          document.body.classList.add('konami-pulse');
          setTimeout(() => document.body.classList.remove('konami-pulse'), 900);
          setTimeout(() => setKonamiToast(false), 2800);
        }
      } else {
        i = (k === seq[0]) ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Long-press the logo → just the friendly easter-egg toast.
  const handleLongPress = useCallback(() => {
    setLpToast('Hi there 👋 · thanks for the squeeze');
    buzz('unlock');
    setTimeout(() => setLpToast(''), 2200);
  }, []);

  const projectList = konami
    ? [data.secretProject, ...data.projects]
    : data.projects;

  return (
    <>
      <CustomCursor theme={theme} />
      <div className={`logo-glow ${logoHover ? 'on' : ''}`} aria-hidden="true" />
      <Topbar
        theme={theme}
        onToggleTheme={toggleTheme}
        view={view}
        onToggleView={osReducedMotion() ? null : toggleView}
        onLogoLongPress={handleLongPress}
        onLogoHoverChange={setLogoHover}
      />
      {__PREVIEW__ ? <Backdrop key={`${lab.bg} ${view}`} kind={lab.bg} /> : <Scenery view={view} />}
      <main key={view}>
        <Hero theme={theme} data={data} kind={shown.hero} showRefreshHint={!__PREVIEW__ && look.landing}
          photos={<HeroPhotos key={`${shown.hero} ${shown.set}`} kind={shown.hero} photos={shown.photos} theme={theme} />} />
        <About data={data} full={full} />
        <Work data={data} projects={projectList} unlocked={konami} full={full} />
        <Experience data={data} full={full} />
        <Skills data={data} full={full} />
        <TechReel data={data} full={full} />
        <Contact data={data} full={full} />
      </main>
      <Footer data={data} />

      <div className={`konami-toast ${konamiToast ? 'on' : ''}`}>
        ↑↑↓↓←→←→BA · Secret Project Unlocked
      </div>
      <div className={`lp-toast ${lpToast ? 'on' : ''}`}>
        {lpToast || 'Hi there 👋'}
      </div>
      {__PREVIEW__ && <PreviewLab lab={lab} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
setTimeout(() => window.initEasterEggs && window.initEasterEggs(), 1200);
