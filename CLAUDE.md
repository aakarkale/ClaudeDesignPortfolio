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

## Full view, quick view and preview builds

The page has two views (`src/view.js`). **Full** renders the scroll scenes in
`src/scenes.jsx` + `css/scenes.css`; **quick** renders the calm, static
sections in `src/sections.jsx`. Visitors with reduced motion always get quick,
and `?view=quick` links straight to it. Any content change must work in both;
both read `src/data.js`.

`npm run preview` builds a review copy into `_site/` for Vercel previews
(`vercel.json`). It strips the analytics snippets, adds `noindex`, and turns on
the options bar in `src/preview-lab.jsx` (`__PREVIEW__`): font pairings, and
32 photo hero mock-ups (`?hero=<name>`, names in `HEROES`) in
`src/hero-photos.jsx`, `src/hero-photos-{more,objects,toys,papers,screens}.jsx` +
`css/hero-lab.css`; shared gestures are in `src/hero-hooks.js`. Their pictures
are in `preview/photos/` (cut-outs in `cut/`, optional; two fonts in `preview/fonts/`), listed in
`src/hero-library.js`. It also offers the ten shortlisted page-long backgrounds
(`?bg=<name>`, names in `SCENES` in `src/backdrops.jsx`, labels in `BACKS` in `src/preview-lab.jsx`):
one fixed canvas behind the whole page, run by `src/backdrop-kit.js`, with the scenes in
`src/backdrops-{travel,living,craft,sky,ground}.js`. The route in `journey` follows the places in
`src/data.js`; update its signs if those change. The fifteen that were dropped are in commit 3e6063c (PR #84).
None of that reaches the live build. Vercel never deploys `main`; the live site is GitHub Pages only.
