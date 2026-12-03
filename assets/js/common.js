/* ==========================================================================
   AutoCalc Hub — shared browser helpers
   Loaded on every page with `defer`. No dependencies, no tracking.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  function $(selector, scope) { return (scope || doc).querySelector(selector); }
  function $$(selector, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(selector)); }

  /* ------------------------------------------------------------- Theme -- */
  var THEME_KEY = 'ach-theme';
  var themeBtn = $('[data-theme-toggle]');

  function paintTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  paintTheme(localStorage.getItem(THEME_KEY) ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* private mode */ }
      paintTheme(next);
    });
  }

  /* ----------------------------------------------------- Cookie consent -- */
  var CONSENT_KEY = 'ach-cookie-consent';
  var banner = $('[data-cookie-banner]');

  function consentValue() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }

  function showBanner() {
    if (banner) { banner.hidden = false; }
  }

  if (banner && !consentValue()) { showBanner(); }

  $$('[data-cookie-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      try { localStorage.setItem(CONSENT_KEY, btn.getAttribute('data-cookie-action')); } catch (e) { /* ignore */ }
      if (banner) { banner.hidden = true; }
      if (window.AutoCalc) { window.AutoCalc.toast('Cookie preferences saved.'); }
    });
  });

  $$('[data-cookie-reset]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      try { localStorage.removeItem(CONSENT_KEY); } catch (e) { /* ignore */ }
      showBanner();
    });
  });

  /* --------------------------------------------------------------- Year -- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* -------------------------------------------------------- Home search -- */
  var searchInput = $('#calcSearch');
  if (searchInput) {
    var cards = $$('[data-calc-card]');
    var searchStatus = $('#searchStatus');
    var searchEmpty = $('#searchEmpty');

    var filterCards = function () {
      var term = searchInput.value.trim().toLowerCase();
      var visible = 0;

      cards.forEach(function (card) {
        var haystack = (card.getAttribute('data-tags') || '') + ' ' + card.textContent;
        var match = !term || haystack.toLowerCase().indexOf(term) !== -1;
        card.hidden = !match;
        if (match) { visible += 1; }
      });

      if (searchStatus) {
        searchStatus.textContent = term
          ? visible + (visible === 1 ? ' calculator matches ' : ' calculators match ') + '“' + searchInput.value.trim() + '”'
          : 'Showing all ' + visible + ' calculators.';
      }
      if (searchEmpty) { searchEmpty.classList.toggle('is-visible', visible === 0); }
    };

    searchInput.addEventListener('input', filterCards);
    filterCards();
  }

  /* --------------------------------------------------------------- Units -- */
  var UNITS_KEY = 'ach-units';

  function getUnits() {
    try { return localStorage.getItem(UNITS_KEY) === 'metric' ? 'metric' : 'us'; } catch (e) { return 'us'; }
  }

  function setUnits(units) {
    try { localStorage.setItem(UNITS_KEY, units); } catch (e) { /* ignore */ }
  }

  function paintUnits(units) {
    $$('[data-unit-group]').forEach(function (group) {
      $$('button[data-unit]', group).forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-unit') === units ? 'true' : 'false');
      });
    });
  }

  function onUnitChange(callback) {
    $$('[data-unit-group]').forEach(function (group) {
      group.addEventListener('click', function (event) {
        var btn = event.target.closest('button[data-unit]');
        if (!btn) { return; }
        var units = btn.getAttribute('data-unit');
        setUnits(units);
        paintUnits(units);
        callback(units);
      });
    });
  }

  /* ------------------------------------------------------------- Numbers -- */
  function num(value) {
    if (typeof value === 'number') { return isFinite(value) ? value : 0; }
    var cleaned = String(value == null ? '' : value).replace(/,/g, '').replace(/[^0-9.\-]/g, '');
    var parsed = parseFloat(cleaned);
    return isFinite(parsed) ? parsed : 0;
  }

  // Cache one formatter per digit count: building a NumberFormat on every
  // result row is noticeably slow on low-end phones.
  var numberFormats = {};

  function numberFormat(digits) {
    if (!numberFormats[digits]) {
      numberFormats[digits] = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      });
    }
    return numberFormats[digits];
  }

  function fmt(value, digits) {
    if (!isFinite(value)) { return '—'; }
    return numberFormat(typeof digits === 'number' ? digits : 2).format(value);
  }

  function money(value, digits) {
    if (!isFinite(value)) { return '—'; }
    var d = typeof digits === 'number' ? digits : 2;
    return (value < 0 ? '-$' : '$') + numberFormat(d).format(Math.abs(value));
  }

  function pct(value, digits) {
    return fmt(value, typeof digits === 'number' ? digits : 1) + '%';
  }

  function setText(id, text) {
    var el = doc.getElementById(id);
    if (el) { el.textContent = text; }
  }

  function setHTML(id, html) {
    var el = doc.getElementById(id);
    if (el) { el.innerHTML = html; }
  }

  /* ----------------------------------------------------------------- URL -- */
  var query = new URLSearchParams(window.location.search);

  function getParam(name) { return query.get(name); }

  function numbersFromQuery(map) {
    Object.keys(map).forEach(function (id) {
      var raw = query.get(id);
      if (raw === null) { return; }
      var input = doc.getElementById(id);
      if (input && input.type !== 'checkbox') { input.value = raw; }
    });
  }

  /* --------------------------------------------------------------- Toast -- */
  var toastEl = null;
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  /* --------------------------------------------------------- Clipboard -- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        toast('Copied to clipboard.');
      }).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    var area = doc.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    doc.body.appendChild(area);
    area.select();
    try { doc.execCommand('copy'); toast('Copied to clipboard.'); }
    catch (e) { window.prompt('Copy this text:', text); }
    doc.body.removeChild(area);
  }

  /* --------------------------------------------------------------- Share -- */
  function shareLink(params) {
    var url = new URL(window.location.href);
    var search = new URLSearchParams();
    Object.keys(params).forEach(function (key) {
      var value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    });
    url.search = search.toString();
    history.replaceState(null, '', url.toString());
    var link = url.toString();
    return copyText(link).then(function () {
      toast('Link with your values copied — share or bookmark it.');
    });
  }

  /* ----------------------------------------------------------- Form glue -- */
  function bind(formId, compute) {
    var form = doc.getElementById(formId);
    if (!form) { return; }
    form.addEventListener('input', compute);
    form.addEventListener('change', compute);
    form.addEventListener('submit', function (event) { event.preventDefault(); compute(); });
    form.addEventListener('reset', function () { window.setTimeout(compute, 0); });
  }

  /* --------------------------------------------------------------- API -- */
  window.AutoCalc = {
    $: $,
    $$: $$,
    num: num,
    fmt: fmt,
    money: money,
    pct: pct,
    setText: setText,
    setHTML: setHTML,
    getParam: getParam,
    numbersFromQuery: numbersFromQuery,
    toast: toast,
    copyText: copyText,
    shareLink: shareLink,
    bind: bind,
    getUnits: getUnits,
    setUnits: setUnits,
    paintUnits: paintUnits,
    onUnitChange: onUnitChange
  };
})();
