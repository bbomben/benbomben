# benbomben — personal website

Plain static site: HTML + CSS + a little JS. No build step, so it can be hosted anywhere (GitHub Pages, Netlify, Cloudflare Pages).

```
index.html              landing page (from the Adobe XD "Web 1920 – 1" artboard)
css/style.css           shared styles + design tokens (colours, fonts, spacing, motion)
js/main.js              shared script (name shrinks on scroll, dot field: hover effect and clicks)
js/morph.js             hover morphs (nav words to line graphics, "about" to a phrase)
js/viewer.js            click a photo to expand it (photography and project pages)
js/popups.js            image popups opened from the blue dot (landing and contact page)
js/contact.js           checks and sends the contact form
js/transition.js        dissolve and focus effect when going to photography or architecture
js/contact-morph.js     turns the landing page into the contact page
assets/img/             images
assets/cursors/         pixel cursors (SVG, with PNG copies for browsers that need them)
architecture/index.html project previews, written by "npm run projects"
architecture/*/         a page for every project, same
architecture/projects.js image list for the landing page popups, same
objects/index.html      placeholder, hidden for now (see "Hidden: objects")
photography/index.html  photo layout, written by "npm run photos"
photography/photos.js   photo list for the landing page popups, same
photo-uploads/          put full-size photos here (see "Adding photos")
tools/photos.py         makes the web-size photos and the layout
project-uploads/        put a folder for every project here (see "Adding projects")
tools/projects.py       makes the web-size project images, the previews and the project pages
contact/index.html      contact form (see "Contact form")
influences/index.html   placeholder, linked from "about" on the landing page
```

## Adding or building out a page
1. Copy one of the placeholder folders (e.g. `influences/`) and rename it.
2. Keep the `<header>` block identical across pages; mark the current link with `aria-current="page"`.
3. Reuse `.section` / `.section-label` / `.section-body` for ruled sections like "+ about".
4. Add the link to the `<nav>` on every page.

Hover effects live in `css/style.css` (nav underline, "+" rotation), `js/main.js` (dot field) and `js/morph.js` (nav graphics, "about" phrase). To turn the nav graphics off, set `NAV_GRAPHICS` to `false` at the top of `js/morph.js`.

## Contact form
The form sends messages through [Web3Forms](https://web3forms.com), which forwards them to your inbox. Your email address is stored there and never appears in the site's code, which matters because this repository is public.

The access key in `contact/index.html` (`name="access_key"`) says which inbox messages go to. It can be public. To use another address, enter it at web3forms.com, replace the key with the new one, and send yourself a test message. Without a key the form tells visitors that it is not connected and sends nothing.

## Hidden: objects
`objects/` still exists, but no page links to it and search engines are asked to skip it. To bring it back, add `<li><a href="../objects/index.html">objects</a></li>` after architecture in the `<nav>` of every page (`objects/index.html` without the `../` on the landing page), and remove the `robots` line from `objects/index.html`. Run `npm run projects` to update the project pages.

## Page transition
Choosing photography or architecture in the menu dissolves the current page, and the images of the next one come forward from blurry to in focus. Speed, blur and distance are at the top of `js/transition.js`. A page takes part when it loads that file in its `<head>`; remove the line to turn it off. It does not run for visitors who ask their device for less motion.

Choosing contact on the landing page is different: the page turns into the contact page. The dots fly to their new place, the portrait is cut into strips that become the lines of the form, and letters from the about text become its words. Speed is at the top of `js/contact-morph.js`. It measures the real contact page, so text, fields and layout can change on both pages without touching it. To turn it off, remove its `<script>` line from `index.html`. Like the image popups, it needs a web server; opened by double-clicking, the link just opens the page.

## Adding photos
1. Put JPG, PNG, WebP or TIFF files in `photo-uploads/`. Full size is fine, around 2400px wide or more is ideal.
2. Run `npm run photos`. It needs Python with Pillow (`pip install pillow`).

Photos appear in file name order, so start the names with numbers to arrange them: `01 Delft library.jpg`, `02 Rotterdam.jpg`. The words become the description read out by screen readers. To remove a photo, delete it from `photo-uploads/` and run the command again.

Web-size copies go in `assets/img/photography/`, with location and camera data removed. The site only uses those, so `photo-uploads/` does not need to go on the web host. White space between photos is `--photo-gap` at the top of `css/style.css`; run `npm run photos` after changing it, so the columns end level again.

Photos named in `photo-uploads/big.txt` are shown big, all others small and in pairs. Add or remove a name there and run the command again. The script moves photos a little from file name order so that small pairs don't stack up into a grid. That needs about one big photo for every pair; with fewer, it tells you how many pairs still stack.

## Adding projects
1. Make a folder in `project-uploads/`, for example `01 Delft library`. The number sets the order on the page, the rest is the title.
2. Put the images in it. `hero.jpg` is the preview on the architecture page and the large image on the project page. Without a `hero`, the first image is used. The others follow in file name order; words in a name (`02 site plan.jpg`) are read out by screen readers.
3. Add a `text.txt`. Facts go at the top, one per line; use any you like, or none. After an empty line comes the text, where every line is a paragraph:

   ```
   Location: Delft, Netherlands
   Year: 2023
   Type: Library

   First paragraph.
   Second paragraph.
   ```
4. Run `npm run projects`.

The command writes the previews, a page for every project, and the previous / next links, where the last project leads back to the first. Run it again after any change, also after changing the menu or `<head>` in `architecture/index.html`, because the project pages copy those. To remove a project, delete its folder and run it again. A title with characters Windows does not allow in folder names can go in `text.txt`: `Title: What is a house?`.

`project-uploads/` does not need to go on the web host. White space between the previews is `--project-gap` and `--project-row-gap` at the top of `css/style.css`. How many images share a row on a project page is `ROW` at the top of `tools/projects.py`.

## Image popups
Clicking a blue dot opens a random image from the site. There is no list to update: `npm run photos` and `npm run projects` list their images in `photography/photos.js` and `architecture/projects.js`, and `js/popups.js` follows the links from the landing page and collects every `<img>` inside `<main>` on the pages it finds. The popup's title is the project's name, or the page's `<title>` up to the " · ". This needs a web server (`npm run dev` or the live site); opened by double-clicking `index.html`, it only finds the photos, the project images and the landing page's own images.

## Notes
- Font is N27 Regular + Bold (atipo), self-hosted from `assets/fonts/`. Wordmark tracking 100 (0.1em), nav tracking 20 (0.02em), matching XD.
