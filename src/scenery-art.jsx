// The four little windows of the scenery picker: each background in miniature.
// The parts marked .mv move while the window is pointed at or picked (hero.css).
import React from 'react';

const ring = (n, draw) => Array.from({ length: n }, (_, k) => <g key={k} transform={`rotate(${(k * 360) / n} 24 24)`}>{draw(k)}</g>);

const Journey = () => (
  <>
    <rect width="48" height="48" fill="#9ccbea" />
    <circle cx="35.500" cy="12" r="4.600" fill="#f2b632" />
    <path d="M0 31Q9 19 20 28T48 24V48H0z" fill="#5f9a5a" />
    <rect y="35" width="48" height="13" fill="#3f7fb5" />
    <path d="M4 41h7M19 43.500h8M33 40.500h8" stroke="#cfe6f5" strokeWidth="1.300" strokeLinecap="round" />
    <path d="M0 19Q6 30 14 13Q24 36 34 13Q42 30 48 19M19 24.500V34M24 27V34M29 24.500V34M6 25V34M42 25V34" fill="none" stroke="#c23c24" strokeWidth="1.100" />
    <path d="M14 11V40M34 11V40" stroke="#d8452b" strokeWidth="2.800" />
    <path d="M0 34.500H48" stroke="#d8452b" strokeWidth="2.400" />
    <g className="mv art-car"><rect x="19" y="28.600" width="10.500" height="4" rx="1.300" fill="#fff6e0" /><path d="M21 28.800L22.600 26H26L27.800 28.800z" fill="#23252b" /><circle cx="21.700" cy="32.900" r="1.400" fill="#23252b" /><circle cx="26.900" cy="32.900" r="1.400" fill="#23252b" /></g>
  </>
);

const fish = (skin, spot) => (
  <>
    <path d="M9.500 25C9 15.500 16.500 9.500 24 10.500C29.500 11.300 31 16.300 27.300 18.300C22 20.800 15.500 18.800 9.500 25z" fill={skin} />
    <path d="M10 24.500C7.800 26 6.800 28.500 7.200 31C8.800 29.200 9.700 28.800 11.700 28.600C10.700 27.400 10.300 26 10 24.500z" fill={skin} opacity=".8" />
    <path d="M17.500 12.300C20 10.600 23 10.300 25 10.800C25 14 22 17.200 18.600 17.500C17.200 16 16.900 14 17.500 12.300z" fill={spot} />
    <circle cx="27" cy="13.600" r=".9" fill="#1c1f22" />
  </>
);
const Koi = () => (
  <>
    <rect width="48" height="48" fill="#17504d" />
    <circle cx="24" cy="24" r="19" fill="none" stroke="#2c6d68" strokeWidth="1" />
    <path d="M39 42a7.500 7.500 0 1 1 5-9l-7 2z" fill="#6ba55c" />
    <g className="mv art-swim">{fish('#fbf4e6', '#e4472c')}<g transform="rotate(180 24 24)">{fish('#f08a24', '#fbf4e6')}</g></g>
  </>
);

const Loom = () => (
  <>
    <rect width="48" height="48" fill="#1d1418" />
    {['#e0a526', '#c42f6b', '#2f9c8c', '#e0a526', '#c42f6b', '#2f9c8c', '#e0a526', '#c42f6b'].map((c, k) => <path key={k} d={`M${3 + k * 6} 26V48`} stroke={c} strokeWidth="1.500" />)}
    <rect width="48" height="28" fill="#8a1f52" />
    <path d="M0 5.500H48M0 23.500H48" stroke="#e9b23a" strokeWidth="2.400" />
    <path d="M0 28H48" stroke="#e9b23a" strokeWidth="1" />
    {[0, 1, 2, 3].map((k) => <path key={k} d={`M${6 + k * 12} 9.500l4 5-4 5-4-5z`} fill={k % 2 ? '#2f9c8c' : '#e9b23a'} />)}
    <g className="mv art-shuttle"><path d="M15 37Q24 31.500 33 37Q24 42.500 15 37z" fill="#c98a4b" /><path d="M20 37h8" stroke="#fbe9c6" strokeWidth="2" strokeLinecap="round" /></g>
  </>
);

const Rangoli = () => (
  <>
    <rect width="48" height="48" fill="#2b1b3a" />
    <g className="mv art-turn">
      {ring(8, () => <path d="M24 3.500Q29 10 24 17Q19 10 24 3.500z" fill="#ef6a9b" />)}
      {ring(8, () => <circle cx="32.200" cy="4.300" r="1.700" fill="#f7c948" />)}
      {ring(8, () => <path d="M24 10.500Q27.500 15 24 19.500Q20.500 15 24 10.500z" fill="#39b58a" transform="rotate(22.500 24 24)" />)}
      <circle cx="24" cy="24" r="7.400" fill="#f7c948" />
      {ring(8, () => <path d="M24 17.800Q26.200 20.800 24 24Q21.800 20.800 24 17.800z" fill="#e4472c" />)}
      <circle cx="24" cy="24" r="1.900" fill="#fff6e0" />
    </g>
  </>
);

const ART = { journey: Journey, koi: Koi, loom: Loom, rangoli: Rangoli };
export function Window({ id }) {
  const Art = ART[id];
  return <svg className="sc-window" viewBox="0 0 48 48" aria-hidden="true"><Art /></svg>;
}
