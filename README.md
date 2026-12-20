# benbomben — personal website

Plain static site: HTML + CSS + a little JS. No build step, so it can be hosted anywhere (GitHub Pages, Netlify, Cloudflare Pages).

```
index.html              landing page (from the Adobe XD "Web 1920 – 1" artboard)
css/style.css           shared styles + design tokens (colours, fonts, spacing, motion)
js/main.js              shared script (name shrinks on scroll, dot field: hover effect and clicks)
js/morph.js             hover morphs (nav words to line graphics, "about" to a phrase)
js/viewer.js            click a photo to expand it (photography page)
js/popups.js            image popups opened from the blue dot (landing page)
assets/img/             images
assets/cursors/         pixel cursors (SVG, with PNG copies for browsers that need them)
architecture/index.html placeholder
objects/index.html      placeholder
photography/index.html  photo layout, written by "npm run photos"
photography/photos.js   photo list for the landing page popups, same
photo-uploads/          put full-size photos here (see "Adding photos")
tools/photos.py         makes the web-size photos and the layout
contact/index.html      placeholder
influences/index.html   placeholder, linked from "about" on the landing page
```

## Adding or building out a page
1. Copy one of the placeholder folders (e.g. `objects/`) and rename it.
2. Keep the `<header>` block identical across pages; mark the current link with `aria-current="page"`.
3. Reuse `.section` / `.section-label` / `.section-body` for ruled sections like "+ about".
4. Add the link to the `<nav>` on every page.

Hover effects live in `css/style.css` (nav underline, "+" rotation), `js/main.js` (dot field) and `js/morph.js` (nav graphics, "about" phrase). To turn the nav graphics off, set `NAV_GRAPHICS` to `false` at the top of `js/morph.js`.

## Adding photos
1. Put JPG, PNG, WebP or TIFF files in `photo-uploads/`. Full size is fine, around 2400px wide or more is ideal.
2. Run `npm run photos`. It needs Python with Pillow (`pip install pillow`).

Photos appear in file name order, so start the names with numbers to arrange them: `01 Delft library.jpg`, `02 Rotterdam.jpg`. The words become the description read out by screen readers. To remove a photo, delete it from `photo-uploads/` and run the command again.

Web-size copies go in `assets/img/photography/`, with location and camera data removed. The site only uses those, so `photo-uploads/` does not need to go on the web host. White space between photos is `--photo-gap` at the top of `css/style.css`; run `npm run photos` after changing it, so the columns end level again.

Photos named in `photo-uploads/big.txt` are shown big, all others small and in pairs. Add or remove a name there and run the command again. The script moves photos a little from file name order so that small pairs don't stack up into a grid. That needs about one big photo for every pair; with fewer, it tells you how many pairs still stack.

## Image popups
Clicking a blue dot opens a random image from the site. There is no list to update: `npm run photos` lists the photography page's photos in `photography/photos.js`, and `js/popups.js` follows the links from the landing page and collects every `<img>` inside `<main>` on the pages it finds. The popup's title is the page's `<title>` up to the " · ". This needs a web server (`npm run dev` or the live site); opened by double-clicking `index.html`, it only finds the photography photos and the landing page's own images.

## Notes
- Font is N27 Regular + Bold (atipo), self-hosted from `assets/fonts/`. Wordmark tracking 100 (0.1em), nav tracking 20 (0.02em), matching XD.
