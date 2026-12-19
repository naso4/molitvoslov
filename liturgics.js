// Підбір змінних частин молитов на обрану дату (за правилами azbyka.ru).
(function () {
  'use strict';
  var C = window.ChurchCalendar;
  var WEEKDAYS = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];

  function expand(ids) { return ids.map(function (i) { return window.POOL[i]; }); }

  function modeFor(p, offset) {
    var r = p.ranges || [];
    for (var i = 0; i < r.length; i++) if (offset >= r[i][0] && offset <= r[i][1]) return r[i][2];
    return 'normal';
  }

  // Troparion before «Господи, помилуй» (40 times) in the Communion rule.
  function troparion(info) {
    var T = window.TROPARIA, off = String(info.offset), md = info.md;
    if (T.move[off]) return { ids: T.move[off], feast: T.move[off], sundayTone: false };
    var isGreat = T.great.indexOf(md) >= 0;
    if (T.fixed[md] && (info.weekday !== 0 || isGreat)) return { ids: T.fixed[md], feast: T.fixed[md], sundayTone: false };
    if (info.weekday === 0 && info.tone) {
      var ids = T.sunday[String(info.tone)].slice();
      var extra = (T.fixed[md] || []).concat(T.sundayExtra[off] || []);
      return { ids: ids.concat(extra), feast: extra.length ? extra : null, sundayTone: true };
    }
    return { ids: T.pen, feast: null, sundayTone: false };
  }

  // Which Liturgy is served (as azbyka.ru decides it): Basil the Great, Presanctified Gifts or John Chrysostom.
  function liturgy(info) {
    var off = info.offset, wd = info.weekday, md = info.md;
    if (off === -42 || off === -35 || off === -28 || off === -21 || off === -14) return 'basil'; // Sundays of Great Lent 1–5
    if (off === -3 || off === -1) return 'basil';                                                // Great Thursday, Great Saturday
    if (md === '01-01') return 'basil';                                                          // St Basil the Great
    // Eves of Nativity and Theophany; if the eve is Sat/Sun, Basil's Liturgy moves to the feast itself.
    if ((md === '12-24' || md === '01-05') && wd !== 0 && wd !== 6) return 'basil';
    if ((md === '12-25' || md === '01-06') && (wd === 0 || wd === 1)) return 'basil';
    if (off >= -48 && off <= -2 && wd >= 1 && wd <= 5 && md !== '03-25') return 'presanctified'; // Lent weekdays
    return 'chrysostom';
  }

  function blockTitle(ids) {
    for (var i = 0; i < ids.length; i++) {
      var b = window.POOL[ids[i]];
      if (b[0] === 'h3' || b[0] === 'h2') return b[1];
    }
    return '';
  }

  function resolve(p, gender, date, calendar) {
    if (p.variants) return { blocks: p.variants[gender] || p.variants.male, label: '' };
    var info = C.dayInfo(date, calendar);
    if (p.base) return resolveHunks(p, gender, info, calendar);
    var mode = modeFor(p, info.offset);
    if (p.modeRule === 'liturgy' && mode === 'normal') {
      var l = liturgy(info);
      if (l !== 'chrysostom') mode = l;
    }
    var m = p.modes[mode] || p.modes.normal;
    var ids = m[gender] || m.male;
    var out = [], feastTitle = '', showTone = info.weekday === 0 && !!info.tone;
    ids.forEach(function (i) {
      var b = window.POOL[i];
      if (b[0] === 'SLOT') {
        if (p.slot === 'troparion') {
          var t = troparion(info);
          if (t.feast) feastTitle = blockTitle(t.feast);
          showTone = t.sundayTone;
          out = out.concat(expand(t.ids));
        }
      } else out.push(b);
    });

    var label = dayLabel(info, calendar, feastTitle, showTone);
    if (p.modeRule === 'liturgy') {
      var lt = liturgy(info);
      if (lt === 'basil') label += ' · Літургія свт. Василія Великого';
      else if (lt === 'presanctified') label += ' · Літургія Передосвячених Дарів';
    }
    return { blocks: out, label: label, mode: mode };
  }

  // Prayers stored as a base text plus date-dependent replacements ("hunks").
  // Moveable (Pascha-based) changes take priority over fixed-feast ones when they overlap.
  function resolveHunks(p, gender, info, calendar) {
    var g = p.base[gender] ? gender : 'male';
    var base = p.base[g];
    var off = info.offset, md = info.md, chosen = [];
    function overlaps(a) {
      return chosen.some(function (c) {
        var x = c.at, y = a.at;
        if (x[0] === x[1] && y[0] === y[1]) return x[0] === y[0];
        return x[0] < y[1] && y[0] < x[1] || (x[0] === x[1] && x[0] > y[0] && x[0] < y[1]) || (y[0] === y[1] && y[0] > x[0] && y[0] < x[1]);
      });
    }
    var hs = p.hunks.filter(function (h) { return h.g === g; });
    hs.forEach(function (h) { if (h.off && h.off.indexOf(off) >= 0 && !overlaps(h)) chosen.push(h); });
    var feastIds = null;
    hs.forEach(function (h) { if (h.md && h.md.indexOf(md) >= 0 && !overlaps(h)) { chosen.push(h); feastIds = h.ids; } });
    chosen.sort(function (a, b) { return b.at[0] - a.at[0] || b.at[1] - a.at[1]; });
    var ids = base.slice();
    chosen.forEach(function (h) { Array.prototype.splice.apply(ids, [h.at[0], h.at[1] - h.at[0]].concat(h.ids)); });
    return { blocks: expand(ids), label: dayLabel(info, calendar, null, false), mode: chosen.length ? 'changed' : 'normal' };
  }

  function dayLabel(info, calendar, feastTitle, showTone) {
    var parts = [];
    if (info.offset === 0) parts.push('Пасха Христова');
    else if (info.offset >= 0 && info.offset <= 6) parts.push('Світла седмиця');
    else if (info.offset >= -6 && info.offset <= -1) parts.push('Страсна седмиця');
    else if (info.offset >= -48 && info.offset <= -7) parts.push('Великий піст');
    else if (info.offset >= 7 && info.offset <= 38) parts.push('Від Пасхи до Вознесіння');
    if (showTone) parts.push('глас ' + info.tone);
    if (feastTitle) {
      var f = feastTitle.replace(/^Тропарь\s+(на\s+|в\s+)?/, '').replace(/,\s*глас.*$/, '');
      parts.push(f.charAt(0).toUpperCase() + f.slice(1));
    }
    if (calendar === 'old') {
      var j = C.civilToJulian(info.date);
      parts.push('за ст. ст. ' + j.d + '.' + (j.m < 10 ? '0' : '') + j.m);
    }
    return parts.join(' · ');
  }

  window.Liturgics = { resolve: resolve, troparion: troparion, liturgy: liturgy };
})();
