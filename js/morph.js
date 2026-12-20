/* Ben Bomben — hover morphs (nav words into line graphics, "about" into a phrase).
   Letters are traced from whatever font the page uses, so this keeps
   working if the font changes. */
{
  // ---------- Settings ----------
  const NAV_GRAPHICS = true; // false = back to the plain orange underline
  const DURATION = 520;      // ms
  const STAGGER = 0.35;      // 0 = all letters move at once, 0.9 = one after another
  const LINE = 1.5;          // line thickness in px at 16px nav text

  // ---------- Graphics ----------
  // Each [ ] is one line, and each letter of the word becomes one line.
  // Points are [x, y]: x from the centre of the word, y up from the underline,
  // in px at 16px nav text.
  const volume = (x0, x1, h) => [
    [[x0, 0], [x0, h], [x1, h], [x1, 0]],                              // front
    [[x0, h], [x0 + 5, h + 4], [x1 + 5, h + 4], [x1 + 5, 4], [x1, 0]], // top + side
    [[x1, h], [x1 + 5, h + 4]],                                        // shared edge
  ];
  const arc = (x, y, r, from, to) => Array.from({ length: 19 }, (_, i) => {
    const a = (from + (to - from) * i / 18) * Math.PI / 180;
    return [x + r * Math.cos(a), y + r * Math.sin(a)];
  });
  // Makes a whole graphic bigger or smaller, standing on the same spot.
  const scale = (size, lines) => lines.map(line => line.map(([x, y]) => [x * size, 4 + (y - 4) * size]));
  const GRAPHICS = {
    architecture: [ // skyline: left edge, right edge, height of each volume
      ...volume(-43, -30, 16), ...volume(-22, -11, 31), ...volume(-3, 17, 12), ...volume(25, 38, 23),
    ],
    objects: [ // 3D box
      [[-14.7, 11.5], [0, 3], [14.7, 11.5]],
      [[-14.7, 28.5], [0, 37], [14.7, 28.5]],
      [[-14.7, 11.5], [-14.7, 28.5]],
      [[14.7, 11.5], [14.7, 28.5]],
      [[0, 20], [0, 3]],
      [[0, 20], [-14.7, 28.5]],
      [[0, 20], [14.7, 28.5]],
    ],
    photography: scale(0.82, [ // camera
      [[-27, 4], [-27, 30]],
      [[-27, 4], [27, 4]],
      [[27, 4], [27, 30]],
      [[-27, 30], [-10, 30]],
      [[-10, 30], [-6, 36], [6, 36], [10, 30]],
      [[10, 30], [27, 30]],
      arc(0, 16.5, 9, 90, 270),
      arc(0, 16.5, 9, -90, 90),
      arc(0, 16.5, 4.5, 0, 360),
      [[-22, 30], [-22, 33], [-16, 33], [-16, 30]],
      [[16, 25], [22, 25]],
    ]),
    contact: scale(0.82, [ // envelope
      [[-23, 4], [-23, 34]],
      [[-23, 34], [23, 34]],
      [[23, 34], [23, 4]],
      [[-23, 4], [23, 4]],
      [[-23, 34], [0, 16], [23, 34]],
      [[-23, 4], [-7, 21.5]],
      [[23, 4], [7, 21.5]],
    ]),
  };

  // ---------- Outlines ----------
  // Everything is a closed ring of N points, so any shape can blend into any other.
  const N = 72;
  const mix = (a, b, t) => a + (b - a) * t;
  const middle = ring => [0, 1].map(k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
  const area = ring => ring.reduce((sum, p, i) => {
    const q = ring[(i + 1) % ring.length];
    return sum + p[0] * q[1] - q[0] * p[1];
  }, 0);

  const toRing = (loop, keepCorners) => {
    const at = [0];
    loop.forEach((p, i) => {
      const q = loop[(i + 1) % loop.length];
      at.push(at[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
    const total = at[loop.length];
    let j = 0;
    const ring = Array.from({ length: N }, (_, i) => {
      const d = total * i / N;
      while (at[j + 1] < d) j++;
      const p = loop[j], q = loop[(j + 1) % loop.length], t = (d - at[j]) / (at[j + 1] - at[j] || 1);
      return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
    });
    if (keepCorners) loop.forEach((p, i) => { ring[Math.round(at[i] / total * N) % N] = p; });
    return ring;
  };

  // A line is a ring that runs along it and back again.
  const lineShape = points => ({ solid: [toRing([...points, ...points.slice(1, -1).reverse()], true)], hole: [] });

  // Draw one letter big on a hidden canvas and follow its edges (marching squares).
  const glyphs = new Map();
  const canvas = document.createElement('canvas');
  const glyph = (letter, style) => {
    const key = [letter, style.fontWeight, style.fontFamily].join('|');
    if (glyphs.has(key)) return glyphs.get(key);
    const size = 100, left = 20, base = 110, w = 160, h = 150;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    ctx.fillText(letter, left, base);
    const data = ctx.getImageData(0, 0, w, h).data;
    const ink = (x, y) => data[(y * w + x) * 4 + 3] / 255 - 0.5;

    const next = new Map(), spot = new Map();
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const a = ink(x, y), b = ink(x + 1, y), c = ink(x + 1, y + 1), d = ink(x, y + 1);
      if ((a > 0) === (b > 0) && (b > 0) === (c > 0) && (c > 0) === (d > 0)) continue; // no edge here
      const corners = [[x, y, a], [x + 1, y, b], [x + 1, y + 1, c], [x, y + 1, d]];
      const ids = [2 * (y * w + x), 2 * (y * w + x + 1) + 1, 2 * ((y + 1) * w + x), 2 * (y * w + x) + 1];
      const cross = corners.map((a, i) => {
        const b = corners[(i + 1) % 4];
        if ((a[2] > 0) === (b[2] > 0)) return 0;
        const t = a[2] / (a[2] - b[2]);
        spot.set(ids[i], [(mix(a[0], b[0], t) + 0.5 - left) / size, (mix(a[1], b[1], t) + 0.5 - base) / size]);
        return b[2] > 0 ? 1 : -1; // 1 = going into the ink, -1 = coming out
      });
      cross.forEach((c, i) => {
        if (c !== 1) return;
        let out = (i + 1) % 4;
        while (cross[out] !== -1) out = (out + 1) % 4;
        next.set(ids[i], ids[out]);
      });
    }
    const loops = [];
    while (next.size) {
      const loop = [];
      let id = next.keys().next().value;
      while (next.has(id)) {
        loop.push(spot.get(id));
        const to = next.get(id);
        next.delete(id);
        id = to;
      }
      if (loop.length > 12) loops.push(loop);
    }
    loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const isSolid = loop => (area(loop) > 0) === (area(loops[0]) > 0);
    const shape = {
      solid: loops.filter(isSolid).map(l => toRing(l)),
      hole: loops.filter(l => !isSolid(l)).map(l => toRing(l)),
    };
    glyphs.set(key, shape);
    return shape;
  };

  // The letters of a piece of text, exactly where the browser has set them.
  const textShapes = (el, host) => {
    const box = host.getBoundingClientRect(), style = getComputedStyle(el), size = parseFloat(style.fontSize);
    const probe = document.createElement('i'); // an empty box sits on the baseline
    probe.style.cssText = 'display:inline-block;width:0;height:0';
    el.append(probe);
    const base = probe.getBoundingClientRect().bottom - box.top;
    probe.remove();
    const text = el.firstChild, range = document.createRange(), shapes = [];
    for (let i = 0; i < text.length; i++) {
      if (!text.data[i].trim()) continue;
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const x = range.getBoundingClientRect().left - box.left;
      const place = ring => ring.map(p => [x + p[0] * size, base + p[1] * size]);
      const g = glyph(text.data[i], style);
      shapes.push({ solid: g.solid.map(place), hole: g.hole.map(place) });
    }
    return shapes;
  };

  // ---------- Blending ----------
  // Rotate ring b's starting point so the points travel as little as possible.
  const align = (a, b) => {
    const [ax, ay] = middle(a), [bx, by] = middle(b);
    let best = 0, least = Infinity;
    for (let s = 0; s < N; s++) {
      let sum = 0;
      for (let i = 0; i < N; i += 2) {
        const p = a[i], q = b[(i + s) % N];
        sum += (p[0] - ax - q[0] + bx) ** 2 + (p[1] - ay - q[1] + by) ** 2;
      }
      if (sum < least) { least = sum; best = s; }
    }
    return [...b.slice(best), ...b.slice(0, best)];
  };
  // Holes (as in "o") with no partner shrink to the nearest point of the other shape.
  const shrink = (hole, ring) => {
    const [x, y] = middle(hole), far = p => Math.hypot(p[0] - x, p[1] - y);
    return Array(N).fill(ring.reduce((a, b) => far(b) < far(a) ? b : a));
  };
  const pair = (from, to) => {
    const count = Math.max(from.length, to.length);
    const pick = (list, k) => list[Math.floor(k * list.length / count)];
    return Array.from({ length: count }, (_, k) => {
      const a = pick(from, k), b = pick(to, k), rings = [];
      for (let i = 0; i < Math.max(a.solid.length, b.solid.length); i++) {
        const r = a.solid[i] || a.solid[0];
        rings.push([r, align(r, b.solid[i] || b.solid[0])]);
      }
      for (let i = 0; i < Math.max(a.hole.length, b.hole.length); i++) {
        const r = a.hole[i], s = b.hole[i];
        rings.push(r && s ? [r, align(r, s)] : r ? [r, shrink(r, b.solid[0])] : [shrink(s, a.solid[0]), s]);
      }
      return rings;
    });
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const svgEl = name => document.createElementNS('http://www.w3.org/2000/svg', name);

  // Returns show(true / false). Can be reversed halfway.
  const morpher = (host, build) => {
    const svg = svgEl('svg');
    svg.setAttribute('class', 'morph-svg');
    svg.setAttribute('aria-hidden', 'true');
    host.append(svg);
    host.dataset.morph = 'from';
    let now = 0, goal = 0, frame = 0, last = 0, line = 0, pieces = [];

    const draw = () => pieces.forEach(({ path, rings }, i) => {
      const wait = pieces.length > 1 ? STAGGER * i / (pieces.length - 1) : 0;
      const t = ease(Math.min(1, Math.max(0, (now - wait) / (1 - STAGGER))));
      const point = (p, q) => mix(p[0], q[0], t).toFixed(2) + ' ' + mix(p[1], q[1], t).toFixed(2);
      path.setAttribute('d', rings.map(([a, b]) => 'M' + a.map((p, j) => point(p, b[j])).join('L') + 'Z').join(''));
      path.setAttribute('stroke-width', (line * t).toFixed(2));
    });
    const tick = time => {
      const step = still.matches ? 1 : Math.max(0, time - last) / DURATION;
      last = time;
      now = goal ? Math.min(1, now + step) : Math.max(0, now - step);
      draw();
      frame = now === goal ? 0 : requestAnimationFrame(tick);
      if (!frame) host.dataset.morph = goal ? 'to' : 'from';
    };
    return on => {
      goal = on ? 1 : 0;
      if (frame || now === goal) return;
      if (on) {
        const { from, to, width } = build();
        line = width;
        pieces = pair(from, to).map(rings => ({ path: svgEl('path'), rings }));
        svg.replaceChildren(...pieces.map(p => p.path));
        draw();
      }
      host.dataset.morph = 'busy';
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
  };

  // area = what you hover, link = what the keyboard lands on
  const listen = (area, link, show) => {
    area.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') show(true); });
    area.addEventListener('pointerleave', () => show(link.matches(':focus-visible')));
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) show(true); });
    link.addEventListener('blur', () => show(area.matches(':hover')));
    addEventListener('pageshow', e => { if (e.persisted) show(false); }); // browser Back button
  };
  const span = (className, text) => Object.assign(document.createElement('span'), { className, textContent: text });

  document.fonts.ready.then(() => {
    // Some privacy modes scramble canvas. If "o" doesn't trace as a ring, leave the plain text alone.
    const o = glyph('o', getComputedStyle(document.body));
    if (o.solid.length !== 1 || o.hole.length !== 1) return;

    if (NAV_GRAPHICS) for (const link of document.querySelectorAll('.site-nav a')) {
      const word = span('morph-from', link.textContent.trim()), graphic = GRAPHICS[word.textContent];
      if (!graphic) continue;
      link.replaceChildren(word);
      listen(link, link, morpher(link, () => {
        const box = link.getBoundingClientRect(), unit = parseFloat(getComputedStyle(link).fontSize) / 16;
        const lines = graphic
          .map(points => points.map(([x, y]) => [box.width / 2 + x * unit, box.height - 2 - y * unit]))
          .sort((a, b) => middle(a)[0] - middle(b)[0]); // left letters make left lines
        return { from: textShapes(word, link), to: lines.map(lineShape), width: LINE * unit };
      }));
    }

    // Any element with data-hover="..." turns into that phrase.
    for (const el of document.querySelectorAll('[data-hover]')) {
      const word = span('morph-from', el.textContent.trim()), phrase = span('morph-to', el.dataset.hover);
      phrase.setAttribute('aria-hidden', 'true');
      el.replaceChildren(word, phrase);
      const build = () => ({ from: textShapes(word, el), to: textShapes(phrase, el), width: 0 });
      listen(el.closest('.section-label') || el, el, morpher(el, build));
    }

    // Trace the letters one by one while the page is idle, so the first hover is smooth.
    const idle = window.requestIdleCallback || (f => setTimeout(f, 30));
    const queue = [...document.querySelectorAll('.morph-from, .morph-to')].flatMap(el =>
      [...el.textContent].filter(letter => letter.trim()).map(letter => [letter, getComputedStyle(el)]));
    const work = () => {
      if (!queue.length) return;
      glyph(...queue.shift());
      idle(work);
    };
    idle(work);
  });
}
