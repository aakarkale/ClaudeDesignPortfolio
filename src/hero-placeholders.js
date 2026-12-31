// ====================================================================
// Stand-in pictures for the photo hero mock-ups (preview builds only).
// Five drawn scenes with the same faceless figure, framed the way the
// real portraits should be: 4:5, head in the upper half, room around it.
// ====================================================================
const figure = ({ x = 400, y = 0, s = 1, skin, shade, hair, top, topShade, extra = '' }) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-335 1060C-335 815-262 748-96 694L96 694C262 748 335 815 335 1060Z" fill="${top}"/>
    <path d="M40 694L96 694C262 748 335 815 335 1060L70 1060Z" fill="${topShade}" opacity=".75"/>
    <path d="M-72 530L-86 698Q0 790 86 698L72 530Z" fill="${shade}"/>
    <ellipse cx="-127" cy="412" rx="19" ry="35" fill="${shade}"/><ellipse cx="127" cy="412" rx="19" ry="35" fill="${shade}"/>
    <path d="M-126 398C-132 268-72 212 0 212C72 212 132 268 126 398C122 505 70 592 0 592C-70 592-122 505-126 398Z" fill="${skin}"/>
    <path d="M22 213C80 222 131 276 126 398C122 505 70 592 0 592C64 520 78 330 22 213Z" fill="${shade}" opacity=".55"/>
    <path d="M-141 392C-168 226-84 150 14 156C118 158 164 236 141 392C133 344 116 312 92 292C34 322-52 318-96 286C-117 312-132 346-141 392Z" fill="${hair}"/>
    ${extra}
  </g>`;

const scene = (defs, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 800 1000"><defs>${defs}</defs>${body}</svg>`);

const grad = (id, stops, attrs = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

const cables = () => Array.from({ length: 17 }, (_, i) => {
  const x = 118 + i * 35, k = (x - 398) / 280;
  return `<path d="M${x} 392V${392 - 28 - 226 * k * k}" stroke="#7a1f1a" stroke-width="3"/>`;
}).join('');
const windows = () => Array.from({ length: 84 }, (_, i) => {
  const c = i % 12, r = Math.floor(i / 12), on = (i * 37) % 5 < 2;
  return on ? `<rect x="${24 + c * 66}" y="${120 + r * 92}" width="26" height="40" fill="${i % 3 ? '#ffcf6b' : '#8fb6ff'}" opacity="${0.35 + ((i * 13) % 6) / 10}"/>` : '';
}).join('');

// A function, so nothing here runs (or ships) in a build that never calls it.
export const placeholders = () => [
  { label: 'Clean portrait', src: scene(
    '<radialGradient id="a" cx=".32" cy=".3" r=".9"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#f0b93a"/><stop offset="1" stop-color="#b87a18"/></radialGradient>',
    '<rect width="800" height="1000" fill="url(#a)"/>' +
    figure({ skin: '#d79a70', shade: '#8f5638', hair: '#1d1512', top: '#22304f', topShade: '#0f1830', extra: '<path d="M-86 698L0 868L86 698L52 742L0 790L-52 742Z" fill="#f6f1e6"/>' })) },
  { label: 'City beach at sunset', src: scene(
    grad('b', [[0, '#3b2a78'], [0.35, '#c4456f'], [0.55, '#ff9a4d'], [0.62, '#ffd98a'], [0.63, '#274a7a'], [1, '#0f1d3d']]),
    '<rect width="800" height="1000" fill="url(#b)"/><circle cx="250" cy="560" r="96" fill="#fff0b8"/><rect y="626" width="800" height="374" fill="#1c3765"/>' +
    `<g><path d="M-20 392H820" stroke="#a52d22" stroke-width="13"/><path d="M118 640V130M678 640V130" stroke="#a52d22" stroke-width="22"/><path d="M118 138Q398 590 678 138" fill="none" stroke="#7a1f1a" stroke-width="7"/>${cables()}</g>` +
    figure({ x: 470, y: 150, s: 0.88, skin: '#e0905c', shade: '#7c4030', hair: '#1a1014', top: '#e9e2d2', topShade: '#a8788a' })) },
  { label: 'Marathon day', src: scene(
    grad('c', [[0, '#7fc4f2'], [0.5, '#d9effb']]) + grad('d', [[0, '#c9583f'], [1, '#8f2f22']]),
    '<rect width="800" height="1000" fill="url(#c)"/><path d="M0 520L800 520L800 1000L0 1000Z" fill="url(#d)"/>' +
    [-900, -520, -200, 90, 400, 710, 1000, 1320, 1700].map((x) => `<path d="M400 440L${x} 1000" stroke="#fff" stroke-width="7" opacity=".85"/>`).join('') +
    '<rect y="430" width="800" height="92" fill="#3f7d4a"/><rect x="60" y="250" width="680" height="96" rx="8" fill="#141414"/><path d="M80 346V520M720 346V520" stroke="#141414" stroke-width="16"/>' +
    '<text x="400" y="318" font-family="Arial, sans-serif" font-weight="800" font-size="60" fill="#ffdd55" text-anchor="middle" letter-spacing="10">FINISH</text>' +
    figure({ x: 380, y: 60, s: 0.94, skin: '#cf8f66', shade: '#85503a', hair: '#191310', top: '#ff5a3c', topShade: '#b52c1c', extra: '<rect x="-108" y="812" width="216" height="142" rx="8" fill="#fffdf6"/><text x="0" y="910" font-family="Arial, sans-serif" font-weight="800" font-size="84" fill="#161616" text-anchor="middle">26.2</text>' })) },
  { label: 'Flying the drone', src: scene(
    grad('e', [[0, '#0c6b78'], [0.55, '#36b6b0'], [1, '#c8efe0']], 'x1="0" y1="0" x2="1" y2="1"'),
    '<rect width="800" height="1000" fill="url(#e)"/><path d="M0 640C140 560 210 690 360 610S640 520 800 610V1000H0Z" fill="#f4fbf5"/><path d="M0 690C140 610 230 740 380 660S650 570 800 660V1000H0Z" fill="#e6cd98"/>' +
    '<g transform="translate(610 150)" stroke="#101418" stroke-width="10" fill="#101418"><path d="M-84 -32L84 32M-84 32L84 -32"/><rect x="-34" y="-20" width="68" height="40" rx="12"/><g fill="#101418" opacity=".55" stroke="none"><ellipse cx="-88" cy="-36" rx="52" ry="11"/><ellipse cx="88" cy="-36" rx="52" ry="11"/><ellipse cx="-88" cy="30" rx="52" ry="11"/><ellipse cx="88" cy="30" rx="52" ry="11"/></g></g>' +
    figure({ x: 320, y: 110, s: 0.9, skin: '#d2946b', shade: '#80513a', hair: '#17110f', top: '#1f6f58', topShade: '#0d3a2f' })) },
  { label: 'On stage', src: scene(
    grad('f', [[0, '#0b1030'], [1, '#231447']]) + '<radialGradient id="g" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#8f7bff" stop-opacity=".95"/><stop offset="1" stop-color="#8f7bff" stop-opacity="0"/></radialGradient>',
    `<rect width="800" height="1000" fill="url(#f)"/>${windows()}<rect width="800" height="1000" fill="url(#g)"/>` +
    figure({ x: 410, y: 30, skin: '#e7ab86', shade: '#6a3f63', hair: '#120d1c', top: '#17171d', topShade: '#050508', extra: '<path d="M-60 700L0 760L60 700L40 830L-40 830Z" fill="#6f63d8"/><path d="M96 560L150 600" stroke="#0a0a0c" stroke-width="9"/>' })) },
];
