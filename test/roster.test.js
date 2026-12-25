const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../roster.js');
const S = R.DEFAULT_SHIFTS;

test('shift hours incl. overnight and breaks', () => {
  assert.equal(R.shiftHours(S[0]), 7);
  assert.equal(R.shiftHours(S[2]), 7);
  assert.equal(R.shiftHours(S[3]), 8);
  assert.equal(R.shiftHours(S[4]), 0);
  assert.equal(R.shiftHours({ start: '22:00', end: '06:30', breakMin: 30 }), 8);
});

test('summary hours, coverage and warnings', () => {
  const grid = {
    Ali: ['M', 'M', 'M', 'M', 'M', 'O', 'O'],
    Sara: ['N', 'M', 'E', 'E', 'E', 'E', 'E'],
    Ravi: ['S', 'S', 'S', 'S', 'S', 'S', 'S']
  };
  const r = R.summary(grid, S, 48);
  assert.equal(r.people.Ali.hours, 35);
  assert.equal(r.people.Ali.warnings.length, 0);
  assert.ok(r.people.Sara.warnings.includes('short rest after night shift'));
  assert.ok(r.people.Sara.warnings.includes('no day off'));
  assert.equal(r.people.Ravi.hours, 56);
  assert.ok(r.people.Ravi.warnings.includes('over 48 h'));
  assert.deepEqual(r.coverage, [3, 3, 3, 3, 3, 2, 2]);
});

test('csv', () => {
  const csv = R.toCsv({ 'Al, Noor': ['M', 'O', 'O', 'O', 'O', 'O', 'O'] }, ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  assert.equal(csv.split('\n')[1], '"Al, Noor",M,O,O,O,O,O,O');
});
