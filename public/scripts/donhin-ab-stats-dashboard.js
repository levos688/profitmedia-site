(() => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';

  const statusEl = document.getElementById('ab-stats-status');
  const rootEl = document.getElementById('ab-stats-root');
  const updatedEl = document.getElementById('ab-stats-updated');
  const channelNoteEl = document.getElementById('ab-stats-channel-note');
  const rangeLabelEl = document.getElementById('ab-stats-range-label');
  const dateOpenBtn = document.getElementById('ab-stats-date-open');
  const dateModal = document.getElementById('ab-stats-date-modal');
  const tabButtons = Array.from(document.querySelectorAll('.ab-stats__tab'));

  const TZ = 'Asia/Jerusalem';
  const DAILY_SINCE_FALLBACK = '2026-07-22';

  const channelFromUrl = params.get('channel');
  let activeChannel = channelFromUrl === 'all' ? 'all' : 'fb_ads';
  let cachedData = null;
  let loading = false;

  let rangeState = {
    preset: params.get('preset') || 'last_30_days',
    from: params.get('from') || null,
    to: params.get('to') || null,
    compare: params.get('compare') === '1',
    compareFrom: params.get('compareFrom') || null,
    compareTo: params.get('compareTo') || null,
  };
  let chartGrain = params.get('grain') === 'week' || params.get('grain') === 'month' ? params.get('grain') : 'day';

  const labels = {
    sticky_cta: {
      get_consult: 'Получить бесплатную консультацию',
      free_consult: 'Бесплатная консультация',
      ask_lawyer: 'Задать вопрос адвокату',
      lawyer_reply: 'Получить ответ адвоката',
      free_check: 'Бесплатно узнать компенсацию',
    },
    popup_delay: {
      '15s': '15 секунд',
      '18s': '18 секунд',
      '22s': '22 секунды',
      '25s': '25 секунд',
      '28s': '28 секунд',
    },
    popup_scroll: {
      '80pct': 'Скролл 80%',
      '60pct': 'Скролл 60%',
      '50pct': 'Скролл 50%',
      '40pct': 'Скролл 40%',
    },
    quiz_copy: {
      control: 'Контроль: ответьте на вопрос',
      ask_case: '1 вопрос → разбор случая (retired)',
      dark_band: 'Дизайн: синяя полоса 100%',
      risk_reversal: 'Текст: оплата по результату',
    },
    bottom_copy: {
      control: 'Контроль: светлая форма (retired)',
      ask_lawyer: 'Текст: задайте вопрос (retired)',
      dark_band: 'Дизайн: тёмная полоса 100% (retired)',
      dark_band_risk: 'Тёмная полоса + оплата по результату (retired)',
      answer: 'Ответ адвоката (retired)',
      compensation: 'Бесплатно узнать компенсацию (retired)',
      owed: 'Положенная компенсация (retired)',
      chances: 'Перспективы дела (retired)',
      amount: 'Размер компенсации (retired)',
      right: 'Право на компенсацию (retired)',
      sum: 'Сумма компенсации',
      reply: 'Ответ адвоката',
      claim: 'Право на компенсацию',
    },
    form_button: {
      black: 'Чёрная кнопка',
      mist: 'Светло-серая кнопка (retired)',
    },
    hero_media: {
      photo: 'Фото в hero',
      video: 'Видео Vimeo в hero',
    },
    page_design: {
      current: 'Текущий экран',
      quiet: 'Новый вид',
    },
    lead_source: {
      quiz: 'Квиз на странице (retired)',
      simple: 'Форма внизу страницы',
      top_form: 'Форма под видео',
      popup_quiz: 'Popup с квизом',
      popup_simple: 'Popup со sticky-кнопки',
      hero_cta: 'Кнопка в шапке (hero)',
    },
  };

  const titles = {
    sticky_cta: 'Кнопка внизу экрана',
    popup_delay: 'Таймер popup',
    popup_scroll: 'Скролл popup',
    quiz_copy: 'Квиз (текст / дизайн)',
    bottom_copy: 'Текст форм на странице',
    form_button: 'Цвет кнопки в форме',
    hero_media: 'Hero: фото или видео',
    page_design: 'Вид страницы',
    lead_source: 'Детализация источников заявок',
  };

  const activeVariantsFallback = {
    sticky_cta: ['ask_lawyer', 'lawyer_reply', 'free_check'],
    popup_delay: ['22s', '25s', '28s'],
    popup_scroll: ['60pct', '50pct', '40pct'],
    quiz_copy: ['control', 'dark_band', 'risk_reversal'],
    bottom_copy: ['sum', 'reply', 'claim'],
    form_button: ['black'],
    hero_media: ['photo', 'video'],
    page_design: ['current', 'quiet'],
    lead_source: ['quiz', 'simple', 'top_form', 'popup_quiz', 'popup_simple', 'hero_cta'],
  };

  function getActiveList(experiment) {
    const fromApi = cachedData?.activeVariants?.[experiment];
    if (Array.isArray(fromApi) && fromApi.length) return fromApi;
    return activeVariantsFallback[experiment] || null;
  }

  function isVariantActive(experiment, variant) {
    const list = getActiveList(experiment);
    if (!list) return true;
    return list.includes(variant);
  }

  const channelNotes = {
    fb_ads: 'Показана статистика только с переходов из Facebook Ads (fbclid, utm_source=ri_XX и т.п.).',
    all: 'Показана вся статистика, включая ваши тестовые визиты без рекламы.',
  };

  const PRESETS = [
    { id: 'today', label: 'Сегодня' },
    { id: 'yesterday', label: 'Вчера' },
    { id: 'last_7_days', label: 'Последние 7 дней' },
    { id: 'last_14_days', label: 'Последние 14 дней' },
    { id: 'last_28_days', label: 'Последние 28 дней' },
    { id: 'last_30_days', label: 'Последние 30 дней' },
    { id: 'this_week', label: 'Эта неделя' },
    { id: 'last_week', label: 'Прошлая неделя' },
    { id: 'this_month', label: 'Этот месяц' },
    { id: 'last_month', label: 'Прошлый месяц' },
    { id: 'all_time', label: 'За всё время' },
    { id: 'custom', label: 'Свой период' },
  ];

  function jerusalemToday() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  function parseDay(day) {
    const d = new Date(`${day}T12:00:00Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatDay(date) {
    return date.toISOString().slice(0, 10);
  }

  function shiftDay(day, delta) {
    const d = parseDay(day);
    if (!d) return day;
    d.setUTCDate(d.getUTCDate() + delta);
    return formatDay(d);
  }

  function startOfWeek(day) {
    const d = parseDay(day);
    if (!d) return day;
    const dow = d.getUTCDay(); // 0 Sun
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    d.setUTCDate(d.getUTCDate() + mondayOffset);
    return formatDay(d);
  }

  function resolvePreset(preset, today) {
    if (preset === 'all_time') return { from: null, to: null, label: 'За всё время' };
    if (preset === 'today') return { from: today, to: today, label: 'Сегодня' };
    if (preset === 'yesterday') {
      const y = shiftDay(today, -1);
      return { from: y, to: y, label: 'Вчера' };
    }
    if (preset === 'last_7_days')
      return { from: shiftDay(today, -6), to: today, label: 'Последние 7 дней' };
    if (preset === 'last_14_days')
      return { from: shiftDay(today, -13), to: today, label: 'Последние 14 дней' };
    if (preset === 'last_28_days')
      return { from: shiftDay(today, -27), to: today, label: 'Последние 28 дней' };
    if (preset === 'last_30_days')
      return { from: shiftDay(today, -29), to: today, label: 'Последние 30 дней' };
    if (preset === 'this_week') {
      const from = startOfWeek(today);
      return { from, to: today, label: 'Эта неделя' };
    }
    if (preset === 'last_week') {
      const thisMon = startOfWeek(today);
      const to = shiftDay(thisMon, -1);
      const from = shiftDay(to, -6);
      return { from, to, label: 'Прошлая неделя' };
    }
    if (preset === 'this_month') {
      const from = `${today.slice(0, 8)}01`;
      return { from, to: today, label: 'Этот месяц' };
    }
    if (preset === 'last_month') {
      const firstThis = `${today.slice(0, 8)}01`;
      const lastPrev = shiftDay(firstThis, -1);
      const from = `${lastPrev.slice(0, 8)}01`;
      return { from, to: lastPrev, label: 'Прошлый месяц' };
    }
    if (rangeState.from && rangeState.to) {
      return { from: rangeState.from, to: rangeState.to, label: `${fmtRu(rangeState.from)} — ${fmtRu(rangeState.to)}` };
    }
    return { from: shiftDay(today, -29), to: today, label: 'Последние 30 дней' };
  }

  function fmtRu(day) {
    const d = parseDay(day);
    if (!d) return day;
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function previousPeriod(from, to) {
    const start = parseDay(from);
    const end = parseDay(to);
    if (!start || !end) return null;
    const days = Math.round((end - start) / 86400000) + 1;
    const prevTo = shiftDay(from, -1);
    const prevFrom = shiftDay(prevTo, -(days - 1));
    return { from: prevFrom, to: prevTo };
  }

  function scoreVariant(experiment, variant) {
    if (experiment === 'lead_source') return variant.conversion * 1000 + variant.click;
    if (experiment === 'sticky_cta' || experiment === 'quiz_copy' || experiment === 'bottom_copy' || experiment === 'form_button' || experiment === 'hero_media' || experiment === 'page_design') {
      return variant.cvr * 1000 + variant.ctr * 10 + variant.conversion;
    }
    return variant.cvr * 1000 + variant.conversion;
  }

  const RANK_MIN_IMPRESSIONS = 40;

  /** Badges need this confidence (one-sided z-test) that best beats worst in the period shown. */
  const RANK_MIN_CONFIDENCE = 0.8;

  function normalCdf(z) {
    const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
    const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    const erf = 1 - poly * Math.exp(-(z * z) / 2);
    return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
  }

  function winConfidence(best, worst) {
    const n1 = best.impression;
    const n2 = worst.impression;
    if (!(n1 > 0 && n2 > 0)) return 0.5;
    const p1 = best.conversion / n1;
    const p2 = worst.conversion / n2;
    const pooled = (best.conversion + worst.conversion) / (n1 + n2);
    if (!(pooled > 0 && pooled < 1) || p1 <= p2) return 0.5;
    const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
    return se > 0 ? normalCdf((p1 - p2) / se) : 0.5;
  }

  /**
   * «Лучший / Слабый» describe the numbers on screen (selected period), not the traffic split:
   * traffic follows decayed data, so the two can legitimately differ.
   */
  function rankMap(experiment, variants) {
    const ranked = new Map();
    if (experiment === 'lead_source') return ranked;

    const weights = cachedData?.allocation?.[experiment]?.weights || {};
    const eligible = variants.filter(
      (v) => isVariantActive(experiment, v.variant) && !(typeof weights[v.variant] === 'number' && weights[v.variant] === 0),
    );
    const pool = eligible.filter((v) => v.impression >= RANK_MIN_IMPRESSIONS);
    if (pool.length < 2) return ranked;
    const scored = pool.map((v) => ({ v, id: v.variant, score: scoreVariant(experiment, v), cvr: v.cvr }));
    scored.sort((a, b) => b.cvr - a.cvr || b.score - a.score);
    const best = scored[0];
    const worst = scored[scored.length - 1];
    const confidence = winConfidence(best.v, worst.v);
    if (confidence < RANK_MIN_CONFIDENCE) return ranked;
    ranked.set(best.id, 'win');
    ranked.set(worst.id, 'lose');
    return ranked;
  }

  function renderSoloBanners(allocation) {
    if (!allocation) return '';
    return Object.entries(allocation)
      .filter(([, alloc]) => alloc && alloc.mode === 'solo' && alloc.leader)
      .map(([experiment, alloc]) => {
        const title = titles[experiment] || experiment;
        const winner = labels[experiment]?.[alloc.leader] || alloc.leader;
        return `<div class="ab-stats__solo-banner" role="status">
          <strong>Победа в «${title}»</strong>
          — вариант «${winner}». Сейчас работает только один вариант (100% трафика).
          Предложи новый challenger для следующего теста.
        </div>`;
      })
      .join('');
  }

  function sumVariants(variants) {
    const impression = variants.reduce((sum, v) => sum + v.impression, 0);
    const click = variants.reduce((sum, v) => sum + v.click, 0);
    const conversion = variants.reduce((sum, v) => sum + v.conversion, 0);
    const ctr = impression > 0 ? Number(((click / impression) * 100).toFixed(2)) : 0;
    const cvr = impression > 0 ? Number(((conversion / impression) * 100).toFixed(2)) : 0;
    return { impression, click, conversion, ctr, cvr };
  }

  function sumActiveVariants(experiment, variants) {
    return sumVariants(variants.filter((v) => isVariantActive(experiment, v.variant)));
  }

  function deltaHtml(current, previous, suffix = '') {
    if (previous == null || current == null) return '';
    const diff = Number((current - previous).toFixed(2));
    if (diff === 0) return `<span class="ab-stats__delta is-flat">0${suffix}</span>`;
    const cls = diff > 0 ? 'is-up' : 'is-down';
    const sign = diff > 0 ? '+' : '';
    return `<span class="ab-stats__delta ${cls}">${sign}${diff}${suffix}</span>`;
  }

  function cvrGapHtml(variantCvr, bestCvr) {
    if (bestCvr == null || !(bestCvr > 0)) {
      return `<span class="ab-stats__delta is-flat" title="Нет CVR за выбранный период — смени период или канал fb_ads">Δ н/д</span>`;
    }
    const pp = Number((variantCvr - bestCvr).toFixed(2));
    if (Math.abs(pp) < 0.005) {
      return `<span class="ab-stats__delta is-flat" title="Лучший CVR в этом тесте">лучш. CVR</span>`;
    }
    const relPct = Number((((variantCvr - bestCvr) / bestCvr) * 100).toFixed(0));
    const cls = pp > 0 ? 'is-up' : 'is-down';
    const sign = pp > 0 ? '+' : '';
    const relSign = relPct > 0 ? '+' : '';
    return `<span class="ab-stats__delta ${cls}" title="Разница CVR к лучшему варианту теста">${sign}${pp} п.п. (${relSign}${relPct}%)</span>`;
  }

  const GRAIN_LABELS = {
    day: 'По дням',
    week: 'По неделям',
    month: 'По месяцам',
  };

  function monthKey(day) {
    return day.slice(0, 7);
  }

  function fmtMonth(key) {
    const d = parseDay(`${key}-01`);
    if (!d) return key;
    return d.toLocaleDateString('ru-RU', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  function fmtWeekLabel(from, to) {
    return `${fmtRu(from)} – ${fmtRu(to)}`;
  }

  function aggregateSeries(daily, grain) {
    const points = Array.isArray(daily) ? daily : [];
    if (grain === 'day' || !points.length) {
      return points.map((p) => ({
        ...p,
        key: p.date,
        label: fmtRu(p.date),
      }));
    }

    const buckets = new Map();
    for (const p of points) {
      let key;
      let label;
      let bucketFrom = p.date;
      let bucketTo = p.date;
      if (grain === 'week') {
        key = startOfWeek(p.date);
        bucketFrom = key;
        bucketTo = shiftDay(key, 6);
        label = fmtWeekLabel(bucketFrom, bucketTo);
      } else {
        key = monthKey(p.date);
        bucketFrom = `${key}-01`;
        const nextMonth = shiftDay(bucketFrom, 32).slice(0, 8) + '01';
        bucketTo = shiftDay(nextMonth, -1);
        label = fmtMonth(key);
      }
      const prev = buckets.get(key) || {
        key,
        date: bucketFrom,
        label,
        views: 0,
        leads: 0,
        cvr: 0,
      };
      prev.views += Number(p.views) || 0;
      prev.leads += Number(p.leads) || 0;
      buckets.set(key, prev);
    }

    return Array.from(buckets.values()).map((b) => ({
      ...b,
      cvr: b.views > 0 ? Number(((b.leads / b.views) * 100).toFixed(2)) : 0,
    }));
  }

  const CHART_MIN_VIEWS = 5;

  function chartAxisLabel(point, grain) {
    const d = parseDay(point.date);
    if (!d) return point.label;
    if (grain === 'month') return fmtMonth(monthKey(point.date));
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
  }

  function niceCvrMax(values) {
    const peak = Math.max(0, ...values);
    const padded = peak <= 0 ? 8 : peak * 1.25;
    if (padded <= 8) return 8;
    if (padded <= 10) return 10;
    if (padded <= 12) return 12;
    if (padded <= 15) return 15;
    if (padded <= 20) return 20;
    if (padded <= 30) return 30;
    return Math.ceil(padded / 10) * 10;
  }

  function fmtPct(value) {
    const n = Number(value) || 0;
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1)));
  }

  function renderChart(daily, compareDaily) {
    const grain = chartGrain;
    const points = aggregateSeries(daily, grain);
    const comparePoints = aggregateSeries(compareDaily, grain);
    const title =
      grain === 'week' ? 'Конверсия страницы по неделям' : grain === 'month' ? 'Конверсия страницы по месяцам' : 'Конверсия страницы по дням';

    const grainToggle = `<div class="ab-stats__grain" role="group" aria-label="Масштаб графика">
      ${['day', 'week', 'month']
        .map(
          (g) =>
            `<button type="button" class="ab-stats__grain-btn ${grain === g ? 'is-active' : ''}" data-grain="${g}">${GRAIN_LABELS[g]}</button>`,
        )
        .join('')}
    </div>`;

    if (!points.length) {
      return `<section class="ab-stats__chart-card">
        <div class="ab-stats__block-head">
          <h2>${title}</h2>
          ${grainToggle}
        </div>
        <p class="ab-stats__alloc-note">Нет дневных данных за выбранный период. По дням считается с ${cachedData?.dailyTrackingSince || DAILY_SINCE_FALLBACK} (время Иерусалима).</p>
      </section>`;
    }

    const page = cachedData?.primary?.page || { views: 0, leads: 0, cvr: 0 };
    const reliable = [...points, ...comparePoints].filter((p) => (p.views || 0) >= CHART_MIN_VIEWS);
    const scalePool = (reliable.length ? reliable : [...points, ...comparePoints]).map((p) => Number(p.cvr) || 0);
    const maxCvr = niceCvrMax(scalePool);
    const peakLeads = Math.max(0, ...points.map((p) => Number(p.leads) || 0));
    const leadMax = peakLeads <= 4 ? Math.max(1, peakLeads) : peakLeads <= 10 ? Math.ceil(peakLeads / 2) * 2 : Math.ceil(peakLeads / 5) * 5;
    const thinDays = points.filter((p) => (p.views || 0) > 0 && p.views < CHART_MIN_VIEWS && p.cvr > maxCvr);

    const width = 960;
    const height = 380;
    const pad = { top: 22, right: 52, bottom: 44, left: 58 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const slot = innerW / points.length;

    const yFor = (cvr) => pad.top + innerH - (Math.min(Number(cvr) || 0, maxCvr) / maxCvr) * innerH;

    const placed = points.map((p, i) => ({
      ...p,
      x: pad.left + (i + 0.5) * slot,
      y: yFor(p.cvr),
      clipped: (Number(p.cvr) || 0) > maxCvr,
      axis: chartAxisLabel(p, grain),
    }));

    const compare =
      rangeState.compare && comparePoints.length
        ? placed.map((p, i) => {
            const c = comparePoints[i] || { cvr: 0, views: 0, leads: 0, label: p.label };
            return {
              ...c,
              x: p.x,
              y: yFor(c.cvr || 0),
              clipped: (Number(c.cvr) || 0) > maxCvr,
              axis: p.axis,
            };
          })
        : [];

    const avg = Number(page.cvr) || 0;
    const avgY = avg > 0 && avg <= maxCvr ? yFor(avg) : null;

    const line = (series, cls) => {
      if (!series.length) return '';
      let d = '';
      let drawing = false;
      series.forEach((p) => {
        if (!(Number(p.views) > 0)) {
          drawing = false;
          return;
        }
        d += `${drawing ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        drawing = true;
      });
      return d ? `<path class="${cls}" d="${d}" fill="none" />` : '';
    };

    const bars = placed
      .map((p) => {
        const leads = Number(p.leads) || 0;
        if (!leads) return '';
        const barH = (leads / leadMax) * innerH;
        const barW = Math.max(5, Math.min(22, slot * 0.62));
        return `<rect class="ab-stats__chart-bar" x="${(p.x - barW / 2).toFixed(1)}" y="${(pad.top + innerH - barH).toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="3"></rect>`;
      })
      .join('');

    const dots = (series, cls) =>
      series
        .filter((p) => Number(p.views) > 0)
        .map((p) => {
          const extra = p.clipped ? ' is-clipped' : '';
          return `<circle class="${cls}${extra}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.clipped ? 5.5 : 4.5}"></circle>`;
        })
        .join('');

    const hits = placed
      .map((p, i) => {
        const c = compare[i];
        const thin = (p.views || 0) > 0 && p.views < CHART_MIN_VIEWS;
        const note = p.clipped
          ? `Мало показов: ${p.cvr}% не задаёт шкалу`
          : thin
            ? 'Мало показов, процент шумный'
            : '';
        return `<rect class="ab-stats__chart-hit" x="${(pad.left + i * slot).toFixed(1)}" y="${pad.top}" width="${slot.toFixed(1)}" height="${innerH}" data-label="${p.label}" data-leads="${p.leads || 0}" data-views="${p.views || 0}" data-cvr="${p.cvr || 0}" data-note="${note}" data-compare-cvr="${c ? c.cvr || 0 : ''}" data-compare-leads="${c ? c.leads || 0 : ''}" data-compare-views="${c ? c.views || 0 : ''}"></rect>`;
      })
      .join('');

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = fmtPct(maxCvr * t);
      const y = pad.top + innerH - t * innerH;
      const leadVal = Math.round(leadMax * t);
      return `<g>
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" class="ab-stats__chart-grid" />
        <text x="${pad.left - 10}" y="${y + 4}" class="ab-stats__chart-axis" text-anchor="end">${val}%</text>
        <text x="${width - pad.right + 10}" y="${y + 4}" class="ab-stats__chart-axis ab-stats__chart-axis--leads" text-anchor="start">${leadVal}</text>
      </g>`;
    });

    const labelStep = Math.max(1, Math.ceil(placed.length / 7));
    const xLabels = placed
      .filter((_, i) => i === 0 || i === placed.length - 1 || i % labelStep === 0)
      .map(
        (p) =>
          `<text x="${p.x}" y="${height - 14}" class="ab-stats__chart-axis" text-anchor="middle">${p.axis}</text>`,
      )
      .join('');

    const explain = `Слева проценты: ${fmtPct(page.cvr)}% за период = ${page.leads || 0} заявок на ${page.views || 0} показов sticky. Справа и столбцы — число заявок. Дни без показов на линии пропущены.`;
    const thinNote = thinDays.length
      ? ` ${thinDays.length} ${thinDays.length === 1 ? 'день' : thinDays.length < 5 ? 'дня' : 'дней'} с менее чем ${CHART_MIN_VIEWS} показами дали до 100% и не растягивают шкалу.`
      : '';

    return `<section class="ab-stats__chart-card">
      <div class="ab-stats__block-head">
        <div>
          <h2>${title}</h2>
          <p class="ab-stats__chart-explain">${explain}</p>
        </div>
        ${grainToggle}
      </div>
      <div class="ab-stats__chart-wrap">
        <svg viewBox="0 0 ${width} ${height}" class="ab-stats__chart" role="img" aria-label="${title}. ${explain}">
          ${yTicks.join('')}
          ${avgY != null ? `<line x1="${pad.left}" y1="${avgY.toFixed(1)}" x2="${width - pad.right}" y2="${avgY.toFixed(1)}" class="ab-stats__chart-avg"></line>` : ''}
          ${bars}
          ${line(compare, 'ab-stats__chart-line ab-stats__chart-line--compare')}
          ${line(placed, 'ab-stats__chart-line ab-stats__chart-line--primary')}
          ${dots(compare, 'ab-stats__chart-dot ab-stats__chart-dot--compare')}
          ${dots(placed, 'ab-stats__chart-dot ab-stats__chart-dot--primary')}
          ${xLabels}
          ${hits}
        </svg>
        <div class="ab-stats__chart-tip" hidden></div>
      </div>
      <p class="ab-stats__chart-legend">
        <span><span class="ab-stats__swatch ab-stats__swatch--primary"></span> Конверсия, %</span>
        <span><span class="ab-stats__swatch ab-stats__swatch--bar"></span> Заявки</span>
        ${avgY != null ? `<span><span class="ab-stats__swatch ab-stats__swatch--avg"></span> Средняя за период, ${fmtPct(page.cvr)}%</span>` : ''}
        ${rangeState.compare ? `<span><span class="ab-stats__swatch ab-stats__swatch--compare"></span> Сравнение</span>` : ''}
      </p>
      <p class="ab-stats__alloc-note">Время ${TZ}.${thinNote}</p>
    </section>`;
  }

  function renderWidgetSummary(primary, compare) {
    const widgets = primary?.widgets || [];
    const page = primary?.page || { views: 0, leads: 0, cvr: 0 };
    const compareWidgets = new Map((compare?.widgets || []).map((w) => [w.id, w]));
    const comparePage = compare?.page;

    const rows = widgets
      .map((w) => {
        const prev = compareWidgets.get(w.id);
        return `<tr>
          <td class="ab-stats__variant"><span class="ab-stats__variant-name">${w.label}</span></td>
          <td class="ab-stats__num ab-stats__col--imp">${w.impression}${prev ? deltaHtml(w.impression, prev.impression) : ''}</td>
          <td class="ab-stats__num ab-stats__col--click">${w.click}${prev ? deltaHtml(w.click, prev.click) : ''}</td>
          <td class="ab-stats__num ab-stats__col--conv">${w.conversion}${prev ? deltaHtml(w.conversion, prev.conversion) : ''}</td>
          <td class="ab-stats__num ab-stats__col--ctr">${w.ctr}%${prev ? deltaHtml(w.ctr, prev.ctr, ' п.п.') : ''}</td>
          <td class="ab-stats__num ab-stats__col--cvr">${w.cvr}%${prev ? deltaHtml(w.cvr, prev.cvr, ' п.п.') : ''}</td>
        </tr>`;
      })
      .join('');

    return `<section class="ab-stats__block ab-stats__block--summary">
      <div class="ab-stats__block-head">
        <h2>Источник заявок и кликов</h2>
        <p class="ab-stats__legend-note">Итоги с каждой таблицы ниже + конверсия всей страницы</p>
      </div>
      <p class="ab-stats__alloc-note">Конверсия страницы = заявки форм / показы sticky-кнопки (прокси визитов). Дневная разбивка с ${cachedData?.dailyTrackingSince || DAILY_SINCE_FALLBACK}.</p>
      <div class="ab-stats__table-wrap">
        <table class="ab-stats__table">
          <thead>
            <tr>
              <th scope="col">Виджет</th>
              <th scope="col" class="ab-stats__col--imp">Показы</th>
              <th scope="col" class="ab-stats__col--click">Клики</th>
              <th scope="col" class="ab-stats__col--conv">Конверсии</th>
              <th scope="col" class="ab-stats__col--ctr">CTR</th>
              <th scope="col" class="ab-stats__col--cvr">CVR</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr class="ab-stats__total-row">
              <th scope="row">Конверсия страницы</th>
              <td class="ab-stats__num ab-stats__col--imp">${page.views}${comparePage ? deltaHtml(page.views, comparePage.views) : ''}</td>
              <td class="ab-stats__num ab-stats__col--click">—</td>
              <td class="ab-stats__num ab-stats__col--conv">${page.leads}${comparePage ? deltaHtml(page.leads, comparePage.leads) : ''}</td>
              <td class="ab-stats__num ab-stats__col--ctr">—</td>
              <td class="ab-stats__num ab-stats__col--cvr">${page.cvr}%${comparePage ? deltaHtml(page.cvr, comparePage.cvr, ' п.п.') : ''}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>`;
  }

  function renderExperiments(experiments) {
    const experimentOrder = ['page_design', 'hero_media', 'quiz_copy', 'bottom_copy', 'form_button', 'lead_source', 'sticky_cta', 'popup_delay', 'popup_scroll'];
    const sorted = [...experiments].sort((a, b) => {
      const ai = experimentOrder.indexOf(a.experiment);
      const bi = experimentOrder.indexOf(b.experiment);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });

    return sorted
      .map((experiment) => {
        const ranks = rankMap(experiment.experiment, experiment.variants);
        const isLeadSource = experiment.experiment === 'lead_source';
        const totals = isLeadSource
          ? sumVariants(experiment.variants)
          : sumActiveVariants(experiment.experiment, experiment.variants);
        const showLegend = !isLeadSource;
        const totalLabel = isLeadSource ? 'Итого' : 'Итого (включённые)';
        const bestCvr = Math.max(
          0,
          ...experiment.variants
            .filter((v) => isVariantActive(experiment.experiment, v.variant))
            .map((v) => Number(v.cvr) || 0),
        );
        const rows = [...experiment.variants]
          .sort((a, b) => {
            const aOn = isVariantActive(experiment.experiment, a.variant) ? 0 : 1;
            const bOn = isVariantActive(experiment.experiment, b.variant) ? 0 : 1;
            return aOn - bOn;
          })
          .map((variant) => {
            const name = labels[experiment.experiment]?.[variant.variant] || variant.variant;
            const rank = ranks.get(variant.variant);
            const listedActive = isVariantActive(experiment.experiment, variant.variant);
            const trafficWeight = cachedData?.allocation?.[experiment.experiment]?.weights?.[variant.variant];
            const receivingTraffic =
              listedActive && (typeof trafficWeight !== 'number' || trafficWeight > 0);
            const softRetired = listedActive && typeof trafficWeight === 'number' && trafficWeight === 0;
            const rowClass = [
              rank === 'win' ? 'is-win' : '',
              rank === 'lose' || softRetired ? 'is-lose' : '',
              receivingTraffic ? 'is-active-variant' : 'is-inactive-variant',
            ]
              .filter(Boolean)
              .join(' ');
            const badge =
              rank === 'win'
                ? '<span class="ab-stats__badge ab-stats__badge--win">Лучший</span>'
                : rank === 'lose' && receivingTraffic
                  ? '<span class="ab-stats__badge ab-stats__badge--lose">Слабый</span>'
                  : '';
            const retiredBadge =
              !listedActive || softRetired
                ? '<span class="ab-stats__badge ab-stats__badge--off">Выключен · история</span>'
                : '';
            const status = receivingTraffic
              ? `<span class="ab-stats__lamp ab-stats__lamp--on" title="Вариант включён в тест" aria-label="Включён"></span>`
              : `<span class="ab-stats__lamp ab-stats__lamp--off" title="Вариант выключен, данные только исторические" aria-label="Выключен"></span>`;
            const trafficBadge =
              listedActive && typeof trafficWeight === 'number'
                ? `<span class="ab-stats__traffic" title="Текущая доля новых посетителей">${Math.round(trafficWeight * 100)}% трафика</span>`
                : '';

            return `<tr class="${rowClass}">
              <td class="ab-stats__variant">
                <span class="ab-stats__variant-main">
                  ${status}
                  <span class="ab-stats__variant-name">${name}</span>
                </span>
                ${trafficBadge}
                ${badge}
                ${retiredBadge}
              </td>
              <td class="ab-stats__num ab-stats__col--imp">${variant.impression}</td>
              <td class="ab-stats__num ab-stats__col--click">${variant.click}</td>
              <td class="ab-stats__num ab-stats__col--conv">${variant.conversion}</td>
              <td class="ab-stats__num ab-stats__col--ctr">${variant.ctr}%</td>
              <td class="ab-stats__num ab-stats__col--cvr">${variant.cvr}%${cvrGapHtml(variant.cvr, bestCvr)}</td>
            </tr>`;
          })
          .join('');

        const totalCtr = isLeadSource ? '—' : `${totals.ctr}%`;
        const totalCvr = isLeadSource ? '—' : `${totals.cvr}%`;

        return `<section class="ab-stats__block">
          <div class="ab-stats__block-head">
            <h2>${titles[experiment.experiment] || experiment.experiment}</h2>
            <p class="ab-stats__legend">
              <span class="ab-stats__legend-item ab-stats__legend-item--on">
                <span class="ab-stats__lamp ab-stats__lamp--on" aria-hidden="true"></span>
                Включён
              </span>
              <span class="ab-stats__legend-item ab-stats__legend-item--off">
                <span class="ab-stats__lamp ab-stats__lamp--off" aria-hidden="true"></span>
                Выключен
              </span>
              ${
                showLegend
                  ? `<span class="ab-stats__legend-item ab-stats__legend-item--win">Лучший</span>
              <span class="ab-stats__legend-item ab-stats__legend-item--lose">Слабый</span>`
                  : ''
              }
            </p>
          </div>
          ${
            showLegend && cachedData?.allocation?.[experiment.experiment]
              ? `<p class="ab-stats__alloc-note">Трафик: ${cachedData.allocation[experiment.experiment].reason}. Доли трафика считаются по FB-данным с затуханием: день данных теряет половину веса каждые ${cachedData.allocationHalfLifeDays || 21} дн., поэтому свежий период решает больше. Бейджи «Лучший / Слабый» — по цифрам выбранного периода, только при уверенности ≥80%. Отключённый вариант остаётся на 0%, пока не поменяется состав теста. Строка «Итого» считает варианты из активного списка.</p>`
              : isLeadSource
                ? '<p class="ab-stats__alloc-note">CVR в строках — конверсия этого источника (заявки / показы источника). Итоговый CTR/CVR здесь не смешивается: у форм разные знаменатели.</p>'
                : experiment.experiment === 'quiz_copy'
                  ? '<p class="ab-stats__alloc-note">3 варианта: контроль текста, новый текст, синяя full-bleed полоса с заголовком внутри. Показ = визит. Клик = «Продолжить/Следующий». Конверсия = заявка с квиза.</p>'
                  : experiment.experiment === 'page_design'
                    ? '<p class="ab-stats__alloc-note">Один тест всего экрана: голубой акцент в заголовке, без иконки у имени, новые значки в карточках и белая кнопка формы. Фото и видео в шапке остаются отдельным тестом. Показ = визит. Конверсия = любая заявка со страницы.</p>'
                  : experiment.experiment === 'hero_media'
                    ? '<p class="ab-stats__alloc-note">Фото vs видео в шапке. Показ = визит. Клик = нажатие hero CTA. Конверсия = любая заявка с страницы.</p>'
                  : experiment.experiment === 'bottom_copy'
                    ? '<p class="ab-stats__alloc-note">Три текста, цвет не делится. На одной странице верхняя и нижняя формы всегда разные. «Сумма» считает компенсацию. «Ответ» сохраняет кнопку-лидер без слова «консультация». «Право» совпадает с заголовком и кнопкой.</p>'
                  : experiment.experiment === 'form_button'
                    ? '<p class="ab-stats__alloc-note">Цвет не в тесте. На синей полосе кнопка светлая, во всплывающем окне на белом фоне чёрная.</p>'
                    : ''
          }
          <div class="ab-stats__table-wrap">
            <table class="ab-stats__table">
              <thead>
                <tr>
                  <th scope="col">Вариант</th>
                  <th scope="col" class="ab-stats__col--imp">Показы</th>
                  <th scope="col" class="ab-stats__col--click">Клики</th>
                  <th scope="col" class="ab-stats__col--conv">Конверсии</th>
                  <th scope="col" class="ab-stats__col--ctr">CTR</th>
                  <th scope="col" class="ab-stats__col--cvr">CVR</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
              <tfoot>
                <tr class="ab-stats__total-row">
                  <th scope="row">${totalLabel}</th>
                  <td class="ab-stats__num ab-stats__col--imp">${totals.impression}</td>
                  <td class="ab-stats__num ab-stats__col--click">${totals.click}</td>
                  <td class="ab-stats__num ab-stats__col--conv">${totals.conversion}</td>
                  <td class="ab-stats__num ab-stats__col--ctr">${totalCtr}</td>
                  <td class="ab-stats__num ab-stats__col--cvr">${totalCvr}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>`;
      })
      .join('');
  }

  function syncUrl() {
    const next = new URLSearchParams(window.location.search);
    if (token) next.set('token', token);
    next.set('channel', activeChannel);
    next.set('preset', rangeState.preset);
    if (rangeState.preset === 'all_time') {
      next.delete('from');
      next.delete('to');
    } else {
      if (rangeState.from) next.set('from', rangeState.from);
      if (rangeState.to) next.set('to', rangeState.to);
    }
    if (rangeState.compare) next.set('compare', '1');
    else next.delete('compare');
    if (rangeState.compare && rangeState.compareFrom && rangeState.compareTo) {
      next.set('compareFrom', rangeState.compareFrom);
      next.set('compareTo', rangeState.compareTo);
    } else {
      next.delete('compareFrom');
      next.delete('compareTo');
    }
    if (chartGrain && chartGrain !== 'day') next.set('grain', chartGrain);
    else next.delete('grain');
    window.history.replaceState(null, '', `${window.location.pathname}?${next.toString()}`);
  }

  function updateRangeLabel() {
    const today = jerusalemToday();
    const resolved = resolvePreset(rangeState.preset, today);
    const btnText =
      rangeState.preset === 'all_time'
        ? 'За всё время'
        : resolved.from && resolved.to
          ? `${fmtRu(resolved.from)} — ${fmtRu(resolved.to)}`
          : resolved.label || 'Период';
    if (dateOpenBtn) dateOpenBtn.textContent = btnText;

    let note = '';
    if (rangeState.preset !== 'all_time' && resolved.from && resolved.to) {
      note = resolved.label;
    }
    if (rangeState.compare && resolved.from && resolved.to) {
      const prev =
        rangeState.compareFrom && rangeState.compareTo
          ? { from: rangeState.compareFrom, to: rangeState.compareTo }
          : previousPeriod(resolved.from, resolved.to);
      if (prev) {
        note = note
          ? `${note} · vs ${fmtRu(prev.from)} — ${fmtRu(prev.to)}`
          : `vs ${fmtRu(prev.from)} — ${fmtRu(prev.to)}`;
      }
    }
    if (rangeLabelEl) {
      rangeLabelEl.textContent = note;
      rangeLabelEl.hidden = !note;
    }
  }

  function setActiveChannel(channel) {
    activeChannel = channel === 'all' ? 'all' : 'fb_ads';
    tabButtons.forEach((tab) => {
      const isActive = tab.getAttribute('data-channel') === activeChannel;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    if (channelNoteEl) channelNoteEl.textContent = channelNotes[activeChannel];
    syncUrl();
  }

  function renderDashboard() {
    if (!rootEl || !cachedData?.primary) return;
    const primary = cachedData.primary;
    const compare = cachedData.compare;
    rootEl.innerHTML = `${renderSoloBanners(cachedData.allocation)}
      ${renderChart(primary.daily, compare?.daily)}
      ${renderWidgetSummary(primary, compare)}
      ${renderExperiments(primary.experiments || [])}`;

    rootEl.querySelectorAll('[data-grain]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-grain') || 'day';
        if (next === chartGrain) return;
        chartGrain = next;
        syncUrl();
        renderDashboard();
      });
    });

    const chartWrap = rootEl.querySelector('.ab-stats__chart-wrap');
    const tip = chartWrap?.querySelector('.ab-stats__chart-tip');
    if (chartWrap && tip) {
      const hideTip = () => {
        tip.hidden = true;
      };
      chartWrap.addEventListener('pointermove', (event) => {
        const hit = event.target.closest?.('[data-label]');
        if (!hit || !chartWrap.contains(hit)) {
          hideTip();
          return;
        }
        const leads = hit.getAttribute('data-leads') || '0';
        const views = hit.getAttribute('data-views') || '0';
        const cvr = hit.getAttribute('data-cvr') || '0';
        const note = hit.getAttribute('data-note') || '';
        const compareCvr = hit.getAttribute('data-compare-cvr');
        const compareLine =
          compareCvr !== '' && compareCvr != null
            ? `<br>Сравнение: ${compareCvr}% (${hit.getAttribute('data-compare-leads') || 0} / ${hit.getAttribute('data-compare-views') || 0})`
            : '';
        tip.innerHTML = `<strong>${hit.getAttribute('data-label')}</strong><br>${cvr}% · ${leads} заявок / ${views} показов${compareLine}${note ? `<br><span>${note}</span>` : ''}`;
        tip.hidden = false;
        const bounds = chartWrap.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        tip.style.left = `${Math.min(Math.max(8, x + 12), bounds.width - tip.offsetWidth - 8)}px`;
        tip.style.top = `${Math.max(8, y - tip.offsetHeight - 10)}px`;
      });
      chartWrap.addEventListener('pointerleave', hideTip);
    }
  }

  async function loadStats() {
    if (loading) return;
    loading = true;
    try {
      const today = jerusalemToday();
      const resolved = resolvePreset(rangeState.preset, today);
      rangeState.from = resolved.from;
      rangeState.to = resolved.to;

      const query = new URLSearchParams();
      if (token) query.set('token', token);
      query.set('channel', activeChannel);
      query.set('preset', rangeState.preset);
      if (resolved.from && resolved.to) {
        query.set('from', resolved.from);
        query.set('to', resolved.to);
      }
      if (rangeState.compare && resolved.from && resolved.to) {
        query.set('compare', '1');
        const prev =
          rangeState.compareFrom && rangeState.compareTo
            ? { from: rangeState.compareFrom, to: rangeState.compareTo }
            : previousPeriod(resolved.from, resolved.to);
        if (prev) {
          query.set('compareFrom', prev.from);
          query.set('compareTo', prev.to);
          rangeState.compareFrom = prev.from;
          rangeState.compareTo = prev.to;
        }
      }

      syncUrl();
      updateRangeLabel();

      const res = await fetch(`/api/ab-stats?${query.toString()}`, { credentials: 'same-origin' });
      const data = await res.json();

      if (!res.ok || !data.ok || !data.primary) {
        if (statusEl) statusEl.textContent = data.error || 'Не удалось загрузить статистику';
        return;
      }

      cachedData = data;
      if (statusEl) statusEl.textContent = '';
      if (updatedEl && data.updatedAt) {
        updatedEl.textContent = `Обновлено: ${new Date(data.updatedAt).toLocaleString('ru-RU')} · ${data.timezone || TZ}`;
      }
      renderDashboard();
    } catch {
      if (statusEl) statusEl.textContent = 'Ошибка загрузки статистики';
    } finally {
      loading = false;
    }
  }

  function openDateModal() {
    if (!dateModal) return;
    const today = jerusalemToday();
    const resolved = resolvePreset(rangeState.preset, today);
    const draft = {
      preset: rangeState.preset,
      from: resolved.from || shiftDay(today, -29),
      to: resolved.to || today,
      compare: rangeState.compare,
    };

    dateModal.hidden = false;
    dateModal.innerHTML = `
      <div class="ab-stats__modal-backdrop" data-close="1"></div>
      <div class="ab-stats__modal" role="dialog" aria-modal="true" aria-label="Выбор периода">
        <div class="ab-stats__modal-grid">
          <aside class="ab-stats__presets">
            <p class="ab-stats__presets-title">Период</p>
            ${PRESETS.map(
              (p) =>
                `<button type="button" class="ab-stats__preset ${draft.preset === p.id ? 'is-active' : ''}" data-preset="${p.id}">${p.label}</button>`,
            ).join('')}
          </aside>
          <div class="ab-stats__modal-main">
            <label class="ab-stats__compare-toggle">
              <input type="checkbox" id="ab-compare-check" ${draft.compare ? 'checked' : ''} ${draft.preset === 'all_time' ? 'disabled' : ''} />
              Сравнение периодов
            </label>
            <div class="ab-stats__date-inputs">
              <label>С <input type="date" id="ab-from" value="${draft.from}" ${draft.preset === 'all_time' ? 'disabled' : ''} /></label>
              <label>По <input type="date" id="ab-to" value="${draft.to}" ${draft.preset === 'all_time' ? 'disabled' : ''} /></label>
            </div>
            <p class="ab-stats__tz-note">Даты показаны по времени Иерусалима (${TZ}).</p>
            <div class="ab-stats__modal-actions">
              <button type="button" class="ab-stats__btn ab-stats__btn--ghost" data-close="1">Отмена</button>
              <button type="button" class="ab-stats__btn ab-stats__btn--primary" id="ab-date-apply">Обновить</button>
            </div>
          </div>
        </div>
      </div>`;

    const fromInput = dateModal.querySelector('#ab-from');
    const toInput = dateModal.querySelector('#ab-to');
    const compareCheck = dateModal.querySelector('#ab-compare-check');

    dateModal.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draft.preset = btn.getAttribute('data-preset') || 'last_30_days';
        const next = resolvePreset(draft.preset, today);
        if (next.from && next.to) {
          draft.from = next.from;
          draft.to = next.to;
          fromInput.value = next.from;
          toInput.value = next.to;
        }
        const allTime = draft.preset === 'all_time';
        fromInput.disabled = allTime;
        toInput.disabled = allTime;
        compareCheck.disabled = allTime;
        if (allTime) {
          draft.compare = false;
          compareCheck.checked = false;
        }
        dateModal.querySelectorAll('[data-preset]').forEach((b) => {
          b.classList.toggle('is-active', b.getAttribute('data-preset') === draft.preset);
        });
      });
    });

    dateModal.querySelectorAll('[data-close]').forEach((el) => {
      el.addEventListener('click', () => {
        dateModal.hidden = true;
        dateModal.innerHTML = '';
      });
    });

    dateModal.querySelector('#ab-date-apply')?.addEventListener('click', () => {
      rangeState.preset = draft.preset;
      if (draft.preset === 'custom' || draft.preset === 'all_time') {
        // keep
      } else if (fromInput.value !== draft.from || toInput.value !== draft.to) {
        rangeState.preset = 'custom';
      }
      if (rangeState.preset !== 'all_time') {
        rangeState.from = fromInput.value;
        rangeState.to = toInput.value;
        if (rangeState.from > rangeState.to) {
          const tmp = rangeState.from;
          rangeState.from = rangeState.to;
          rangeState.to = tmp;
        }
      } else {
        rangeState.from = null;
        rangeState.to = null;
      }
      rangeState.compare = !!compareCheck.checked && rangeState.preset !== 'all_time';
      rangeState.compareFrom = null;
      rangeState.compareTo = null;
      dateModal.hidden = true;
      dateModal.innerHTML = '';
      loadStats();
    });
  }

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setActiveChannel(button.getAttribute('data-channel') || 'fb_ads');
      loadStats();
    });
  });

  dateOpenBtn?.addEventListener('click', openDateModal);

  // Default: last 30 days unless URL says otherwise
  if (!params.get('preset') && !params.get('from')) {
    rangeState.preset = 'last_30_days';
  }

  setActiveChannel(activeChannel);
  updateRangeLabel();
  loadStats();
  window.setInterval(loadStats, 30000);
})();
