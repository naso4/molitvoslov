// Церковний календар: Пасха, глас тижня, свята. Працює офлайн для будь-якого року.
(function () {
  'use strict';
  var DAY = 86400000;

  function utc(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); }
  function addDays(date, n) { return new Date(date.getTime() + n * DAY); }
  function diffDays(a, b) { return Math.round((a.getTime() - b.getTime()) / DAY); }

  // Julian-calendar date -> civil (Gregorian) date.
  function julianToCivil(y, m, d) {
    var c = Math.floor(y / 100);
    var shift = c - Math.floor(c / 4) - 2; // 13 days for 1900–2099
    // the shift changes on Julian Feb 29 of century years; fine for 1900–2099 range use
    return addDays(utc(y, m, d), shift);
  }
  function civilToJulian(date) {
    var y = date.getUTCFullYear();
    var c = Math.floor(y / 100);
    var shift = c - Math.floor(c / 4) - 2;
    var j = addDays(date, -shift);
    return { y: j.getUTCFullYear(), m: j.getUTCMonth() + 1, d: j.getUTCDate() };
  }

  // Orthodox Pascha (Julian computus), returned as a civil date.
  function pascha(year) {
    var a = year % 4, b = year % 7, c = year % 19;
    var d = (19 * c + 15) % 30;
    var e = (2 * a + 4 * b - d + 34) % 7;
    var month = Math.floor((d + e + 114) / 31);
    var day = ((d + e + 114) % 31) + 1;
    return julianToCivil(year, month, day);
  }

  // Information about a civil date (UTC midnight).
  // calendar: 'old' (Julian fixed feasts) or 'new' (Revised Julian = civil dates for fixed feasts).
  function dayInfo(date, calendar) {
    var y = date.getUTCFullYear();
    var p = pascha(y);
    var offset = diffDays(date, p);
    var weekday = date.getUTCDay(); // 0 = Sunday

    // Tone of the week: Thomas Sunday (P+7) starts tone 1; cycle of 8 until next Palm Sunday.
    var base = offset >= 7 ? p : pascha(y - 1);
    var fromThomas = diffDays(date, addDays(base, 7));
    var tone = fromThomas >= 0 ? (Math.floor(fromThomas / 7) % 8) + 1 : null;
    if (offset >= 0 && offset < 7) tone = null; // Bright Week

    var md;
    if (calendar === 'new') md = pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate());
    else { var j = civilToJulian(date); md = pad(j.m) + '-' + pad(j.d); }

    return { offset: offset, weekday: weekday, tone: tone, md: md, pascha: p, date: date };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  window.ChurchCalendar = { pascha: pascha, dayInfo: dayInfo, utc: utc, addDays: addDays, julianToCivil: julianToCivil, civilToJulian: civilToJulian };
})();
