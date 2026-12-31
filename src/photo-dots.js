// ====================================================================
// Photo dots — a picture drawn as a halftone grid on a stage-sized canvas.
//   show(photo) the old picture streams out one side, the new one in
//   lens        dots part around the cursor, over the real photo below
//   scroll(p)   dots let go of the frame and fall, bottom row first
// The dots are WebGL points, moved in the vertex shader, so twenty thousand of
// them cost the page almost nothing. It only draws while something is moving.
// ====================================================================
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const FOCUS_Y = 0.3; // where faces sit; matches object-position in CSS

const VERT = `
attribute vec2 cellAt; attribute vec2 sizes; attribute vec2 rnd;
uniform vec4 box; uniform vec2 stage; uniform vec2 grid; uniform vec3 lens;
uniform float cell, dpr, q, entering, turning, fall;
varying float vr;
float s(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
void main() {
  vec2 p = box.xy + (cellAt + vec2(mod(cellAt.y, 2.) > .5 ? .75 : .25, .5)) * cell;
  float r = mix(sizes.x, sizes.y, entering) * cell;
  if (turning > .5) {
    float e = s(0., 1., q * 1.4 - rnd.x * .4);
    p.x += (entering - e) * box.z;
    p.y += sin(e * 3.14159) * (rnd.y - .5) * 46.;
    r *= clamp(min(p.x - box.x, box.x + box.z - p.x) / 26., 0., 1.);
  }
  if (lens.z > 1.) {
    vec2 d = p - lens.xy; float l = max(length(d), .01);
    float k = s(lens.z * .8, lens.z * 1.2, l);
    r *= k; p += d / l * (1. - k) * 12.;
  }
  float a = clamp(fall * 1.75 - .42 * (1. - cellAt.y / grid.y) - rnd.x * .33, 0., 1.);
  p += vec2((rnd.y - .5) * a * box.z * 1.5, a * a * stage.y * (.35 + .5 * rnd.x));
  r *= 1. - .75 * a;
  vr = r * dpr;
  gl_PointSize = r < .3 ? 0. : vr * 2. + 2.;
  gl_Position = r < .3 ? vec4(2., 2., 0., 1.) : vec4(p / stage * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;
const FRAG = `
precision mediump float;
uniform vec3 ink; varying float vr;
void main() {
  float a = clamp(vr + .5 - length(gl_PointCoord - .5) * (vr * 2. + 2.), 0., 1.);
  gl_FragColor = vec4(ink * a, a);
}`;

// Returns null where WebGL is missing; the caller then shows the plain photo.
export function mountPhotoDots(canvas, frame, photo, { light }) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(program, sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = (name) => gl.getUniformLocation(program, name);
  const U = Object.fromEntries(['box', 'stage', 'grid', 'lens', 'cell', 'dpr', 'q', 'entering', 'turning', 'fall', 'ink'].map((k) => [k, at(k)]));
  const attribute = (name) => {
    const buffer = gl.createBuffer(), loc = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return (data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); };
  };
  const setCells = attribute('cellAt'), setSizes = attribute('sizes'), setRnd = attribute('rnd');
  const tone = light ? 15 / 255 : 1; // --text-0; the theme attribute lands after this mounts
  gl.uniform3f(U.ink, tone, tone, tone);

  let W = 0, H = 0, fx = 0, fy = 0, fw = 0, fh = 0, cell = 5, cols = 0, rows = 0;
  let from = null, to = null, img = null, look = 0.5, t0 = 0, turning = false;
  let lx = 0, ly = 0, R = 0, targetR = 0, fall = 0;
  let raf = 0, last = 0, alive = true, token = 0;

  function pair() {
    const both = new Float32Array(cols * rows * 2);
    for (let i = 0; i < cols * rows; i++) { both[i * 2] = from ? from[i] : 0; both[i * 2 + 1] = to ? to[i] : 0; }
    setSizes(both);
  }

  function sample(image, x) {
    const c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true });
    const iw = image.naturalWidth || 4, ih = image.naturalHeight || 5;
    const k = Math.max(cols / iw, rows / ih);
    g.imageSmoothingQuality = 'high';
    g.drawImage(image, (cols - iw * k) * x, (rows - ih * k) * FOCUS_Y, iw * k, ih * k);
    const d = g.getImageData(0, 0, cols, rows).data;
    const lum = new Float32Array(cols * rows);
    for (let i = 0; i < lum.length; i++) lum[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
    // Stretch to the picture's own range, so flat photos still read.
    const order = Float32Array.from(lum).sort();
    const lo = order[Math.floor(order.length * 0.03)], hi = Math.max(lo + 0.1, order[Math.floor(order.length * 0.97)]);
    for (let i = 0; i < lum.length; i++) {
      const v = clamp01((lum[i] - lo) / (hi - lo));
      lum[i] = Math.sqrt(light ? 1 - v : v) * 0.56;
      // Let the picture dissolve at its edges instead of ending in a hard slab.
      const c = i % cols, r = Math.floor(i / cols);
      lum[i] *= smooth(-1, 7, Math.min(c, r, cols - 1 - c, rows - 1 - r) - hash(i) * 4);
    }
    return lum;
  }

  function draw(now) {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const q = turning ? clamp01((now - t0) / 1250) : 1;
    R += (targetR - R) * (1 - Math.exp(-dt * 9));
    if (Math.abs(targetR - R) < 0.6) R = targetR;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.q, q); gl.uniform1f(U.turning, turning ? 1 : 0); gl.uniform1f(U.fall, fall);
    gl.uniform3f(U.lens, lx, ly, R);
    for (const entering of turning && from ? [0, 1] : [1]) {
      gl.uniform1f(U.entering, entering);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
    }
    photo.style.setProperty('--lr', `${R.toFixed(1)}px`);
    photo.style.setProperty('--lx', `${(lx - fx).toFixed(1)}px`);
    photo.style.setProperty('--ly', `${(ly - fy).toFixed(1)}px`);
    if (q >= 1) turning = false;
    if (turning || R !== targetR) wake();
  }
  const wake = () => { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(draw); } };

  function resize() {
    const host = frame.parentElement;
    W = host.clientWidth; H = host.clientHeight;
    fx = frame.offsetLeft; fy = frame.offsetTop; fw = frame.offsetWidth; fh = frame.offsetHeight;
    if (!W || !fw) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    cols = Math.round(fw / (fw > 330 ? 4.6 : 4.2)); cell = fw / cols; rows = Math.round(fh / cell);
    turning = false; from = null;
    const cells = new Float32Array(cols * rows * 2), rnd = new Float32Array(cols * rows * 2);
    for (let i = 0; i < cols * rows; i++) {
      cells[i * 2] = i % cols; cells[i * 2 + 1] = Math.floor(i / cols);
      rnd[i * 2] = hash(i); rnd[i * 2 + 1] = hash(i + 0.5);
    }
    setCells(cells); setRnd(rnd);
    gl.uniform4f(U.box, fx, fy, fw, fh); gl.uniform2f(U.stage, W, H); gl.uniform2f(U.grid, cols, rows);
    gl.uniform1f(U.cell, cell); gl.uniform1f(U.dpr, dpr);
    if (img) to = sample(img, look);
    pair();
    wake();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(frame); ro.observe(frame.parentElement);
  resize();

  return {
    show({ src, x = 0.5 }, instant) {
      const mine = ++token, next = new Image();
      next.onload = () => {
        if (!alive || mine !== token) return;
        img = next; look = x;
        if (cols) { from = to; to = sample(next, look); pair(); }
        turning = !!from && !instant; t0 = performance.now();
        wake();
      };
      next.src = src;
    },
    lens(x, y, radius) {
      if (x != null) { lx = fx + x; ly = fy + y; }
      targetR = radius;
      wake();
    },
    scroll(p) { fall = p; if (p > 0.02) targetR = 0; wake(); },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); },
  };
}
