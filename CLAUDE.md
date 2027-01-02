# Project conventions

## Analytics snippets — required on every HTML page

Whenever a new HTML page is added to this project, the `<head>` MUST include
all three of the following analytics snippets. Add them automatically — the
user does not need to be asked or reminded.

Order inside `<head>`:

1. **Google tag (gtag.js)** — placed immediately after the opening `<head>` tag:
   ```html
   <!-- Google tag (gtag.js) -->
   <script async src="https://www.googletagmanager.com/gtag/js?id=G-GKL17QNBEL"></script>
   <script>
     window.dataLayer = window.dataLayer || [];
     function gtag(){dataLayer.push(arguments);}
     gtag('js', new Date());

     gtag('config', 'G-GKL17QNBEL');
   </script>
   ```

2. **Umami Cloud** — placed after the stylesheet links:
   ```html
   <!-- Umami Cloud analytics -->
   <script defer src="https://cloud.umami.is/script.js" data-website-id="b2dbc135-99e0-4d6f-9295-7d4983e06d13"></script>
   ```

3. **Microsoft Clarity** — placed right after the Umami snippet:
   ```html
   <!-- Microsoft Clarity -->
   <script type="text/javascript">
       (function(c,l,a,r,i,t,y){
           c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
           t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
           y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
       })(window, document, "clarity", "script", "wysdtrb9d5");
   </script>
   ```

The canonical reference implementation is `index.html`. When adding new pages,
mirror its head structure.

## Deploy

GitHub Pages deploy runs from `.github/workflows/deploy.yml` on every push to
`main`. The workflow copies `index.html`, `sitemap.xml`, `llms.txt`,
`robots.txt`, `css/`, `dist/`, `papers/`, and `assets/` into `_site/`. If a new
top-level file or directory needs to ship to Pages, update the workflow's
"Stage site files" step.

The site is served at **https://www.aakarkale.com/** (the custom domain is set
in the repo's Settings → Pages, not by a `CNAME` file, since the site deploys
through Actions). The old `aakarkale.github.io` URL redirects there.

## SEO / AEO output is generated — don't hand-edit it

`npm run build` runs `scripts/seo.mjs` before esbuild. It reads `src/data.js`
and regenerates:

- the `<!-- seo:head:* -->` block in `index.html` (canonical, JSON-LD)
- the `<!-- seo:static:* -->` block inside `#root` (a static HTML mirror of the
  page for crawlers that don't run JavaScript; React replaces it on mount)
- `sitemap.xml`, `llms.txt` and `robots.txt`

To change any of that content, edit `src/data.js` (or the generator), then run
`npm run build` and commit the regenerated files. The public URL lives in
`SITE_URL` at the top of the script; if the address ever changes, update it
there and in the `og:`/`twitter:` tags in `index.html`.

## Full view and quick view

The page has two views (`src/view.js`). **Full** renders the scroll scenes in
`src/scenes.jsx` + `css/scenes.css`; **quick** renders the calm, static
sections in `src/sections.jsx`. Visitors with reduced motion always get quick,
and `?view=quick` links straight to it. Any content change must work in both;
both read `src/data.js`.

## What changes on refresh, and what visitors pick

- **Hero and fonts rotate** (`src/rotation.js`). A fresh landing always shows the
  badge in the site's own fonts. Each refresh moves one step: badge, boarding
  pass, paint, film, with the fonts alternating between the site's own and set A
  (Unbounded + DM Sans, in `css/app.css`), so eight refreshes show every pair.
- **Visitors pick the background** (`src/scenery.jsx`, little windows drawn in
  `src/scenery-art.jsx`): Mumbai to San Francisco (the default), koi pond,
  Paithani loom, rangoli. Hover peeks through a round hole, a click or a wide drag
  opens it. The choice is kept in `localStorage` (`ak_scenery`). Under 1000px the
  row lives in the hero (`.hero-dock`).
- Hero scenes: shell in `src/hero-photos.jsx`, scenes in
  `src/hero-photos-{more,objects,toys}.jsx`, gestures in `src/hero-hooks.js`.
  Their photos are in `assets/photos/`, listed in `src/hero-library.js`.
- Backgrounds: one fixed canvas behind the page, run by `src/backdrop-kit.js`,
  scenes in `src/backdrops-{travel,living,craft,sky,ground}.js`. The route in
  `journey` follows the places in `src/data.js`; update its signs if those change.
- All of the live styling for these is in `css/hero.css`.

## Preview builds and the prototype

`npm run preview` builds `_site/` for Vercel previews (`vercel.json`), without the
analytics snippets and with `noindex`:

- `/` is the **prototype**, kept for reference (`__PREVIEW__` is true). It has the
  options bar (`src/preview-lab.jsx`, `css/hero-lab.css`): font pairings, seven
  heroes (`?hero=<name>`, names in `HEROES`) and ten backgrounds (`?bg=<name>`,
  names in `BACKS`). Photos only it uses are in `preview/photos/`. Live-only styles
  are scoped with `:root:not([data-lab])` so the prototype keeps its look.
- `/live/` is the page exactly as the live build makes it.

None of the prototype-only parts reach the live build. Vercel never deploys
`main`; the live site is GitHub Pages only. The prototype as last reviewed is
commit 61cdc21; earlier ideas that were dropped are in 3e6063c (both in PR #84).
The site as it was before this redesign is commit 5a72a0a, also saved as its own
Vercel project, `aakar-portfolio-before-redesign` (not connected to this repo).
