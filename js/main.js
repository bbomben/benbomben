/* Ben Bomben — shared site script. Loaded on every page. */
{
  // The name shrinks into the top left corner over the first bit of scrolling.
  const name = document.querySelector('.wordmark');
  if (name) {
    const shrink = () => {
      const distance = name.offsetHeight * 0.8; // full size again this close to the top
      name.style.setProperty('--t', Math.min(1, Math.max(0, scrollY / distance)).toFixed(3));
    };
    addEventListener('scroll', shrink, { passive: true });
    addEventListener('resize', shrink);
    shrink();
  }
}
{
  // Build the dot field (18 columns x 10 rows) wherever a .dots element exists.
  const field = document.querySelector('.dots');
  if (field) {
    const cols = 18, rows = 10;
    field.innerHTML = Array.from({ length: cols * rows }, () => '<i></i>').join('');
    const dots = [...field.children];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Hover: dots near the pointer swell and turn orange, the one under it turns blue.
    const REACH = 1.8;   // how far the effect spreads, in dot spacings
    const GROW = 0.35;   // how much the nearest dot grows (0.35 = 35% bigger)
    const TARGET = 0.35; // how close the cursor has to be to turn a dot blue, in dot spacings
    let blue = null, touch = false;
    const onMove = e => {
      if (e.type !== 'click') touch = e.pointerType === 'touch'; // Safari calls a tap's click a mouse click
      const spots = dots.map(d => {
        const r = d.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        return { d, x, size: r.width, dist: Math.hypot(e.clientX - x, e.clientY - y) };
      });
      const spacing = spots[1].x - spots[0].x;
      const near = spots.reduce((a, b) => b.dist < a.dist ? b : a);
      // Fingers are less precise than a cursor, so a tap picks whichever dot is nearest.
      const reach = touch ? spacing : Math.max(TARGET * spacing, near.size / 2 + 1);
      blue = near.dist <= reach ? near.d : null;
      for (const { d, dist } of spots) {
        const t = Math.max(0, 1 - dist / (REACH * spacing));
        d.style.setProperty('--s', (1 + (still ? 0 : t * GROW)).toFixed(2));
        d.classList.toggle('hot', t > 0.55);
        d.classList.toggle('on', d === blue);
      }
    };
    const reset = () => {
      blue = null;
      dots.forEach(d => { d.style.removeProperty('--s'); d.classList.remove('hot', 'on'); });
    };
    const area = field.parentElement;
    area.addEventListener('pointermove', onMove);
    area.addEventListener('pointerdown', onMove);
    area.addEventListener('pointerleave', reset);

    // Click: announce the blue dot. js/popups.js opens an image from it.
    const announce = (dot, keyboard) => {
      const r = dot.getBoundingClientRect();
      field.dispatchEvent(new CustomEvent('dotclick', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, keyboard } }));
    };
    field.addEventListener('click', e => {
      if (!e.detail) { // Enter or Space on the keyboard: pick any dot
        const shown = dots.filter(d => d.offsetWidth);
        return announce(shown[Math.floor(Math.random() * shown.length)], true);
      }
      onMove(e);
      if (blue) announce(blue, false);
      if (touch) setTimeout(reset, 400);
    });
  }
}
