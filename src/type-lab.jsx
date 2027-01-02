// ====================================================================
// Type lab — preview builds only. Tries the twelve font pairings from the
// "Type options" sheet on the real page, using the same letters (A–L).
// `?font=G` opens the page on a pairing, so one can be shared as a link.
// Production builds drop this component (__PREVIEW__ is false there).
// ====================================================================
import React, { useEffect, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const PAIRS = {
  A: ['Unbounded + DM Sans', 'Unbounded', 'DM Sans'],
  B: ['DM Sans', 'DM Sans', 'DM Sans'],
  C: ['Plus Jakarta Sans', 'Plus Jakarta Sans', 'Plus Jakarta Sans'],
  D: ['Geist', 'Geist', 'Geist'],
  E: ['Montserrat + DM Sans', 'Montserrat', 'DM Sans'],
  F: ['Manrope', 'Manrope', 'Manrope'],
  G: ['Instrument Serif + Inter', 'Instrument Serif', 'Inter'],
  H: ['Fraunces + Figtree', 'Fraunces', 'Figtree'],
  I: ['Bricolage Grotesque + DM Sans', 'Bricolage Grotesque', 'DM Sans'],
  J: ['Space Grotesk + JetBrains Mono', 'Space Grotesk', 'Space Grotesk', 'JetBrains Mono'],
  K: ['Barlow Condensed + Barlow', 'Barlow Condensed', 'Barlow'],
  L: ['Martian Mono', 'Martian Mono', 'Martian Mono', 'Martian Mono'],
};
// Google Fonts axis requests; everything not listed is a 400–800 range.
const AXES = {
  'Instrument Serif': 'ital@0;1',
  'Barlow Condensed': 'wght@500;600;700;800',
  Barlow: 'wght@400;500;600;700',
  Fraunces: 'ital,opsz,wght@0,9..144,400..800;1,9..144,400..800',
  'Space Grotesk': 'wght@400..700',
  'DM Sans': 'ital,wght@0,400..800;1,400..800',
  Unbounded: 'wght@400..900',
};
const VARS = ['--font-head', '--font-display', '--font-body', '--font-mono'];

function load(families) {
  const id = `type-lab-${families.join('-').replace(/\s/g, '')}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${families
    .map((f) => `family=${f.replace(/ /g, '+')}:${AXES[f] || 'wght@400..800'}`).join('&')}&display=swap`;
  document.head.append(link);
}

function initialPair() {
  try {
    const q = (new URLSearchParams(window.location.search).get('font') || '').toUpperCase();
    return PAIRS[q] ? q : sessionStorage.getItem('ak_font') || '';
  } catch (e) { return ''; }
}

export function TypeLab() {
  const [pair, setPair] = useState(initialPair);

  useEffect(() => {
    const root = document.documentElement;
    try {
      sessionStorage.setItem('ak_font', pair);
      const u = new URL(window.location.href);
      if (pair) u.searchParams.set('font', pair); else u.searchParams.delete('font');
      window.history.replaceState(window.history.state, '', u);
    } catch (e) {}
    root.dataset.font = pair;
    if (!pair) {
      VARS.forEach((v) => root.style.removeProperty(v));
    } else {
      const [, head, body, mono = 'Geist'] = PAIRS[pair];
      load([...new Set([head, body, mono])]);
      root.style.setProperty('--font-head', `'${head}', system-ui, sans-serif`);
      root.style.setProperty('--font-display', `'${head}', system-ui, sans-serif`);
      root.style.setProperty('--font-body', `'${body}', system-ui, sans-serif`);
      root.style.setProperty('--font-mono', `'${mono}', ui-monospace, monospace`);
    }
    // New metrics mean new section heights: re-measure once they are in.
    const t = setTimeout(() => document.fonts.ready.then(() => ScrollTrigger.refresh()), 400);
    return () => clearTimeout(t);
  }, [pair]);

  return (
    <label className="type-lab">
      <span>Type</span>
      <select value={pair} onChange={(e) => setPair(e.target.value)}>
        <option value="">Current site fonts</option>
        {Object.entries(PAIRS).map(([k, [name]]) => <option key={k} value={k}>{`${k} · ${name}`}</option>)}
      </select>
    </label>
  );
}
