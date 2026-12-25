/* Roster maths. Browser: window.Roster. Node: require('./roster.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Roster = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DEFAULT_SHIFTS = [
    { code: 'M', name: 'Morning', start: '07:00', end: '15:00', breakMin: 60 },
    { code: 'E', name: 'Evening', start: '15:00', end: '23:00', breakMin: 60 },
    { code: 'N', name: 'Night', start: '23:00', end: '07:00', breakMin: 60 },
    { code: 'S', name: 'Split', start: '09:00', end: '21:00', breakMin: 240 },
    { code: 'O', name: 'Off', start: '', end: '', breakMin: 0 },
    { code: 'L', name: 'Leave', start: '', end: '', breakMin: 0 }
  ];
  function mins(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }
  /** Paid hours of a shift; overnight shifts wrap past midnight. */
  function shiftHours(s) {
    var a = mins(s.start), b = mins(s.end);
    if (a == null || b == null) return 0;
    var d = b - a; if (d <= 0) d += 24 * 60;
    return Math.max(0, d - (Number(s.breakMin) || 0)) / 60;
  }
  /** grid: { person: [code x7] } -> per-person hours, days worked, warnings; and per-day coverage */
  function summary(grid, shifts, weeklyLimit) {
    var byCode = {}; shifts.forEach(function (s) { byCode[s.code] = s; });
    var people = {}, coverage = [0, 0, 0, 0, 0, 0, 0];
    Object.keys(grid).forEach(function (p) {
      var h = 0, days = 0, warn = [];
      grid[p].forEach(function (c, i) {
        var s = byCode[c]; if (!s) return;
        var x = shiftHours(s);
        if (x > 0) { h += x; days++; coverage[i]++; }
      });
      var restAfterNight = [];
      for (var i = 0; i < 6; i++) {
        var a = byCode[grid[p][i]], b = byCode[grid[p][i + 1]];
        if (a && b && a.code === 'N' && shiftHours(b) > 0 && mins(b.start) != null && mins(b.start) < 15 * 60) restAfterNight.push(i + 1);
      }
      if (weeklyLimit && h > weeklyLimit) warn.push('over ' + weeklyLimit + ' h');
      if (days === 7) warn.push('no day off');
      if (restAfterNight.length) warn.push('short rest after night shift');
      people[p] = { hours: Math.round(h * 100) / 100, days: days, warnings: warn };
    });
    return { people: people, coverage: coverage };
  }
  function toCsv(grid, dayNames) {
    var q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [['Staff'].concat(dayNames)].concat(Object.keys(grid).map(function (p) { return [p].concat(grid[p]); })).map(function (r) { return r.map(q).join(','); }).join('\n');
  }
  return { DEFAULT_SHIFTS: DEFAULT_SHIFTS, shiftHours: shiftHours, summary: summary, toCsv: toCsv };
});
