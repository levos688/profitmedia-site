window.PM_A11Y_CONFIG={"clientId":(location.hostname==="127.0.0.1"||location.hostname==="localhost"||/^192\.168\.|^10\./.test(location.hostname))?"":"profitmedia","beaconUrl":(location.hostname==="127.0.0.1"||location.hostname==="localhost"||/^192\.168\.|^10\./.test(location.hostname))?"":"https://profitmedia.co.il/a11y/v1/beacon","statementUrl":"https://profitmedia.co.il/hatzara","contactEmail":"info@profitmedia.co.il","brandColor":"#121218","brandColorHover":"#1c1c24","position":"bottom-left","developerName":"Profit Media","developerUrl":"https://profitmedia.co.il","developerUtm":"profitmedia","showBranding":true};
/*!
 * accessibility-widget.js v3.7
 * ProfitMedia – תוסף נגישות (ת"י 5568 / WCAG 2.0 AA)
 * Usage: <script src="https://profitmedia.co.il/a11y/v1/CLIENT_ID.js" defer></script>
 * Optional: window.PM_A11Y_CONFIG = {
 *   clientId: "profitmedia",
 *   beaconUrl: "https://profitmedia.co.il/a11y/v1/beacon",
 *   statementUrl: "https://profitmedia.co.il/hatzara",
 *   contactEmail: "info@profitmedia.co.il",
 *   developerName: "Profit Media",
 *   developerUrl: "https://profitmedia.co.il",
 *   developerUtm: "widjet_nagish",
 *   showBranding: true
 * };
 */
(function () {
  "use strict";

  var STORAGE_KEY = "pm_a11y_settings_v3";
  var ROOT_ID = "pm-a11y-widget-root";
  var GUIDE_ID = "pm-a11y-reading-guide";
  var MASK_ID = "pm-a11y-line-mask";
  var cfg = Object.assign({
    clientId: "",
    beaconUrl: "",
    statementUrl: "https://profitmedia.co.il/hatzara",
    contactEmail: "info@profitmedia.co.il",
    brandColor: "#170050",
    brandColorHover: "#220066",
    position: "bottom-left",
    developerName: "Profit Media",
    developerUrl: "https://profitmedia.co.il",
    developerUtm: "widjet_nagish",
    showBranding: true
  }, window.PM_A11Y_CONFIG || {});

  var MENU_LANGS = [
    { code: "he", label: "עברית" },
    { code: "en", label: "English" },
    { code: "ru", label: "Русский" }
  ];
  if (document.getElementById(ROOT_ID)) return;

  var ICONS = {
    font: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v3h5v12h3V7h5V4H9zm-7 8h3v8h3v-8h3v-3H2v3z"/></svg>',
    contrast: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18V4c4.41 0 8 3.59 8 8s-3.59 8-8 8z"/></svg>',
    invert: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.75 4.09l-2.53 1.04C15.55 3.23 13.82 2.5 12 2.5S8.45 3.23 7.78 5.13L5.25 4.09C6.45 1.79 9.05.5 12 .5s5.55 1.29 6.75 3.59zM12 22c-4.41 0-8-3.59-8-8 0-1.85.63-3.55 1.69-4.9L12 22zm8.31-3.1C19.37 17.55 20 15.85 20 14c0-.34-.03-.67-.08-1H12v9h8.31z"/></svg>',
    gray: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" opacity=".3"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    links: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>',
    headings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v3h5.5v12h3V7H19V4H5zm14 14h-4v3h4v-3z"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>',
    focus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6V2H2v8h2V4zm16 0v6h2V2h-8v2h6zM4 20v-6H2v8h8v-2H4zm16 0h-6v2h8v-8h-2v6z"/></svg>',
    tts: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    alt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
    anim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.05 9.79L10 18.25l-3.05-8.46H2.71L9 21h6l6.29-16.21h-8.24z"/></svg>',
    cursor: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.64 21.97a.99.99 0 0 1-1.33-.47l-2.18-4.74l-2.51 2.02c-.17.14-.38.22-.62.22a1 1 0 0 1-1-1V3c0-.55.45-1 1-1c.24 0 .47.09.64.24l10 9c.36.32.39.88.07 1.24a.996.996 0 0 1-1.07.26l-4.8-1.9l2.18 4.74c.11.24.09.52-.06.74l-3 4.14a1 1 0 0 1-.84.45z"/></svg>',
    guide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v2H3V5zm0 6h18v2H3v-2zm0 6h18v2H3v-2z"/></svg>',
    mask: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/><path d="M12 6v12" stroke="currentColor" stroke-width="2"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM12 10H7v2h5v-5h2v5h5v-2h-5z" transform="scale(.85) translate(2,2)"/></svg>',
    fontRead: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.93 13.5h4.14L12 7.98 9.93 13.5zM20 2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-4.05 16.5l-1.14-3H9.2l-1.12 3H5.96L10 5.5h4l4.05 13.5h-2.1z"/></svg>',
    spacing: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h2v10H6V7zm5 0h2v10h-2V7zm5 0h2v10h-2V7zM4 4h16v2H4V4zm0 14h16v2H4v-2z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 13c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 10.74A7.93 7.93 0 0 0 4 13c0 4.42 3.58 8 8 8v3l5-5-5-5v3z"/></svg>',
    statement: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>',
    lang: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A8.03 8.03 0 0 1 5.08 16zm2.95-8H5.08a8.03 8.03 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"/></svg>',
    wheelchair: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-1 6c-2.67 0-8 1.34-8 4v2h2v-1.05c0-.45.55-.95 1.24-.95H9v6.5l-2.5 1.5 1 1.73L12 19.5l4.5 2.68 1-1.73-2.5-1.5V12h2.76c.69 0 1.24.5 1.24.95V15h2v-1c0-2.66-5.33-4-8-4z"/></svg>',
    accessibilityFab: '<svg viewBox="0 0 122.88 122.88" aria-hidden="true" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M61.44,0A61.46,61.46,0,1,1,18,18,61.21,61.21,0,0,1,61.44,0Zm-.39,74.18L52.1,98.91a4.94,4.94,0,0,1-2.58,2.83A5,5,0,0,1,42.7,95.5l6.24-17.28a26.3,26.3,0,0,0,1.17-4,40.64,40.64,0,0,0,.54-4.18c.24-2.53.41-5.27.54-7.9s.22-5.18.29-7.29c.09-2.63-.62-2.8-2.73-3.3l-.44-.1-18-3.39A5,5,0,0,1,27.08,46a5,5,0,0,1,5.05-7.74l19.34,3.63c.77.07,1.52.16,2.31.25a57.64,57.64,0,0,0,7.18.53A81.13,81.13,0,0,0,69.9,42c.9-.1,1.75-.21,2.6-.29l18.25-3.42A5,5,0,0,1,94.5,39a5,5,0,0,1,1.3,7,5,5,0,0,1-3.21,2.09L75.15,51.37c-.58.13-1.1.22-1.56.29-1.82.31-2.72.47-2.61,3.06.08,1.89.31,4.15.61,6.51.35,2.77.81,5.71,1.29,8.4.31,1.77.6,3.19,1,4.55s.79,2.75,1.39,4.42l6.11,16.9a5,5,0,0,1-6.82,6.24,4.94,4.94,0,0,1-2.58-2.83L63,74.23,62,72.4l-1,1.78Zm.39-53.52a8.83,8.83,0,1,1-6.24,2.59,8.79,8.79,0,0,1,6.24-2.59Zm36.35,4.43a51.42,51.42,0,1,0,15,36.35,51.27,51.27,0,0,0-15-36.35Z"/></svg>'
  };

  var I18N = {
    he: {
      dir: "rtl", title: "נגישות", open: "פתיחת תפריט נגישות", close: "סגירת תפריט",
      catVision: "תצוגה וראייה", catNav: "ניווט וקריאה", catMedia: "מדיה ותוכן", catInfo: "מידע",
      fontSize: "גודל טקסט", fontInc: "הגדלת טקסט", fontDec: "הקטנת טקסט",
      contrastHigh: "ניגודיות גבוהה", contrastDark: "רקע כהה", contrastLight: "רקע בהיר", contrastInvert: "היפוך צבעים",
      grayscale: "גווני אפור", readableFont: "גופן קריא", pageZoom: "הגדלת תצוגה",
      lineHeight: "ריווח שורות", letterSpacing: "ריווח אותיות",
      keyboardNav: "ניווט מקלדת", focusRing: "הדגשת פוקוס", highlightHeadings: "הדגשת כותרות",
      headingList: "רשימת כותרות", readingGuide: "סרגל קריאה", lineMask: "מסכת קריאה", bigCursor: "סמן גדול",
      ttsPage: "הקראת עמוד", ttsStop: "עצור הקראה", ttsSelect: "הקראת בחירה",
      showAlt: "תיאור תמונות", highlightLinks: "הדגשת קישורים", underlineLinks: "קו לקישורים",
      stopAnim: "עצירת אנימציות", muteSounds: "השתקת צלילים",
      resetAll: "איפוס הכל", statement: "הצהרת נגישות", skipToContent: "דילוג לתוכן",
      langMenu: "שפת תפריט", backToHebrew: "חזרה לעברית",
      active: "פעיל", langLabel: "שפת תפריט",
      noHeadings: "לא נמצאו כותרות", noAlt: "ללא תיאור", footer: "תוסף זה מסייע בהנגשה ואינו מהווה תחליף לעמידה מלאה בת\"י 5568. פניות:",
      poweredBy: "תוסף נגישות פותח על ידי",
      kbHint: "Tab לניווט · Enter לבחירה · Esc לסגירה"
    },
    en: {
      dir: "ltr", title: "Accessibility", open: "Open accessibility menu", close: "Close menu",
      catVision: "Vision", catNav: "Navigation", catMedia: "Media", catInfo: "Info",
      fontSize: "Text size", fontInc: "Increase text", fontDec: "Decrease text",
      contrastHigh: "High contrast", contrastDark: "Dark mode", contrastLight: "Light mode", contrastInvert: "Invert colors",
      grayscale: "Grayscale", readableFont: "Readable font", pageZoom: "Page zoom",
      lineHeight: "Line spacing", letterSpacing: "Letter spacing",
      keyboardNav: "Keyboard nav", focusRing: "Focus highlight", highlightHeadings: "Highlight headings",
      headingList: "Heading list", readingGuide: "Reading guide", lineMask: "Reading mask", bigCursor: "Large cursor",
      ttsPage: "Read page", ttsStop: "Stop reading", ttsSelect: "Read selection",
      showAlt: "Image descriptions", highlightLinks: "Highlight links", underlineLinks: "Underline links",
      stopAnim: "Stop animations", muteSounds: "Mute sounds",
      resetAll: "Reset all", statement: "Accessibility statement", skipToContent: "Skip to content",
      langMenu: "Menu language", backToHebrew: "Back to Hebrew",
      active: "On", langLabel: "Menu language",
      noHeadings: "No headings found", noAlt: "No description", footer: "This widget assists accessibility but does not guarantee full SI 5568 compliance. Contact:",
      poweredBy: "Accessibility widget by",
      kbHint: "Tab to navigate · Enter to select · Esc to close"
    },
    ru: {
      dir: "ltr", title: "Доступность", open: "Открыть меню", close: "Закрыть",
      catVision: "Отображение", catNav: "Навигация", catMedia: "Медиа", catInfo: "Инфо",
      fontSize: "Размер текста", fontInc: "Увеличить", fontDec: "Уменьшить",
      contrastHigh: "Высокий контраст", contrastDark: "Тёмный фон", contrastLight: "Светлый фон", contrastInvert: "Инверсия",
      grayscale: "Серый", readableFont: "Читаемый шрифт", pageZoom: "Масштаб",
      lineHeight: "Межстрочный", letterSpacing: "Межбуквенный",
      keyboardNav: "Клавиатура", focusRing: "Фокус", highlightHeadings: "Заголовки",
      headingList: "Список заголовков", readingGuide: "Линейка", lineMask: "Маска чтения", bigCursor: "Курсор",
      ttsPage: "Читать страницу", ttsStop: "Стоп", ttsSelect: "Читать выделение",
      showAlt: "Alt-тексты", highlightLinks: "Ссылки", underlineLinks: "Подчёркивание",
      stopAnim: "Стоп анимация", muteSounds: "Без звука",
      resetAll: "Сброс", statement: "Декларация", skipToContent: "К содержимому",
      langMenu: "Язык меню", backToHebrew: "Вернуть иврит",
      active: "Вкл", langLabel: "Язык меню",
      noHeadings: "Заголовков нет", noAlt: "Без описания", footer: "Виджет не гарантирует полное соответствие стандарту 5568. Контакт:",
      poweredBy: "Виджет доступности от",
      kbHint: "Tab — навигация · Enter — выбор · Esc — закрыть"
    }
  };

  var defaultState = {
    lang: document.documentElement.lang === "ru" ? "ru" : "he", fontStep: 0, zoomStep: 0, lineHeightStep: 0, letterSpacingStep: 0,
    contrast: "normal", grayscale: false, readableFont: false, underlineLinks: false,
    highlightLinks: false, highlightHeadings: false, stopAnimations: false, bigCursor: false,
    readingGuide: false, lineMask: false, keyboardNav: false, focusRing: false,
    showAlt: false, muteSounds: false, headingsOpen: false
  };

  var state = loadState();
  var speech = window.speechSynthesis;
  var speaking = false;
  var altTooltips = [];

  function t() { return I18N[state.lang] || I18N.he; }

  function buildDeveloperUrl() {
    var base = (cfg.developerUrl || "https://profitmedia.co.il").replace(/\/+$/, "");
    var campaign = encodeURIComponent(cfg.developerUtm || cfg.clientId || "widjet_nagish");
    var q = "utm_source=accessibility_widget&utm_medium=referral&utm_campaign=" + campaign;
    return base + (base.indexOf("?") >= 0 ? "&" : "?") + q;
  }

  function trackEvent(type) {
    if (!cfg.clientId || !cfg.beaconUrl) return;
    try {
      var payload = JSON.stringify({
        clientId: cfg.clientId,
        event: type,
        host: location.hostname
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(cfg.beaconUrl, new Blob([payload], { type: "application/json" }));
      } else {
        fetch(cfg.beaconUrl, {
          method: "POST",
          body: payload,
          headers: { "Content-Type": "application/json" },
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, defaultState);
      return Object.assign({}, defaultState, JSON.parse(raw));
    } catch (e) { return Object.assign({}, defaultState); }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function announce(msg) {
    var live = host.querySelector("#pm-a11y-live");
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = msg; }, 20);
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function isWidget(el) {
    return el && (el.id === ROOT_ID || el.closest && el.closest("#" + ROOT_ID));
  }

  /* ── Shadow host ── */
  var host = document.createElement("div");
  host.id = ROOT_ID;
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", "Accessibility widget");
  var shadow = host.attachShadow({ mode: "open" });

  var globalCss = document.createElement("style");
  globalCss.id = ROOT_ID + "-global";
  globalCss.textContent =
    "html.pm-a11y-grayscale body{filter:grayscale(100%)!important}" +
    "html.pm-a11y-invert body{filter:invert(1) hue-rotate(180deg)!important}" +
    "html.pm-a11y-invert body img,html.pm-a11y-invert body video,html.pm-a11y-invert body picture{filter:invert(1) hue-rotate(180deg)!important}" +
    "html.pm-a11y-contrast-dark body{background:#121212!important;color:#f0f0f0!important}" +
    "html.pm-a11y-contrast-dark body a{color:#7eb8ff!important}" +
    "html.pm-a11y-contrast-light body{background:#fff!important;color:#111!important}" +
    "html.pm-a11y-contrast-light body a{color:#0056b3!important}" +
    "html.pm-a11y-contrast-high body{background:#000!important;color:#fff!important}" +
    "html.pm-a11y-contrast-high body a{color:#ff0!important;text-decoration:underline!important}" +
    "html.pm-a11y-contrast-high body button,html.pm-a11y-contrast-high body input,html.pm-a11y-contrast-high body select,html.pm-a11y-contrast-high body textarea{background:#000!important;color:#fff!important;border:2px solid #fff!important}" +
    "html.pm-a11y-readable body,html.pm-a11y-readable body *:not(#" + ROOT_ID + "):not(#" + ROOT_ID + " *){font-family:Arial,Helvetica,sans-serif!important}" +
    "html.pm-a11y-underline body a{text-decoration:underline!important;text-underline-offset:3px!important}" +
    "html.pm-a11y-highlight a{outline:3px solid #ff9800!important;background:#fff8e1!important;color:#000!important}" +
    "html.pm-a11y-headings h1,html.pm-a11y-headings h2,html.pm-a11y-headings h3,html.pm-a11y-headings h4,html.pm-a11y-headings h5,html.pm-a11y-headings h6{outline:3px dashed " + cfg.brandColor + "!important;outline-offset:4px!important;background:rgba(23,0,80,.08)!important}" +
    "html.pm-a11y-stopanim body *,html.pm-a11y-stopanim body *::before,html.pm-a11y-stopanim body *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}" +
    "html.pm-a11y-bigcursor,html.pm-a11y-bigcursor body,html.pm-a11y-bigcursor body *{cursor:url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 24 24\"><path fill=\"%23170050\" stroke=\"%23fff\" stroke-width=\"1\" d=\"M2 2 L2 20 L7 15 L10 22 L13 21 L10 14 L17 14 Z\"/></svg>') 0 0,auto!important}" +
    "html.pm-a11y-focusring *:focus{outline:3px solid " + cfg.brandColor + "!important;outline-offset:3px!important;box-shadow:0 0 0 4px rgba(23,0,80,.25)!important}" +
    "html.pm-a11y-keyboardnav a,html.pm-a11y-keyboardnav button,html.pm-a11y-keyboardnav input,html.pm-a11y-keyboardnav select,html.pm-a11y-keyboardnav textarea,html.pm-a11y-keyboardnav [tabindex]{scroll-margin-top:80px!important}" +
    "html.pm-a11y-lh-1 body{line-height:1.9!important}html.pm-a11y-lh-2 body{line-height:2.3!important}html.pm-a11y-lh-3 body{line-height:2.7!important}" +
    "html.pm-a11y-ls-1 body,html.pm-a11y-ls-1 body *:not(#" + ROOT_ID + "):not(#" + ROOT_ID + " *){letter-spacing:.08em!important;word-spacing:.12em!important}" +
    "html.pm-a11y-ls-2 body,html.pm-a11y-ls-2 body *:not(#" + ROOT_ID + "):not(#" + ROOT_ID + " *){letter-spacing:.15em!important;word-spacing:.2em!important}" +
    "html.pm-a11y-ls-3 body,html.pm-a11y-ls-3 body *:not(#" + ROOT_ID + "):not(#" + ROOT_ID + " *){letter-spacing:.22em!important;word-spacing:.28em!important}" +
    "html.pm-a11y-muted audio,html.pm-a11y-muted video{volume:0!important}" +
    ".pm-a11y-alt-tip{position:absolute;z-index:2147482000;background:#111;color:#fff;padding:6px 10px;border-radius:6px;font:13px Arial,sans-serif;max-width:260px;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.3)}" +
    ".pm-a11y-alt-tip.missing{background:#c62828}" +
    "#" + GUIDE_ID + "{position:fixed;left:0;right:0;height:44px;background:rgba(255,235,59,.35);border-top:2px solid #ffeb3b;border-bottom:2px solid #ffeb3b;z-index:2147482999;pointer-events:none;display:none}" +
    "#" + MASK_ID + "{position:fixed;inset:0;z-index:2147482998;pointer-events:none;display:none;background:linear-gradient(to bottom,rgba(0,0,0,.75) 0,rgba(0,0,0,.75) calc(50% - 60px),transparent calc(50% - 60px),transparent calc(50% + 60px),rgba(0,0,0,.75) calc(50% + 60px),rgba(0,0,0,.75) 100%)}";

  var shadowCss = document.createElement("style");
  shadowCss.textContent =
    ":host{all:initial;font-family:Arial,Helvetica,sans-serif}" +
    "*{box-sizing:border-box}" +
    ".pm-skip{position:fixed;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;z-index:2147483647}" +
    ".pm-skip:focus{left:16px;top:16px;width:auto;height:auto;padding:10px 16px;background:" + cfg.brandColor + ";color:#fff;border-radius:8px;font-size:16px;text-decoration:none;outline:2px solid #fff;outline-offset:2px}" +
    ".pm-fab{position:fixed;bottom:20px;z-index:2147483000;width:52px;height:52px;padding:0;border-radius:50%;background:" + cfg.brandColor + ";color:#fff;border:none;box-shadow:0 3px 12px rgba(0,0,0,.28);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .2s,background .2s,box-shadow .2s;line-height:1}" +
    ".pm-fab:hover,.pm-fab:focus{transform:scale(1.06);background:" + cfg.brandColorHover + ";box-shadow:0 4px 16px rgba(0,0,0,.32);outline:none}" +
    ".pm-fab:focus-visible{box-shadow:0 0 0 2px #fff,0 4px 16px rgba(0,0,0,.32)}" +
    ".pm-fab-icon{display:flex;align-items:center;justify-content:center;line-height:1;width:100%;height:100%}" +
    ".pm-fab-icon svg{width:34px;height:34px;fill:#fff;display:block}" +
    ".pm-panel{position:fixed;bottom:96px;z-index:2147483000;width:370px;max-width:94vw;max-height:82vh;background:#fff;color:#1a1a1a;border-radius:16px;box-shadow:0 12px 48px rgba(0,0,0,.22);display:none;flex-direction:column;overflow:hidden}" +
    ".pm-panel.open{display:flex}" +
    "#pm-a11y-panel-inner{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}" +
    ".pm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 16px;background:" + cfg.brandColor + ";color:#fff}" +
    ".pm-head-info{flex:1;min-width:0}" +
    ".pm-head h2{margin:0;font-size:18px;font-weight:700}" +
    ".pm-head .pm-kb{font-size:11px;opacity:.85;display:block;margin-top:2px;font-weight:400}" +
    ".pm-close{flex-shrink:0;width:32px;height:32px;padding:0;margin:0;background:transparent;border:none;color:#fff;border-radius:8px;cursor:pointer;font-size:26px;line-height:1;display:flex;align-items:center;justify-content:center;align-self:flex-start}" +
    ".pm-close:hover,.pm-close:focus{background:rgba(255,255,255,.18);outline:2px solid rgba(255,255,255,.85);outline-offset:1px}" +
    ".pm-body{overflow-y:auto;padding:10px 12px 12px;flex:1}" +
    ".pm-cat{margin-bottom:8px;border:1px solid #e8ecf0;border-radius:12px;overflow:hidden;background:#fafbfc}" +
    ".pm-cat-h{display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;background:#f0f4f8;border:none;cursor:pointer;font-size:14px;font-weight:700;color:#1a1a1a;text-align:inherit}" +
    ".pm-cat-h:hover,.pm-cat-h:focus{background:#e3eaf2;outline:none}" +
    ".pm-cat-h[aria-expanded=true]{background:#e8f0fe;color:" + cfg.brandColor + "}" +
    ".pm-cat-ico{font-size:18px;line-height:1;width:24px;text-align:center}" +
    ".pm-cat-arrow{margin-inline-start:auto;transition:transform .2s;font-size:12px}" +
    ".pm-cat-h[aria-expanded=true] .pm-cat-arrow{transform:rotate(180deg)}" +
    ".pm-grid{display:none;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px}" +
    ".pm-cat-h[aria-expanded=true]+.pm-grid{display:grid}" +
    ".pm-tile{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:1px solid #e0e4ea;border-radius:12px;background:#fff;cursor:pointer;font-size:11px;line-height:1.25;text-align:center;color:#333;min-height:88px;transition:border-color .15s,background .15s,box-shadow .15s}" +
    ".pm-tile:hover,.pm-tile:focus{border-color:" + cfg.brandColor + ";outline:none;box-shadow:0 2px 8px rgba(23,0,80,.12)}" +
    ".pm-tile.active{background:#e8f0fe;border-color:" + cfg.brandColor + ";color:" + cfg.brandColor + ";font-weight:600}" +
    ".pm-tile svg{width:26px;height:26px;fill:currentColor;flex-shrink:0}" +
    ".pm-tile .pm-badge{position:absolute;top:4px;inset-inline-end:4px;background:" + cfg.brandColor + ";color:#fff;font-size:9px;padding:1px 5px;border-radius:8px}" +
    ".pm-stepper{display:flex;align-items:center;justify-content:center;gap:6px;padding:8px 10px 10px;border-top:1px solid #e8ecf0;background:#fff}" +
    ".pm-stepper button{width:32px;height:32px;border:1px solid " + cfg.brandColor + ";background:#fff;color:" + cfg.brandColor + ";border-radius:8px;cursor:pointer;font-size:18px;font-weight:700;line-height:1}" +
    ".pm-stepper button:hover,.pm-stepper button:focus{background:#e8f0fe;outline:2px solid " + cfg.brandColor + ";outline-offset:1px}" +
    ".pm-stepper span{font-size:13px;font-weight:600;min-width:52px;text-align:center;color:#555}" +
    ".pm-headings{list-style:none;margin:0;padding:0 10px 10px;max-height:160px;overflow-y:auto}" +
    ".pm-headings li{margin:0;padding:0}" +
    ".pm-headings button{width:100%;text-align:inherit;border:none;background:#fff;padding:7px 8px;border-radius:8px;cursor:pointer;font-size:12px;color:#333;margin-bottom:4px}" +
    ".pm-headings button:hover,.pm-headings button:focus{background:#e8f0fe;outline:2px solid " + cfg.brandColor + "}" +
    ".pm-lang-wrap{padding:8px 12px 7px;border-bottom:1px solid #e8ecf0;background:#f7f9fc;flex-shrink:0}" +
    ".pm-lang-title{font-size:11px;font-weight:700;color:#555;margin-bottom:5px}" +
    ".pm-lang-chips{display:flex;flex-wrap:wrap;gap:5px}" +
    ".pm-lang-chip{padding:5px 10px;border:1px solid #d0d7de;border-radius:16px;background:#fff;cursor:pointer;font-size:11px;font-weight:600;color:#333;transition:all .15s}" +
    ".pm-lang-chip:hover,.pm-lang-chip:focus{border-color:" + cfg.brandColor + ";color:" + cfg.brandColor + ";outline:none}" +
    ".pm-lang-chip.active{background:" + cfg.brandColor + ";color:#fff;border-color:" + cfg.brandColor + "}" +
    ".pm-foot{padding:10px 14px;font-size:10px;color:#666;text-align:center;border-top:1px solid #eee;line-height:1.5;background:#fff;flex-shrink:0}" +
    ".pm-foot a{color:" + cfg.brandColor + "}" +
    ".pm-brand{padding:14px 16px;background:" + cfg.brandColor + ";color:#fff;text-align:center;font-size:14px;line-height:1.5;flex-shrink:0;border-radius:0 0 16px 16px}" +
    ".pm-brand a{color:#fff;font-weight:700;text-decoration:underline;text-underline-offset:3px}" +
    ".pm-brand a:hover,.pm-brand a:focus{color:#e8f0fe;outline:2px solid #fff;outline-offset:2px}" +
    ".pm-brand span{opacity:.92;font-size:13px}" +
    "@media(max-width:480px){.pm-panel{width:calc(100vw - 16px)!important;max-width:calc(100vw - 16px)!important;bottom:max(84px,env(safe-area-inset-bottom,0px) + 72px)!important;left:8px!important;right:8px!important;max-height:min(78vh, calc(100dvh - 100px))!important;border-radius:14px}.pm-fab{bottom:max(12px,env(safe-area-inset-bottom,0px) + 8px)!important;width:48px!important;height:48px!important}.pm-fab-icon svg{width:28px!important;height:28px!important}.pm-grid{grid-template-columns:repeat(2,1fr)!important;gap:6px;padding:8px}.pm-tile{min-height:74px;padding:8px 4px;font-size:10px}.pm-tile svg{width:22px;height:22px}.pm-head h2{font-size:16px}.pm-body{padding:8px 10px 10px}.pm-brand{border-radius:0 0 14px 14px;padding:12px 14px;font-size:13px}.pm-brand span{font-size:12px}}" +
    "@media(max-width:360px){.pm-lang-chip{padding:6px 9px;font-size:11px}.pm-grid{gap:5px}}" +
    ".pm-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}" +
    ".pm-reset-row{padding:0 12px 10px}" +
    ".pm-reset{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border:none;border-radius:10px;background:#f0f4f8;color:#333;font-size:13px;font-weight:600;cursor:pointer}" +
    ".pm-reset:hover,.pm-reset:focus{background:#e0e8f0;outline:2px solid " + cfg.brandColor + "}" +
    ".pm-reset svg{width:18px;height:18px;fill:currentColor}";

  shadow.appendChild(shadowCss);

  var skipLink = document.createElement("a");
  skipLink.className = "pm-skip";
  skipLink.href = "#pm-a11y-main-content";
  var live = document.createElement("div");
  live.id = "pm-a11y-live";
  live.className = "pm-live";
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  var fab = document.createElement("button");
  fab.className = "pm-fab";
  fab.type = "button";
  fab.innerHTML = '<span class="pm-fab-icon" aria-hidden="true">' + ICONS.accessibilityFab + '</span>';
  fab.setAttribute("aria-label", "פתיחת תפריט נגישות");
  fab.setAttribute("title", "נגישות");
  var panel = document.createElement("div");
  panel.className = "pm-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "pm-a11y-title");

  shadow.appendChild(skipLink);
  shadow.appendChild(live);
  shadow.appendChild(fab);
  shadow.appendChild(panel);

  var guide = document.createElement("div");
  guide.id = GUIDE_ID;
  guide.setAttribute("aria-hidden", "true");

  var mask = document.createElement("div");
  mask.id = MASK_ID;
  mask.setAttribute("aria-hidden", "true");

  function langChipsHtml() {
    return MENU_LANGS.map(function (l) {
      var active = state.lang === l.code;
      return '<button type="button" class="pm-lang-chip' + (active ? " active" : "") + '" data-lang="' + l.code + '" aria-pressed="' + active + '">' + l.label + '</button>';
    }).join("");
  }

  function applyPosition() {
    var right = cfg.position === "bottom-right";
    fab.style.left = right ? "auto" : "20px";
    fab.style.right = right ? "20px" : "auto";
    panel.style.left = right ? "auto" : "20px";
    panel.style.right = right ? "20px" : "auto";
  }

  function tile(id, icon, label, active, badge) {
    return '<button type="button" class="pm-tile' + (active ? " active" : "") + '" data-tile="' + id + '" aria-pressed="' + (active ? "true" : "false") + '">' +
      (badge ? '<span class="pm-badge">' + badge + '</span>' : "") +
      icon + '<span>' + label + '</span></button>';
  }

  function stepper(id, label, val) {
    return '<div class="pm-stepper" data-stepper="' + id + '">' +
      '<button type="button" data-step-dec="' + id + '" aria-label="' + label + ' −">−</button>' +
      '<span>' + val + '</span>' +
      '<button type="button" data-step-inc="' + id + '" aria-label="' + label + ' +">+</button></div>';
  }

  function getCatExpanded() {
    var map = { vision: true, nav: true, media: true, info: false };
    panel.querySelectorAll(".pm-cat-h").forEach(function (h) {
      var k = h.getAttribute("data-cat");
      if (k) map[k] = h.getAttribute("aria-expanded") === "true";
    });
    return map;
  }

  function langSectionHtml(tr) {
    return '<div class="pm-lang-wrap">' +
      '<div class="pm-lang-title">' + tr.langMenu + '</div>' +
      '<div class="pm-lang-chips" role="group" aria-label="' + tr.langMenu + '">' + langChipsHtml() + '</div>' +
    '</div>';
  }

  function brandFooterHtml(tr) {
    if (cfg.showBranding === false) return "";
    return '<div class="pm-brand" role="contentinfo">' +
      '<span>' + tr.poweredBy + ' </span>' +
      '<a href="' + buildDeveloperUrl() + '" target="_blank" rel="noopener noreferrer">' + cfg.developerName + '</a>' +
    '</div>';
  }

  function renderPanel() {
    var tr = t();
    var cats = getCatExpanded();
    panel.setAttribute("dir", tr.dir);
    skipLink.textContent = tr.skipToContent;
    fab.setAttribute("aria-expanded", panel.classList.contains("open") ? "true" : "false");
    fab.setAttribute("aria-controls", "pm-a11y-panel-inner");

    var fontBadge = state.fontStep !== 0 ? String(state.fontStep) : "";
    var zoomBadge = state.zoomStep !== 0 ? String(state.zoomStep) : "";

    panel.innerHTML =
      '<div id="pm-a11y-panel-inner">' +
      '<header class="pm-head">' +
        '<div class="pm-head-info"><h2 id="pm-a11y-title">' + tr.title + '</h2><span class="pm-kb">' + tr.kbHint + '</span></div>' +
        '<button type="button" class="pm-close" aria-label="' + tr.close + '">×</button>' +
      '</header>' +
      langSectionHtml(tr) +
      '<div class="pm-body">' +

        '<div class="pm-cat">' +
          '<button type="button" class="pm-cat-h" aria-expanded="' + cats.vision + '" data-cat="vision">' +
            '<span class="pm-cat-ico">👁</span>' + tr.catVision + '<span class="pm-cat-arrow">▼</span></button>' +
          '<div class="pm-grid">' +
            tile("font-dec", ICONS.font, tr.fontDec) +
            tile("font-inc", ICONS.font, tr.fontInc, false, fontBadge) +
            tile("contrast-high", ICONS.contrast, tr.contrastHigh, state.contrast === "high") +
            tile("contrast-dark", ICONS.contrast, tr.contrastDark, state.contrast === "dark") +
            tile("contrast-light", ICONS.contrast, tr.contrastLight, state.contrast === "light") +
            tile("contrast-invert", ICONS.invert, tr.contrastInvert, state.contrast === "invert") +
            tile("grayscale", ICONS.gray, tr.grayscale, state.grayscale) +
            tile("readable", ICONS.fontRead, tr.readableFont, state.readableFont) +
            tile("zoom-inc", ICONS.zoom, tr.pageZoom, false, zoomBadge) +
          '</div>' +
          stepper("font", tr.fontSize, state.fontStep, -3, 5) +
        '</div>' +

        '<div class="pm-cat">' +
          '<button type="button" class="pm-cat-h" aria-expanded="' + cats.nav + '" data-cat="nav">' +
            '<span class="pm-cat-ico">🧭</span>' + tr.catNav + '<span class="pm-cat-arrow">▼</span></button>' +
          '<div class="pm-grid">' +
            tile("keyboard", ICONS.keyboard, tr.keyboardNav, state.keyboardNav) +
            tile("focus", ICONS.focus, tr.focusRing, state.focusRing) +
            tile("headings-hl", ICONS.headings, tr.highlightHeadings, state.highlightHeadings) +
            tile("headings-list", ICONS.headings, tr.headingList, state.headingsOpen) +
            tile("guide", ICONS.guide, tr.readingGuide, state.readingGuide) +
            tile("mask", ICONS.mask, tr.lineMask, state.lineMask) +
            tile("cursor", ICONS.cursor, tr.bigCursor, state.bigCursor) +
            tile("spacing-lh", ICONS.spacing, tr.lineHeight, state.lineHeightStep > 0, state.lineHeightStep || "") +
            tile("spacing-ls", ICONS.spacing, tr.letterSpacing, state.letterSpacingStep > 0, state.letterSpacingStep || "") +
          '</div>' +
          (state.headingsOpen ? '<ul class="pm-headings" data-headings-list></ul>' : '') +
        '</div>' +

        '<div class="pm-cat">' +
          '<button type="button" class="pm-cat-h" aria-expanded="' + cats.media + '" data-cat="media">' +
            '<span class="pm-cat-ico">🔊</span>' + tr.catMedia + '<span class="pm-cat-arrow">▼</span></button>' +
          '<div class="pm-grid">' +
            tile("tts-page", ICONS.tts, speaking ? tr.ttsStop : tr.ttsPage, speaking) +
            tile("tts-select", ICONS.tts, tr.ttsSelect) +
            tile("alt", ICONS.alt, tr.showAlt, state.showAlt) +
            tile("links-hl", ICONS.links, tr.highlightLinks, state.highlightLinks) +
            tile("links-ul", ICONS.links, tr.underlineLinks, state.underlineLinks) +
            tile("anim", ICONS.anim, tr.stopAnim, state.stopAnimations) +
            tile("mute", ICONS.mute, tr.muteSounds, state.muteSounds) +
          '</div>' +
        '</div>' +

        '<div class="pm-cat">' +
          '<button type="button" class="pm-cat-h" aria-expanded="' + cats.info + '" data-cat="info">' +
            '<span class="pm-cat-ico">ℹ️</span>' + tr.catInfo + '<span class="pm-cat-arrow">▼</span></button>' +
          '<div class="pm-grid">' +
            tile("statement", ICONS.statement, tr.statement) +
            tile("reset", ICONS.reset, tr.resetAll) +
          '</div>' +
        '</div>' +

      '</div>' +
      '<div class="pm-reset-row"><button type="button" class="pm-reset" data-tile="reset-all">' + ICONS.reset + tr.resetAll + '</button></div>' +
      '<footer class="pm-foot">' + tr.footer + ' <a href="mailto:' + cfg.contactEmail + '">' + cfg.contactEmail + '</a> · <a href="' + cfg.statementUrl + '">' + tr.statement + '</a></footer>' +
      brandFooterHtml(tr) +
      '</div>';

    if (state.headingsOpen) populateHeadings();
  }

  function populateHeadings() {
    var list = panel.querySelector("[data-headings-list]");
    if (!list) return;
    list.innerHTML = "";
    var heads = document.querySelectorAll("h1,h2,h3,h4,h5,h6");
    if (!heads.length) {
      list.innerHTML = '<li style="padding:8px;font-size:12px;color:#888">' + t().noHeadings + '</li>';
      return;
    }
    heads.forEach(function (h) {
      if (isWidget(h)) return;
      var lvl = h.tagName[1];
      var txt = (h.textContent || "").trim().slice(0, 70);
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.style.paddingInlineStart = ((parseInt(lvl, 10) - 1) * 10 + 8) + "px";
      btn.textContent = "H" + lvl + ": " + txt;
      btn.addEventListener("click", function () {
        h.scrollIntoView({ behavior: "smooth", block: "center" });
        try { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } catch (e) {}
        h.style.outline = "3px solid " + cfg.brandColor;
        setTimeout(function () { h.style.outline = ""; }, 2000);
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function applyScales() {
    var html = document.documentElement;
    var total = (1 + state.fontStep * 0.1) * (1 + state.zoomStep * 0.05);
    if (Math.abs(total - 1) < 0.001) {
      html.style.zoom = "";
      html.style.fontSize = "";
      html.style.transform = "";
      html.style.transformOrigin = "";
      html.style.width = "";
    } else {
      html.style.zoom = String(total);
      html.style.fontSize = (total * 100) + "%";
      if (!html.style.zoom) {
        html.style.transform = "scale(" + total + ")";
        html.style.transformOrigin = "top left";
        html.style.width = (100 / total) + "%";
      } else {
        html.style.transform = "";
        html.style.transformOrigin = "";
        html.style.width = "";
      }
    }
  }

  function clearAltTips() {
    altTooltips.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    altTooltips = [];
  }

  function applyAltTips() {
    clearAltTips();
    if (!state.showAlt) return;
    document.querySelectorAll("img").forEach(function (img) {
      if (isWidget(img)) return;
      var rect = img.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      var tip = document.createElement("div");
      tip.className = "pm-a11y-alt-tip" + (img.alt ? "" : " missing");
      tip.textContent = img.alt || t().noAlt;
      tip.style.left = (rect.left + window.scrollX) + "px";
      tip.style.top = (rect.top + window.scrollY + rect.height + 4) + "px";
      document.body.appendChild(tip);
      altTooltips.push(tip);
    });
  }

  function applyMute() {
    document.querySelectorAll("audio,video").forEach(function (el) {
      if (isWidget(el)) return;
      el.muted = state.muteSounds;
    });
  }

  function applyState() {
    var html = document.documentElement;
    applyScales();

    html.classList.remove("pm-a11y-contrast-dark", "pm-a11y-contrast-light", "pm-a11y-contrast-high", "pm-a11y-invert");
    html.classList.remove("pm-a11y-lh-1", "pm-a11y-lh-2", "pm-a11y-lh-3");
    html.classList.remove("pm-a11y-ls-1", "pm-a11y-ls-2", "pm-a11y-ls-3");

    if (state.contrast === "dark") html.classList.add("pm-a11y-contrast-dark");
    if (state.contrast === "light") html.classList.add("pm-a11y-contrast-light");
    if (state.contrast === "high") html.classList.add("pm-a11y-contrast-high");
    if (state.contrast === "invert") html.classList.add("pm-a11y-invert");
    if (state.lineHeightStep > 0) html.classList.add("pm-a11y-lh-" + state.lineHeightStep);
    if (state.letterSpacingStep > 0) html.classList.add("pm-a11y-ls-" + state.letterSpacingStep);

    html.classList.toggle("pm-a11y-grayscale", state.grayscale);
    html.classList.toggle("pm-a11y-readable", state.readableFont);
    html.classList.toggle("pm-a11y-underline", state.underlineLinks);
    html.classList.toggle("pm-a11y-highlight", state.highlightLinks);
    html.classList.toggle("pm-a11y-headings", state.highlightHeadings);
    html.classList.toggle("pm-a11y-stopanim", state.stopAnimations);
    html.classList.toggle("pm-a11y-bigcursor", state.bigCursor);
    html.classList.toggle("pm-a11y-focusring", state.focusRing);
    html.classList.toggle("pm-a11y-keyboardnav", state.keyboardNav);
    html.classList.toggle("pm-a11y-muted", state.muteSounds);

    guide.style.display = state.readingGuide ? "block" : "none";
    mask.style.display = state.lineMask ? "block" : "none";

    applyAltTips();
    applyMute();

    if (panel.querySelector(".pm-body")) renderPanel();
  }

  function stopTts() {
    if (speech) speech.cancel();
    speaking = false;
  }

  function speakText(text) {
    if (!speech || !text) return;
    stopTts();
    var u = new SpeechSynthesisUtterance(text.slice(0, 8000));
    var langMap = { he: "he-IL", en: "en-US", ru: "ru-RU" };
    u.lang = langMap[state.lang] || "he-IL";
    u.rate = 0.95;
    u.onend = u.onerror = function () { speaking = false; renderPanel(); };
    speaking = true;
    renderPanel();
    speech.speak(u);
  }

  function readPage() {
    if (speaking) { stopTts(); renderPanel(); return; }
    var main = document.querySelector("main,[role=main],#main,#content,article") || document.body;
    var parts = [];
    main.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,a,button").forEach(function (el) {
      if (isWidget(el)) return;
      var txt = (el.textContent || "").trim();
      if (txt.length > 2) parts.push(txt);
    });
    speakText(parts.join(". "));
  }

  function readSelection() {
    var sel = window.getSelection ? window.getSelection().toString().trim() : "";
    if (sel) speakText(sel);
    else announce(t().ttsSelect);
  }

  function ensureMainTarget() {
    var main = document.querySelector("main,[role=main],#main,#content,.main-content,article");
    if (main && !main.id) main.id = "pm-a11y-main-content";
    if (main) skipLink.href = "#" + main.id;
  }

  function openPanel() {
    panel.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    trackEvent("open");
    var c = panel.querySelector(".pm-close");
    if (c) c.focus();
  }

  function closePanel() {
    panel.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
    fab.focus();
  }

  function handleTile(id) {
    switch (id) {
      case "font-inc": state.fontStep = clamp(state.fontStep + 1, -3, 5); break;
      case "font-dec": state.fontStep = clamp(state.fontStep - 1, -3, 5); break;
      case "zoom-inc": state.zoomStep = state.zoomStep >= 4 ? 0 : state.zoomStep + 1; break;
      case "contrast-high": state.contrast = state.contrast === "high" ? "normal" : "high"; if (state.contrast === "high") state.grayscale = false; break;
      case "contrast-dark": state.contrast = state.contrast === "dark" ? "normal" : "dark"; break;
      case "contrast-light": state.contrast = state.contrast === "light" ? "normal" : "light"; break;
      case "contrast-invert": state.contrast = state.contrast === "invert" ? "normal" : "invert"; break;
      case "grayscale": state.grayscale = !state.grayscale; if (state.grayscale) state.contrast = "normal"; break;
      case "readable": state.readableFont = !state.readableFont; break;
      case "keyboard": state.keyboardNav = !state.keyboardNav; break;
      case "focus": state.focusRing = !state.focusRing; break;
      case "headings-hl": state.highlightHeadings = !state.highlightHeadings; break;
      case "headings-list": state.headingsOpen = !state.headingsOpen; break;
      case "guide": state.readingGuide = !state.readingGuide; break;
      case "mask": state.lineMask = !state.lineMask; if (state.lineMask) state.readingGuide = false; break;
      case "cursor": state.bigCursor = !state.bigCursor; break;
      case "spacing-lh": state.lineHeightStep = state.lineHeightStep >= 3 ? 0 : state.lineHeightStep + 1; break;
      case "spacing-ls": state.letterSpacingStep = state.letterSpacingStep >= 3 ? 0 : state.letterSpacingStep + 1; break;
      case "tts-page": readPage(); return;
      case "tts-select": readSelection(); return;
      case "alt": state.showAlt = !state.showAlt; break;
      case "links-hl": state.highlightLinks = !state.highlightLinks; break;
      case "links-ul": state.underlineLinks = !state.underlineLinks; break;
      case "anim": state.stopAnimations = !state.stopAnimations; break;
      case "mute": state.muteSounds = !state.muteSounds; break;
      case "statement": window.open(cfg.statementUrl, "_self"); return;
      case "reset":
      case "reset-all":
        stopTts();
        state = Object.assign({}, defaultState, { lang: state.lang });
        break;
    }
    saveState();
    applyState();
  }

  shadow.addEventListener("click", function (e) {
    var catH = e.target.closest(".pm-cat-h");
    if (catH) {
      var exp = catH.getAttribute("aria-expanded") === "true";
      catH.setAttribute("aria-expanded", exp ? "false" : "true");
      return;
    }
    if (e.target.closest(".pm-close")) { closePanel(); return; }
    if (e.target.closest(".pm-brand a")) { trackEvent("brand_click"); }
    var langBtn = e.target.closest("[data-lang]");
    if (langBtn) {
      state.lang = langBtn.getAttribute("data-lang");
      saveState();
      renderPanel();
      applyState();
      return;
    }
    var stepInc = e.target.closest("[data-step-inc]");
    var stepDec = e.target.closest("[data-step-dec]");
    if (stepInc) {
      if (stepInc.getAttribute("data-step-inc") === "font") state.fontStep = clamp(state.fontStep + 1, -3, 5);
      saveState(); applyState(); return;
    }
    if (stepDec) {
      if (stepDec.getAttribute("data-step-dec") === "font") state.fontStep = clamp(state.fontStep - 1, -3, 5);
      saveState(); applyState(); return;
    }
    var tileEl = e.target.closest("[data-tile]");
    if (tileEl) handleTile(tileEl.getAttribute("data-tile"));
  });

  fab.addEventListener("click", function () {
    panel.classList.contains("open") ? closePanel() : openPanel();
  });

  document.addEventListener("mousemove", function (e) {
    if (state.readingGuide) guide.style.top = (e.clientY - 22) + "px";
    if (state.lineMask) mask.style.background =
      "linear-gradient(to bottom,rgba(0,0,0,.78) 0,rgba(0,0,0,.78) " + (e.clientY - 60) + "px,transparent " + (e.clientY - 60) + "px,transparent " + (e.clientY + 60) + "px,rgba(0,0,0,.78) " + (e.clientY + 60) + "px,rgba(0,0,0,.78) 100%)";
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (panel.classList.contains("open")) { e.preventDefault(); closePanel(); }
      else if (speaking) { stopTts(); renderPanel(); }
    }
    if (e.altKey && e.key.toLowerCase() === "a") { e.preventDefault(); panel.classList.contains("open") ? closePanel() : openPanel(); }
    if (e.altKey && e.key.toLowerCase() === "t") { e.preventDefault(); readPage(); }
  });

  window.addEventListener("resize", function () { if (state.showAlt) applyAltTips(); });

  function init() {
    document.head.appendChild(globalCss);
    document.body.appendChild(host);
    document.body.appendChild(guide);
    document.body.appendChild(mask);
    ensureMainTarget();
    applyPosition();
    renderPanel();
    applyState();
    if (!localStorage.getItem(STORAGE_KEY) && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      state.stopAnimations = true;
      saveState();
      applyState();
    }
    trackEvent("load");
  }

  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);
})();
