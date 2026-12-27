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

  /** Days (0-6) where fewer than `min` people are on shift. */
  function coverageGaps(coverage, min) {
    min = Number(min) || 0; var out = [];
    coverage.forEach(function (c, i) { if (c < min) out.push(i); });
    return out;
  }

  /** Weekly pay per person and in total. rates: { person: hourly } with a default for the rest. */
  function labourCost(sum, rates, defaultRate) {
    var per = {}, total = 0, d = Number(defaultRate) || 0;
    Object.keys(sum.people).forEach(function (p) {
      var r = rates && rates[p] !== '' && rates[p] != null && isFinite(Number(rates[p])) ? Number(rates[p]) : d;
      var c = Math.round(sum.people[p].hours * r * 1000) / 1000;
      per[p] = c; total += c;
    });
    return { per: per, total: Math.round(total * 1000) / 1000 };
  }

  /** Move everyone's pattern one day later, so days off rotate fairly week to week. */
  function rotate(grid) {
    var out = {};
    Object.keys(grid).forEach(function (p) { var g = grid[p]; out[p] = [g[6]].concat(g.slice(0, 6)); });
    return out;
  }

  /** Plain text roster for WhatsApp or a notice board. */
  function toText(grid, shifts, dayNames, title) {
    var byCode = {}; shifts.forEach(function (s) { byCode[s.code] = s; });
    var lines = [title || 'Roster'];
    dayNames.forEach(function (d, i) {
      var on = Object.keys(grid).filter(function (p) { return shiftHours(byCode[grid[p][i]] || {}) > 0; }).map(function (p) {
        var s = byCode[grid[p][i]]; return p + ' (' + s.name + ' ' + s.start + '-' + s.end + ')';
      });
      lines.push('', d + ':', on.length ? on.join('\n') : 'Nobody on shift');
    });
    return lines.join('\n');
  }

  return { DEFAULT_SHIFTS: DEFAULT_SHIFTS, shiftHours: shiftHours, summary: summary, toCsv: toCsv,
    coverageGaps: coverageGaps, labourCost: labourCost, rotate: rotate, toText: toText };
});
