const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

  const whileVisible = (canvas, draw) => {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, frame = 0, visible = false;
    const tick = (now) => {
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, now / 1000);
      frame = visible && !reduceMotion ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };
    new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      start();
    }).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }).observe(canvas);
    new MutationObserver(start).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  };

  // Seeded random numbers: every network is different, and stays the same between visits
  const seeded = (a) => () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---- Section edges: a network whose points drift, with a slow ripple of light through it
  document.querySelectorAll('.sketch-net').forEach((canvas) => {
    const seed = Number(canvas.dataset.seed);
    const rand = seeded(seed);
    const fromRight = canvas.classList.contains('sketch-net--right');
    const count = Number(canvas.dataset.nodes) || 24;
    // positions are fractions of the canvas; u = 0 is the page edge
    const nodes = [];
    for (let tries = 0; nodes.length < count && tries < 900; tries++) {
      const u = Math.pow(rand(), 1.45) * 0.96;
      const v = 0.03 + rand() * 0.94;
      if (nodes.some((n) => Math.hypot((n.u - u) * 0.66, n.v - v) < (count > 24 ? 0.085 : 0.105))) continue;
      nodes.push({
        u, v,
        r: 1.6 + rand() * 2.6,
        ax: 5 + rand() * 11, ay: 5 + rand() * 11,
        sx: 0.18 + rand() * 0.32, sy: 0.18 + rand() * 0.32,
        px: rand() * 6.28, py: rand() * 6.28,
      });
    }
    const dist = (a, b) => Math.hypot((a.u - b.u) * 0.66, a.v - b.v);
    const edges = new Map();
    const faces = [];
    nodes.forEach((n, i) => {
      const near = nodes.map((m, k) => [dist(n, m), k]).sort((a, b) => a[0] - b[0]).slice(1, 4 + (rand() < 0.3 ? 1 : 0));
      near.forEach(([, k]) => edges.set(i < k ? `${i}-${k}` : `${k}-${i}`, [i, k]));
      if (rand() < 0.3 && near.length > 1) faces.push([i, near[0][1], near[1][1]]);
    });
    const ripplePeriod = 7 + rand() * 4;
    const rippleStart = rand() * ripplePeriod;

    whileVisible(canvas, (ctx, w, h, now) => {
      const dark = isDark() || !!canvas.closest('.band-dark');
      const rgb = dark ? '191, 219, 254' : '30, 64, 175';
      const time = reduceMotion ? 0 : now;
      const pts = nodes.map((n) => {
        const x = n.u * w + Math.sin(time * n.sx + n.px) * n.ax;
        const y = n.v * h + Math.cos(time * n.sy + n.py) * n.ay;
        return { x: fromRight ? w - x : x, y, fade: Math.max(0, 1 - Math.pow(n.u, 2.2)), r: n.r, lit: 0 };
      });
      // the ripple starts at the page edge and spreads inwards
      const t = (time + rippleStart) % ripplePeriod;
      const radius = (t / 3.4) * Math.hypot(w, h * 0.6);
      if (!reduceMotion && t < 3.4) {
        const ox = fromRight ? w : 0;
        pts.forEach((p) => {
          const d = Math.abs(Math.hypot(p.x - ox, p.y - h / 2) - radius) / 110;
          p.lit = d < 1 ? (1 - d * d) * (1 - d * d) : 0;
        });
      }
      const base = dark ? 0.15 : 0.13;
      faces.forEach(([a, b, c]) => {
        const lit = (pts[a].lit + pts[b].lit + pts[c].lit) / 3;
        ctx.fillStyle = `rgba(${rgb}, ${lit * 0.11 * pts[a].fade})`;
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.lineTo(pts[c].x, pts[c].y);
        ctx.fill();
      });
      ctx.lineWidth = 1;
      edges.forEach(([a, b]) => {
        const p = pts[a], q = pts[b];
        const fade = (p.fade + q.fade) / 2;
        ctx.strokeStyle = `rgba(${rgb}, ${fade * (base + (p.lit + q.lit) * 0.17)})`;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      });
      pts.forEach((p) => {
        ctx.fillStyle = `rgba(${rgb}, ${p.fade * (base + 0.14 + p.lit * 0.55)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + p.lit * 0.5), 0, Math.PI * 2);
        ctx.fill();
      });
    });
  });
