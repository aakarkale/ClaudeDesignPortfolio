// Builds a review copy of the site into _site/ (used by Vercel previews).
// Differences from the live build: the type lab is switched on, search
// engines are told to stay away, and the analytics tags are removed so
// review visits don't count towards the real site's numbers.
import { buildSync } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = '_site';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

buildSync({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  format: 'iife',
  define: { 'process.env.NODE_ENV': '"production"', __PREVIEW__: 'true' },
  outfile: `${OUT}/dist/bundle.js`,
});
for (const dir of ['css', 'papers', 'assets']) cpSync(dir, `${OUT}/${dir}`, { recursive: true });

const strip = (html, label, pattern) => {
  const next = html.replace(pattern, '');
  if (next === html) throw new Error(`preview: could not find the ${label} snippet to remove`);
  return next;
};
let html = readFileSync('index.html', 'utf8');
html = strip(html, 'Google tag', /<!-- Google tag \(gtag\.js\) -->\s*<script[^>]*><\/script>\s*<script>[\s\S]*?<\/script>\s*/);
html = strip(html, 'Umami', /<!-- Umami Cloud analytics -->\s*<script[^>]*><\/script>\s*/);
html = strip(html, 'Clarity', /<!-- Microsoft Clarity -->\s*<script[^>]*>[\s\S]*?<\/script>\s*/);
html = html.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n<meta name="robots" content="noindex, nofollow" />');
html = html.replace('<link rel="stylesheet" href="css/scenes.css" />', '$&\n<link rel="stylesheet" href="css/hero-lab.css" />');
cpSync('preview/photos', `${OUT}/photos`, { recursive: true }); // mock-up pictures, not part of the live site
cpSync('preview/fonts', `${OUT}/fonts`, { recursive: true });
writeFileSync(`${OUT}/index.html`, html);
console.log(`Preview built in ${OUT}/`);
