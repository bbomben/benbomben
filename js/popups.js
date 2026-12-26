/* Ben Bomben — image popups. Clicking a blue dot opens a random image from the
   site in a small window that can be dragged, enlarged or closed.

   There is no image list to maintain: it starts with the photos and the project
   images (photography/photos.js and architecture/projects.js, written by "npm run
   photos" and "npm run projects"), then follows the links on this page and
   collects every <img> inside <main> on the pages it finds. */
{
  // ---------- Settings ----------
  const SIZE = 0.27; // how big popups open, as a share of the screen
  const VARY = 0.15; // each one is up to 15% bigger or smaller than that
  const GAP = 16;    // space kept between a popup and the edge of the screen, px

  const script = document.currentScript.src;
  const field = document.querySelector('.dots');
  if (field) {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const last = list => list[list.length - 1];

    // ---------- Find every image on the site ----------
    const root = new URL('..', script).href; // the folder above js/
    const tidy = url => url.split(/[?#]/)[0].replace(/index\.html$/, '');
    const findImages = async () => {
      const images = new Map(), seen = new Set([tidy(location.href)]);
      for (const { src, alt, page = 'Photography' } of [...window.sitePhotos || [], ...window.siteProjects || []]) {
        const url = new URL(src, root).href;
        images.set(url, { src: url, page, alt });
      }
      const read = (doc, base) => {
        const page = doc.title.split(' · ')[0];
        for (const img of doc.querySelectorAll('main img[src]')) {
          const src = new URL(img.getAttribute('src'), base).href;
          if (!images.has(src)) images.set(src, { src, page: img.closest('.portrait') ? 'Ben Bomben' : page, alt: img.getAttribute('alt') || '' });
        }
        return [...doc.querySelectorAll('a[href]')]
          .map(a => tidy(new URL(a.getAttribute('href'), base).href))
          .filter(url => url.startsWith(root) && /(\/|\.html)$/.test(url));
      };
      let links = read(document, location.href);
      while (links.length) {
        const fresh = [...new Set(links)].filter(url => !seen.has(url));
        fresh.forEach(url => seen.add(url));
        links = (await Promise.all(fresh.map(async url => {
          try {
            const reply = await fetch(url);
            return reply.ok ? read(new DOMParser().parseFromString(await reply.text(), 'text/html'), url) : [];
          } catch { return []; } // offline, or opened by double-clicking index.html
        }))).flat();
      }
      return [...images.values()];
    };

    // ---------- Deal them out like a shuffled deck, so nothing repeats until all are seen ----------
    let library, deck = [], previous, ready;
    const deal = async () => {
      const all = await (library ??= findImages());
      if (!deck.length) {
        deck = all.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);
        if (deck.length > 1 && last(deck) === previous) deck.unshift(deck.pop());
      }
      return previous = deck.pop();
    };
    const load = async () => {
      for (let tries = (await (library ??= findImages())).length; tries > 0; tries--) {
        const item = await deal(), img = new Image();
        img.src = item.src;
        img.alt = item.alt;
        img.draggable = false;
        try { await img.decode(); return { ...item, img }; } catch { /* broken image: try the next */ }
      }
    };
    // Keep one image downloaded ahead so popups open straight away.
    const take = () => { const mine = ready || load(); ready = load(); return mine; };

    // ---------- The windows ----------
    const open = []; // back to front
    const icon = path => `<svg viewBox="0 0 14 14" aria-hidden="true"><path d="${path}"/></svg>`;
    const CLOSE = icon('M1 1l12 12M13 1L1 13');
    const GROW = icon('M8.5 1H13v4.5M13 1L8 6M5.5 13H1V8.5M1 13l5-5');
    const SHRINK = icon('M13 5.5H8.5V1M8.5 5.5l5-5M1 8.5h4.5V13M5.5 8.5l-5 5');
    const make = (tag, className, parent) => {
      const el = document.createElement(tag);
      el.className = className;
      parent.append(el);
      return el;
    };
    const clamp = (v, min, max) => Math.max(min, Math.min(v, max));

    const popup = (item, from) => {
      const ratio = item.img.naturalWidth / item.img.naturalHeight || 1;
      const el = make('div', 'popup', document.body);
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', item.alt || item.page);
      const bar = make('div', 'popup-bar', el);
      make('span', 'popup-title', bar).textContent = item.page;
      const sizer = make('button', 'popup-button', bar), closer = make('button', 'popup-button', bar);
      sizer.type = closer.type = 'button';
      closer.innerHTML = CLOSE;
      closer.setAttribute('aria-label', 'Close');
      el.append(item.img);
      const corner = make('div', 'popup-corner', el);

      // Position and size. The picture always keeps its proportions.
      const height = w => (w - 2) / ratio + bar.offsetHeight + 2;
      const fit = w => Math.min(w, innerWidth - 2 * GAP, (innerHeight - 2 * GAP - bar.offsetHeight - 2) * ratio + 2);
      let at = { x: 0, y: 0, w: 0 }, before = null; // before = where it was when enlarged
      const put = (x, y, w) => {
        at = {
          w,
          x: clamp(x, 0, Math.max(0, innerWidth - w)),
          y: clamp(y, 0, Math.max(0, innerHeight - height(w))),
        };
        el.style.left = at.x + 'px';
        el.style.top = at.y + 'px';
        el.style.width = at.w + 'px';
      };
      const label = () => {
        sizer.innerHTML = before ? SHRINK : GROW;
        sizer.setAttribute('aria-label', before ? 'Make smaller' : 'Enlarge');
      };
      const fill = () => { const w = fit(Infinity); put((innerWidth - w) / 2, (innerHeight - height(w)) / 2, w); };
      const toggle = () => {
        if (before) { const { x, y, w } = before; before = null; put(x, y, fit(w)); }
        else { before = at; fill(); }
        label();
      };
      const raise = () => {
        if (open.includes(me)) open.splice(open.indexOf(me), 1);
        open.push(me);
        open.forEach((p, i) => { p.el.style.zIndex = 10 + i; });
      };
      const close = () => {
        if (!open.includes(me)) return;
        const focused = el.contains(document.activeElement);
        open.splice(open.indexOf(me), 1);
        if (focused) (last(open)?.closer || field).focus();
        el.classList.add('leaving');
        if (still.matches) el.remove();
        else el.animate({ opacity: 0, transform: 'scale(.94)' }, { duration: 140, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove());
      };
      const me = { el, closer, close, refit: () => before ? fill() : put(at.x, at.y, fit(at.w)) };

      sizer.addEventListener('click', toggle);
      closer.addEventListener('click', close);
      el.addEventListener('dblclick', e => { if (!e.target.closest('button')) toggle(); });
      el.addEventListener('focusin', raise);

      // Drag anywhere on the window to move it, or the bottom right corner to resize it.
      // Stops the browser starting its own drag or text selection, which would cut ours short.
      el.addEventListener('mousedown', e => { if (!e.target.closest('button')) e.preventDefault(); });
      el.addEventListener('pointerdown', e => {
        raise();
        if (e.button || el.onpointermove || e.target.closest('button')) return;
        const start = at, sizing = e.target === corner;
        el.setPointerCapture(e.pointerId);
        el.onpointermove = move => {
          const dx = move.clientX - e.clientX, dy = move.clientY - e.clientY;
          if (!dx && !dy) return;
          el.classList.add('held');
          el.classList.toggle('sizing', sizing);
          if (!sizing) return put(start.x + dx, start.y + dy, start.w);
          const room = Math.min(innerWidth - start.x, (innerHeight - start.y - bar.offsetHeight - 2) * ratio + 2);
          put(start.x, start.y, clamp(start.w + Math.max(dx, dy * ratio), Math.min(140, room), room));
          if (before) { before = null; label(); }
        };
        el.onlostpointercapture = () => { el.onpointermove = null; el.classList.remove('held', 'sizing'); };
      });

      // Open in the emptiest spot: off the dots and menu, clear of other popups.
      const base = Math.max(220, SIZE * Math.sqrt(innerWidth * innerHeight)) * (1 - VARY + 2 * VARY * Math.random());
      const w = fit(base * Math.sqrt(ratio)), h = height(w);
      const dots = field.getBoundingClientRect(), menu = document.querySelector('.site-nav').getBoundingClientRect();
      const avoid = [dots, dots, dots, menu, ...open.map(p => p.el.getBoundingClientRect())];
      const overlap = (x, y, r) =>
        Math.max(0, Math.min(x + w, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + h, r.bottom) - Math.max(y, r.top));
      let best, least = Infinity;
      for (let i = 0; i < 60; i++) {
        const x = GAP + Math.random() * (innerWidth - w - 2 * GAP), y = GAP + Math.random() * (innerHeight - h - 2 * GAP);
        const onCursor = from.x > x && from.x < x + w && from.y > y && from.y < y + h;
        const cost = avoid.reduce((sum, r) => sum + overlap(x, y, r), onCursor ? 1e7 : 0);
        if (cost < least) { least = cost; best = [x, y]; }
      }
      put(...best, w);
      label();
      raise();
      if (!still.matches) {
        const shift = `translate(${from.x - at.x - w / 2}px, ${from.y - at.y - h / 2}px) scale(.02)`;
        el.classList.add('arriving');
        el.animate([{ transform: shift }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .7, .2, 1)' })
          .finished.then(() => el.classList.remove('arriving'));
      }
      if (from.keyboard) closer.focus();
    };

    // js/main.js announces a click on a blue dot with "dotclick".
    let waiting = 0;
    const wait = change => document.documentElement.classList.toggle('loading', (waiting += change) > 0); // hourglass cursor
    field.addEventListener('dotclick', async e => {
      wait(1);
      try {
        const item = await take();
        if (item) popup(item, e.detail);
      } finally { wait(-1); }
    });
    const prepare = () => { ready ??= load(); };
    field.addEventListener('pointerenter', prepare);
    field.addEventListener('focus', prepare);
    addEventListener('keydown', e => { if (e.key === 'Escape') last(open)?.close(); });
    addEventListener('resize', () => open.forEach(p => p.refit()));
  }
}
