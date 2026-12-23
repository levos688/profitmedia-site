/* ==========================================================================
   ProfitMedia v2 — Daylight FinTech Motion & Interactive Systems
   Theme Switcher • Living Mesh • 8 Interactive Motions • Full Business Logic
   ========================================================================== */

(function () {
  'use strict';

  // Always land cleanly at the very top on reload (prevent browser scroll restoration or stale #hash jump)
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  if (location.hash) {
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (_) {}
  }
  window.scrollTo(0, 0);
  window.addEventListener('load', () => {
    window.scrollTo(0, 0);
  }, { once: true });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isLocalPreview =
    location.protocol === 'file:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '0.0.0.0' ||
    /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(location.hostname);

  // One script serves both languages
  const RU = document.documentElement.lang === 'ru';
  const T = (he, ru) => (RU ? ru : he);

  if (!reduceMotion) {
    document.documentElement.classList.add('js-ready');
  }

  /* ------------------------------------------------------------------------
     0. Light / Dark Theme Switcher (Dark Default + localStorage Persistence)
     ------------------------------------------------------------------------ */
  const themeToggle = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#070E1D' : '#FFFFFF');
    try {
      localStorage.setItem('pm-theme', theme);
    } catch (_) {}
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      if (window.gtag) {
        window.gtag('set', 'user_properties', { site_theme: next });
        window.gtag('event', 'theme_toggle', { theme: next });
      }
    });
  }

  // Background motion: a line network at each side of the first screen
  // and of a few sections. Draws only while on screen.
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

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuToggle && mobileDrawer) {
    const closeDrawer = () => {
      mobileDrawer.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };
    menuToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) closeDrawer();
    });
  }

  // Smart auto-hiding header on mobile & tablet (hides smoothly on scroll down, reveals on scroll up)
  const siteHeaderEl = document.querySelector('.site-header');
  if (siteHeaderEl) {
    let lastHeaderY = window.scrollY;
    let headerTicking = false;
    const onHeaderScroll = () => {
      headerTicking = false;
      const curY = Math.max(0, window.scrollY);
      const isCompact = window.innerWidth <= 1024;
      const drawerOpen = mobileDrawer && mobileDrawer.classList.contains('open');
      if (!isCompact || drawerOpen || curY < 72) {
        siteHeaderEl.classList.remove('is-hidden');
        lastHeaderY = curY;
        return;
      }
      const delta = curY - lastHeaderY;
      if (delta > 8) {
        siteHeaderEl.classList.add('is-hidden');
        lastHeaderY = curY;
      } else if (delta < -6) {
        siteHeaderEl.classList.remove('is-hidden');
        lastHeaderY = curY;
      }
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!headerTicking) {
          headerTicking = true;
          requestAnimationFrame(onHeaderScroll);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', () => {
      if (window.innerWidth > 1024) siteHeaderEl.classList.remove('is-hidden');
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     2. Living Ambient Mesh (Off-screen Pause) + Cursor Grid & Card Spotlights
     ------------------------------------------------------------------------ */
  const heroSection = document.getElementById('heroSection');
  const heroAmbient = document.getElementById('heroAmbient');
  const heroGridSpot = document.getElementById('heroGridSpot');
  let heroVisible = true;

  if (heroSection && heroGridSpot && !reduceMotion) {
    const showGridSpot = (e) => {
      const r = heroSection.getBoundingClientRect();
      heroGridSpot.style.setProperty('--gx', `${(e.clientX - r.left).toFixed(1)}px`);
      heroGridSpot.style.setProperty('--gy', `${(e.clientY - r.top).toFixed(1)}px`);
      heroGridSpot.style.opacity = '0.45';
    };
    const hideGridSpot = () => {
      heroGridSpot.style.opacity = '0';
    };
    heroSection.addEventListener('pointerenter', showGridSpot, { passive: true });
    heroSection.addEventListener('pointermove', showGridSpot, { passive: true });
    heroSection.addEventListener('pointerleave', hideGridSpot, { passive: true });
    document.documentElement.addEventListener('mouseleave', hideGridSpot, { passive: true });
    window.addEventListener('blur', hideGridSpot, { passive: true });
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const pauseObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === heroSection) {
            heroVisible = entry.isIntersecting;
            if (heroAmbient) heroAmbient.classList.toggle('is-paused', !entry.isIntersecting);
          } else {
            entry.target.classList.toggle('is-paused', !entry.isIntersecting);
          }
        });
      },
      { threshold: 0.02 }
    );
    if (heroSection) pauseObs.observe(heroSection);
    const loopStageEl = document.getElementById('loopStage');
    if (loopStageEl) pauseObs.observe(loopStageEl);
  }

  if (!reduceMotion) {
    document.querySelectorAll('.card-spot').forEach((card) => {
      card.addEventListener(
        'pointermove',
        (e) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(1)}px`);
          card.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(1)}px`);
        },
        { passive: true }
      );
    });
  }

  /* ------------------------------------------------------------------------
     3. MECHANIC 1: Hero Interactive Chart Hover Tooltip + Live Attribution Feed
     ------------------------------------------------------------------------ */
  const heroPoints = [
    { x: 52, y: 168, month: 'חודש 1 (M1)', deals: '4 עסקאות', cac: '₪2,692', mult: '×1.0' },
    { x: 128, y: 152, month: 'חודש 2 (M2)', deals: '6 עסקאות', cac: '₪1,840', mult: '×1.5' },
    { x: 204, y: 124, month: 'חודש 3 (M3)', deals: '8 עסקאות', cac: '₪1,390', mult: '×2.0' },
    { x: 280, y: 88, month: 'חודש 4 (M4)', deals: '10 עסקאות', cac: '₪1,090', mult: '×2.5' },
    { x: 356, y: 56, month: 'חודש 5 (M5)', deals: '12 עסקאות', cac: '₪920', mult: '×2.9' },
    { x: 432, y: 30, month: 'חודש 6 (M6)', deals: '14 עסקאות', cac: '₪799', mult: '×3.4' },
  ];

  const heroChartWrap = document.getElementById('heroChartWrap');
  const heroChartSvg = document.getElementById('heroChartSvg');
  const heroDealCurve = document.getElementById('heroDealCurve');
  const heroAreaClipRect = document.getElementById('heroAreaClipRect');
  const heroCurveEnd = document.getElementById('heroCurveEnd');
  const heroTooltip = document.getElementById('heroChartTooltip');
  const heroCrosshair = document.getElementById('heroCrosshair');
  const heroHoverRing = document.getElementById('heroHoverRing');
  const heroHoverDot = document.getElementById('heroHoverDot');

  // Synchronized Hero Curve + Area Gradient Clip + Riding Tip Dot (500ms focus pause + 2100ms velvety glide)
  if (heroDealCurve && heroDealCurve.getTotalLength) {
    const curveLen = heroDealCurve.getTotalLength();
    if (reduceMotion) {
      heroDealCurve.style.strokeDasharray = `${curveLen}`;
      heroDealCurve.style.strokeDashoffset = '0';
      if (heroAreaClipRect) heroAreaClipRect.setAttribute('width', '388');
      if (heroCurveEnd) {
        heroCurveEnd.setAttribute('transform', 'translate(432, 30)');
        heroCurveEnd.setAttribute('opacity', '1');
      }
    } else {
      heroDealCurve.style.strokeDasharray = `${curveLen}`;
      heroDealCurve.style.strokeDashoffset = `${curveLen}`;
      if (heroAreaClipRect) heroAreaClipRect.setAttribute('width', '0');
      if (heroCurveEnd) {
        heroCurveEnd.setAttribute('transform', 'translate(52, 168)');
        heroCurveEnd.setAttribute('opacity', '0');
      }

      const heroCurveEase = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const curveDuration = 2100;
      let curveStart = null;

      function tickHeroCurve(now) {
        if (curveStart === null) curveStart = now;
        const t = Math.min(1, Math.max(0, (now - curveStart) / curveDuration));
        const e = heroCurveEase(t);
        const dist = curveLen * e;
        const pt = heroDealCurve.getPointAtLength(dist);

        heroDealCurve.style.strokeDashoffset = Math.max(0, curveLen - dist).toFixed(2);
        if (heroAreaClipRect) {
          heroAreaClipRect.setAttribute('width', Math.max(0, pt.x - 52).toFixed(2));
        }
        if (heroCurveEnd) {
          heroCurveEnd.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
          heroCurveEnd.setAttribute('opacity', Math.min(1, t * 7).toFixed(2));
        }

        if (t < 1) {
          requestAnimationFrame(tickHeroCurve);
        } else {
          heroDealCurve.style.strokeDashoffset = '0';
          if (heroAreaClipRect) heroAreaClipRect.setAttribute('width', '388');
          if (heroCurveEnd) {
            heroCurveEnd.setAttribute('transform', 'translate(432, 30)');
            heroCurveEnd.setAttribute('opacity', '1');
          }
        }
      }

      setTimeout(() => requestAnimationFrame(tickHeroCurve), 500);
    }
  }

  function showHeroPoint(idx) {
    const pt = heroPoints[idx];
    if (!pt) return;
    if (heroCrosshair) {
      heroCrosshair.setAttribute('x1', pt.x);
      heroCrosshair.setAttribute('x2', pt.x);
      heroCrosshair.setAttribute('opacity', '1');
    }
    if (heroHoverRing) {
      heroHoverRing.setAttribute('cx', pt.x);
      heroHoverRing.setAttribute('cy', pt.y);
      heroHoverRing.setAttribute('opacity', '1');
    }
    if (heroHoverDot) {
      heroHoverDot.setAttribute('cx', pt.x);
      heroHoverDot.setAttribute('cy', pt.y);
      heroHoverDot.setAttribute('opacity', '1');
    }
    const mEl = document.getElementById('htMonth');
    const dEl = document.getElementById('htDeals');
    const cEl = document.getElementById('htCac');
    const xEl = document.getElementById('htMult');
    if (mEl) mEl.textContent = pt.month;
    if (dEl) dEl.textContent = pt.deals;
    if (cEl) cEl.textContent = pt.cac;
    if (xEl) xEl.textContent = pt.mult;
    if (heroTooltip) heroTooltip.classList.add('visible');
  }

  function hideHeroPoint() {
    if (heroCrosshair) heroCrosshair.setAttribute('opacity', '0');
    if (heroHoverRing) heroHoverRing.setAttribute('opacity', '0');
    if (heroHoverDot) heroHoverDot.setAttribute('opacity', '0');
    if (heroTooltip) heroTooltip.classList.remove('visible');
  }

  if (heroChartWrap && heroChartSvg) {
    const handlePointer = (e) => {
      const rect = heroChartSvg.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * 460;
      let bestIdx = 0;
      let bestDist = Infinity;
      heroPoints.forEach((pt, idx) => {
        const d = Math.abs(pt.x - relX);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      showHeroPoint(bestIdx);
    };
    heroChartWrap.addEventListener('pointermove', handlePointer, { passive: true });
    heroChartWrap.addEventListener('pointerdown', handlePointer, { passive: true });
    heroChartWrap.addEventListener('pointerleave', hideHeroPoint);
  }

  // Live Attribution Feed Ticker (rotates every 3.6s while hero is visible)
  const feedEvents = [
    {
      icon: '#i-zap',
      tone: 'ic-brand',
      html: '<strong>פנייה מ-Meta:</strong> קליק שויך למודעה <span class="mono">#B-14</span> והועבר ל-<span class="en">WhatsApp AI</span>',
      tag: 'LIVE • 01/04',
    },
    {
      icon: '#i-message',
      tone: 'ic-profit',
      html: '<strong>WhatsApp AI:</strong> ענה תוך <span class="num">4</span> שנ׳, שלח קטלוג ואפיין תקציב',
      tag: 'LIVE • 02/04',
    },
    {
      icon: '#i-calendar',
      tone: 'ic-indigo',
      html: '<strong>יומן עצמאי:</strong> פגישה נקבעה למחר ב-<span class="num">11:00</span> + לינק <span class="en">Waze</span>',
      tag: 'LIVE • 03/04',
    },
    {
      icon: '#i-trending-up',
      tone: 'ic-profit',
      html: '<strong>עסקה נסגרה <span class="num">₪4,800</span>:</strong> אות איכות סונכרן ל-<span class="en">Meta CAPI</span>',
      tag: 'LIVE • 04/04',
    },
  ];

  const feedEl = document.getElementById('heroLiveFeed');
  const feedTimeEl = document.getElementById('heroLiveTime');
  let feedIdx = 0;
  if (feedEl && !reduceMotion) {
    setInterval(() => {
      if (!heroVisible) return;
      feedIdx = (feedIdx + 1) % feedEvents.length;
      const ev = feedEvents[feedIdx];
      feedEl.style.animation = 'none';
      void feedEl.offsetWidth;
      feedEl.style.animation = '';
      feedEl.innerHTML = `
        <span class="ic-tile ic-tile--sm ${ev.tone}" aria-hidden="true"><svg class="ic ic-sm"><use href="${ev.icon}"></use></svg></span>
        <span>${ev.html}</span>
      `;
      if (feedTimeEl) feedTimeEl.textContent = ev.tag;
    }, 3600);
  }

  /* ------------------------------------------------------------------------
     3B. Smooth Inertia Client Logos Marquee (Gradual Pause & Resume on Hover)
     ------------------------------------------------------------------------ */
  const logosWrap = document.querySelector('.logos-marquee-wrap');
  const logosTrack = document.querySelector('.logos-track');
  if (logosWrap && logosTrack && !reduceMotion) {
    let marqueeOffset = 0;
    const baseSpeed = 52; // px per second
    let currentSpeed = baseSpeed;
    let targetSpeed = baseSpeed;
    let marqueeVisible = true;
    let lastMarqueeTs = 0;

    logosWrap.addEventListener('pointerenter', () => { targetSpeed = 0; }, { passive: true });
    logosWrap.addEventListener('pointerleave', () => { targetSpeed = baseSpeed; }, { passive: true });

    if (typeof IntersectionObserver !== 'undefined') {
      const mObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            marqueeVisible = entry.isIntersecting;
            if (marqueeVisible) lastMarqueeTs = 0;
          });
        },
        { threshold: 0.01 }
      );
      mObs.observe(logosWrap);
    }

    function stepMarquee(ts) {
      if (!lastMarqueeTs) lastMarqueeTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastMarqueeTs) / 1000));
      lastMarqueeTs = ts;

      if (marqueeVisible) {
        // Smooth exponential flywheel damping for silky pause & resume
        const easeRate = targetSpeed === 0 ? 5.5 : 4.2;
        currentSpeed += (targetSpeed - currentSpeed) * (1 - Math.exp(-easeRate * dt));
        if (Math.abs(currentSpeed - targetSpeed) < 0.08) currentSpeed = targetSpeed;

        if (currentSpeed > 0.01) {
          const halfWidth = logosTrack.scrollWidth / 2;
          if (halfWidth > 0) {
            marqueeOffset = (marqueeOffset + currentSpeed * dt) % halfWidth;
            logosTrack.style.transform = `translate3d(${-marqueeOffset.toFixed(2)}px, 0, 0)`;
          }
        }
      }
      requestAnimationFrame(stepMarquee);
    }
    requestAnimationFrame(stepMarquee);
  }

  /* ------------------------------------------------------------------------
     4. MECHANIC 2: After Effects Speed-Graph Cubic-Bezier Number Engine
     ------------------------------------------------------------------------ */
  function createCubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (u) => ((ax * u + bx) * u + cx) * u;
    const sampleY = (u) => ((ay * u + by) * u + cy) * u;
    const sampleDX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let u = x;
      for (let i = 0; i < 6; i++) {
        const err = sampleX(u) - x;
        if (Math.abs(err) < 1e-6) break;
        const d = sampleDX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= err / d;
      }
      return sampleY(Math.min(1, Math.max(0, u)));
    };
  }

  // Signature AE Easy-Ease Out (0.16, 1, 0.3, 1): decisive launch + silky exponential landing
  const aeEaseOut = createCubicBezier(0.16, 1, 0.3, 1);

  const countEls = Array.from(document.querySelectorAll('.count-up'));
  function runCountUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.target || 0);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    if (reduceMotion || !target) {
      el.textContent = `${prefix}${target.toLocaleString('he-IL')}${suffix}`;
      return;
    }
    const isHeroCount = Boolean(el.closest('#heroSection'));
    const startDelay = isHeroCount ? 500 : 0;
    const duration = isHeroCount ? 1850 : (el.closest('.cases-frame') ? 1200 : 920);

    if (startDelay > 0) {
      el.textContent = `${prefix}0${suffix}`;
    }

    const begin = () => {
      let start = null;
      function tick(now) {
        if (start === null) start = now;
        const t = Math.min(1, (now - start) / duration);
        const val = Math.round(target * aeEaseOut(t));
        el.textContent = `${prefix}${val.toLocaleString('he-IL')}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = `${prefix}${target.toLocaleString('he-IL')}${suffix}`;
      }
      requestAnimationFrame(tick);
    };

    if (startDelay > 0) {
      setTimeout(begin, startDelay);
    } else {
      begin();
    }
  }

  if (countEls.length) {
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      countEls.forEach(runCountUp);
    } else {
      const countObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            runCountUp(entry.target);
            countObs.unobserve(entry.target);
          });
        },
        { threshold: 0.2 }
      );
      countEls.forEach((el) => countObs.observe(el));
    }
  }

  /* ------------------------------------------------------------------------
     4B. Silky Damped Smooth Scroll (Lenis-style wheel + anchor glide)
     ------------------------------------------------------------------------ */
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    let smoothCurrentY = window.scrollY;
    let smoothTargetY = window.scrollY;
    let smoothRaf = null;
    let smoothLastTs = 0;
    let isSmoothRunning = false;

    const maxScrollY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    function hasScrollableParent(el, deltaY) {
      let node = el;
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.id === 'pm-a11y-widget-root') return true;
        const st = window.getComputedStyle(node);
        const ov = st.overflowY;
        if ((ov === 'auto' || ov === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
          const atTop = node.scrollTop <= 0;
          const atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
          if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
        }
        node = node.parentElement;
      }
      return false;
    }

    function stopSmoothScroll() {
      if (smoothRaf) {
        cancelAnimationFrame(smoothRaf);
        smoothRaf = null;
      }
      isSmoothRunning = false;
      smoothLastTs = 0;
      document.documentElement.style.scrollBehavior = '';
    }

    function stepSmoothScroll(now) {
      if (!smoothLastTs) smoothLastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - smoothLastTs) / 1000));
      smoothLastTs = now;

      const diff = smoothTargetY - smoothCurrentY;
      if (Math.abs(diff) > 0.45) {
        const alpha = 1 - Math.exp(-10.5 * dt);
        smoothCurrentY += diff * alpha;
        window.scrollTo(0, smoothCurrentY);
        smoothRaf = requestAnimationFrame(stepSmoothScroll);
      } else {
        smoothCurrentY = smoothTargetY;
        window.scrollTo(0, smoothTargetY);
        stopSmoothScroll();
      }
    }

    function kickSmoothScroll() {
      if (!isSmoothRunning) {
        isSmoothRunning = true;
        smoothLastTs = 0;
        document.documentElement.style.scrollBehavior = 'auto';
        smoothRaf = requestAnimationFrame(stepSmoothScroll);
      }
    }

    window.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
        if (document.body.style.overflow === 'hidden') return;
        if (hasScrollableParent(e.target, e.deltaY)) return;

        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 32;
        else if (e.deltaMode === 2) dy *= window.innerHeight * 0.85;

        e.preventDefault();
        if (!isSmoothRunning) {
          smoothCurrentY = window.scrollY;
          smoothTargetY = window.scrollY;
        }
        smoothTargetY = Math.max(0, Math.min(maxScrollY(), smoothTargetY + dy));
        kickSmoothScroll();
      },
      { passive: false }
    );

    // Sync immediately if user drags scrollbar or uses keyboard navigation
    window.addEventListener(
      'scroll',
      () => {
        if (!isSmoothRunning) {
          smoothCurrentY = window.scrollY;
          smoothTargetY = window.scrollY;
        }
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        stopSmoothScroll();
      }
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const id = link.getAttribute('href');
        if (!id || id === '#') return;
        const targetEl = document.querySelector(id);
        if (!targetEl) return;
        e.preventDefault();
        smoothCurrentY = window.scrollY;
        const top = targetEl.getBoundingClientRect().top + window.scrollY - 88;
        smoothTargetY = Math.max(0, Math.min(maxScrollY(), top));
        kickSmoothScroll();
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. MECHANIC 7 & 8: Roadmap Rail Fill + Scroll Reveals
     ------------------------------------------------------------------------ */
  const roadmapWrap = document.getElementById('roadmapWrap');
  const roadmapRailFill = document.getElementById('roadmapRailFill');
  const roadmapSteps = Array.from(document.querySelectorAll('.roadmap-step[data-rstep]'));

  let roadmapTargetProg = reduceMotion ? 1 : 0.08;
  let roadmapCurrentProg = roadmapTargetProg;
  let roadmapRaf = null;
  let roadmapLastTs = 0;

  function renderRoadmapProg(prog) {
    if (!roadmapRailFill) return;
    roadmapRailFill.style.transform = `scaleX(${prog.toFixed(4)})`;
    const litCount = Math.min(5, Math.max(1, Math.floor(prog * 4.65) + 1));
    roadmapSteps.forEach((st, idx) => {
      st.classList.toggle('is-lit', idx < litCount);
    });
  }

  function stepRoadmapSmooth(now) {
    if (!roadmapLastTs) roadmapLastTs = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - roadmapLastTs) / 1000));
    roadmapLastTs = now;
    const diff = roadmapTargetProg - roadmapCurrentProg;
    if (Math.abs(diff) > 0.0015) {
      roadmapCurrentProg += diff * (1 - Math.exp(-7.5 * dt));
      renderRoadmapProg(roadmapCurrentProg);
      roadmapRaf = requestAnimationFrame(stepRoadmapSmooth);
    } else {
      roadmapCurrentProg = roadmapTargetProg;
      renderRoadmapProg(roadmapCurrentProg);
      roadmapRaf = null;
      roadmapLastTs = 0;
    }
  }

  function updateRoadmapTarget() {
    if (!roadmapWrap || !roadmapRailFill) return;
    const rect = roadmapWrap.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const startY = vh * 0.86;
    const endY = vh * 0.24;
    const raw = (startY - rect.top) / Math.max(220, startY - endY);
    roadmapTargetProg = reduceMotion ? 1 : Math.min(1, Math.max(0.08, raw));
    if (reduceMotion) {
      roadmapCurrentProg = 1;
      renderRoadmapProg(1);
    } else if (!roadmapRaf) {
      roadmapLastTs = 0;
      roadmapRaf = requestAnimationFrame(stepRoadmapSmooth);
    }
  }

  window.addEventListener('scroll', updateRoadmapTarget, { passive: true });
  updateRoadmapTarget();

  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('in-view'));
    } else {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in-view');
            revealObs.unobserve(entry.target);
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
      );
      revealEls.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          el.classList.add('in-view');
        } else {
          revealObs.observe(el);
        }
      });
    }
  }

  // Ad A/B ledger conversion bar reveal
  const abBox = document.getElementById('abCaseBox');
  if (abBox) {
    const animateBars = () => {
      abBox.querySelectorAll('.ledger-bar-fill').forEach((bar) => {
        bar.style.transform = `scaleX(${bar.dataset.scale || '0.5'})`;
      });
    };
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      animateBars();
    } else {
      const abObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            animateBars();
            abObs.unobserve(e.target);
          });
        },
        { threshold: 0.16 }
      );
      abObs.observe(abBox);
    }
  }

  // Aran Cucine chart choreography (baseline-clipped translateY rise so rounded top emerges cleanly + tangent-riding arrow)
  const aranChartZone = document.getElementById('aranChartZone');
  const aranBarRect = document.getElementById('aranBarRect');
  const aranBarNum = document.getElementById('aranBarNum');
  const aranArrowPath = document.getElementById('aranArrowPath');
  const aranArrowHead = document.getElementById('aranArrowHead');
  const aranMultLabel = document.getElementById('aranMultLabel');
  if (aranChartZone && aranBarRect) {
    const BASE_Y = 122;
    const TARGET_H = 90;
    const arrowLen = aranArrowPath && aranArrowPath.getTotalLength ? aranArrowPath.getTotalLength() : 70;
    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    function positionAranArrowHead(dist) {
      if (!aranArrowHead || !aranArrowPath || !aranArrowPath.getPointAtLength) return;
      const d = Math.min(arrowLen, Math.max(0, dist));
      const pt = aranArrowPath.getPointAtLength(d);
      const p1 = aranArrowPath.getPointAtLength(Math.max(0, d - 1.5));
      const p2 = aranArrowPath.getPointAtLength(Math.min(arrowLen, d + 1.5));
      const deg = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      aranArrowHead.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
    }

    if (!reduceMotion) {
      aranBarRect.setAttribute('transform', `translate(0, ${TARGET_H})`);
      if (aranBarNum) {
        aranBarNum.textContent = '0';
        aranBarNum.setAttribute('y', String(BASE_Y - 8));
        aranBarNum.setAttribute('opacity', '0');
      }
      if (aranArrowPath) {
        aranArrowPath.style.strokeDasharray = `${arrowLen}`;
        aranArrowPath.style.strokeDashoffset = `${arrowLen}`;
      }
      if (aranArrowHead) {
        positionAranArrowHead(0);
        aranArrowHead.style.opacity = '0';
      }
      if (aranMultLabel) aranMultLabel.style.opacity = '0';
    } else {
      aranBarRect.removeAttribute('transform');
      positionAranArrowHead(arrowLen);
    }

    const runAranChart = () => {
      if (aranChartZone.dataset.animated) return;
      aranChartZone.dataset.animated = '1';
      aranChartZone.classList.add('is-animated');
      if (reduceMotion) {
        aranBarRect.removeAttribute('transform');
        if (aranBarNum) {
          aranBarNum.textContent = '9';
          aranBarNum.setAttribute('y', '24');
          aranBarNum.setAttribute('opacity', '1');
        }
        if (aranArrowPath) aranArrowPath.style.strokeDashoffset = '0';
        if (aranArrowHead) {
          positionAranArrowHead(arrowLen);
          aranArrowHead.style.opacity = '1';
        }
        if (aranMultLabel) aranMultLabel.style.opacity = '1';
        return;
      }

      const barDuration = 1050;
      const arrowDelay = 280;
      const arrowDuration = 760;
      let start = null;

      function tickAran(now) {
        if (start === null) start = now;
        const elapsed = Math.max(0, now - start);
        const tb = Math.min(1, elapsed / barDuration);
        const eb = easeOutQuart(tb);
        const h = TARGET_H * eb;
        const y = BASE_Y - h;

        aranBarRect.setAttribute('transform', `translate(0, ${(TARGET_H - h).toFixed(2)})`);

        if (aranBarNum) {
          const val = Math.min(9, Math.round(9 * eb));
          aranBarNum.textContent = tb >= 0.96 ? '9' : String(val);
          aranBarNum.setAttribute('y', (y - 8).toFixed(2));
          aranBarNum.setAttribute('opacity', Math.min(1, tb * 4).toFixed(2));
        }

        if (aranArrowPath && elapsed >= arrowDelay) {
          const ta = Math.min(1, (elapsed - arrowDelay) / arrowDuration);
          const ea = easeOutQuart(ta);
          const dist = arrowLen * ea;
          aranArrowPath.style.strokeDashoffset = Math.max(0, arrowLen - dist).toFixed(2);
          if (aranArrowHead) {
            positionAranArrowHead(dist);
            aranArrowHead.style.opacity = Math.min(1, ta * 6).toFixed(2);
          }
          if (ta >= 0.48 && aranMultLabel) aranMultLabel.style.opacity = '1';
        }

        if (elapsed < Math.max(barDuration, arrowDelay + arrowDuration)) {
          requestAnimationFrame(tickAran);
        } else {
          aranBarRect.removeAttribute('transform');
          if (aranBarNum) {
            aranBarNum.textContent = '9';
            aranBarNum.setAttribute('y', '24');
            aranBarNum.setAttribute('opacity', '1');
          }
          if (aranArrowPath) aranArrowPath.style.strokeDashoffset = '0';
          if (aranArrowHead) {
            positionAranArrowHead(arrowLen);
            aranArrowHead.style.opacity = '1';
          }
          if (aranMultLabel) aranMultLabel.style.opacity = '1';
        }
      }
      setTimeout(() => requestAnimationFrame(tickAran), 180);
    };

    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      runAranChart();
    } else {
      const aranObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            runAranChart();
            aranObs.unobserve(e.target);
          });
        },
        { threshold: 0.25 }
      );
      aranObs.observe(aranChartZone);
    }
  }

  /* ------------------------------------------------------------------------
     6. MECHANIC 3: Interactive Closed-Loop ROI Live Simulator (4 Real Scenes)
     ------------------------------------------------------------------------ */
  const loopStageInfo = {
    1: {
      desc: '<strong>שלב 01:</strong> כל קליק נצמד למזהה המודעה והקהל עוד לפני שהלקוח כתב הודעה אחת.',
      metric: '+85% המרה • 100% שיוך',
    },
    2: {
      desc: '<strong>שלב 02:</strong> ה-AI עונה ב-WhatsApp תוך 4 שניות גם בערב ובשבת ומשריין פגישה + Waze.',
      metric: 'מענה < 4 שנ׳ • 24/7',
    },
    3: {
      desc: '<strong>שלב 03:</strong> העסקה שנסגרה (₪18,500) משויכת ב-CRM למודעה המדויקת שהביאה את הלקוח.',
      metric: 'שקיפות CAC מלאה',
    },
    4: {
      desc: '<strong>שלב 04:</strong> המערכת משדרת את העסקה חזרה ל-Meta ו-Google — האלגוריתם מביא עוד קונים זהים.',
      metric: 'פי 3.4 פחות CAC',
    },
  };

  const loopStageEl = document.getElementById('loopStage');
  const loopSteps = Array.from(document.querySelectorAll('.loop-step[data-stage]'));
  const loopMobBtns = Array.from(document.querySelectorAll('.loop-mob-btn[data-stage]'));
  const loopScenes = Array.from(document.querySelectorAll('.loop-scene[data-scene]'));
  const loopRingNodes = Array.from(document.querySelectorAll('.loop-cycle-node[data-ring]'));
  const loopCycleBack = document.getElementById('loopCycleBack');
  const loopReturnBanner = document.getElementById('loopReturnBanner');
  const loopInspDesc = document.getElementById('loopInspDesc');
  const loopInspMetric = document.getElementById('loopInspMetric');
  const loopDealAmountEl = document.getElementById('loopDealAmount');
  const loopPrevBtn = document.getElementById('loopPrevBtn');
  const loopNextBtn = document.getElementById('loopNextBtn');

  let activeLoopStage = 1;
  let loopTimer = null;
  let loopStartDelayTimer = null;
  let loopHasStarted = false;
  let loopDealRaf = null;
  let loopUserHovering = false;

  function animateLoopDealAmount() {
    if (!loopDealAmountEl) return;
    if (loopDealRaf) cancelAnimationFrame(loopDealRaf);
    if (reduceMotion) {
      loopDealAmountEl.textContent = '₪18,500';
      return;
    }
    const target = 18500;
    const duration = 840;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const val = Math.round(target * aeEaseOut(t));
      loopDealAmountEl.textContent = '₪' + val.toLocaleString('he-IL');
      if (t < 1) loopDealRaf = requestAnimationFrame(step);
      else {
        loopDealAmountEl.textContent = '₪18,500';
        loopDealRaf = null;
      }
    }
    loopDealRaf = requestAnimationFrame(step);
  }

  function scheduleLoopAdvance() {
    if (loopTimer) clearTimeout(loopTimer);
    if (reduceMotion || !loopSteps.length || !loopHasStarted) return;
    loopTimer = setTimeout(() => {
      if (loopUserHovering || (loopStageEl && loopStageEl.classList.contains('is-paused'))) {
        scheduleLoopAdvance();
        return;
      }
      selectLoopStage((activeLoopStage % 4) + 1);
    }, 4800);
  }

  function selectLoopStage(stageNum, skipAutoStart) {
    activeLoopStage = stageNum;
    if (!skipAutoStart) {
      if (loopStartDelayTimer) {
        clearTimeout(loopStartDelayTimer);
        loopStartDelayTimer = null;
      }
      loopHasStarted = true;
      if (loopStageEl) loopStageEl.classList.remove('is-waiting');
    }

    loopSteps.forEach((btn) => {
      const isMe = Number(btn.dataset.stage) === stageNum;
      btn.classList.remove('is-active');
      if (isMe) {
        void btn.offsetWidth; // cleanly restart auto-progress bar
        btn.classList.add('is-active');
      }
    });

    loopMobBtns.forEach((btn) => {
      const isMe = Number(btn.dataset.stage) === stageNum;
      btn.classList.toggle('is-active', isMe);
      btn.setAttribute('aria-selected', isMe ? 'true' : 'false');
    });

    loopScenes.forEach((sc) => {
      const isMe = Number(sc.dataset.scene) === stageNum;
      sc.classList.remove('is-active');
      if (isMe) {
        void sc.offsetWidth;
        sc.classList.add('is-active');
      }
    });

    loopRingNodes.forEach((n) => {
      const idx = Number(n.dataset.ring);
      n.classList.toggle('is-active', idx === stageNum);
      n.classList.toggle('is-done', idx < stageNum);
    });

    const isLoopClosing = stageNum === 4;
    if (loopReturnBanner) loopReturnBanner.classList.toggle('is-lit', isLoopClosing);

    const info = loopStageInfo[stageNum];
    if (info) {
      if (loopInspDesc) loopInspDesc.innerHTML = info.desc;
      if (loopInspMetric) loopInspMetric.textContent = info.metric;
    }

    if (stageNum === 3) {
      animateLoopDealAmount();
    }

    if (!skipAutoStart) {
      scheduleLoopAdvance();
    }
  }

  // Auto-advances every 4.8s, pauses on hover, manual jump ONLY on click (never on hover!)
  loopSteps.forEach((btn) => {
    const st = Number(btn.dataset.stage);
    btn.addEventListener('click', () => selectLoopStage(st));
  });

  loopMobBtns.forEach((btn) => {
    const st = Number(btn.dataset.stage);
    btn.addEventListener('click', () => selectLoopStage(st));
  });

  if (loopPrevBtn) {
    loopPrevBtn.addEventListener('click', () => {
      selectLoopStage(activeLoopStage === 1 ? 4 : activeLoopStage - 1);
    });
  }
  if (loopNextBtn) {
    loopNextBtn.addEventListener('click', () => {
      selectLoopStage((activeLoopStage % 4) + 1);
    });
  }

  const loopScreenEl = loopStageEl ? loopStageEl.querySelector('.loop-screen') : null;
  if (loopStageEl && loopScreenEl) {
    loopScreenEl.addEventListener('pointerenter', () => {
      loopUserHovering = true;
      loopStageEl.classList.add('is-user-paused');
    }, { passive: true });
    loopScreenEl.addEventListener('pointerleave', () => {
      loopUserHovering = false;
      loopStageEl.classList.remove('is-user-paused');
      scheduleLoopAdvance();
    }, { passive: true });
  }

  if (loopSteps.length) {
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      selectLoopStage(1, false);
    } else {
      // Always start cleanly on Step 01, wait ~1s after entering viewport, then begin looping from Step 01
      if (loopStageEl) loopStageEl.classList.add('is-waiting');
      selectLoopStage(1, true);
      const loopStartObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting || loopHasStarted) return;
            loopStartObs.unobserve(entry.target);
            loopStartDelayTimer = setTimeout(() => {
              if (!loopHasStarted) {
                selectLoopStage(1, false);
              }
            }, 1000);
          });
        },
        { threshold: 0.25 }
      );
      if (loopStageEl) loopStartObs.observe(loopStageEl);
    }
  }

  /* ------------------------------------------------------------------------
     7. MECHANIC 4: 4 Clickable Bento Micro-Widgets
     ------------------------------------------------------------------------ */
  // 4A. A/B Split Metric Switcher
  const abModes = {
    conv: { a: '4.2%', b: '7.8%', sa: 0.42, sb: 0.78, delta: '+85% יותר פניות' },
    leads: { a: '42', b: '78', sa: 0.48, sb: 0.90, delta: '+36 פניות / 1,000 גולשים' },
  };
  document.querySelectorAll('[data-ab-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = abModes[btn.dataset.abMode];
      if (!mode) return;
      document.querySelectorAll('[data-ab-mode]').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      const vA = document.getElementById('abValA');
      const vB = document.getElementById('abValB');
      const bA = document.getElementById('abBarA');
      const bB = document.getElementById('abBarB');
      const dt = document.getElementById('abDeltaText');
      if (vA) vA.textContent = mode.a;
      if (vB) vB.textContent = mode.b;
      if (bA) bA.style.transform = `scaleX(${mode.sa})`;
      if (bB) bB.style.transform = `scaleX(${mode.sb})`;
      if (dt) dt.textContent = mode.delta;
    });
  });

  // 4B. WhatsApp AI Typing Indicator Reveal on Scroll (Zero-Shift Grid Crossfade)
  const bentoSlaCard = document.getElementById('bentoSlaCard');
  const slaTyping = document.getElementById('slaTyping');
  const slaReplyMsg = document.getElementById('slaReplyMsg');
  if (bentoSlaCard && slaTyping && slaReplyMsg) {
    const showReplyNow = () => {
      if (reduceMotion) {
        slaTyping.classList.add('is-out');
        slaReplyMsg.classList.remove('is-hidden');
        return;
      }
      slaTyping.classList.add('is-out');
      setTimeout(() => {
        slaReplyMsg.classList.remove('is-hidden');
      }, 140);
    };
    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      showReplyNow();
    } else {
      const slaObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            slaObs.unobserve(e.target);
            setTimeout(showReplyNow, 850);
          });
        },
        { threshold: 0.3 }
      );
      slaObs.observe(bentoSlaCard);
    }
  }

  // 4C. Interactive Calendar Slot Picker + Dynamic Waze ETA
  const calBtns = document.querySelectorAll('.cal-slot-btn');
  const calSelectedText = document.getElementById('calSelectedText');
  const calWazeEta = document.getElementById('calWazeEta');
  calBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const chosen = btn.dataset.time;
      const eta = btn.dataset.eta || chosen;
      calBtns.forEach((b) => {
        const isMe = b === btn;
        b.classList.toggle('active', isMe);
        b.setAttribute('aria-pressed', isMe ? 'true' : 'false');
        b.textContent = b.dataset.time;
      });
      if (calSelectedText) calSelectedText.textContent = `״מחכים לך מחר ב-${chosen}!״`;
      if (calWazeEta) calWazeEta.textContent = `Waze נשלח ב-${eta}`;
    });
  });

  // 4D. VIP Voucher Live Countdown
  const voucherTimerEl = document.getElementById('voucherCountdown');
  if (voucherTimerEl && !reduceMotion) {
    let remainingSec = 47 * 3600 + 58 * 60 + 12;
    setInterval(() => {
      remainingSec = remainingSec > 0 ? remainingSec - 1 : 48 * 3600;
      const h = String(Math.floor(remainingSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((remainingSec % 3600) / 60)).padStart(2, '0');
      const s = String(remainingSec % 60).padStart(2, '0');
      voucherTimerEl.textContent = `${h}:${m}:${s}`;
    }, 1000);
  }

  /* ------------------------------------------------------------------------
     8. 60-Second Interactive AI Diagnostic Workbench
     ------------------------------------------------------------------------ */
  const aiSteps = [
    {
      key: 'vertical',
      bot: T('שלום! באיזה תחום העסק שלכם?', 'Здравствуйте! Чем занимается ваш бизнес?'),
      options: [
        { label: T('אולם תצוגה / מטבחים / עיצוב', 'Шоурум / кухни / дизайн'), avgDeal: 28000 },
        { label: T('מרפאת שיניים / אסתטיקה', 'Стоматология / эстетика'), avgDeal: 7500 },
        { label: T('תיירות ונסיעות', 'Туризм и поездки'), avgDeal: 9500 },
        { label: T('B2B / שירותים מקצועיים', 'B2B / услуги для бизнеса'), avgDeal: 12000 },
        { label: T('מותג עם מוקד שירות', 'Бренд с колл-центром'), avgDeal: 2800 },
        { label: T('נדל״ן / משכנתאות / פיננסים', 'Недвижимость / ипотека / финансы'), avgDeal: 18000 },
      ],
    },
    {
      key: 'leads',
      bot: T('כמה פניות מהפרסום מגיעות אליכם בחודש?', 'Сколько обращений в месяц приносит реклама?'),
      options: [
        { label: T('עד 100 פניות בחודש', 'До 100 в месяц'), vol: 80 },
        { label: T('100–300 פניות בחודש', '100–300 в месяц'), vol: 200 },
        { label: T('300–800 פניות בחודש', '300–800 в месяц'), vol: 500 },
        { label: T('800+ פניות בחודש', 'Больше 800 в месяц'), vol: 1100 },
      ],
    },
    {
      key: 'leak',
      bot: T('מה הכי מפריע לכם היום?', 'Что мешает больше всего?'),
      options: [
        { label: T('הרבה פניות, מעט מכירות', 'Обращений много, продаж мало'), code: 'cpl_trap' },
        { label: T('לוקח זמן לחזור ללקוחות', 'Долго отвечаем клиентам'), code: 'slow_reply' },
        { label: T('לקוחות קובעים ולא מגיעים', 'Записываются и не приходят'), code: 'no_show' },
        { label: T('לא יודעים איזו מודעה מביאה כסף', 'Не знаем, какая реклама приносит деньги'), code: 'no_capi' },
      ],
    },
    {
      key: 'speed',
      bot: T('שאלה אחרונה: לקוח פונה בתשע בערב. מתי הוא מקבל תשובה?', 'Последний вопрос: клиент пишет в девять вечера. Когда он получит ответ?'),
      options: [
        { label: T('תוך דקות ספורות', 'Через несколько минут'), mult: 0.025 },
        { label: T('תוך שעה–שעתיים', 'Через час-два'), mult: 0.035 },
        { label: T('למחרת בבוקר', 'На следующее утро'), mult: 0.048 },
        { label: T('רק בתחילת השבוע', 'Только в начале недели'), mult: 0.06 },
      ],
    },
  ];

  const aiFeed = document.getElementById('aiChatFeed');
  const aiOpts = document.getElementById('aiOptionsGrid');
  const aiOptsLabel = document.getElementById('aiOptionsLabel');
  const aiStepLabel = document.getElementById('aiStepLabel');
  const aiProg = document.getElementById('aiProgressBar');
  const aiReportCard = document.getElementById('aiReportCard');
  const aiReportContent = document.getElementById('aiReportContent');
  const aiResetBtn = document.getElementById('aiResetBtn');
  const initialReportHtml = aiReportContent ? aiReportContent.innerHTML : '';

  let aiIdx = 0;
  let aiAnswers = {};
  let aiBusy = false;
  let aiTimers = [];

  function clearAiTimers() {
    aiTimers.forEach((id) => clearTimeout(id));
    aiTimers = [];
  }

  function scheduleAi(fn, delay) {
    const id = setTimeout(fn, delay);
    aiTimers.push(id);
    return id;
  }

  function syncLiveParamsPreview() {
    const map = {
      vertical: document.getElementById('aiParamVertical'),
      leads: document.getElementById('aiParamLeads'),
      leak: document.getElementById('aiParamLeak'),
      speed: document.getElementById('aiParamSpeed'),
    };
    Object.keys(map).forEach((k) => {
      const el = map[k];
      if (!el) return;
      if (aiAnswers[k]) {
        el.textContent = aiAnswers[k].label;
        el.classList.add('filled');
      } else {
        el.textContent = T('ממתין לבחירה…', 'Ждём ответа…');
        el.classList.remove('filled');
      }
    });
  }

  function scrollAiFeed() {
    if (!aiFeed) return;
    if (aiFeed.scrollTo) {
      aiFeed.scrollTo({ top: aiFeed.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      aiFeed.scrollTop = aiFeed.scrollHeight;
    }
  }

  function addBubble(text, who) {
    if (!aiFeed) return;
    const div = document.createElement('div');
    div.className = `ai-bubble ${who}`;
    div.textContent = text;
    aiFeed.appendChild(div);
    scrollAiFeed();
  }

  function showAiTypingBubble() {
    if (!aiFeed) return null;
    const existing = aiFeed.querySelector('.ai-typing-bubble');
    if (existing) existing.remove();
    const div = document.createElement('div');
    div.className = 'ai-bubble bot ai-typing-bubble';
    div.setAttribute('aria-label', T('הסוכן מקליד', 'Печатает ответ'));
    div.innerHTML = '<span></span><span></span><span></span>';
    aiFeed.appendChild(div);
    scrollAiFeed();
    return div;
  }

  function removeAiTypingBubble() {
    if (!aiFeed) return;
    const existing = aiFeed.querySelector('.ai-typing-bubble');
    if (existing) existing.remove();
  }

  function renderAiOptions(step) {
    if (!aiOpts) return;
    aiOpts.innerHTML = '';
    if (aiOptsLabel) {
      aiOptsLabel.textContent =
        aiIdx === 0 ? T('לחצו על התשובה המתאימה לכם כדי להתחיל ←', 'Выберите подходящий ответ, чтобы начать') : T('לחצו על אפשרות אחת להמשך ←', 'Выберите один вариант');
    }
    step.options.forEach((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-opt-btn';
      b.innerHTML = `<span>${opt.label}</span><span class="arrow-rtl" aria-hidden="true"><svg class="ic ic-sm"><use href="#i-arrow-left"></use></svg></span>`;
      b.addEventListener('click', () => handleAiChoice(step, opt));
      aiOpts.appendChild(b);
    });
    requestAnimationFrame(() => {
      // An answer clicked before this frame keeps the options locked until the next question
      if (!aiBusy) aiOpts.classList.remove('is-transitioning');
    });
  }

  function handleAiChoice(step, opt) {
    if (aiBusy) return;
    aiBusy = true;
    aiAnswers[step.key] = opt;

    // 1. Fade out options and append USER message immediately
    if (aiOpts) aiOpts.classList.add('is-transitioning');
    if (aiOptsLabel) aiOptsLabel.textContent = T('מעבד את התשובה…', 'Секунду…');
    addBubble(opt.label, 'user');
    syncLiveParamsPreview();

    aiIdx++;
    if (aiResetBtn) aiResetBtn.style.display = '';
    const isFinal = aiIdx >= aiSteps.length;

    if (reduceMotion) {
      aiBusy = false;
      if (!isFinal) renderAiStep(true);
      else finishAiAudit();
      return;
    }

    // 2. After user bubble finishes landing (380ms), show AI typing dots
    scheduleAi(() => {
      showAiTypingBubble();
    }, 380);

    // 3. After natural AI thinking delay (1020ms total), replace dots with AI reply
    scheduleAi(() => {
      removeAiTypingBubble();
      if (!isFinal) {
        const nextStep = aiSteps[aiIdx];
        const stepStr = String(aiIdx + 1).padStart(2, '0');
        const totalStr = String(aiSteps.length).padStart(2, '0');
        if (aiStepLabel) aiStepLabel.textContent = `${stepStr} / ${totalStr} • ${T('בחרו תשובה למטה', 'выберите ответ ниже')}`;
        if (aiProg) {
          aiProg.style.width = `${((aiIdx + 1) / aiSteps.length) * 100}%`;
          aiProg.classList.remove('complete');
        }
        addBubble(nextStep.bot, 'bot');
        // 4. Reveal next options slightly after AI message appears
        scheduleAi(() => {
          renderAiOptions(nextStep);
          aiBusy = false;
        }, 220);
      } else {
        finishAiAudit();
        aiBusy = false;
      }
    }, 1020);
  }

  function renderAiStep(immediate) {
    if (aiResetBtn) aiResetBtn.style.display = aiIdx === 0 ? 'none' : '';
    if (!aiOpts || !aiStepLabel || !aiProg) return;
    const step = aiSteps[aiIdx];
    const stepStr = String(aiIdx + 1).padStart(2, '0');
    const totalStr = String(aiSteps.length).padStart(2, '0');
    aiStepLabel.textContent = `${stepStr} / ${totalStr} • ${T('בחרו תשובה למטה', 'выберите ответ ниже')}`;
    aiProg.style.width = `${((aiIdx + 1) / aiSteps.length) * 100}%`;
    aiProg.classList.remove('complete');
    addBubble(step.bot, 'bot');
    if (immediate) {
      aiOpts.classList.remove('is-transitioning');
    }
    renderAiOptions(step);
  }

  function finishAiAudit() {
    const v = aiAnswers.vertical;
    const l = aiAnswers.leads;
    const lk = aiAnswers.leak;
    const sp = aiAnswers.speed;
    const diagMap = {
      cpl_trap: {
        title: T('מגיעות הרבה פניות, אבל מעט מהן קונות', 'Обращений много, но покупают немногие'),
        track: T('המערכת יחד עם ניהול הפרסום', 'система вместе с ведением рекламы'),
        recs: [
          T('לבדוק כמה עלתה כל עסקה בכל מודעה ולא רק כמה עלה הליד.', 'Посчитать, сколько стоила каждая сделка по каждому объявлению, а не только цену лида.'),
          T('להעביר תקציב מהמודעות שמביאות רק פניות למודעות שמביאות לקוחות.', 'Перевести бюджет с объявлений, которые дают только обращения, на те, что приводят покупателей.'),
          T('לשאול ב-WhatsApp שתיים-שלוש שאלות לפני שהפנייה מגיעה למוכר.', 'Задавать в WhatsApp два-три вопроса до того, как обращение попадёт к менеджеру.'),
        ],
      },
      slow_reply: {
        title: T('הלקוחות מחכים יותר מדי לתשובה', 'Клиенты слишком долго ждут ответа'),
        track: T('המערכת מעל הפרסום הקיים', 'система поверх вашей нынешней рекламы'),
        recs: [
          T('לענות אוטומטית ב-WhatsApp גם בערב ובשבת.', 'Отвечать в WhatsApp автоматически, в том числе вечером и в шаббат.'),
          T('לתת ללקוח לקבוע פגישה לבד, בלי לחכות לטלפון.', 'Дать клиенту самому выбрать время встречи, не дожидаясь звонка.'),
          T('לחזור עם הודעה אישית ללקוחות שפנו ולא קיבלו מענה בזמן.', 'Написать лично тем, кто обращался и не получил ответ вовремя.'),
        ],
      },
      no_show: {
        title: T('פגישות נקבעות, אבל הלקוחות לא מגיעים', 'Встречи назначают, но клиенты не приходят'),
        track: T('המערכת מעל הפרסום הקיים', 'система поверх вашей нынешней рекламы'),
        recs: [
          T('לשלוח אישור מיד אחרי שהפגישה נקבעה.', 'Отправлять подтверждение сразу после записи.'),
          T('לשלוח תזכורת לפני הפגישה עם קישור ל-Waze.', 'Напоминать о встрече и присылать ссылку на Waze.'),
          T('לאפשר ללקוח להזיז את הפגישה בהודעה אחת במקום להיעלם.', 'Дать клиенту перенести встречу одним сообщением, чтобы он не пропадал.'),
        ],
      },
      no_capi: {
        title: T('לא ברור איזו מודעה מביאה כסף', 'Непонятно, какая реклама приносит деньги'),
        track: T('המערכת יחד עם ניהול הפרסום', 'система вместе с ведением рекламы'),
        recs: [
          T('לשמור ליד כל פנייה את המודעה שממנה היא הגיעה.', 'Сохранять рядом с каждым обращением объявление, с которого оно пришло.'),
          T('לראות במסך אחד כמה עלתה כל פגישה וכל עסקה.', 'Видеть на одном экране, сколько стоила каждая встреча и каждая сделка.'),
          T('לשלוח ל-Meta ול-Google מידע על מי שקנה, כדי שיחפשו אנשים דומים.', 'Передавать в Meta и Google данные о купивших, чтобы они искали похожих людей.'),
        ],
      },
    };

    const res = diagMap[lk.code] || diagMap.cpl_trap;
    if (aiStepLabel) aiStepLabel.textContent = T('סיימנו, הסיכום מוכן', 'Готово, итог ниже');
    if (aiProg) {
      aiProg.style.width = '100%';
      aiProg.classList.add('complete');
    }
    addBubble(
      T('סיימנו. הסיכום שלכם מוכן.', 'Готово. Ваш итог собран.'),
      'bot'
    );
    if (aiOptsLabel) aiOptsLabel.textContent = T('סיימנו', 'Готово');
    if (aiOpts) {
      aiOpts.innerHTML = `<button type="button" class="ai-opt-btn" id="aiRestartInline" style="grid-column:1 / -1;"><span>${T('בדיקה נוספת עם נתונים אחרים', 'Пройти ещё раз с другими ответами')}</span><svg class="ic ic-sm" aria-hidden="true"><use href="#i-refresh"></use></svg></button>`;
      requestAnimationFrame(() => aiOpts.classList.remove('is-transitioning'));
      const rBtn = document.getElementById('aiRestartInline');
      if (rBtn) rBtn.addEventListener('click', resetAiAudit);
    }

    const quizSummary = `${v.label} | ${l.label} | ${lk.label} | ${sp.label}`;
    const waSummary = T(
      `היי לב, עשיתי את הבדיקה באתר:\n• תחום: ${v.label}\n• פניות בחודש: ${l.label}\n• מה מפריע: ${lk.label}\n• זמן מענה בערב: ${sp.label}\nאשמח להדגמה.`,
      `Здравствуйте, Лев! Прошёл проверку на сайте:\n• Сфера: ${v.label}\n• Обращений: ${l.label}\n• Что мешает: ${lk.label}\n• Ответ вечером: ${sp.label}\nХочу посмотреть демо.`
    );
    const waReportLink = `https://wa.me/972552546445?text=${encodeURIComponent(waSummary)}`;

    if (aiReportCard) aiReportCard.classList.add('ready');
    if (aiReportContent) {
      const renderFinalReport = () => {
        aiReportContent.innerHTML = `
          <div class="diag-report-head dr-in">
            <span class="live-pill"><span class="status-dot status-dot--live"></span>${T('הסיכום שלכם', 'Ваш итог')}</span>
            <span style="font-size:0.9375rem; font-weight:600; color:var(--text-3);">${v.label}</span>
          </div>
          <h3 class="diag-report-title dr-in dr-in--2" style="margin-block-start:16px;">${res.title}</h3>
          <div class="diag-report-metrics dr-in dr-in--2">
            <div class="diag-metric-cell"><div class="diag-metric-lbl">${T('פניות', 'Обращения')}</div><div class="diag-answer">${l.label}</div></div>
            <div class="diag-metric-cell"><div class="diag-metric-lbl">${T('תשובה ללקוח בערב', 'Ответ клиенту вечером')}</div><div class="diag-answer">${sp.label}</div></div>
          </div>
          <div class="diag-track-note dr-in dr-in--3">${T('מה מתאים לכם', 'Что вам подойдёт')}: <span>${res.track}</span></div>
          <ul class="icon-list dr-in dr-in--3">
            ${res.recs
              .map(
                (r) => `
              <li>
                <span class="li-ic li-ic--profit" aria-hidden="true"><svg class="ic ic-sm"><use href="#i-check"></use></svg></span>
                <span>${r}</span>
              </li>`
              )
              .join('')}
          </ul>
          <div class="diag-cta-row dr-in dr-in--4">
            <button type="button" class="btn btn-primary" id="aiLeadBtn"><span>${QUIZ_COPY[quizVariant]}</span></button>
            <a href="${waReportLink}" target="_blank" rel="noopener" class="btn btn-profit">
              <span>${T('שלחו את הסיכום ללב ב-WhatsApp', 'Отправить итог Льву в WhatsApp')}</span>
            </a>
          </div>
        `;
        aiReportContent.classList.remove('is-fading');
        if (window.innerWidth <= 1024) aiReportCard?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        window.__pmV9Ab.track([{ experiment: 'quiz_cta', variant: quizVariant, metric: 'impression' }]);
        document.getElementById('aiLeadBtn').addEventListener('click', () => {
          openLead({
            exp: 'quiz_cta', variant: quizVariant, source: 'quiz', formType: 'top_popup_modal',
            submit: SUBMIT.call, title: QUIZ_COPY[quizVariant], label: `Диагностика: ${QUIZ_COPY[quizVariant]}`,
            summary: `Quiz: ${quizSummary}`, vertical: v.label,
          });
        });
      };

      if (reduceMotion) {
        renderFinalReport();
      } else {
        aiReportContent.classList.add('is-fading');
        scheduleAi(renderFinalReport, 220);
      }
    }
  }

  function resetAiAudit() {
    clearAiTimers();
    aiBusy = false;
    aiIdx = 0;
    aiAnswers = {};
    if (aiFeed) aiFeed.innerHTML = '';
    if (aiReportCard) aiReportCard.classList.remove('ready');
    if (aiReportContent) aiReportContent.innerHTML = initialReportHtml;
    syncLiveParamsPreview();
    renderAiStep(true);
  }

  if (aiResetBtn) aiResetBtn.addEventListener('click', resetAiAudit);
  if (aiFeed) {
    aiFeed.innerHTML = '';
    syncLiveParamsPreview();
    renderAiStep(true);
  }

  const crmRow = document.getElementById('crmLiveRow');
  if (crmRow && !reduceMotion) {
    const badge = crmRow.querySelector('.crm-badge');
    const note = crmRow.querySelector('.crm-note');
    const states = [
      ['new', T('חדש', 'Новый'), T('שאל על מחיר, קיבל קטלוג', 'Спросил цену, получил каталог')],
      ['meet', T('פגישה', 'Встреча'), T('מחר ב-12:30, נשלחה תזכורת', 'Завтра в 12:30, напомнили')],
      ['deal', T('עסקה', 'Сделка'), T('נסגר ב-₪12,000', 'Закрыта на ₪12,000')],
    ];
    let at = 0;
    setInterval(() => {
      if (document.hidden) return;
      at = (at + 1) % states.length;
      crmRow.classList.add('is-changing');
      setTimeout(() => {
        badge.className = 'crm-badge crm-badge--' + states[at][0];
        badge.textContent = states[at][1];
        note.textContent = states[at][2];
        crmRow.classList.remove('is-changing');
      }, 260);
    }, 3600);
  }

  /* ------------------------------------------------------------------------
     9. MECHANIC 5: ROI Calculator 2.0 (Critically-Damped Spring Counters)
     ------------------------------------------------------------------------ */
  // Every result comes from the visitor's four numbers. The only assumption is
  // written on screen: one more deal out of every 100 enquiries.
  const calcWaBtn = document.getElementById('calcWaBtn');
  const calcWaText = document.getElementById('calcWaText');
  const revRecoveredEl = document.getElementById('revRecovered');
  const calcIn = {};
  ['budget', 'leads', 'deals', 'deal'].forEach((k) => { calcIn[k] = document.getElementById(k + 'Range'); });
  let latestRoiState = { revStr: '', summary: '' };

  function calc() {
    if (!calcIn.budget) return;
    const v = {};
    const nf = (n, d) => n.toLocaleString('he-IL', { maximumFractionDigits: d || 0 });
    const ils = (n) => '₪' + nf(Math.round(n));
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    // There cannot be more deals than enquiries
    if (Number(calcIn.deals.value) > Number(calcIn.leads.value)) calcIn.deals.value = calcIn.leads.value;
    Object.keys(calcIn).forEach((k) => {
      const el = calcIn[k];
      v[k] = Number(el.value);
      el.style.setProperty('--pct', ((v[k] - el.min) / (el.max - el.min)) * 100 + '%');
      set(k + 'Val', k === 'budget' || k === 'deal' ? ils(v[k]) : nf(v[k]));
    });
    const extra = Math.min(v.leads / 100, v.leads - v.deals);
    set('cLead', ils(v.budget / v.leads));
    set('cDeal', ils(v.budget / v.deals));
    set('cRate', nf((v.deals / v.leads) * 100, 1));
    set('cExtra', nf(extra, 1));
    set('cNew', ils(v.budget / (v.deals + extra)));
    set('revRecovered', ils(extra * v.deal));
    latestRoiState = {
      revStr: ils(extra * v.deal),
      summary: `Calculator: budget ${ils(v.budget)}, ${v.leads} leads, ${v.deals} deals, avg deal ${ils(v.deal)}, cost per deal ${ils(v.budget / v.deals)}`,
    };
  }

  if (calcWaBtn) {
    calcWaBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.__pmV9Ab.openModalFromRoi(latestRoiState);
    });
  }
  Object.values(calcIn).forEach((r) => { if (r) r.addEventListener('input', calc); });
  calc();

  /* ------------------------------------------------------------------------
     10. MECHANIC 6: Verticals Simulator + Live Typing Replay on Tab Switch
     ------------------------------------------------------------------------ */
  const verticals = {
    travel: {
      icon: '#i-plane',
      name: 'סוכן נסיעות AI — 24/7',
      title: 'סוכנויות תיירות: סוגרים חופשות גם ב-23:00.',
      lead: 'הלקוח מחפש חופשה מהספה בערב או בשבת. במקום שייעלם עד יום ראשון, ה-AI אוסף יעד, תאריכים ותקציב, מציג חבילות ומשריין שיחה לסוכן.',
      points: [
        'עובד כשכבה חכמה בכניסה — בלי להחליף את מערכת ההזמנות הקיימת.',
        'חוסך לסוכנים שעות של "רק לשאול מחיר" ומעביר אליהם לקוחות חמים ומוכנים.',
        'מדווח ל-Meta ול-Google מי באמת סגר חופשה ומביא עוד לקוחות פרימיום.',
      ],
      msgs: [
        { t: 'in', text: 'היי, מחפשים חופשה משפחתית ביוון באוגוסט, זוג + 2', time: '22:40' },
        { t: 'out', text: 'היי! יש לנו חבילות מעולות לכרתים ורודוס. מה התקציב המשוער?', time: '22:40 ✓' },
        { t: 'in', text: 'סביב 20 אלף ש״ח, חשוב פארק מים לילדים', time: '22:41' },
        { t: 'out', text: 'שלחתי לך 3 מלונות בול בתקציב! לשריין מחר ב-10:30 שיחה של 5 דקות לסגירה?', time: '22:41 ✓' },
      ],
    },
    brands: {
      icon: '#i-headphones',
      name: 'יועץ מוצרים ושירות AI',
      title: 'מותגים ויצרנים: התאמת מוצרים מיידית בלי להעמיס על המוקד.',
      lead: 'אלפי צרכנים פונים בכל חודש עם שאלות על בחירת מוצר או הוראות שימוש. ה-AI מתאים את המוצר הנכון ב-WhatsApp וחוסך שעות עבודה יקרות.',
      points: [
        'התאמה אישית של מוצר לצורך הלקוח ומענה מיידי על הוראות שימוש.',
        'מוריד מעל 70% מהעומס על מוקד שירות הלקוחות — בלי המתנה.',
        'פניות מורכבות מועברות אוטומטית לנציג אנושי עם כל הפרטים שכבר נאספו.',
      ],
      msgs: [
        { t: 'in', text: 'היי, נשפך לי יין אדום על שטיח בהיר, איזה חומר שלכם מתאים?', time: '21:12' },
        { t: 'out', text: 'לשטיחים בהירים מומלץ תרסיס החמצן שלנו ללא אקונומיקה. לרסס, להמתין 5 דקות ולספוג.', time: '21:12 ✓' },
        { t: 'in', text: 'מעולה תודה! זה בטוח גם לבד עדין?', time: '21:13' },
        { t: 'out', text: 'כן, מומלץ לבדוק בפינה נסתרת. לשלוח את רשימת הרשתות שבהן המוצר זמין?', time: '21:13 ✓' },
      ],
    },
    dental: {
      icon: '#i-heart-pulse',
      name: 'מתאמת תורים AI — מרפאה',
      title: 'רופאי שיניים ומרפאות: יומן מלא, תזכורות אוטומטיות ואפס טלפונים אבודים.',
      lead: 'קביעת תורים עצמאית 24/7, תזכורות Waze, וזימון אוטומטי לשיננית וביקורת תקופתית למטופלים מהמאגר הקיים — גם בלי תלות בפרסום.',
      points: [
        'מטופלים שפונים בערב או בסופ״ש קובעים תור לבד ביומן + תזכורות Waze.',
        'הפעלה מחדש של מטופלים שלא ביקרו 6–24 חודשים (שיננית וביקורת).',
        'הורדת עומס משמעותית מהמזכירות ומיקוד בטיפולים הרווחיים ביותר.',
      ],
      msgs: [
        { t: 'in', text: 'שלום, ניסיתי לתפוס את המרפאה לקבוע ייעוץ להשתלה', time: '19:45' },
        { t: 'out', text: 'שלום! יש לנו תור פנוי לייעוץ וצילום ברביעי ב-16:00 או בחמישי ב-10:30. מה מתאים?', time: '19:45 ✓' },
        { t: 'in', text: 'חמישי ב-10:30 מצוין', time: '19:46' },
        {
          t: 'out',
          text: 'שוריין לחמישי ב-10:30! תקבל תזכורת ולינק ישיר ל-Waze עד החניון.',
          time: '19:46 ✓',
          wazeUrl: 'https://waze.com/ul?ll=37.243055,-115.793020&navigate=yes',
        },
      ],
    },
    showroom: {
      icon: '#i-building',
      name: 'נציג אולם תצוגה AI',
      title: 'אולמות תצוגה ועסקאות גבוהות: המודל שהביא פי 3–4 מכירות.',
      lead: 'הלקוח צופה בקטלוג ב-WhatsApp, קובע פגישה באולם, מגיע עם Waze — וכל עסקה שנסגרת מאמנת את הפרסום להביא עוד קונים.',
      points: [
        'הצגת קטלוג אינטראקטיבי מיד מרגע השארת הפנייה.',
        'תיאום פגישות אוטומטי ללא בזבוז זמן של אנשי המכירות.',
        'אנליטיקה מקצה לקצה שמראה בדיוק איזו מודעה הביאה מכירות.',
      ],
      msgs: [
        { t: 'in', text: 'היי, מתעניינים בפגישת תכנון באולם התצוגה', time: '20:22' },
        { t: 'out', text: 'בשמחה! מצרף את הקטלוג החדש. באילו ימים נוח להגיע לפגישה עם מעצב?', time: '20:22 ✓' },
        { t: 'in', text: 'שישי בבוקר ב-10:00 פנוי?', time: '20:23' },
        {
          t: 'out',
          text: 'פנוי ושוריין! שלחתי אישור ליומן ולינק לניווט ישיר ב-Waze.',
          time: '20:23 ✓',
          wazeUrl: 'https://waze.com/ul?ll=-16.500413,-151.741490&navigate=yes',
        },
      ],
    },
  };

  const vTabsBar = document.getElementById('vTabsBar');
  const vIndicator = document.getElementById('vTabIndicator');
  const vBtns = Array.from(document.querySelectorAll('.v-pill'));
  let chatTimers = [];

  function positionTabIndicator(activeBtn) {
    if (!vTabsBar || !vIndicator || !activeBtn) return;
    const barRect = vTabsBar.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const firstRect = vBtns[0]?.getBoundingClientRect();
    const wrapped = vBtns.some((b) => Math.abs(b.getBoundingClientRect().top - firstRect.top) > 6);
    vTabsBar.classList.toggle('is-wrapped', wrapped);
    if (wrapped) return;
    const offsetFromRight = barRect.right - btnRect.right;
    vIndicator.style.width = `${btnRect.width}px`;
    vIndicator.style.transform = `translateX(${-offsetFromRight}px)`;
    vIndicator.style.opacity = '1';
  }

  function msgMarkup(m) {
    return `
      <div class="w-msg ${m.t}">
        ${m.text}
        ${m.wazeUrl ? `<div style="margin-block-start:8px;"><a href="${m.wazeUrl}" target="_blank" rel="noopener" class="waze-chip"><svg class="ic ic-sm" aria-hidden="true"><use href="#i-navigation"></use></svg><span>ניווט ישיר ב-Waze</span></a></div>` : ''}
        <span class="w-t">${m.time}</span>
      </div>
    `;
  }

  function renderV(key, replayLive) {
    const d = verticals[key];
    if (!d) return;
    chatTimers.forEach((t) => clearTimeout(t));
    chatTimers = [];

    const vAv = document.getElementById('vAv');
    const vName = document.getElementById('vName');
    const vertText = document.getElementById('vertText');
    const vChat = document.getElementById('vChat');

    if (vAv) vAv.innerHTML = `<svg class="ic" aria-hidden="true"><use href="${d.icon || '#i-sparkles'}"></use></svg>`;
    if (vName) vName.textContent = d.name;
    if (vertText) {
      vertText.innerHTML = `
        <h3 class="v-title">${d.title}</h3>
        <p class="v-lead">${d.lead}</p>
        <ul class="icon-list">
          ${d.points
            .map(
              (p) => `
            <li>
              <span class="li-ic li-ic--profit" aria-hidden="true"><svg class="ic ic-sm"><use href="#i-check"></use></svg></span>
              <span>${p}</span>
            </li>`
            )
            .join('')}
        </ul>
      `;
    }

    if (!vChat) return;
    if (!replayLive || reduceMotion) {
      vChat.innerHTML = d.msgs.map(msgMarkup).join('');
      return;
    }

    // Real-time sequential replay with brief AI typing indicator
    vChat.innerHTML = '';
    let delay = 60;
    d.msgs.forEach((m) => {
      if (m.t === 'out') {
        const showTypingAt = delay;
        chatTimers.push(
          setTimeout(() => {
            const dots = document.createElement('div');
            dots.className = 'typing-dots';
            dots.style.alignSelf = 'flex-end';
            dots.innerHTML = '<span></span><span></span><span></span>';
            vChat.appendChild(dots);
          }, showTypingAt)
        );
        delay += 340;
        const showMsgAt = delay;
        chatTimers.push(
          setTimeout(() => {
            const existingDots = vChat.querySelector('.typing-dots');
            if (existingDots) existingDots.remove();
            vChat.insertAdjacentHTML('beforeend', msgMarkup(m));
          }, showMsgAt)
        );
        delay += 260;
      } else {
        const showInAt = delay;
        chatTimers.push(
          setTimeout(() => {
            vChat.insertAdjacentHTML('beforeend', msgMarkup(m));
          }, showInAt)
        );
        delay += 260;
      }
    });
  }

  vBtns.forEach((b) => {
    b.addEventListener('click', () => {
      vBtns.forEach((x) => {
        const isActive = x === b;
        x.classList.toggle('active', isActive);
        x.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      positionTabIndicator(b);
      renderV(b.dataset.v, true);
    });
  });

  if (vBtns.length) {
    renderV('travel', false);
    window.addEventListener('resize', () => {
      const act = vBtns.find((x) => x.classList.contains('active')) || vBtns[0];
      positionTabIndicator(act);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => positionTabIndicator(vBtns[0]));
    } else {
      requestAnimationFrame(() => positionTabIndicator(vBtns[0]));
    }
  }

  /* ------------------------------------------------------------------------
     11. Click-to-Play YouTube Cinema Facades & FAQ Accordion
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.video-frame[data-yt]').forEach((frame) => {
    const trigger = frame.querySelector('.video-trigger');
    if (!trigger) return;
    trigger.addEventListener(
      'click',
      () => {
        const id = frame.dataset.yt;
        if (!id) return;
        frame.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0" title="עדות לקוח" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      },
      { once: true }
    );
  });

  document.querySelectorAll('.faq-item').forEach((item) => {
    const btn = item.querySelector('.faq-trigger');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const nextOpen = !item.classList.contains('is-open');
      item.classList.toggle('is-open', nextOpen);
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    });
  });

  /* ------------------------------------------------------------------------
     11B. Blog SVG Mini-Dashboards Choreography (3 Tailored Motion Pieces)
     ------------------------------------------------------------------------ */
  const blogGrid = document.getElementById('blogGrid');
  if (blogGrid) {
    const blogBarRects = Array.from(blogGrid.querySelectorAll('.blog-bar-rect'));
    const blogAranRev = document.getElementById('blogAranRev');
    const blogCapiFwdPath = document.getElementById('blogCapiFwdPath');
    const blogCapiRetPath = document.getElementById('blogCapiRetPath');
    const blogCapiDart = document.getElementById('blogCapiDart');
    const blogCapiPulse = document.getElementById('blogCapiPulse');
    const blogUeWinRow = document.getElementById('blogUeWinRow');
    const blogUeCplA = document.getElementById('blogUeCplA');
    const blogUeCacA = document.getElementById('blogUeCacA');
    const blogUeCplB = document.getElementById('blogUeCplB');
    const blogUeCacB = document.getElementById('blogUeCacB');
    const blogUeMult = document.getElementById('blogUeMult');

    const easeOutQuartBlog = (t) => 1 - Math.pow(1 - t, 4);
    let blogVisible = false;
    let blogRevealed = false;
    let capiRaf = null;
    let capiStartTs = null;

    if (!reduceMotion) {
      blogBarRects.forEach((rc) => {
        const h = Number(rc.dataset.h || 0);
        rc.setAttribute('transform', `translate(0, ${h})`);
      });
      if (blogAranRev) blogAranRev.textContent = '₪0K+ / MO';
      if (blogUeCplA) blogUeCplA.textContent = '₪0';
      if (blogUeCacA) blogUeCacA.textContent = '₪0';
      if (blogUeCplB) blogUeCplB.textContent = '₪0';
      if (blogUeCacB) blogUeCacB.textContent = '₪0';
      if (blogUeMult) blogUeMult.style.opacity = '0';
      if (blogUeWinRow) blogUeWinRow.setAttribute('opacity', '0');
    } else if (blogUeWinRow) {
      blogUeWinRow.setAttribute('opacity', '1');
    }

    function runBlogOneShots() {
      if (blogRevealed || reduceMotion) return;
      blogRevealed = true;

      // Card 1: 7 staggered baseline-clipped translateY bar rises (rounded top emerges from pixel 1) + ₪450K+ counter
      const barDur = 1150;
      const barStagger = 115;
      const revDur = 1750;
      let start1 = null;
      const totalDur1 = Math.max(revDur, barDur + (blogBarRects.length - 1) * barStagger);

      function tickCard1(now) {
        if (start1 === null) start1 = now;
        const elapsed = Math.max(0, now - start1);

        blogBarRects.forEach((rc, i) => {
          const local = elapsed - i * barStagger;
          if (local <= 0) return;
          const t = Math.min(1, local / barDur);
          const e = easeOutQuartBlog(t);
          const targetH = Number(rc.dataset.h || 0);
          const offsetY = targetH * (1 - e);
          rc.setAttribute('transform', `translate(0, ${offsetY.toFixed(2)})`);
        });

        if (blogAranRev) {
          const tr = Math.min(1, elapsed / revDur);
          const revVal = Math.round(450 * easeOutQuartBlog(tr));
          blogAranRev.textContent = `₪${revVal}K+ / MO`;
        }

        if (elapsed < totalDur1) {
          requestAnimationFrame(tickCard1);
        } else {
          blogBarRects.forEach((rc) => rc.removeAttribute('transform'));
          if (blogAranRev) blogAranRev.textContent = '₪450K+ / MO';
        }
      }

      // Card 3: Unit Economics staggered counters + winner row emerald wash + ×3.4 reveal
      let start3 = null;
      const rowADur = 1280;
      const rowBDelay = 360;
      const rowBDur = 1350;

      function tickCard3(now) {
        if (start3 === null) start3 = now;
        const elapsed = Math.max(0, now - start3);

        const ta = Math.min(1, elapsed / rowADur);
        const ea = easeOutQuartBlog(ta);
        if (blogUeCplA) blogUeCplA.textContent = '₪' + Math.round(49 * ea);
        if (blogUeCacA) blogUeCacA.textContent = '₪' + Math.round(2692 * ea).toLocaleString('he-IL');

        if (elapsed >= rowBDelay) {
          const tb = Math.min(1, (elapsed - rowBDelay) / rowBDur);
          const eb = easeOutQuartBlog(tb);
          if (blogUeCplB) blogUeCplB.textContent = '₪' + Math.round(75 * eb);
          if (blogUeCacB) blogUeCacB.textContent = '₪' + Math.round(799 * eb);
          if (tb >= 0.72) {
            if (blogUeWinRow) blogUeWinRow.setAttribute('opacity', '1');
            if (blogUeMult) blogUeMult.style.opacity = '1';
          }
        }

        if (elapsed < rowBDelay + rowBDur) {
          requestAnimationFrame(tickCard3);
        } else {
          if (blogUeCplA) blogUeCplA.textContent = '₪49';
          if (blogUeCacA) blogUeCacA.textContent = '₪2,692';
          if (blogUeCplB) blogUeCplB.textContent = '₪75';
          if (blogUeCacB) blogUeCacB.textContent = '₪799';
          if (blogUeWinRow) blogUeWinRow.setAttribute('opacity', '1');
          if (blogUeMult) blogUeMult.style.opacity = '1';
        }
      }

      setTimeout(() => {
        requestAnimationFrame(tickCard1);
        requestAnimationFrame(tickCard3);
      }, 340);
    }

    // Card 2: Single seamless 2D Telegram-style arrow (20% slower on blue line than on green line)
    const fwdLen = blogCapiFwdPath && blogCapiFwdPath.getTotalLength ? blogCapiFwdPath.getTotalLength() : 208;
    const retLen = blogCapiRetPath && blogCapiRetPath.getTotalLength ? blogCapiRetPath.getTotalLength() : 342;
    const totalLoopLen = fwdLen + retLen;
    const baseCycleMs = 5550;
    const fwdMs = (baseCycleMs * (fwdLen / totalLoopLen)) / 0.8;
    const retMs = baseCycleMs * (retLen / totalLoopLen);
    const cycleMs = fwdMs + retMs;

    function placeDartOnPath(dartEl, pathEl, totalLen, dist) {
      if (!dartEl || !pathEl || !pathEl.getPointAtLength) return;
      const d = Math.min(totalLen, Math.max(0, dist));
      const pt = pathEl.getPointAtLength(d);
      const p1 = pathEl.getPointAtLength(Math.max(0, d - 2));
      const p2 = pathEl.getPointAtLength(Math.min(totalLen, d + 2));
      const deg = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      dartEl.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
    }

    function tickCapiLoop(now) {
      if (!blogVisible || reduceMotion) {
        capiRaf = null;
        return;
      }
      if (capiStartTs === null) capiStartTs = now;
      const elapsedInCycle = (now - capiStartTs) % cycleMs;
      const dist = elapsedInCycle < fwdMs
        ? fwdLen * (elapsedInCycle / fwdMs)
        : fwdLen + retLen * ((elapsedInCycle - fwdMs) / retMs);

      if (blogCapiDart && blogCapiFwdPath && blogCapiRetPath) {
        if (dist < fwdLen) {
          blogCapiDart.setAttribute('class', 'svg-brand');
          placeDartOnPath(blogCapiDart, blogCapiFwdPath, fwdLen, dist);
        } else {
          blogCapiDart.setAttribute('class', 'svg-profit');
          placeDartOnPath(blogCapiDart, blogCapiRetPath, retLen, dist - fwdLen);
        }
        blogCapiDart.setAttribute('opacity', '1');
      }

      // CAPI center badge soft ring pulse right as the single arrow passes underneath CAPI
      if (blogCapiPulse) {
        const capiStart = fwdLen * 0.42;
        const capiEnd = fwdLen * 0.85;
        if (dist >= capiStart && dist <= capiEnd) {
          const tp = (dist - capiStart) / (capiEnd - capiStart);
          const expand = tp * 6;
          blogCapiPulse.setAttribute('x', (166 - expand).toFixed(2));
          blogCapiPulse.setAttribute('y', (82 - expand).toFixed(2));
          blogCapiPulse.setAttribute('width', (68 + expand * 2).toFixed(2));
          blogCapiPulse.setAttribute('height', (56 + expand * 2).toFixed(2));
          blogCapiPulse.setAttribute('rx', (8 + expand * 0.5).toFixed(2));
          blogCapiPulse.setAttribute('opacity', ((1 - tp) * 0.65).toFixed(2));
        } else {
          blogCapiPulse.setAttribute('opacity', '0');
        }
      }

      capiRaf = requestAnimationFrame(tickCapiLoop);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const blogObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            blogVisible = entry.isIntersecting;
            blogGrid.classList.toggle('is-paused', !blogVisible);
            if (blogVisible) {
              runBlogOneShots();
              if (!reduceMotion && !capiRaf) {
                capiRaf = requestAnimationFrame(tickCapiLoop);
              }
            }
          });
        },
        { threshold: 0.05 }
      );
      blogObs.observe(blogGrid);
    } else {
      runBlogOneShots();
    }
  }

  /* ------------------------------------------------------------------------
     12. Attribution, v9 A/B Controller & Lead Capture Forms
     ------------------------------------------------------------------------ */
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid'];
  try {
    if (!sessionStorage.getItem('pm_first_landing')) {
      sessionStorage.setItem('pm_first_landing', location.href);
      const params = new URL(location.href).searchParams;
      const firstUtm = {};
      UTM_KEYS.forEach((k) => { const v = params.get(k); if (v) firstUtm[k] = v; });
      if (Object.keys(firstUtm).length) sessionStorage.setItem('pm_first_utm', JSON.stringify(firstUtm));
      if (document.referrer) sessionStorage.setItem('pm_first_referrer', document.referrer);
    }
  } catch (_) {}

  function readCookie(name) {
    try {
      const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return match ? decodeURIComponent(match[1]) : '';
    } catch (_) { return ''; }
  }

  window.pmGetLeadAttribution = function () {
    const currentUtm = {};
    try {
      const pageUrl = new URL(window.location.href);
      UTM_KEYS.forEach((k) => { const v = pageUrl.searchParams.get(k); if (v) currentUtm[k] = v; });
    } catch (_) {}
    let firstUtm = {};
    try { const s = sessionStorage.getItem('pm_first_utm'); if (s) firstUtm = JSON.parse(s) || {}; } catch (_) {}
    let landingUrl = window.location.href;
    let referrer = document.referrer || '';
    try {
      landingUrl = sessionStorage.getItem('pm_first_landing') || window.location.href;
      referrer = sessionStorage.getItem('pm_first_referrer') || document.referrer || '';
    } catch (_) {}
    return { utm: Object.assign({}, currentUtm, firstUtm), landingUrl, referrer };
  };

  window.pmGetLeadTracking = function () {
    const tracking = {};
    const fbp = readCookie('_fbp');
    const fbc = readCookie('_fbc');
    if (fbp) tracking.fbp = fbp;
    if (fbc) tracking.fbc = fbc;
    return tracking;
  };

  const STORAGE_KEY = 'pm_v9_ab_v1';
  const TOP_COPY = {
    diagnosis: T('בדיקה והדגמה חינם', 'Разбор и демо бесплатно'),
    free_demo: T('להדגמה חיה חינם', 'Живое демо бесплатно'),
  };
  const DEMO_FORM = T('קבלו הדגמה חיה חינם', 'Получить живое демо бесплатно');
  // The submit button repeats the promise of the button that opened the form
  const SUBMIT = {
    price: T('קבלו הצעת מחיר', 'Получить расчёт цены'),
    call: T('חזרו אליי', 'Перезвоните мне'),
  };
  const BOTTOM_COPY = {
    diagnosis: { heading: DEMO_FORM, btn: DEMO_FORM },
    order_system: {
      heading: T('מתחילים פיילוט של 30 יום', 'Начните с пилота на 30 дней'),
      btn: T('אני רוצה הדגמה והצעת מחיר', 'Хочу демо и расчёт цены'),
    },
  };
  const ROI_COPY = {
    stop_leak: () => T('רוצים להוריד את העלות לעסקה? דברו איתנו', 'Снизить цену сделки: обсудить'),
    get_demo: () => T('להדגמה חיה חינם', 'Живое демо бесплатно'),
    audit_calc: () => T('עברו על החישוב עם לב, חינם', 'Разобрать расчёт со Львом бесплатно'),
  };
  const QUIZ_COPY = {
    talk: T('עברו על הסיכום עם לב, חינם', 'Разобрать итог со Львом бесплатно'),
    plan: T('קבלו תוכנית לעסק שלכם', 'Получить план для моего бизнеса'),
  };
  const OFFER_COPY = {
    quote: T('לקבלת הצעת מחיר', 'Получить расчёт цены'),
    how_much: T('כמה זה יעלה לעסק שלי?', 'Сколько это будет стоить мне?'),
  };
  const SECOND_COPY = {
    stuck: T('בדקו איפה הפניות נתקעות', 'Где теряются обращения?'),
    four_q: T('ארבע שאלות: למה לידים לא נסגרים?', '4 вопроса: почему лиды не покупают?'),
  };
  const POPUP_COPY = {
    which_ad: T('כמה עסקאות אפשר להוציא מהתקציב שלכם?', 'Сколько сделок можно получить из вашего бюджета?'),
    price: T('כמה זה יעלה לעסק שלכם? קבלו הצעת מחיר', 'Сколько это стоит для вашего бизнеса? Получите расчёт'),
  };

  function detectChannel() {
    const qs = new URLSearchParams(window.location.search);
    const src = (qs.get('utm_source') || '').trim().toLowerCase();
    const med = (qs.get('utm_medium') || '').trim().toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    if (qs.get('fbclid') || src === 'fb' || src === 'facebook' || src === 'ig' || src === 'instagram' || src.startsWith('ri_') || med === 'facebook' || med === 'paidsocial' || ref.includes('facebook.com') || ref.includes('instagram.com')) return 'fb_ads';
    return 'all';
  }

  function readState() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (_) { return {}; } }
  function writeState(st) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (_) {} }
  function pickVariant(key, choices, qsKey) {
    const forced = new URLSearchParams(window.location.search).get(qsKey);
    if (forced && choices.includes(forced)) return forced;
    const st = readState();
    if (st[key] && choices.includes(st[key])) return st[key];
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    st[key] = chosen;
    writeState(st);
    return chosen;
  }

  const channel = detectChannel();
  const topVariant = pickVariant('top_cta', ['diagnosis', 'free_demo'], 'ab_top');
  const bottomVariant = pickVariant('bottom_copy', ['diagnosis', 'order_system'], 'ab_bottom');
  const roiVariant = pickVariant('roi_cta', ['stop_leak', 'get_demo', 'audit_calc'], 'ab_roi');

  const quizVariant = pickVariant('quiz_cta', Object.keys(QUIZ_COPY), 'ab_quiz');
  const offerVariant = pickVariant('offer_cta', Object.keys(OFFER_COPY), 'ab_offer');
  const secondVariant = pickVariant('hero_second', Object.keys(SECOND_COPY), 'ab_second');
  const popupVariant = pickVariant('auto_popup', Object.keys(POPUP_COPY), 'ab_popup');

  // What opened the form. It reaches the CRM through the fields the live site
  // already sends (ctaLabel, quizAnswer), so the server needs no change.
  let lead = null;
  const topLead = (place) => ({
    exp: 'top_cta', variant: topVariant, source: 'hero_cta', formType: 'top_popup_modal',
    title: TOP_COPY[topVariant], label: TOP_COPY[topVariant] + (place ? ` (${place})` : ''), summary: '',
  });
  function openLead(next, metric) {
    lead = next;
    window.__pmV9Ab.track([
      { experiment: next.exp, variant: next.variant, metric: metric || 'click' },
      { experiment: 'lead_source', variant: next.source, metric: metric || 'click' },
    ]);
    if (next.vertical) document.getElementById('v9m-vertical').value = next.vertical;
    openModal(next.title, metric === 'impression');
  }

  const modal = document.getElementById('v9LeadModal');
  const closeBtn = document.getElementById('v9ModalClose');
  const modalBackdrop = modal?.querySelector('[data-close-v9-modal]');
  const modalTitle = document.getElementById('v9ModalTitle');
  const modalSubmitSpan = document.querySelector('#v9mSubmitBtn span');

  let focusBack = null;
  function openModal(title, quiet) {
    if (!modal) return;
    focusBack = document.activeElement;
    if (modalTitle) modalTitle.textContent = title || TOP_COPY[topVariant];
    if (modalSubmitSpan) modalSubmitSpan.textContent = (lead && lead.submit) || DEMO_FORM;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    // A form that opened by itself must not pop up the phone keyboard
    const target = quiet ? closeBtn : document.getElementById('v9m-name');
    if (target) setTimeout(() => target.focus({ preventScroll: true }), 60);
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (focusBack && focusBack.focus) focusBack.focus({ preventScroll: true });
  }

  // Experiments the live server already stores. New ones go in a separate request,
  // so a refusal of the new names can never lose the old statistics.
  const SERVER_TESTS = ['top_cta:', 'bottom_copy:', 'roi_cta:', 'lead_source:hero_cta', 'lead_source:simple', 'lead_source:roi_cta'];
  const sendAb = (events) => {
    if (isLocalPreview || !events.length) return;
    try {
      const payload = JSON.stringify({ channel, events });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/home-ab-track', new Blob([payload], { type: 'application/json' }));
      else fetch('/api/home-ab-track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
    } catch (_) {}
  };

  window.__pmV9Ab = {
    channel,
    topVariant,
    bottomVariant,
    roiVariant,
    getRoiCtaLabel(revStr) {
      return (ROI_COPY[roiVariant] || ROI_COPY.stop_leak)(revStr || '₪81,000');
    },
    openModalFromRoi({ revStr, summary }) {
      const label = this.getRoiCtaLabel(revStr);
      openLead({ exp: 'roi_cta', variant: roiVariant, source: 'roi_cta', formType: 'roi_popup_modal', submit: roiVariant === 'get_demo' ? '' : SUBMIT.call, title: label, label, summary: summary || '' });
    },
    track(events) {
      const known = (e) => SERVER_TESTS.some((t) => `${e.experiment}:${e.variant}`.startsWith(t));
      sendAb(events.filter(known));
      sendAb(events.filter((e) => !known(e)));
      if (window.gtag) events.forEach((e) => window.gtag('event', `ab_${e.metric}`, { experiment: e.experiment, variant: e.variant, channel }));
    },
  };

  const topCta = document.getElementById('v9TopNavCta');
  if (topCta) {
    // Russian words are longer: on a phone the header shows only the start of the same text
    topCta.textContent = TOP_COPY[topVariant];
    if (RU) topCta.innerHTML = `<span>${TOP_COPY[topVariant].replace(' бесплатно', '<span class="cta-tail"> бесплатно</span>')}</span>`;
    topCta.setAttribute('data-ab-variant', topVariant);
    topCta.addEventListener('click', (e) => {
      e.preventDefault();
      openLead(topLead(''));
    });
  }

  // The same tested text on every demo button; the place is added for the CRM
  document.querySelectorAll('[data-open-demo]').forEach((b) => {
    b.firstElementChild.textContent = TOP_COPY[topVariant];
    b.addEventListener('click', () => openLead(topLead(b.dataset.openDemo)));
  });

  const offerBtn = document.getElementById('offerBtn');
  if (offerBtn) {
    offerBtn.firstElementChild.textContent = OFFER_COPY[offerVariant];
    offerBtn.addEventListener('click', () => openLead({
      exp: 'offer_cta', variant: offerVariant, source: 'offer', formType: 'top_popup_modal',
      submit: SUBMIT.price, title: OFFER_COPY[offerVariant], label: `Цена: ${OFFER_COPY[offerVariant]}`, summary: '',
    }));
  }

  const heroSecond = document.getElementById('heroSecond');
  if (heroSecond) {
    heroSecond.firstElementChild.textContent = SECOND_COPY[secondVariant];
    heroSecond.addEventListener('click', () => window.__pmV9Ab.track([{ experiment: 'hero_second', variant: secondVariant, metric: 'click' }]));
  }

  // Every button, WhatsApp, phone and mail click in Google Analytics
  document.addEventListener('click', (e) => {
    const el = e.target.closest ? e.target.closest('.btn, .channel-btn, a[href^="tel:"], a[href^="mailto:"], a[href*="wa.me"]') : null;
    if (!el || !window.gtag) return;
    const block = el.closest('section, header, footer, .v9-modal');
    window.gtag('event', 'cta_click', { cta_text: el.textContent.trim().slice(0, 90), cta_place: (block && (block.id || block.className)) || '' });
  });

  if (calcWaText && revRecoveredEl) calcWaText.textContent = window.__pmV9Ab.getRoiCtaLabel(revRecoveredEl.textContent.trim() || '₪81,000');
  if (calcWaBtn) calcWaBtn.setAttribute('data-ab-variant', roiVariant);

  const bottomHeading = document.getElementById('v9BottomFormTitle');
  const bottomSubmit = document.getElementById('v6SubmitBtn');
  if (bottomHeading) bottomHeading.textContent = BOTTOM_COPY[bottomVariant].heading;
  if (bottomSubmit) {
    const span = bottomSubmit.querySelector('span');
    if (span) span.textContent = BOTTOM_COPY[bottomVariant].btn;
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) closeModal(); });

  function bindLeadForm(formId, prefix, isModal) {
    const formEl = document.getElementById(formId);
    if (!formEl) return;
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById(`${prefix}-name`);
      const phoneEl = document.getElementById(`${prefix}-phone`);
      const vertEl = document.getElementById(`${prefix}-vertical`);
      const privEl = document.getElementById(`${prefix}-privacy`);
      const btn = document.getElementById(isModal ? 'v9mSubmitBtn' : 'v6SubmitBtn');
      const status = document.getElementById(isModal ? 'v9mFormStatus' : 'v6FormStatus');

      const checks = [
        { el: nameEl, err: `${prefix}-name-err`, ok: nameEl.value.trim().length > 1 },
        { el: phoneEl, err: `${prefix}-phone-err`, ok: /^[0-9\-+() ]{9,15}$/.test(phoneEl.value.trim()) },
        { el: vertEl, err: `${prefix}-vertical-err`, ok: vertEl.value.trim().length > 1 },
        { el: privEl, err: `${prefix}-privacy-err`, ok: privEl.checked },
      ];
      let valid = true;
      checks.forEach((c) => {
        const errEl = document.getElementById(c.err);
        if (c.el.type !== 'checkbox') c.el.classList.toggle('err', !c.ok);
        if (errEl) errEl.classList.toggle('show', !c.ok);
        if (!c.ok) valid = false;
      });
      if (!valid) return;

      const origText = btn.querySelector('span').textContent;
      btn.disabled = true;
      btn.querySelector('span').textContent = T('שולח…', 'Отправляем…');
      status.className = 'form-status';

      try {
        const attr = window.pmGetLeadAttribution();
        const tracking = window.pmGetLeadTracking();
        const from = (isModal && lead) || null;
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: nameEl.value.trim(),
            phone: phoneEl.value.trim(),
            email: '',
            vertical: vertEl.value.trim(),
            verticalLabel: vertEl.value.trim(),
            pageUrl: window.location.href,
            landingUrl: attr.landingUrl,
            utm: attr.utm,
            tracking,
            source: T('homepage', 'homepage_ru'),
            formType: from ? from.formType : 'inline_form',
            ctaLabel: from ? from.label : origText,
            quizAnswer: from ? from.summary : '',
            referrer: attr.referrer,
            language: navigator.language,
            locale: T('he', 'ru'),
            device: window.innerWidth < 768 ? 'Mob' : 'Desk',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error('submit failed');
        const [experiment, variant, source] = from
          ? [from.exp, from.variant, from.source]
          : ['bottom_copy', bottomVariant, 'simple'];
        window.__pmV9Ab.track([
          { experiment, variant, metric: 'conversion' },
          { experiment: 'lead_source', variant: source, metric: 'conversion' },
        ]);
        try { localStorage.setItem('pm_lead_sent', '1'); } catch (_) {}
        // The thank-you page itself sends the Meta Lead and the Google Ads conversion.
        // Sending them here too would count every lead twice.
        window.location.href = T('/thank-you', '/ru/thank-you');
      } catch (_) {
        status.textContent = T('שגיאה בשליחה. נסו שוב או שלחו לנו הודעה ישירה ב-WhatsApp.', 'Не удалось отправить. Попробуйте ещё раз или напишите нам в WhatsApp.');
        status.className = 'form-status error';
        btn.disabled = false;
        btn.querySelector('span').textContent = origText;
      }
    });
  }

  // A/B impressions, once per page view
  window.__pmV9Ab.track([
    { experiment: 'top_cta', variant: topVariant, metric: 'impression' },
    { experiment: 'bottom_copy', variant: bottomVariant, metric: 'impression' },
    { experiment: 'roi_cta', variant: roiVariant, metric: 'impression' },
    { experiment: 'lead_source', variant: 'hero_cta', metric: 'impression' },
    { experiment: 'lead_source', variant: 'simple', metric: 'impression' },
    { experiment: 'lead_source', variant: 'roi_cta', metric: 'impression' },
    { experiment: 'offer_cta', variant: offerVariant, metric: 'impression' },
    { experiment: 'hero_second', variant: secondVariant, metric: 'impression' },
  ]);

  bindLeadForm('v6ContactForm', 'v6', false);
  bindLeadForm('v9ModalForm', 'v9m', true);

  // ---- The form that opens by itself: after 60% of the page or 40 seconds without activity.
  // Once, then not for 7 days; never after a lead was sent or the form was already opened.
  // Add ?popup=test to the address to see it every time, without the waiting.
  (function autoPopup() {
    const test = new URLSearchParams(location.search).get('popup') === 'test';
    const read = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
    if (!modal || (!test && (read('pm_lead_sent') || Date.now() - Number(read('pm_popup_at') || 0) < 7 * 864e5))) return;
    const minStay = test ? 0 : 15000;
    const idleAfter = test ? 6000 : 40000;
    const startedAt = performance.now();
    const contact = document.getElementById('contact');
    let idleTimer = 0;

    const busy = () => {
      const a = document.activeElement;
      const r = contact ? contact.getBoundingClientRect() : null;
      return document.hidden
        || (a && a.matches && a.matches('input:not([type="range"]), textarea, select'))
        || !!document.querySelector('.video-frame iframe')
        || (aiIdx > 0 && aiIdx < aiSteps.length)
        || (r && r.top < innerHeight && r.bottom > 0);
    };
    const stop = () => {
      clearTimeout(idleTimer);
      removeEventListener('scroll', onScroll);
      ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((n) => removeEventListener(n, arm));
    };
    const show = (why) => {
      if (lead) { stop(); return; }
      if (busy() || performance.now() - startedAt < minStay) return;
      stop();
      try { localStorage.setItem('pm_popup_at', String(Date.now())); } catch (_) {}
      openLead({
        exp: 'auto_popup', variant: popupVariant, source: `auto_${why}`, formType: 'top_popup_modal',
        submit: popupVariant === 'price' ? SUBMIT.price : '',
        title: POPUP_COPY[popupVariant],
        label: `${why === 'scroll' ? 'Попап по прокрутке' : 'Попап по бездействию'}: ${POPUP_COPY[popupVariant]}`,
        summary: '',
      }, 'impression');
    };
    function onScroll() {
      if ((scrollY + innerHeight) / document.documentElement.scrollHeight >= 0.6) show('scroll');
    }
    function arm() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { show('idle'); if (!lead) arm(); }, idleAfter);
    }
    addEventListener('scroll', onScroll, { passive: true });
    ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'scroll'].forEach((n) => addEventListener(n, arm, { passive: true }));
    arm();
  })();
})();
