/* Ben Bomben — landing page to contact page. Choosing contact in the menu
   rebuilds the landing page into the contact page: the dots fly to their new
   place, the portrait is cut into strips that flatten into the lines of the form,
   and letters from the about text become the words of the form.

   Nothing here knows where things are on the contact page. It is laid out out of
   sight in a frame as big as the screen and measured there, so both pages can
   change freely. If anything goes wrong, the link simply opens the page. */
{
  // ---------- Settings, all in ms ----------
  const FLY = 850;      // how long a dot, letter or strip is on its way
  const SPREAD = 300;   // how much later the last one leaves than the first
  const FADE = 400;     // letters that are not needed, and signs that are new
  const BEND = 0.12;    // how much the paths curve, 0 = straight
  const PATIENCE = 700; // longest wait for the contact page after a click

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const link = document.querySelector('.site-nav a[href*="contact/"]');
  const make = (tag, className, parent) => {
    const el = Object.assign(document.createElement(tag), { className });
    parent?.append(el);
    return el;
  };

  // ---------- The contact page, laid out behind the scenes ----------
  let coming;
  const prepare = () => coming ??= (async () => {
    const reply = await fetch(link.href);
    if (!reply.ok) throw new Error(`The contact page answered ${reply.status}`);
    const page = new DOMParser().parseFromString(await reply.text(), 'text/html');
    page.querySelectorAll('script').forEach(script => script.remove()); // only its looks are needed
    page.head.prepend(Object.assign(page.createElement('base'), { href: link.href }));
    page.querySelector('.dots').innerHTML = '<i></i>'.repeat(document.querySelectorAll('.dots i').length);
    const frame = make('iframe', 'morph-frame');
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.srcdoc = '<!DOCTYPE html>' + page.documentElement.outerHTML;
    const loaded = new Promise(done => frame.addEventListener('load', done, { once: true }));
    document.body.append(frame);
    await loaded;
    await frame.contentDocument.fonts.ready;
    return frame.contentDocument;
  })();

  // ---------- Measuring ----------
  // Browsers put the line that letters stand on at a whole pixel. Working from that
  // line keeps the copies exactly on top of the originals.
  const pen = document.createElement('canvas').getContext('2d');
  const baseline = (top, { fontSize, fontWeight, fontFamily }) => {
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    return Math.round((top + Math.round(pen.measureText('x').fontBoundingBoxAscent)) * devicePixelRatio) / devicePixelRatio;
  };
  // Every letter in an element: which one, where, and what it looks like
  const letters = el => {
    const doc = el.ownerDocument, range = doc.createRange(), found = [];
    const walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const style = doc.defaultView.getComputedStyle(el), { fontSize, fontWeight, color } = style;
    while (walk.nextNode()) {
      const text = walk.currentNode;
      for (let i = 0; i < text.length; i++) {
        if (!text.data[i].trim()) continue;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const { left, top, height, width } = range.getBoundingClientRect();
        if (width) found.push({ letter: text.data[i], left, top, height, base: baseline(top, style), size: parseFloat(fontSize), weight: fontWeight, color });
      }
    }
    return found;
  };
  // Browsers don't say where a placeholder's letters are, so set the same text on the same spot
  const placeholder = field => {
    const doc = field.ownerDocument, box = field.getBoundingClientRect(), style = doc.defaultView.getComputedStyle(field);
    const copy = doc.createElement('div');
    copy.textContent = field.placeholder;
    copy.style.cssText = `position:absolute; white-space:pre-wrap; left:${box.left}px; top:${box.top + doc.defaultView.scrollY}px;
      width:${box.width}px; padding:${style.padding}; font:${style.font}; letter-spacing:${style.letterSpacing};
      color:${doc.defaultView.getComputedStyle(field, '::placeholder').color}`;
    doc.body.append(copy);
    const found = letters(copy);
    copy.remove();
    return found;
  };

  // ---------- Moving ----------
  const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  // Steps along a slightly curved path. pose = [x, y, scale x, scale y]
  const path = (from, to, bend = BEND, turn = 0) => Array.from({ length: 25 }, (_, i) => {
    const t = ease(i / 24), out = Math.sin(Math.PI * t) * bend;
    const [x, y, w, h] = from.map((a, k) => a + (to[k] - a) * t);
    const dx = (to[1] - from[1]) * out, dy = (from[0] - to[0]) * out;
    return { transform: `translate(${x + dx}px, ${y + dy}px) rotate(${turn * t}deg) scale(${w}, ${h})` };
  });
  const HOME = [0, 0, 1, 1];

  let running = false, moves = [], stage;
  const morph = there => {
    const view = there.defaultView;
    const $ = (list, doc = document) => doc.querySelector(list), $$ = (list, doc = document) => [...doc.querySelectorAll(list)];
    const box = el => el.getBoundingClientRect();
    const move = (el, frames, options) => moves.push(el.animate(frames, { duration: FLY, fill: 'both', ...options }));
    stage = make('div', 'morph-stage');
    stage.setAttribute('aria-hidden', 'true');
    const place = (el, { left, top, width, height }) => {
      el.style.cssText += `left:${left}px; top:${top}px; width:${width}px; height:${height}px;`;
      return el;
    };

    // Measure everything first, then change things
    const lines = $$('.field :is(input, textarea)', there).map(el => {
      const { left, bottom, width } = box(el);
      return { left, top: bottom - 1, width, height: 1 };
    });
    const dots = $$('.dots i').filter(dot => dot.offsetWidth).map(dot => ({ dot, at: box(dot) }));
    const spots = $$('.dots i', there).map(box);
    const field = box($('.dots')), portrait = box($('.portrait')), photo = $('.portrait img');
    const [plusFrom] = letters($('.plus')), [plusTo] = letters($('.plus', there));
    const ruleFrom = box($('.section')), ruleTo = box($('.section', there));
    const about = $('.section-label .morph-from') || $('.section-label a');
    const label = letters(about), text = $$('.section-body p').flatMap(letters);
    const title = letters($('.section-label', there)).filter(({ letter }) => letter !== '+');
    const words = [
      ...$$('.field label, .send', there).flatMap(letters),
      ...$$('.field :is(input, textarea)', there).flatMap(placeholder),
    ];
    const arrow = $('.send svg', there), arrowAt = box(arrow), arrowStyle = view.getComputedStyle(arrow);

    // The dots, column by column
    const [first, last] = [field.left, field.right];
    dots.forEach(({ dot, at }, i) => {
      const spot = spots[i];
      const delay = (at.left - first) / (last - first) * SPREAD;
      const x = at.left + at.width / 2, y = at.top + at.height / 2;
      if (spot.width) {
        move(dot, path(HOME, [spot.left + spot.width / 2 - x, spot.top + spot.height / 2 - y, 1, 1]), { delay });
      } else { // no dots on the contact page here (phones): they land on the lines of the form
        const line = lines[i % lines.length], along = (i + 0.5) / dots.length;
        move(dot, path(HOME, [line.left + line.width * along - x, line.top - y, 0.12, 0.12]), { delay });
        move(dot, { opacity: [1, 1, 0], offset: [0, 0.85, 1] }, { delay });
      }
    });

    // The portrait, one strip for every line
    lines.forEach((line, i) => {
      const height = portrait.height / lines.length, delay = SPREAD * i / lines.length;
      const strip = place(make('div', 'morph-strip', stage), { left: portrait.left, top: portrait.top + height * i, width: portrait.width, height });
      const image = photo.cloneNode();
      image.style.cssText = `height:${portrait.height}px; margin-top:${-height * i}px`;
      strip.append(image);
      const cover = make('div', 'morph-cover', strip);
      const goal = [line.left - portrait.left, line.top - portrait.top - height * i, line.width / portrait.width, 1 / height];
      move(strip, path(HOME, goal, 0), { delay });
      move(cover, { opacity: [0, 1] }, { delay: delay + FLY * 0.35, duration: FLY * 0.4 });
      // The real line takes over at the very end, so it is sharp
      move(strip, { opacity: [1, 0] }, { delay: delay + FLY * 0.95, duration: FLY * 0.05 });
      move(place(make('div', 'morph-line', stage), line), { opacity: [0, 1] }, { delay: delay + FLY * 0.85, duration: FLY * 0.1 });
    });

    // The line across the page
    const rule = place(make('div', 'morph-line', stage), { left: ruleTo.left, top: ruleTo.top, width: ruleTo.width, height: 1 });
    move(rule, path([ruleFrom.left - ruleTo.left, ruleFrom.top - ruleTo.top, 1, 1], HOME, 0), { duration: FLY + SPREAD * 0.5 });
    // The letters. Each one in the form is a letter from the text, picked at random
    const write = ({ letter, left, top, height, base, size, weight, color }, parent) => {
      const el = make('span', 'morph-letter', parent);
      el.textContent = letter;
      el.style.cssText = `left:${left}px; top:${top}px; line-height:${height}px; font-size:${size}px; font-weight:${weight}; color:${color}; transform-origin:0 ${base - top}px`;
      return el;
    };
    const sign = write(plusTo, stage);
    sign.style.transformOrigin = '50% 50%'; // turns around its middle
    move(sign, path([plusFrom.left - plusTo.left, plusFrom.base - plusTo.base, 1, 1], HOME, 0, 180), { duration: FLY + SPREAD * 0.5 });
    const take = (letter, ...lists) => {
      for (const list of lists) {
        const fits = list.filter(l => l.letter === letter);
        if (fits.length) return list.splice(list.indexOf(fits[Math.floor(Math.random() * fits.length)]), 1)[0];
      }
    };
    const arrive = (to, from) => {
      if (!from) return move(write(to, stage), { opacity: [0, 1] }, { delay: FLY + SPREAD - FADE, duration: FADE });
      const start = [from.left - to.left, from.base - to.base, from.size / to.size, from.size / to.size];
      const delay = Math.random() * SPREAD, frames = path(start, HOME);
      // Going from regular to bold is a fade between two copies
      const copies = from.weight === to.weight ? [to.weight] : [from.weight, to.weight];
      copies.forEach((weight, i) => {
        const el = write({ ...to, weight }, stage);
        move(el, frames, { delay });
        move(el, { color: [from.color, to.color] }, { delay });
        if (copies.length > 1) move(el, { opacity: i ? [0, 1] : [1, 0] }, { delay });
      });
    };
    title.forEach(to => arrive(to, take(to.letter, label, text)));
    words.forEach(to => arrive(to, take(to.letter, text)));
    // The rest of the text thins out, a handful of groups at a time
    const groups = Array.from({ length: 8 }, () => make('div', 'morph-group', stage));
    [...text, ...label].forEach(l => write(l, groups[Math.floor(Math.random() * groups.length)]));
    groups.forEach((group, i) => move(group, { opacity: [1, 0] }, { delay: SPREAD * i / groups.length, duration: FADE }));

    // The arrow after "send"
    const tip = place(stage.appendChild(document.importNode(arrow, true)), arrowAt);
    tip.setAttribute('class', 'morph-arrow');
    tip.style.color = arrowStyle.color;
    move(tip, { opacity: [0, 1], transform: ['translateX(-1em)', 'none'] }, { delay: FLY + SPREAD - FADE, duration: FADE, easing: 'ease-out' });

    for (const popup of $$('.popup')) move(popup, { opacity: 0 }, { duration: FADE });

    document.body.append(stage);
    document.body.classList.add('morphing'); // hides what now has a copy, see css/style.css
    // The envelope in the menu folds back into the word, now marked as the current page
    link.dispatchEvent(new PointerEvent('pointerleave'));
    link.setAttribute('aria-current', 'page');
    return Promise.allSettled(moves.map(m => m.finished));
  };

  const undo = () => {
    moves.forEach(m => m.cancel());
    moves = [];
    stage?.remove();
    document.body.classList.remove('morphing');
    link.removeAttribute('aria-current');
    running = false;
  };

  if (link) {
    addEventListener('click', async e => {
      if (running) return e.preventDefault(); // already on the way
      if (!link.contains(e.target) || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || still.matches) return;
      e.preventDefault();
      running = true;
      try {
        const there = await Promise.race([prepare(), new Promise(go => setTimeout(go, PATIENCE))]);
        if (there) await morph(there);
      } catch (error) {
        console.warn(error);
      }
      location.href = link.href;
    }, true);
    // Get the contact page ready while nothing else is going on
    const early = () => { if (!still.matches) prepare().catch(() => {}); };
    const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
    if (document.readyState === 'complete') idle(early);
    else addEventListener('load', () => idle(early));
    // The browser's Back button can bring this page back as it was left
    addEventListener('pageshow', e => { if (e.persisted) undo(); });
  }
}
