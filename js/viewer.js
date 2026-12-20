/* Ben Bomben — photo viewer. Clicking a photo on the photography page grows it
   from its place to fill the screen. Click again, or press Escape, to put it
   back. Arrow keys, the arrow buttons or a swipe go to the next photo. */
{
  const DURATION = 420; // how long a photo takes to open, in ms

  // Same order as the rows on the page, whichever column they are in
  const photos = [...document.querySelectorAll('.photo-row')]
    .sort((a, b) => a.style.order - b.style.order)
    .flatMap(row => [...row.querySelectorAll('.photo')]);

  if (photos.length && window.HTMLDialogElement) {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    const viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', 'Photo viewer');
    viewer.tabIndex = -1;
    viewer.innerHTML = `
      <button class="viewer-button viewer-close" type="button" aria-label="Close">${icon('M3 3l18 18M21 3L3 21')}</button>
      <button class="viewer-button viewer-previous" type="button" aria-label="Previous photo">${icon('M22 12H2M11 3l-9 9 9 9')}</button>
      <button class="viewer-button viewer-next" type="button" aria-label="Next photo">${icon('M2 12h20M13 3l9 9-9 9')}</button>
      <img class="viewer-photo" alt="">`;
    document.body.append(viewer);

    let current = 0, closing = false;
    const picture = () => viewer.querySelector('.viewer-photo');
    const wrap = i => (i + photos.length) % photos.length;
    const animate = (el, frames) =>
      el.animate(frames, { duration: still.matches ? 0 : DURATION, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'both' });

    const show = i => {
      photos[current].classList.remove('away');
      current = wrap(i);
      photos[current].classList.add('away'); // leaves its place empty while it is open
      const thumb = photos[current].querySelector('img'), img = new Image();
      img.className = 'viewer-photo';
      img.alt = thumb.alt;
      img.draggable = false;
      img.style.setProperty('--r', photos[current].style.getPropertyValue('--r'));
      // The small version, already downloaded, stands in until the sharp one arrives
      if (thumb.currentSrc) img.style.backgroundImage = `url("${thumb.currentSrc}")`;
      picture().replaceWith(img);
      img.sizes = img.clientWidth + 'px';
      img.srcset = thumb.srcset;
      img.src = thumb.src;
      // Download the neighbours ahead, so the arrows feel instant
      img.decode().catch(() => {}).then(() => {
        if (img.isConnected && viewer.open) for (const step of [1, -1]) {
          const next = photos[wrap(current + step)].querySelector('img'), ahead = new Image();
          ahead.sizes = img.sizes;
          ahead.srcset = next.srcset;
        }
      });
    };
    const step = by => {
      if (closing) return;
      show(current + by);
      if (!still.matches) picture().animate({ opacity: [0, 1] }, { duration: 220, easing: 'ease-out' });
    };

    // Moves the big photo between its place on the page and the middle of the screen
    const place = (box, home) =>
      `translate(${box.left - home.left}px, ${box.top - home.top}px) scale(${box.width / home.width})`;
    const open = i => {
      const from = photos[i].getBoundingClientRect();
      viewer.showModal();
      viewer.focus(); // rather than the close button, which would get an outline
      show(i);
      const img = picture();
      animate(img, { transform: [place(from, img.getBoundingClientRect()), 'none'] });
      animate(viewer, { backgroundColor: ['transparent', getComputedStyle(viewer).backgroundColor] });
      viewer.classList.add('ready');
    };
    const tidy = () => {
      closing = false;
      viewer.classList.remove('ready');
      [...picture().getAnimations(), ...viewer.getAnimations()].forEach(a => a.cancel());
      photos[current].classList.remove('away');
      photos[current].focus({ preventScroll: true });
    };
    const close = async () => {
      if (closing) return;
      closing = true;
      viewer.classList.remove('ready');
      const img = picture(), now = img.getBoundingClientRect(), colour = getComputedStyle(viewer).backgroundColor;
      [...img.getAnimations(), ...viewer.getAnimations()].forEach(a => a.cancel());
      photos[current].scrollIntoView({ block: 'nearest' });
      const home = img.getBoundingClientRect();
      animate(viewer, { backgroundColor: [colour, 'transparent'] });
      await animate(img, { transform: [place(now, home), place(photos[current].getBoundingClientRect(), home)] }).finished.catch(() => {});
      viewer.close();
      tidy();
    };
    // Only when the browser closed it by itself, for example with the phone's back button
    viewer.addEventListener('close', () => { if (!viewer.open && photos[current].matches('.away')) tidy(); });
    viewer.addEventListener('cancel', e => { e.preventDefault(); close(); });

    photos.forEach((photo, i) => photo.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // opens in a new tab as usual
      e.preventDefault();
      open(i);
    }));

    const press = target => {
      const button = target.closest('button');
      if (button?.matches('.viewer-previous')) step(-1);
      else if (button?.matches('.viewer-next')) step(1);
      else close();
    };
    viewer.addEventListener('click', e => press(e.target));
    // Touch: swipes and taps are read here, because browsers can drop the click
    // of a tap that follows a swipe
    let start = null;
    viewer.addEventListener('pointerdown', e => {
      start = e.pointerType !== 'mouse' && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; // a second finger is a pinch
    });
    viewer.addEventListener('pointerup', e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else if (Math.hypot(dx, dy) < 12) press(e.target);
    });
    viewer.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // no click as well
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    viewer.addEventListener('wheel', e => { if (!e.ctrlKey) e.preventDefault(); }, { passive: false }); // the page behind stays put
    addEventListener('resize', () => { if (viewer.open) picture().sizes = picture().clientWidth + 'px'; });
  }
}
