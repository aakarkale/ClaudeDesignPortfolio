// ====================================================================
// Photo water — a picture that behaves like the surface of a pond (WebGL).
//   show(photo, x, y) the next picture spreads out from a drop at x, y
//   touch(x, y, s)    a ripple of strength s
//   scroll(p)         the picture melts and runs down the page
// Draws only while something is moving. Returns null without WebGL.
// ====================================================================
import { clamp01, crop, loop } from './hero-kit.js';

// RIPPLES and PAD are also written out in the shader: a template with values
// in it can't be dropped from the live bundle.
const RIPPLES = 10, PAD = 24, LIFE = 2.4;
const VERT = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }';
const FRAG = `
precision highp float;
uniform sampler2D was, now;
uniform vec2 size, res, drop;
uniform float dpr, q, reach, melt;
uniform vec4 rip[10];
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr - 24.;
  float u = p.x / size.x;
  // Each strip of the picture runs down at its own speed.
  float n = .62 * noise(u * 8. + 3.) + .38 * noise(u * 19. + 40.);
  float low = 1. + melt * (.12 + 1.9 * n * n);
  float top = melt * melt * (.55 + .5 * noise(u * 5. + 9.));
  float v = (p.y / size.y - top) / max(low - top, .02);
  vec2 s = vec2(p.x, v * size.y);

  vec2 d = vec2(0.); float shine = 0.;
  for (int i = 0; i < 10; i++) {
    vec4 r = rip[i];
    if (r.w <= 0.) continue;
    vec2 w = s - r.xy; float l = max(length(w), 1.), f = l - r.z * 230.;
    float e = exp(-f * f / 2600.) * r.w * exp(-r.z * 1.7);
    float k = sin(f * .105) * e;
    d += w / l * k * 15.; shine += k * (w.y / l * -.6 + .4);
  }
  float inside = 1.;
  if (q < 1.) {
    vec2 w = s - drop; float l = max(length(w), 1.);
    float f = l - q * reach + sin(atan(w.y, w.x) * 5. + q * 6.) * 9. * q;
    float e = exp(-f * f / 5200.) * (1. - q * .45);
    float k = sin(f * .07) * e;
    d += w / l * k * 34.; shine += k * .9;
    inside = smoothstep(3., -3., f);
  }
  vec2 uv = clamp((s + d) / size, 0., 1.);
  vec3 col = mix(texture2D(was, uv).rgb, texture2D(now, uv).rgb, inside);
  col += shine * .3;
  vec2 b = abs(s - size * .5) - size * .5 + 18.;
  float edge = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - 18.;
  float a = smoothstep(.7, -.7, edge) * (1. - smoothstep(.8, 1., melt));
  a *= mix(1., smoothstep(0., 130., gl_FragCoord.y / dpr), min(1., melt * 5.)); // don't cut the drips off
  gl_FragColor = vec4(clamp(col, 0., 1.) * a, a);
}`;

export function mountWater(canvas, frame) {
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
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'at');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['was', 'now', 'size', 'res', 'drop', 'dpr', 'q', 'reach', 'melt', 'rip'].map((k) => [k, gl.getUniformLocation(program, k)]));
  const textures = [0, 1].map((unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    return t;
  });
  const fill = (unit, { image, look }) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, crop(image, fw * dpr, fh * dpr, look));
  };
  gl.uniform1i(U.was, 0); gl.uniform1i(U.now, 1);

  let fw = 0, fh = 0, ch = 0, dpr = 1, alive = true, token = 0;
  let was = null, now = null, t0 = -1e9, melt = 0, next = 0;
  const rip = Array.from({ length: RIPPLES }, () => ({ x: 0, y: 0, t: -1e9, s: 0 }));

  const run = loop((dt, time) => {
    if (!alive || !fw || !now) return false;
    const q = clamp01((time - t0) / 1500);
    const data = new Float32Array(RIPPLES * 4);
    let busy = q < 1;
    rip.forEach((r, k) => {
      const age = (time - r.t) / 1000;
      if (age < LIFE) { busy = true; data.set([r.x, r.y, Math.max(0, age), r.s], k * 4); }
    });
    gl.uniform4fv(U.rip, data);
    gl.uniform1f(U.q, was ? 1 - (1 - q) ** 1.6 : 1);
    gl.uniform1f(U.melt, melt);
    // Nothing is drawn below the frame until it melts, so don't shade it.
    const rows = melt ? canvas.height : Math.round((fh + PAD * 2) * dpr);
    gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, canvas.height - rows, canvas.width, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return busy;
  });

  const resize = () => {
    const host = frame.parentElement;
    fw = frame.offsetWidth; fh = frame.offsetHeight;
    if (!fw) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    ch = Math.min(fh * 2.2, Math.max(fh, host.clientHeight - frame.offsetTop)) + PAD * 2;
    canvas.style.width = `${fw + PAD * 2}px`; canvas.style.height = `${ch}px`;
    canvas.width = Math.round((fw + PAD * 2) * dpr); canvas.height = Math.round(ch * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.size, fw, fh); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.dpr, dpr);
    if (was) fill(0, was);
    if (now) fill(1, now);
    run.wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(frame); ro.observe(frame.parentElement);
  resize();

  return {
    show(photo, x, y) {
      const mine = ++token, image = new Image();
      image.onload = () => {
        if (!alive || mine !== token) return;
        was = now; now = { image, look: photo.x };
        if (!fw) return;
        if (was) fill(0, was);
        fill(1, now);
        const px = x ?? fw * 0.5, py = y ?? fh * 0.42;
        gl.uniform2f(U.drop, px, py);
        gl.uniform1f(U.reach, Math.hypot(Math.max(px, fw - px), Math.max(py, fh - py)) + 130);
        t0 = was ? performance.now() : -1e9;
        run.wake();
      };
      image.src = photo.src;
    },
    touch(x, y, s) {
      Object.assign(rip[next], { x, y, s, t: performance.now() });
      next = (next + 1) % RIPPLES;
      run.wake();
    },
    scroll(p) { if (p !== melt) { melt = p; run.wake(); } },
    destroy() {
      alive = false; run.stop(); ro.disconnect();
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    },
  };
}
