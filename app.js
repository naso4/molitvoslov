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

  // Dark theme backgrounds: [page, cards/panels, lines]
  var DARK_BGS = {
    graphite: ['#262420', '#302d28', '#45403a'],
    warm:     ['#2c251d', '#372f25', '#4c4134'],
    slate:    ['#272b31', '#31363d', '#474e57'],
    navy:     ['#1f2533', '#29303f', '#3d4659'],
    deep:     ['#16140f', '#1f1c16', '#342f26']
  };

  var DEFAULTS = {
    theme: 'auto',
    font: 'pt',
    fontStyle: 'normal',
    fontWeight: '400',
    fontSize: 20,
    lineHeight: 1.6,
    paraSpacing: 0.8,
    sideMargin: 20,
    align: 'justify',
    textLight: LIGHT_COLORS[0],
    textDark: DARK_COLORS[0],
    darkBg: 'graphite',
    redRubrics: true,
    gender: 'male',
    calendar: 'old',
    keepAwake: false
  };

  var settings = load();
  var root = document.documentElement;
  var darkMq = matchMedia('(prefers-color-scheme: dark)');
  var $ = function (s) { return document.querySelector(s); };

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      if (!saved.v) { delete saved.align; saved.v = 2; } // new default: justified text
      return Object.assign({}, DEFAULTS, saved);
    }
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
    var dbg = DARK_BGS[settings.darkBg] || DARK_BGS.graphite;
    ['--bg', '--surface', '--line'].forEach(function (v, i) {
      if (theme === 'dark') s.setProperty(v, dbg[i]); else s.removeProperty(v);
    });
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
    var bgBox = document.querySelector('.swatches[data-setting="darkBg"]');
    Object.keys(DARK_BGS).forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.value = k; b.style.background = DARK_BGS[k][0];
      b.style.boxShadow = 'inset 0 0 0 9px ' + DARK_BGS[k][1];
      b.setAttribute('aria-label', 'Фон ' + k);
      b.addEventListener('click', function () { set('darkBg', k); });
      bgBox.appendChild(b);
    });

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
    if ((key === 'gender' || key === 'calendar') && old !== value && current) { var y = scrollY; renderPrayer(current); scrollTo(0, y); }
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
      if (!lab) return;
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
  // Audio recordings. Without "url" the family imports the file on each device (kept only there).
  var AUDIO = {
    utrennie: { title: 'Утренние молитвы', artist: 'еп. Пахомий (Брусков)', url: 'audio/utrennie.m4a' },
    vechernie: { title: 'Вечерние молитвы', artist: 'еп. Пахомий (Брусков)', url: 'audio/vechernie.m4a' },
    prychastia: { title: 'Последование ко Святому Причащению', artist: 'Sergey B', url: 'audio/prychastia.m4a' },
    blagodarstvennye: { title: 'Благодарственные молитвы', artist: '', url: 'audio/blagodarstvennye.m4a' }
  };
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

  /* ---------- Reading date ---------- */
  function todayUTC() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  var readDate = new Date(todayUTC());
  var MONTHS = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
  var WEEKDAYS = ['Неділя','Понеділок','Вівторок','Середа','Четвер','Пʼятниця','Субота'];
  function fmtDate(d) { return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
  function isoDate(d) { return d.toISOString().slice(0, 10); }

  function dateBar(day) {
    var box = document.createElement('div'); box.className = 'datebar';
    var row = document.createElement('div'); row.className = 'datebar-row';
    var prev = document.createElement('button'); prev.className = 'icon-btn'; prev.setAttribute('aria-label', 'Попередній день');
    prev.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
    var next = document.createElement('button'); next.className = 'icon-btn'; next.setAttribute('aria-label', 'Наступний день');
    next.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
    var pick = document.createElement('label'); pick.className = 'datepick';
    var isToday = readDate.getTime() === todayUTC();
    var isTomorrow = readDate.getTime() === todayUTC() + 86400000;
    pick.textContent = WEEKDAYS[readDate.getUTCDay()] + ', ' + fmtDate(readDate) + (isToday ? ' (сьогодні)' : isTomorrow ? ' (завтра)' : '');
    var inp = document.createElement('input'); inp.type = 'date'; inp.value = isoDate(readDate);
    inp.addEventListener('change', function () { if (inp.value) setReadDate(new Date(inp.value + 'T00:00:00Z')); });
    pick.appendChild(inp);
    prev.addEventListener('click', function () { setReadDate(new Date(readDate.getTime() - 86400000)); });
    next.addEventListener('click', function () { setReadDate(new Date(readDate.getTime() + 86400000)); });
    row.appendChild(prev); row.appendChild(pick); row.appendChild(next);
    box.appendChild(row);
    var info = document.createElement('div'); info.className = 'datebar-info';
    info.textContent = day.label; if (!day.label) info.hidden = true;
    box.appendChild(info);
    var quick = document.createElement('div'); quick.className = 'datebar-quick';
    [['Сьогодні', 0], ['Завтра', 1]].forEach(function (q) {
      var b = document.createElement('button'); b.textContent = q[0];
      b.setAttribute('aria-pressed', readDate.getTime() === todayUTC() + q[1] * 86400000);
      b.addEventListener('click', function () { setReadDate(new Date(todayUTC() + q[1] * 86400000)); });
      quick.appendChild(b);
    });
    box.appendChild(quick);
    return box;
  }
  function setReadDate(d) {
    readDate = d;
    if (current) { var y = scrollY; renderPrayer(current); scrollTo(0, y); }
  }

  function renderPrayer(p) {
    var art = $('#reader'); art.innerHTML = '';
    var day = Liturgics.resolve(p, settings.gender, readDate, settings.calendar);
    var blocks = day.blocks;
    var t = document.createElement('h1'); t.className = 'title'; t.textContent = p.title; art.appendChild(t);
    if (!p.variants) art.appendChild(dateBar(day));
    if (AUDIO[p.id] && window.PrayerAudio) { p.audio = AUDIO[p.id]; art.appendChild(PrayerAudio.panel(p)); }

    var tocTag = blocks.filter(function (b) { return b[0] === 'h2'; }).length > 2 ? 'h2' : 'h3';
    var heads = blocks.filter(function (b) { return b[0] === tocTag; });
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
        if (type === tocTag && ol) {
          el.id = 's' + (++n);
          var li = document.createElement('li'), a = document.createElement('a');
          a.href = '#'; a.textContent = h; a.dataset.target = el.id;
          li.appendChild(a); ol.appendChild(li);
        }
      } else {
        el = document.createElement('p');
        if (type === 'rubric') el.className = 'rubric' + (h.replace(/<[^>]+>/g, '').length < 70 ? ' short' : '');
        else if (type === 'sep') el.className = 'sep';
        if (type === 'p' && p.autoInitials && !/^<span class="r">/.test(h)) {
          h = h.replace(/^((?:<em>)?)([^<\s])(\u0301?)/, '$1<span class="r">$2$3</span>');
        }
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

  /* ---------- "Back to top" button: shown while scrolling up ---------- */
  var toTop = $('#toTop'), lastY = scrollY, hideTimer;
  function hideToTop() { toTop.classList.remove('show'); setTimeout(function () { if (!toTop.classList.contains('show')) toTop.hidden = true; }, 250); }
  addEventListener('scroll', function () {
    var y = scrollY;
    if (y < lastY - 2 && y > innerHeight * 0.6) {         // moving up and not already near the top
      toTop.hidden = false; requestAnimationFrame(function () { toTop.classList.add('show'); });
    } else if (y > lastY + 2) hideToTop();
    lastY = y;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideToTop, 1500);               // hide shortly after scrolling stops
  }, { passive: true });
  // iOS swallows the first tap while the page is still gliding, so react on touch start instead of click.
  var touchedAt = 0;
  function goTop() { hideToTop(); scrollTo({ top: 0, behavior: 'smooth' }); }
  toTop.addEventListener('touchstart', function (e) {
    e.preventDefault(); touchedAt = Date.now();
    scrollTo(0, scrollY);              // stop the momentum, then glide up
    requestAnimationFrame(goTop);
  }, { passive: false });
  toTop.addEventListener('click', function () { if (Date.now() - touchedAt > 800) goTop(); });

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
