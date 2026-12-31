// ====================================================================
// Preview lab — the bar that switches mock-ups on review builds: which
// photo hero, which font pairing, and your own pictures in place of the
// stand-ins. Chosen pictures are read in the browser and never uploaded.
// `?hero=dots|prints|window|camera|now` links straight to one.
// ====================================================================
import React, { useCallback, useEffect, useState } from 'react';
import { placeholders } from './hero-placeholders.js';
import { TypeLab } from './type-lab.jsx';

const HEROES = { dots: '1 · Dots', prints: '2 · Prints', window: '3 · Window', camera: '4 · Camera', now: 'Current hero' };

export function useLab() {
  const [hero, setHeroState] = useState(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('hero') || sessionStorage.getItem('ak_hero_lab');
      if (HEROES[q]) return q;
    } catch (e) {}
    return 'dots';
  });
  const [photos, setPhotos] = useState(placeholders);
  const [own, setOwn] = useState(false);
  const setHero = useCallback((v) => {
    try { sessionStorage.setItem('ak_hero_lab', v); } catch (e) {}
    setHeroState(v);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const addPhotos = useCallback((files) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 7);
    if (!list.length) return;
    setPhotos(list.map((f) => ({ src: URL.createObjectURL(f), label: '' })));
    setOwn(true);
  }, []);
  return { hero, setHero, photos, addPhotos, own };
}

export function PreviewLab({ lab }) {
  const [open, setOpen] = useState(() => window.innerWidth > 640);
  useEffect(() => { document.documentElement.dataset.lab = lab.hero; }, [lab.hero]);
  return (
    <div className={`lab${open ? ' is-open' : ''}`}>
      <button type="button" className="lab-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? 'Close' : 'Try options'}</button>
      <div className="lab-body" hidden={!open}>
          <label className="type-lab"><span>Hero</span>
            <select value={lab.hero} onChange={(e) => lab.setHero(e.target.value)}>
              {Object.entries(HEROES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <TypeLab />
          <label className="lab-photos">
            <input type="file" accept="image/*" multiple onChange={(e) => lab.addPhotos(e.target.files)} />
            {lab.own ? 'Change photos' : 'Add your photos'}
          </label>
      </div>
    </div>
  );
}
