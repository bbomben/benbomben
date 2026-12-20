/* Ben Bomben — shared site script. Loaded on every page. */
{
  // Build the dot field (18 columns x 10 rows) wherever a .dots element exists.
  const field = document.querySelector('.dots');
  if (field) {
    const cols = 18, rows = 10;
    field.innerHTML = Array.from({ length: cols * rows }, () => '<i></i>').join('');
    const dots = [...field.children];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Hover: dots near the pointer swell and turn orange.
    const radius = 110; // px
    const onMove = e => {
      for (const d of dots) {
        const r = d.getBoundingClientRect();
        const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const t = Math.max(0, 1 - dist / radius);
        d.style.setProperty('--s', (1 + t * 0.9).toFixed(2));
        d.classList.toggle('hot', t > 0.55);
      }
    };
    const reset = () => dots.forEach(d => { d.style.removeProperty('--s'); d.classList.remove('hot'); });
    if (!still) {
      field.parentElement.addEventListener('pointermove', onMove);
      field.parentElement.addEventListener('pointerleave', reset);
    }
  }
}
