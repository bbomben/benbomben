# benbomben — personal website

Plain static site: HTML + CSS + a little JS. No build step, so it can be hosted anywhere (GitHub Pages, Netlify, Cloudflare Pages).

```
index.html              landing page (from the Adobe XD "Web 1920 – 1" artboard)
css/style.css           shared styles + design tokens (colours, fonts, spacing, motion)
js/main.js              shared script (dot field: hover effect and clicks)
js/morph.js             hover morphs (nav words to line graphics, "about" to a phrase)
js/popups.js            image popups opened from the blue dot (landing page)
assets/img/             images
assets/cursors/         pixel cursors (SVG, with PNG copies for browsers that need them)
architecture/index.html placeholder
objects/index.html      placeholder
photography/index.html  placeholder
contact/index.html      placeholder
influences/index.html   placeholder, linked from "about" on the landing page
```

## Adding or building out a page
1. Copy one of the placeholder folders (e.g. `objects/`) and rename it.
2. Keep the `<header>` block identical across pages; mark the current link with `aria-current="page"`.
3. Reuse `.section` / `.section-label` / `.section-body` for ruled sections like "+ about".
4. Add the link to the `<nav>` on every page.

Hover effects live in `css/style.css` (nav underline, "+" rotation), `js/main.js` (dot field) and `js/morph.js` (nav graphics, "about" phrase). To turn the nav graphics off, set `NAV_GRAPHICS` to `false` at the top of `js/morph.js`.

## Image popups
Clicking a blue dot opens a random image from the site. There is no list to update: `js/popups.js` follows the links from the landing page and collects every `<img>` inside `<main>` on the pages it finds. The popup's title is the page's `<title>` up to the " · ". This needs a web server (`npm run dev` or the live site); opened by double-clicking `index.html`, it only finds the landing page's own images.

## Notes
- Font is N27 Regular + Bold (atipo), self-hosted from `assets/fonts/`. Wordmark tracking 100 (0.1em), nav tracking 20 (0.02em), matching XD.
