(function () {
  'use strict';

  var KEY = 'molitvoslov.settings';
  var POS_KEY = 'molitvoslov.positions';

  var FONTS = [
    { id: 'pt', name: 'PT Serif', css: '"PT Serif", Georgia, serif' },
    { id: 'georgia', name: 'Georgia', css: 'Georgia, serif' },
    { id: 'times', name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
    { id: 'palatino', name: 'Palatino', css: 'Palatino, "Palatino Linotype", serif' },
    { id: 'iowan', name: 'Iowan Old Style', css: '"Iowan Old Style", Georgia, serif' },
    { id: 'sans', name: 'Без засічок (системний)', css: '-apple-system, "Helvetica Neue", Arial, sans-serif' },
    { id: 'avenir', name: 'Avenir Next', css: '"Avenir Next", Avenir, sans-serif' }
  ];

  var LIGHT_COLORS = ['#2b2418', '#000000', '#3a3a3c', '#1d3557', '#4a2c17', '#5b1a12'];
  var DARK_COLORS = ['#e6dcc8', '#ffffff', '#c7c7cc', '#f2d39b', '#bcd4e6', '#ffb4a2'];

  var DEFAULTS = {
    theme: 'auto',
    font: 'pt',
    fontStyle: 'normal',
    fontWeight: '400',
    fontSize: 20,
    lineHeight: 1.6,
    paraSpacing: 0.8,
    sideMargin: 20,
    align: 'left',
    textLight: LIGHT_COLORS[0],
    textDark: DARK_COLORS[0],
    redRubrics: true,
    gender: 'male',
    keepAwake: false
  };

  var settings = load();
  var root = document.documentElement;
  var darkMq = matchMedia('(prefers-color-scheme: dark)');
  var $ = function (s) { return document.querySelector(s); };

  function load() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(settings)); }

  /* ---------- Apply settings ---------- */
  function effectiveTheme() {
    return settings.theme === 'auto' ? (darkMq.matches ? 'dark' : 'light') : settings.theme;
  }
  function apply() {
    var theme = effectiveTheme();
    root.dataset.theme = theme;
    var font = FONTS.find(function (f) { return f.id === settings.font; }) || FONTS[0];
    var s = root.style;
    s.setProperty('--font', font.css);
    s.setProperty('--size', settings.fontSize + 'px');
    s.setProperty('--lh', settings.lineHeight);
    s.setProperty('--para', settings.paraSpacing + 'em');
    s.setProperty('--side', settings.sideMargin + 'px');
    s.setProperty('--fstyle', settings.fontStyle);
    s.setProperty('--fweight', settings.fontWeight);
    s.setProperty('--align', settings.align);
    s.setProperty('--text', theme === 'dark' ? settings.textDark : settings.textLight);
    root.classList.toggle('red', !!settings.redRubrics);
    var bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute('content', bg); });
    updateWakeLock();
  }
  darkMq.addEventListener ? darkMq.addEventListener('change', apply) : darkMq.addListener(apply);

  /* ---------- Settings UI ---------- */
  function buildSettingsUI() {
    var sel = $('#fontSelect');
    FONTS.forEach(function (f) {
      var o = document.createElement('option');
      o.value = f.id; o.textContent = f.name; o.style.fontFamily = f.css;
      sel.appendChild(o);
    });
    buildSwatches('textLight', LIGHT_COLORS, '#f7f2e8');
    buildSwatches('textDark', DARK_COLORS, '#16140f');

    document.querySelectorAll('.seg').forEach(function (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        set(seg.dataset.setting, b.dataset.value);
      });
    });
    document.querySelectorAll('input[type=range][data-setting], select[data-setting]').forEach(function (el) {
      el.addEventListener('input', function () {
        set(el.dataset.setting, el.type === 'range' ? parseFloat(el.value) : el.value);
      });
    });
    document.querySelectorAll('input[type=checkbox][data-setting]').forEach(function (el) {
      el.addEventListener('change', function () { set(el.dataset.setting, el.checked); });
    });
    $('#resetBtn').addEventListener('click', function () {
      settings = Object.assign({}, DEFAULTS); save(); apply(); syncUI();
    });
  }

  function buildSwatches(key, colors, bg) {
    var box = document.querySelector('.swatches[data-setting="' + key + '"]');
    colors.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.value = c; b.style.background = c;
      b.style.boxShadow = 'inset 0 0 0 3px ' + bg;
      b.setAttribute('aria-label', 'Колір ' + c);
      b.addEventListener('click', function () { set(key, c); });
      box.appendChild(b);
    });
    var lab = document.createElement('label');
    lab.className = 'custom'; lab.title = 'Свій колір'; lab.textContent = '+';
    var inp = document.createElement('input');
    inp.type = 'color'; inp.setAttribute('aria-label', 'Свій колір');
    inp.addEventListener('input', function () { set(key, inp.value); });
    lab.appendChild(inp);
    box.appendChild(lab);
  }

  function set(key, value) {
    var old = settings[key];
    settings[key] = value; save(); apply(); syncUI();
    if (key === 'gender' && old !== value && current) { var y = scrollY; renderPrayer(current); scrollTo(0, y); }
  }

  function fmt(key, v) {
    if (key === 'fontSize' || key === 'sideMargin') return v + ' px';
    if (key === 'lineHeight') return '×' + Number(v).toFixed(1);
    if (key === 'paraSpacing') return Number(v).toFixed(1);
    return v;
  }

  function syncUI() {
    document.querySelectorAll('.seg').forEach(function (seg) {
      var v = String(settings[seg.dataset.setting]);
      seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.value === v); });
    });
    document.querySelectorAll('input[type=range][data-setting], select[data-setting]').forEach(function (el) {
      el.value = settings[el.dataset.setting];
    });
    document.querySelectorAll('output[data-out]').forEach(function (o) {
      o.textContent = fmt(o.dataset.out, settings[o.dataset.out]);
    });
    document.querySelectorAll('input[type=checkbox][data-setting]').forEach(function (el) {
      el.checked = !!settings[el.dataset.setting];
    });
    document.querySelectorAll('.swatches').forEach(function (box) {
      var v = String(settings[box.dataset.setting]).toLowerCase();
      var matched = false;
      box.querySelectorAll('button').forEach(function (b) {
        var on = b.dataset.value.toLowerCase() === v; matched = matched || on;
        b.setAttribute('aria-pressed', on);
      });
      var lab = box.querySelector('label.custom');
      lab.setAttribute('aria-pressed', !matched);
      lab.querySelector('input').value = /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000';
      if (!matched) { lab.style.background = v; lab.style.color = 'transparent'; }
      else { lab.style.background = ''; lab.style.color = ''; }
    });
  }

  function openSettings() {
    syncUI();
    $('#settings').hidden = false; $('#sheetBackdrop').hidden = false;
  }
  function closeSettings() { $('#settings').hidden = true; $('#sheetBackdrop').hidden = true; }

  /* ---------- Wake lock ---------- */
  var wakeLock = null;
  function updateWakeLock() {
    var want = settings.keepAwake && !$('#readerView').hidden && document.visibilityState === 'visible';
    if (want && !wakeLock && 'wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then(function (l) {
        wakeLock = l; l.addEventListener('release', function () { wakeLock = null; });
      }).catch(function () {});
    } else if (!want && wakeLock) { wakeLock.release(); wakeLock = null; }
  }
  document.addEventListener('visibilitychange', updateWakeLock);

  /* ---------- Views ---------- */
  var PRAYERS = window.PRAYERS || [];
  var current = null;
  var cameFromList = false;

  function renderList() {
    var ul = $('#prayerList'); ul.innerHTML = '';
    PRAYERS.forEach(function (p) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#/p/' + p.id;
      var span = document.createElement('span');
      span.textContent = p.title;
      if (p.subtitle) {
        var sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = p.subtitle; span.appendChild(sub);
      }
      a.appendChild(span); li.appendChild(a); ul.appendChild(li);
    });
  }

  function renderPrayer(p) {
    var art = $('#reader'); art.innerHTML = '';
    var blocks = p.variants[settings.gender] || p.variants.male;
    var t = document.createElement('h1'); t.className = 'title'; t.textContent = p.title; art.appendChild(t);

    var heads = blocks.filter(function (b) { return b[0] === 'h2'; });
    if (heads.length > 2) {
      var det = document.createElement('details'); det.className = 'toc';
      var sum = document.createElement('summary'); sum.textContent = 'Зміст'; det.appendChild(sum);
      var ol = document.createElement('ol'); det.appendChild(ol);
      art.appendChild(det);
    }
    var n = 0;
    blocks.forEach(function (b) {
      var type = b[0], h = b[1], el;
      if (type === 'h2' || type === 'h3') {
        el = document.createElement(type); el.textContent = h;
        if (type === 'h2' && ol) {
          el.id = 's' + (++n);
          var li = document.createElement('li'), a = document.createElement('a');
          a.href = '#'; a.textContent = h; a.dataset.target = el.id;
          li.appendChild(a); ol.appendChild(li);
        }
      } else {
        el = document.createElement('p');
        if (type === 'rubric') el.className = 'rubric';
        el.innerHTML = h; // static, trusted text bundled with the app
      }
      art.appendChild(el);
    });
    if (ol) ol.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      e.preventDefault(); det.open = false;
      var target = document.getElementById(a.dataset.target);
      var y = target.getBoundingClientRect().top + scrollY - $('.bar').offsetHeight - 8;
      scrollTo({ top: y, behavior: 'smooth' });
    });
    var end = document.createElement('p'); end.className = 'end'; end.textContent = '☦'; art.appendChild(end);
  }

  function positions() { try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch (e) { return {}; } }
  function savePos() {
    if (!current) return;
    var all = positions();
    var max = document.documentElement.scrollHeight - innerHeight;
    all[current.id] = max > 0 ? scrollY / max : 0;
    localStorage.setItem(POS_KEY, JSON.stringify(all));
  }
  var posTimer;
  addEventListener('scroll', function () { clearTimeout(posTimer); posTimer = setTimeout(savePos, 300); }, { passive: true });

  function route() {
    var m = location.hash.match(/^#\/p\/(.+)$/);
    var p = m && PRAYERS.find(function (x) { return x.id === decodeURIComponent(m[1]); });
    if (p) {
      cameFromList = current === null && !$('#listView').hidden && $('#prayerList').children.length > 0 && routedOnce;
      current = p;
      renderPrayer(p);
      $('#listView').hidden = true; $('#readerView').hidden = false; $('#backBtn').hidden = false;
      $('#barTitle').textContent = p.short || p.title;
      document.title = p.title;
      var frac = positions()[p.id] || 0;
      requestAnimationFrame(function () {
        scrollTo(0, frac * (document.documentElement.scrollHeight - innerHeight));
      });
    } else {
      current = null;
      $('#listView').hidden = false; $('#readerView').hidden = true; $('#backBtn').hidden = true;
      $('#barTitle').textContent = 'Молитвослов';
      document.title = 'Молитвослов';
      scrollTo(0, 0);
    }
    routedOnce = true;
    updateWakeLock();
  }
  var routedOnce = false;

  /* ---------- Init ---------- */
  buildSettingsUI();
  apply();
  renderList();
  route();
  addEventListener('hashchange', route);
  $('#backBtn').addEventListener('click', function () {
    if (cameFromList) history.back();
    else location.hash = '#/';
  });
  $('#settingsBtn').addEventListener('click', openSettings);
  $('#settingsClose').addEventListener('click', closeSettings);
  $('#sheetBackdrop').addEventListener('click', closeSettings);

  if ('serviceWorker' in navigator) {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
