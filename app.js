(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  var st = { shifts: Roster.DEFAULT_SHIFTS.slice(), grid: { 'Staff 1': ['M', 'M', 'M', 'M', 'M', 'O', 'O'], 'Staff 2': ['E', 'E', 'E', 'O', 'O', 'E', 'E'] }, week: '', limit: 48 };
  try { var s = JSON.parse(localStorage.getItem('roster')); if (s && s.grid) st = s; } catch (_) {}
  function saturday() { var d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); return d.toISOString().slice(0, 10); }
  if (!st.week) st.week = saturday();
  $('week').value = st.week; $('limit').value = st.limit;
  function days() { var p = st.week.split('-'), out = []; for (var i = 0; i < 7; i++) { var d = new Date(+p[0], +p[1] - 1, +p[2] + i); out.push(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })); } return out; }
  function save() { localStorage.setItem('roster', JSON.stringify(st)); }
  function render() {
    var ds = days(), sum = Roster.summary(st.grid, st.shifts, +st.limit);
    $('title').textContent = 'Roster · week of ' + ds[0];
    var th = $('grid').tHead; th.innerHTML = ''; var hr = el('tr'); hr.appendChild(el('th', 'Staff'));
    ds.forEach(function (d) { hr.appendChild(el('th', d)); }); hr.appendChild(el('th', 'Hours')); hr.appendChild(el('th', '')); th.appendChild(hr);
    var tb = $('grid').tBodies[0]; tb.innerHTML = '';
    Object.keys(st.grid).forEach(function (p) {
      var tr = el('tr'), name = el('td', p); tr.appendChild(name);
      st.grid[p].forEach(function (code, i) {
        var td = el('td', null, 'c-' + code), sel = el('select'); sel.setAttribute('aria-label', p + ' ' + ds[i]);
        st.shifts.forEach(function (s) { var o = el('option', s.code); o.value = s.code; o.title = s.name; sel.appendChild(o); });
        sel.value = code; sel.onchange = function () { st.grid[p][i] = sel.value; save(); render(); };
        td.appendChild(sel); tr.appendChild(td);
      });
      var info = sum.people[p], h = el('td'); h.appendChild(el('b', String(info.hours)));
      if (info.warnings.length) { h.appendChild(el('br')); h.appendChild(el('span', info.warnings.join(', '), 'warn')); }
      tr.appendChild(h);
      var rm = el('td', null, 'noprint'), b = el('button', '✕'); b.type = 'button'; b.setAttribute('aria-label', 'Remove ' + p);
      b.onclick = function () { delete st.grid[p]; save(); render(); }; rm.appendChild(b); tr.appendChild(rm);
      tb.appendChild(tr);
    });
    var tf = $('grid').tFoot; tf.innerHTML = ''; var fr = el('tr'); fr.appendChild(el('th', 'On shift'));
    sum.coverage.forEach(function (c) { fr.appendChild(el('th', String(c))); }); tf.appendChild(fr);
    var box = $('shifts'); box.innerHTML = '';
    st.shifts.forEach(function (s) {
      var r = el('div', null, 'sh'); r.appendChild(el('b', s.code));
      [['name', 'text'], ['start', 'time'], ['end', 'time'], ['breakMin', 'number']].forEach(function (f) {
        var i = el('input'); i.type = f[1]; i.value = s[f[0]]; i.setAttribute('aria-label', s.code + ' ' + f[0]);
        i.onchange = function () { s[f[0]] = f[1] === 'number' ? +i.value : i.value; save(); render(); }; r.appendChild(i);
      });
      box.appendChild(r);
    });
  }
  $('add').onclick = function () { var n = $('newName').value.trim(); if (!n || st.grid[n]) return; st.grid[n] = ['O', 'O', 'O', 'O', 'O', 'O', 'O']; $('newName').value = ''; save(); render(); };
  $('week').onchange = function () { st.week = $('week').value; save(); render(); };
  $('limit').oninput = function () { st.limit = +$('limit').value; save(); render(); };
  $('print').onclick = function () { window.print(); };
  $('csv').onclick = function () { var a = el('a'); a.href = URL.createObjectURL(new Blob([Roster.toCsv(st.grid, days())], { type: 'text/csv' })); a.download = 'roster-' + st.week + '.csv'; a.click(); };
  $('copy').onclick = function () { var p = st.week.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2] + 7); st.week = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); $('week').value = st.week; save(); render(); };
  render();
})();
