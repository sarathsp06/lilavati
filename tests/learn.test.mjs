// The plan for recall questions (web/learn/learn.js): three sittings, 1, 3 and 7 days on, three questions each,
// the part the learner asked for first, and no question twice while the bank has enough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, misread, weakest } from '../web/learn/learn.js';
import { BANK } from '../web/chain-rule/bank.js';
import { readdirSync, existsSync } from 'node:fs';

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
// every bank on the site: web/<slug>/bank.js and the NCERT lessons under web/ncert-10/
const web = new URL('../web/', import.meta.url).pathname, slugs = [];
for (const d of readdirSync(web)) if (existsSync(`${web}${d}/bank.js`)) slugs.push(d);
for (const sub of ['science', 'social-studies']) if (existsSync(`${web}ncert-10/${sub}`)) for (const d of readdirSync(`${web}ncert-10/${sub}`)) if (existsSync(`${web}ncert-10/${sub}/${d}/bank.js`)) slugs.push(`ncert-10/${sub}/${d}`);
for (const slug of slugs) test(`${slug}: its question bank is well formed`, async () => {
  const { BANK: b } = await import(`${web}${slug}/bank.js`);
  assert.equal(b.slug || `ncert-10/${b.path}`, slug, 'slug is the page folder');
  assert.ok(b.id && b.name && b.subs.length >= 3 && b.subs.length <= 6, 'id, name, 3 to 6 parts');
  assert.ok(b.questions.length >= 12, `at least 12 questions (${b.questions.length})`);
  assert.equal(new Set(b.questions.map(q => q.id)).size, b.questions.length, 'question ids are unique');
  for (const sub of b.subs) assert.ok(b.questions.filter(q => q.sub === sub.id).length >= 3, `at least 3 questions on ${sub.id}`);
  for (const q of b.questions) {
    assert.ok(b.subs.some(s => s.id === q.sub), `${q.id}: its part exists`);
    assert.ok(q.options.length >= 3 && q.options.length <= 4, `${q.id}: 3 or 4 options`);
    assert.equal(q.options.filter(o => o.right).length, 1, `${q.id}: exactly one right answer`);
    for (const o of q.options) assert.ok(o.why && o.why.length > 10, `${q.id}: a reason on every option`);
  }
  for (const m of b.mix || []) assert.ok(m.prompt && m.why && !m.prompt.toLowerCase().includes(b.name.toLowerCase()), 'a mixed-set situation does not name its own idea');
});

test('a wrong number is read as its likeliest slip', () => {
  const step = { answer: 0.0324, slips: [[0.0081, 'divided by the length']] };
  assert.equal(misread(0.0081, step), 'divided by the length');
  assert.match(misread(0.00324, step), /10 times too small/);       // not mistaken for the nearby slip
  assert.match(misread(3000, { answer: 3 }), /1000 times too big/);
  assert.match(misread(7, { answer: 3 }), /too big/);
  assert.match(misread(-3, { answer: 3 }), /sign/);
  assert.match(misread(1, { answer: 0 }), /too big/);
});
test('the exit ticket suggests the part missed most, and nothing without a miss', () => {
  assert.equal(weakest(BANK, {}), null);
  assert.equal(weakest(BANK, { [BANK.subs[1].id]: 2, [BANK.subs[0].id]: 1 }), BANK.subs[1].id);
  assert.equal(weakest(BANK, { [BANK.subs[0].id]: 'junk' }), null);
});
