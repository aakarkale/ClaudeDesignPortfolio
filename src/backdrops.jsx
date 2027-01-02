// The page-long backgrounds offered on preview builds, and the layer that
// shows one. Scenes live in backdrops-{travel,living,craft,sky,play,ground}.js.
import React, { useEffect, useRef } from 'react';
import { mountBackdrop } from './backdrop-kit.js';
import { isCalm } from './view.js';
import { monsoon, fog, kites, stars, birds } from './backdrops-sky.js';
import { words, crowd, dominoes, bugs, knit } from './backdrops-play.js';
import { journey, route, chart } from './backdrops-travel.js';
import { drones, koi, marathon, tide } from './backdrops-living.js';
import { loom, rangoli, orrery } from './backdrops-craft.js';
import { metro, poppies, zen, lights, city } from './backdrops-ground.js';

const SCENES = {
  journey, route, drones, koi, loom, rangoli, marathon, orrery, tide, chart,
  words, crowd, metro, monsoon, fog, kites, poppies, dominoes, bugs, zen, stars, birds, knit, lights, city,
};

export function Backdrop({ kind }) {
  const ref = useRef(null), calm = isCalm();
  useEffect(() => mountBackdrop(ref.current, SCENES[kind], calm), [kind, calm]);
  return <canvas ref={ref} className={`bd${calm ? ' bd-still' : ''}`} data-bg={kind} aria-hidden="true" />;
}
