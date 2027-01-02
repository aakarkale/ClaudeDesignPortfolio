// ====================================================================
// Preview lab — the bar that switches mock-ups on review builds: which
// photo hero, which page background, which pictures and which font pairing.
// Pictures added with the button are read in the browser, never uploaded.
// The address always matches the bar (`?hero=film&bg=koi&font=H`), so
// copying it shares the exact mix. Names are the keys of HEROES and BACKS.
// ====================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { photos as chosen, more } from './hero-library.js';
import { TypeLab } from './type-lab.jsx';

// The shortlists. The numbers are the ones they were first shown with.
const HEROES = {
  letters: '5 · Letters', film: '7 · Film', badge: '13 · Badge', pass: '15 · Boarding pass', drone: '20 · Drone', desktop: '21 · Retro desktop', paint: '31 · Paint',
};
const BACKS = {
  metro: '3 · Metro map', fog: '5 · Fog', stars: '11 · Night sky', birds: '12 · Starlings', knit: '13 · Knitwear',
  city: '15 · Flyover', journey: '16 · Mumbai to San Francisco', koi: '19 · Koi pond', loom: '20 · Paithani loom', rangoli: '21 · Rangoli',
};
const KINDS = /* @__PURE__ */ Object.keys(HEROES);
const GROUNDS = /* @__PURE__ */ Object.keys(BACKS);
const saved = (param, key, all, first) => {
  try { const q = new URLSearchParams(window.location.search).get(param) || sessionStorage.getItem(key); if (all[q]) return q; } catch (e) {}
  return first;
};
const keep = (param, key, v) => {
  try { sessionStorage.setItem(key, v); const u = new URL(window.location.href); u.searchParams.set(param, v); window.history.replaceState(window.history.state, '', u); } catch (e) {}
};
const allPhotos = () => [...chosen, ...more()];
const PICKED = /* @__PURE__ */ chosen.map((ph) => ph.id);
const MOST = 7; // more than this and the pictures get too small on a phone

export function useLab() {
  const [hero, setHeroState] = useState(() => saved('hero', 'ak_hero_lab', HEROES, 'film'));
  const [bg, setBgState] = useState(() => saved('bg', 'ak_bg_lab', BACKS, 'journey'));
  const [library, setLibrary] = useState(allPhotos);
  const [picked, setPicked] = useState(() => {
    try {
      const ids = JSON.parse(sessionStorage.getItem('ak_hero_photos') || '[]').filter((id) => allPhotos().some((ph) => ph.id === id));
      if (ids.length) return ids;
    } catch (e) {}
    return PICKED;
  });
  useEffect(() => { keep('hero', 'ak_hero_lab', hero); keep('bg', 'ak_bg_lab', bg); }, []); // an old link may name one that has gone
  const setHero = useCallback((v) => {
    keep('hero', 'ak_hero_lab', v);
    setHeroState(v);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  // The page stays where it is, so backgrounds can be compared on any section.
  const setBg = useCallback((v) => { keep('bg', 'ak_bg_lab', v); setBgState(v); }, []);
  const pick = useCallback((ids) => {
    try { sessionStorage.setItem('ak_hero_photos', JSON.stringify(ids)); } catch (e) {}
    setPicked(ids);
  }, []);
  // Tapping a picture adds it at the end or takes it out; one always stays.
  const toggle = (id) => {
    if (!picked.includes(id)) { if (picked.length < MOST) pick([...picked, id]); } else if (picked.length > 1) pick(picked.filter((p) => p !== id));
  };
  const addPhotos = (files) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, MOST)
      .map((f, k) => ({ id: `own-${Date.now()}-${k}`, label: '', src: URL.createObjectURL(f) }));
    if (!list.length) return;
    setLibrary((all) => [...all, ...list]);
    pick(list.map((ph) => ph.id));
  };
  const photos = useMemo(() => picked.map((id) => library.find((ph) => ph.id === id)), [picked, library]);
  return { hero, setHero, bg, setBg, library, picked, photos, set: picked.join(), toggle, addPhotos };
}

export function PreviewLab({ lab }) {
  const [open, setOpen] = useState(() => window.innerWidth > 640);
  useEffect(() => { document.documentElement.dataset.lab = lab.hero; }, [lab.hero]);
  const [choosing, setChoosing] = useState(false);
  const root = useRef(null);
  useEffect(() => { // the picker covers part of the hero, so a tap outside or Escape puts it away
    if (!choosing) return undefined;
    const away = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !root.current.contains(e.target))) setChoosing(false); };
    window.addEventListener('pointerdown', away); window.addEventListener('keydown', away);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', away); };
  }, [choosing]);
  const pickers = [
    ['Hero', HEROES, KINDS, lab.hero, lab.setHero],
    ['Background', BACKS, GROUNDS, lab.bg, lab.setBg],
  ];
  const any = (list, not) => { const rest = list.filter((v) => v !== not); return rest[Math.floor(Math.random() * rest.length)]; };
  const shuffle = () => { lab.setHero(any(KINDS, lab.hero)); lab.setBg(any(GROUNDS, lab.bg)); };
  return (
    <div ref={root} className={`lab${open ? ' is-open' : ''}`}>
      <button type="button" className="lab-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? 'Close' : 'Try options'}</button>
      <div className="lab-body" hidden={!open}>
          {pickers.map(([name, all, list, now, set]) => (
            <div key={name} className="lab-pick">
              <label className="type-lab"><span>{name}</span>
                <select value={now} onChange={(e) => set(e.target.value)}>
                  {Object.entries(all).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <div className="lab-step">
                {[[-1, 'Previous', '‹'], [1, 'Next', '›']].map(([d, word, sign]) => (
                  <button key={d} type="button" aria-label={`${word} ${name.toLowerCase()}`} onClick={() => set(list[(list.indexOf(now) + d + list.length) % list.length])}>{sign}</button>
                ))}
              </div>
            </div>
          ))}
          <TypeLab />
          <button type="button" className="lab-photos lab-mix" onClick={shuffle}>Surprise me</button>
          <button type="button" className="lab-photos" aria-expanded={choosing} onClick={() => setChoosing((v) => !v)}>Photos ({lab.picked.length})</button>
          {choosing && (
            <div className="lab-picker">
              <p>Tap to add or remove, up to {MOST}. They slide in the order you tap them.</p>
              <div className="lab-thumbs">
                {lab.library.map((ph) => {
                  const at = lab.picked.indexOf(ph.id);
                  return (
                    <button key={ph.id} type="button" className="lab-thumb" aria-pressed={at >= 0} aria-label={ph.label || 'Your photo'} title={ph.label} onClick={() => lab.toggle(ph.id)}>
                      <img src={ph.src} alt="" />{at >= 0 && <b>{at + 1}</b>}
                    </button>
                  );
                })}
                <label className="lab-thumb lab-upload">Add more<input type="file" accept="image/*" multiple onChange={(e) => { lab.addPhotos(e.target.files); setChoosing(false); }} /></label>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
