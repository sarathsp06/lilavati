// The plan for recall questions (web/learn/learn.js): three sittings, 1, 3 and 7 days on, three questions each,
// the part the learner asked for first, and no question twice while the bank has enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule } from '../web/learn/learn.js';
import { BANK } from '../web/chain-rule/bank.js';

const DAY = 864e5;
test('three sittings at 1, 3 and 7 days, three questions each', () => {
  const plan = schedule(BANK, 'place', 1000);
  assert.deepEqual(plan.map(p => p.due), [1000 + DAY, 1000 + 3 * DAY, 1000 + 7 * DAY]);
  for (const p of plan) { assert.equal(p.ids.length, 3); assert.equal(p.chapter, BANK.id); assert.equal(p.done, 0); }
});
test('each sitting starts with the part the learner flagged, and nothing repeats', () => {
  for (let k = 0; k < 20; k++) {
    const plan = schedule(BANK, 'place', 0), all = plan.flatMap(p => p.ids);
    for (const p of plan) assert.equal(BANK.questions.find(q => q.id === p.ids[0]).sub, 'place');
    assert.equal(new Set(all).size, all.length);
  }
});
test('a small bank still fills every sitting', () => {
  const small = { ...BANK, questions: BANK.questions.slice(0, 4) };
  for (const p of schedule(small, 'multiply', 0)) assert.equal(p.ids.length, 3);
});
test('every question has exactly one right answer and a reason on every option', () => {
  for (const q of BANK.questions) {
    assert.equal(q.options.filter(o => o.right).length, 1, q.id);
    for (const o of q.options) assert.ok(o.why && o.why.length > 10, q.id);
    assert.ok(BANK.subs.some(s => s.id === q.sub), q.id);
  }
});
