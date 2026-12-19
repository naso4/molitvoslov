// Аудіо до молитов: відтворення, збереження на пристрої (IndexedDB) для офлайн-прослуховування.
(function () {
  'use strict';
  var DB = 'molitvoslov-audio', STORE = 'files', POS_KEY = 'molitvoslov.audiopos', SPEED_KEY = 'molitvoslov.audiospeed';
  function speed() { return parseFloat(localStorage.getItem(SPEED_KEY)) || 1; }

  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s);
        t.oncomplete = function () { res(out && out.result); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function getBlob(id) { return tx('readonly', function (s) { return s.get(id); }); }
  function putBlob(id, blob) { return tx('readwrite', function (s) { s.put(blob, id); }); }
  function delBlob(id) { return tx('readwrite', function (s) { s.delete(id); }); }

  function fmt(t) {
    if (!isFinite(t)) return '0:00';
    t = Math.floor(t); var m = Math.floor(t / 60), s = t % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function positions() { try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch (e) { return {}; } }

  var audio = new Audio();
  audio.preload = 'metadata';
  var currentId = null, objectUrl = null, bar = null;

  var switching = false;
  function savePos() {
    if (!currentId || switching || !audio.src) return;
    var all = positions(); all[currentId] = audio.currentTime; localStorage.setItem(POS_KEY, JSON.stringify(all));
  }
  audio.addEventListener('timeupdate', function () { updateBar(); if (Math.floor(audio.currentTime) % 5 === 0) savePos(); });
  audio.addEventListener('pause', function () { savePos(); updateBar(); });
  audio.addEventListener('play', function () { audio.playbackRate = speed(); updateBar(); });
  audio.addEventListener('ended', function () { var all = positions(); delete all[currentId]; localStorage.setItem(POS_KEY, JSON.stringify(all)); updateBar(); });
  audio.addEventListener('loadedmetadata', updateBar);

  function load(p, src) {
    if (currentId === p.id && audio.src) return;
    savePos();                       // remember where the previous recording stopped
    switching = true;
    audio.pause();
    if (objectUrl && objectUrl !== src) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
    currentId = p.id;
    audio.src = src;
    var start = positions()[p.id] || 0, id = p.id;
    audio.addEventListener('loadedmetadata', function once() {
      audio.removeEventListener('loadedmetadata', once);
      if (currentId !== id) return;
      if (start && start < audio.duration - 2) audio.currentTime = start;
      audio.playbackRate = speed();
      switching = false;
    });
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: p.audio.title || p.short || p.title, artist: p.audio.artist || '', album: 'Молитвослов',
        artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('seekbackward', function () { audio.currentTime = Math.max(0, audio.currentTime - 15); });
      navigator.mediaSession.setActionHandler('seekforward', function () { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15); });
    }
  }

  var saving = {};
  function saveFromUrl(p) {
    if (saving[p.id]) return saving[p.id];
    saving[p.id] = fetch(p.audio.url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { return putBlob(p.id, b); })
      .then(function () { document.dispatchEvent(new CustomEvent('audio-saved', { detail: p.id })); })
      .catch(function (e) { delete saving[p.id]; throw e; });
    return saving[p.id];
  }

  function playFrom(p) {
    return getBlob(p.id).then(function (blob) {
      if (blob) {
        if (currentId !== p.id || !audio.src) { var u = URL.createObjectURL(blob); load(p, u); objectUrl = u; }
        else if (audio.src.indexOf('blob:') !== 0) { /* was streaming; keep playing the same track */ }
      } else if (p.audio.url) {
        load(p, p.audio.url);
        saveFromUrl(p); // keep a copy for offline listening next time
      } else return;
      showBar(p);
      return audio.play();
    }).catch(function () {});
  }

  /* ---------- Mini player (bottom bar) ---------- */
  function showBar(p) {
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'player'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Аудіо');
      bar.innerHTML =
        '<div class="player-title"></div>' +
        '<input class="player-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Позиція">' +
        '<div class="player-row">' +
        '<span class="player-time">0:00</span>' +
        '<button class="player-btn" data-act="back" aria-label="Назад 15 секунд">−15</button>' +
        '<button class="player-btn player-main" data-act="toggle" aria-label="Відтворити">▶</button>' +
        '<button class="player-btn" data-act="fwd" aria-label="Вперед 15 секунд">+15</button>' +
        '<span class="player-dur">0:00</span>' +
        '<select class="player-speed" aria-label="Швидкість">' +
        [1, 1.25, 1.5, 1.75, 2].map(function (r) { return '<option value="' + r + '">' + r + '×</option>'; }).join('') +
        '</select>' +
        '<button class="player-close" data-act="close" aria-label="Закрити">✕</button>' +
        '</div>';
      document.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act]'); if (!b) return;
        var a = b.dataset.act;
        if (a === 'toggle') audio.paused ? audio.play() : audio.pause();
        else if (a === 'back') audio.currentTime = Math.max(0, audio.currentTime - 15);
        else if (a === 'fwd') audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
        else if (a === 'close') { audio.pause(); bar.hidden = true; document.body.classList.remove('has-player'); }
      });
      var sp = bar.querySelector('.player-speed');
      sp.value = String(speed());
      sp.addEventListener('change', function () { localStorage.setItem(SPEED_KEY, sp.value); audio.playbackRate = parseFloat(sp.value); });
      var seek = bar.querySelector('.player-seek');
      seek.addEventListener('input', function () { if (audio.duration) audio.currentTime = seek.value / 100 * audio.duration; });
    }
    bar.querySelector('.player-title').textContent = p.audio.title || p.short || p.title;
    bar.hidden = false; document.body.classList.add('has-player');
    updateBar();
  }
  function updateBar() {
    if (!bar) return;
    bar.querySelector('.player-time').textContent = fmt(audio.currentTime);
    bar.querySelector('.player-dur').textContent = fmt(audio.duration);
    var main = bar.querySelector('.player-main');
    main.textContent = audio.paused ? '▶' : '❚❚';
    main.setAttribute('aria-label', audio.paused ? 'Відтворити' : 'Пауза');
    if (audio.duration) bar.querySelector('.player-seek').value = audio.currentTime / audio.duration * 100;
  }

  /* ---------- Panel inside the prayer ---------- */
  function panel(p) {
    var box = document.createElement('div'); box.className = 'audiobox';
    var renderSeq = 0;
    function render() {
      var seq = ++renderSeq;
      getBlob(p.id).then(function (blob) {
        if (seq !== renderSeq) return; // a newer render started meanwhile
        box.innerHTML = '';
        var saved = !!blob;
        var play = document.createElement('button'); play.className = 'audio-play';
        play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/></svg><span>Слухати</span>';
        var status = document.createElement('div'); status.className = 'audio-status';

        if (saved || p.audio.url) {
          play.addEventListener('click', function () { playFrom(p); });
          box.appendChild(play);
        }
        if (saved) {
          status.textContent = 'Збережено на пристрої — працює без інтернету. ';
          var del = document.createElement('button'); del.className = 'linkish'; del.textContent = 'Видалити';
          del.addEventListener('click', function () {
            if (currentId === p.id) { audio.pause(); audio.removeAttribute('src'); currentId = null; if (bar) { bar.hidden = true; document.body.classList.remove('has-player'); } }
            delBlob(p.id).then(render);
          });
          status.appendChild(del);
        } else if (p.audio.url) {
          var dl = document.createElement('button'); dl.className = 'linkish'; dl.textContent = 'Зберегти для офлайн';
          dl.addEventListener('click', function () {
            dl.disabled = true; dl.textContent = 'Завантаження…';
            saveFromUrl(p).then(render)
              .catch(function () { dl.disabled = false; dl.textContent = 'Не вдалося. Спробувати ще раз'; });
          });
          status.appendChild(dl);
        } else {
          var lab = document.createElement('label'); lab.className = 'audio-import';
          lab.textContent = 'Додати аудіо з телефона';
          var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*,.m4a,.mp3';
          inp.addEventListener('change', function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            lab.firstChild.textContent = 'Збереження…';
            putBlob(p.id, f).then(function () { render(); playFrom(p); });
          });
          lab.appendChild(inp);
          box.appendChild(lab);
          status.textContent = 'Файл зберігається лише на цьому пристрої і працює без інтернету.';
        }
        box.appendChild(status);
      });
    }
    document.addEventListener('audio-saved', function (e) { if (e.detail === p.id && box.isConnected) render(); });
    render();
    return box;
  }

  window.PrayerAudio = { panel: panel };
})();
