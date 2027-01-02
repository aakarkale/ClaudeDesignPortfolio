// Builds the review copies into _site/ (used by Vercel previews):
//   /       the prototype: every hero, background and font pairing, with the
//           options bar. Kept for reference.
//   /live/  the page exactly as the live build makes it.
// Both tell search engines to stay away and leave out the analytics tags, so
// review visits don't count towards the real site's numbers.
import { buildSync } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const strip = (html, label, pattern) => {
  const next = html.replace(pattern, '');
  if (next === html) throw new Error(`preview: could not find the ${label} snippet to remove`);
  return next;
};
let page = readFileSync('index.html', 'utf8');
page = strip(page, 'Google tag', /<!-- Google tag \(gtag\.js\) -->\s*<script[^>]*><\/script>\s*<script>[\s\S]*?<\/script>\s*/);
page = strip(page, 'Umami', /<!-- Umami Cloud analytics -->\s*<script[^>]*><\/script>\s*/);
page = strip(page, 'Clarity', /<!-- Microsoft Clarity -->\s*<script[^>]*>[\s\S]*?<\/script>\s*/);
page = page.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex, nofollow" />');

function build(out, prototype) {
  mkdirSync(out, { recursive: true });
  buildSync({
    entryPoints: ['src/main.jsx'],
    bundle: true,
    minify: true,
    format: 'iife',
    define: { 'process.env.NODE_ENV': '"production"', __PREVIEW__: String(prototype) },
    outfile: `${out}/dist/bundle.js`,
  });
  for (const dir of ['css', 'papers', 'assets']) cpSync(dir, `${out}/${dir}`, { recursive: true });
  const html = prototype ? page.replace('<link rel="stylesheet" href="css/hero.css" />', '$&\n<link rel="stylesheet" href="css/hero-lab.css" />') : page;
  writeFileSync(`${out}/index.html`, html);
}
rmSync('_site', { recursive: true, force: true });
build('_site', true);
cpSync('preview/photos', '_site/photos', { recursive: true }); // pictures only the prototype offers
build('_site/live', false);
console.log('Preview built: _site/ (prototype) and _site/live/');
