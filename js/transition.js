/* Ben Bomben — page transition. Choosing photography or architecture in the
   menu dissolves the page you are on. On the next page the images come forward
   out of the distance, from blurry to in focus.

   Loaded in the <head>, so the images can be hidden before they are first drawn. */
{
  // ---------- Settings ----------
  const PAGES = /\/(photography|architecture)\/(index\.html)?$/; // the pages it leads to
  const LEAVE = 460;     // how long the old page takes to dissolve, ms
  const ARRIVE = 1500;   // how long an image takes to come forward, ms
  const BLUR = 26;       // how out of focus they start, px
  const FAR = 0.45;      // size of the furthest image when it starts (1 = already in place)
  const NEAR = 0.72;     // size of the nearest one

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const onScreen = el => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };
  const find = (list, scope = document) => [...scope.querySelectorAll(list)].filter(onScreen);
  // Moves something as if it were closer or further away, seen from the middle of the screen
  const zoom = (el, size) => {
    const r = el.getBoundingClientRect(), shift = 1 - size;
    return `translate(${(innerWidth / 2 - r.left - r.width / 2) * shift}px, ${(innerHeight / 2 - r.top - r.height / 2) * shift}px) scale(${size})`;
  };

  // ---------- Leaving: the page goes out of focus and dissolves, the dots one by one ----------
  let leaving = [];
  const dissolve = () => {
    const clear = { duration: LEAVE, easing: 'ease-in', fill: 'forwards' };
    leaving = [
      ...find('.portrait, .section-label, .section-body, .project, .photo, .project-name, .project-text, .project-nav, .popup')
        .map(el => el.animate({ opacity: 0, filter: 'blur(12px)', transform: zoom(el, 1.05) }, clear)),
      ...find('.section').map(el => el.animate({ borderTopColor: 'transparent' }, clear)),
      ...find('.dots i').map(dot => dot.animate({ opacity: 0 },
        { duration: LEAVE * 0.4, delay: Math.random() * LEAVE * 0.6, easing: 'linear', fill: 'forwards' })),
    ];
    return Promise.allSettled(leaving.map(a => a.finished));
  };
  const target = e => {
    const link = e.target.closest?.('.site-nav a');
    return link && PAGES.test(link.pathname) && !link.hasAttribute('aria-current') ? link : null;
  };
  addEventListener('click', async e => {
    const link = target(e);
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || still.matches) return;
    e.preventDefault();
    if (leaving.length) return;
    await dissolve();
    try { sessionStorage.setItem('emerge', Date.now()); } catch { /* storage is off: the next page just opens */ }
    location.href = link.href;
  });
  // Download the next page as soon as the menu is touched, so it is there when this one is gone
  const ahead = e => {
    const link = target(e);
    if (!link || document.querySelector(`link[rel="prefetch"][href="${link.href}"]`)) return;
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: link.href }));
  };
  addEventListener('pointerover', ahead, { passive: true });
  addEventListener('focusin', ahead);
  // The browser's Back button can bring the dissolved page back as it was left
  addEventListener('pageshow', e => {
    if (e.persisted) { leaving.forEach(a => a.cancel()); leaving = []; }
  });

  // Between the architecture page and its projects the browser grows the clicked
  // image into place (css/style.css). Called off when going anywhere else
  addEventListener('pageswap', e => {
    const grow = e.viewTransition;
    if (!grow || /\/architecture\//.test(e.activation?.entry?.url)) return;
    grow.ready.catch(() => {});
    grow.finished.catch(() => {});
    grow.skipTransition();
  });

  // ---------- Arriving: the images come forward and into focus ----------
  const emerge = () => {
    const images = find('.photo, .project');
    const moves = images.flatMap(el => [
      el.animate({ opacity: [0, 1] }, { duration: ARRIVE * 0.5, easing: 'ease-out', fill: 'backwards' }),
      el.animate({ transform: [zoom(el, FAR + (NEAR - FAR) * Math.random()), 'none'] },
        { duration: ARRIVE, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' }),
      // The focus follows a little behind the movement
      el.animate({ filter: [`blur(${BLUR}px)`, `blur(${BLUR * 0.6}px)`, 'blur(0)'], offset: [0, 0.3, 1] },
        { duration: ARRIVE, easing: 'ease-in-out', fill: 'backwards' }),
    ]);
    // They come into focus together, so they wait for each other to download,
    // but never longer than two seconds
    moves.forEach(a => a.pause());
    Promise.race([
      Promise.all(images.map(el => el.querySelector('img').decode().catch(() => {}))),
      new Promise(go => setTimeout(go, 2000)),
    ]).then(() => moves.forEach(a => a.play()));
    for (const el of find('.section-label')) el.animate({ opacity: [0, 1] }, { duration: ARRIVE * 0.5, easing: 'ease-out' });
    for (const el of find('.section')) el.animate({ borderTopColor: ['transparent', getComputedStyle(el).borderTopColor] }, { duration: ARRIVE * 0.5 });
  };
  let left = 0;
  try {
    left = Number(sessionStorage.getItem('emerge'));
    sessionStorage.removeItem('emerge');
  } catch { /* storage is off */ }
  if (Date.now() - left < 10000 && !still.matches) { // chosen in the menu, just now
    root.classList.add('emerging'); // hides the images, see css/style.css
    addEventListener('DOMContentLoaded', () => {
      try { emerge(); } finally { root.classList.remove('emerging'); }
    });
  }
}
