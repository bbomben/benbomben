# benbomben — personal website

Plain static site: HTML + CSS + a little JS. No build step, so it can be hosted anywhere (GitHub Pages, Netlify, Cloudflare Pages).

```
index.html              landing page (from the Adobe XD "Web 1920 – 1" artboard)
css/style.css           shared styles + design tokens (colours, fonts, spacing, motion)
js/main.js              shared script (dot-field hover effect)
assets/img/             images
architecture/index.html placeholder
objects/index.html      placeholder
photography/index.html  placeholder
contact/index.html      placeholder
```

## Adding or building out a page
1. Copy one of the placeholder folders (e.g. `objects/`) and rename it.
2. Keep the `<header>` block identical across pages; mark the current link with `aria-current="page"`.
3. Reuse `.section` / `.section-label` / `.section-body` for ruled sections like "+ about".
4. Add the link to the `<nav>` on every page.

Hover effects live in `css/style.css` (nav underline, wordmark lift, "+" rotation, portrait zoom) and `js/main.js` (dot field).

## Notes
- Font is N27 Regular + Bold (atipo), self-hosted from `assets/fonts/`. Wordmark tracking 100 (0.1em), nav tracking 20 (0.02em), matching XD.
