// The page-long backgrounds, and the canvas that shows one. Visitors pick one
// of four (see scenery.jsx); the prototype has all ten. Scenes live in backdrops-{travel,living,craft,sky,ground}.js.
import React, { useEffect, useRef } from 'react';
import { mountBackdrop } from './backdrop-kit.js';
import { isCalm } from './view.js';
import { journey } from './backdrops-travel.js';
import { koi } from './backdrops-living.js';
import { knit, loom, rangoli } from './backdrops-craft.js';
import { fog, stars, birds } from './backdrops-sky.js';
import { metro, city } from './backdrops-ground.js';

const SCENES = __PREVIEW__ ? { metro, fog, stars, birds, knit, city, journey, koi, loom, rangoli } : { journey, koi, loom, rangoli };

export function Backdrop({ kind }) {
  const ref = useRef(null), calm = isCalm();
  useEffect(() => mountBackdrop(ref.current, SCENES[kind], calm), [kind, calm]);
  return <canvas ref={ref} className={`bd${calm ? ' bd-still' : ''}`} data-bg={kind} aria-hidden="true" />;
}
