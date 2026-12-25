// Linear transformations: drag î and ĵ and the grid, a flag and a vector v all follow.
// Maths: pkg/lilavati.js (linalg); drawing: ../la.js.
import init, { det2, inv2, mul2, apply2 } from '../pkg/lilavati.js';
import { Plane, COL, FLAG, I2, apply, mul, rot, lerpM, fmt, vec, matrixToy, basis, figPlane, clearFig, panels } from '../la.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const P = new Plane($('plane'), 4);
let v = [1, 2];
const st = matrixToy(P, { start: 4, change: draw });   // stretch sideways: a clear first move
P.handle(() => v, (x, y) => { v = [x, y]; draw(st); });
$('undo').addEventListener('click', () => {
  const i = inv2(...st.m);
  if (!i.length) { $('say').innerHTML = '<b>This move can\'t be undone</b>: it squashes the plane onto a line, so many points landed on the same spot.'; return; }
  st.set(i.map(x => +x.toFixed(4)));
});

function draw(s) {
  const m = s.mt;
  P.clear().grid(I2, COL.old).grid(m).axes();
  P.poly(FLAG, I2, null, 'rgba(0,0,0,.18)', 2).poly(FLAG, m, 'rgba(245,158,11,.25)', '#b45309', 2.5);
  // v before (faint) and after, built from x steps of î and y of ĵ
  const [ix, iy] = apply(m, 1, 0), [ax, ay] = apply(m, ...v);
  P.arrow(v[0], v[1], 'rgba(245,158,11,.45)', { width: 2.5 }).dot(v[0], v[1], 7, 'rgba(245,158,11,.6)');
  P.line(0, 0, ix * v[0], iy * v[0], COL.i, 2.5, [7, 6]).line(ix * v[0], iy * v[0], ax, ay, COL.j, 2.5, [7, 6]);
  basis(P, m);
  P.arrow(ax, ay, COL.v, { label: 'Av' }).label('v', v[0], v[1], '#b45309');   // v's name last, so no arrow covers it
  const d = det2(...s.m);
  $('say').innerHTML = `v = ${vec(...v, 1)} lands at <b>Av = ${vec(ax, ay)}</b> = ${fmt(v[0], 1)} × (green î) + ${fmt(v[1], 1)} × (red ĵ). Areas × ${fmt(d)}${Math.abs(d) < 1e-9 ? ' (squashed: no way back)' : ''}.`;
  explain(s.m);
}

function explain(m) {
  { const [ax0, ay0] = apply(m, ...v), [bx0, by0] = apply(m, v[0], 0), p = figPlane('ex1', Math.max(1.2, ...[ax0, ay0, bx0, by0].map(Math.abs)) * 1.3); clearFig('ex1'); p.clip().grid(m, 'rgba(37,99,235,.2)').axes();
    const [ix, iy] = apply(m, 1, 0), [jx, jy] = apply(m, 0, 1), [ax, ay] = apply(m, ...v);
    for (let k = 0; k < Math.abs(Math.round(v[0] * 2)); k++) { const s = Math.sign(v[0]) * 0.5; p.arrow(ix * s, iy * s, COL.i, { from: [ix * s * k, iy * s * k], width: 3, head: 10 }); }
    const bx = ix * Math.round(v[0] * 2) / 2, by = iy * Math.round(v[0] * 2) / 2;
    for (let k = 0; k < Math.abs(Math.round(v[1] * 2)); k++) { const s = Math.sign(v[1]) * 0.5; p.arrow(jx * s, jy * s, COL.j, { from: [bx + jx * s * k, by + jy * s * k], width: 3, head: 10 }); }
    p.arrow(ax, ay, COL.v, { width: 4, label: 'Av' }).done();
    $('cap1').textContent = `v = ${vec(...v, 1)}: ${fmt(v[0], 1)} steps of the moved î (green) and ${fmt(v[1], 1)} of the moved ĵ (red), drawn in half steps: each short arrow is half of a moved arrow, so two of them make one whole step${Number.isInteger(v[0] * 2) && Number.isInteger(v[1] * 2) ? '' : ' (rounded to the nearest half)'}. They end at Av = ${vec(...apply(m, ...v))}.`; }
  { const [a, b] = panels('ex2', 2, 3.2);
    for (const [p, mm, t] of [[a, I2, 'before'], [b, m, 'after']]) { p.clip().clear().grid(mm).axes().poly(FLAG, mm, 'rgba(245,158,11,.3)', '#b45309'); basis(p, mm, false); p.done().title(t); } }
  { // the matrix in round brackets, coloured by column, then v worked out from the columns
    const cv = clearFig('ex3'), c = cv.getContext('2d'), z = new Plane(cv).zoom, f = 26 * z, band = 4.8 * f, w = Math.min(cv.width, cv.height - band);
    const n = x => fmt(x, 1), [ax, ay] = apply(m, ...v), cw = 2.6 * f, x0 = 1.9 * f, y0 = 0.6 * f;
    c.font = `600 ${f}px system-ui`; c.textAlign = 'center'; c.fillStyle = '#111'; c.fillText('A =', x0 / 2 + 4, y0 + 1.25 * f);
    c.strokeStyle = '#111'; c.lineWidth = 2.5;   // round brackets: two arcs
    for (const [cx, dir] of [[x0 + 0.5 * f, 1], [x0 + 2 * cw + 0.15 * f, -1]]) { c.beginPath(); c.ellipse(cx + dir * 0.5 * f, y0 + 1.05 * f, 0.5 * f, 1.15 * f, 0, dir > 0 ? 0.62 * Math.PI : -0.38 * Math.PI, dir > 0 ? 1.38 * Math.PI : 0.38 * Math.PI); c.stroke(); }
    [[m[0], m[2], '#15803d'], [m[1], m[3], '#b91c1c']].forEach(([top, bot, col], k) => { c.fillStyle = col; c.fillText(n(top), x0 + (k + 0.6) * cw, y0 + 0.75 * f); c.fillText(n(bot), x0 + (k + 0.6) * cw, y0 + 1.85 * f); });
    c.textAlign = 'left'; c.font = `${0.62 * f}px system-ui`;
    c.fillStyle = '#15803d'; c.fillText('1st column: where î lands', x0 + 2 * cw + 0.8 * f, y0 + 0.75 * f);
    c.fillStyle = '#b91c1c'; c.fillText('2nd column: where ĵ lands', x0 + 2 * cw + 0.8 * f, y0 + 1.85 * f);
    const line = `${vec(...v, 1)} → ${n(v[0])} × ${vec(m[0], m[2], 1)} + ${n(v[1])} × ${vec(m[1], m[3], 1)} = ${vec(ax, ay, 1)}`;
    let ls = 0.82 * f; c.font = `600 ${ls}px system-ui`; const tw = c.measureText(line).width; if (tw > cv.width - 16) { ls *= (cv.width - 16) / tw; c.font = `600 ${ls}px system-ui`; }
    c.fillStyle = '#111'; c.fillText(line, 8, y0 + 3.4 * f);
    const p = new Plane(cv, Math.max(2.5, Math.abs(ax), Math.abs(ay), Math.abs(v[0]), Math.abs(v[1]), ...m.map(Math.abs)) * 1.15, [(cv.width - w) / 2, band, w]);
    const [ix, iy] = apply(m, 1, 0);
    p.clip().grid(m, 'rgba(37,99,235,.18)').axes().line(0, 0, ix * v[0], iy * v[0], COL.i, 3, [7, 6]).line(ix * v[0], iy * v[0], ax, ay, COL.j, 3, [7, 6]);
    basis(p, m); p.arrow(ax, ay, COL.v, { label: 'Av' }).done(); }
  { const B = [0, -1, 1, 0], ba = mul2(...B, ...m), ab = mul2(...m, ...B); M4 = m; order();
    $('cap4').textContent = `Top: A first, then B, one move written BA = [[${[...ba].map(x => fmt(x, 1)).join(', ')}]]. Bottom: B first, then A, written AB = [[${[...ab].map(x => fmt(x, 1)).join(', ')}]]${ab.every((x, k) => Math.abs(x - ba[k]) < 1e-9) ? ': these happen to be equal for your A' : ': different'}.`.replace(/\[\[(.*?), (.*?), (.*?), (.*?)\]\]/g, '[[$1, $2], [$3, $4]]'); }
  { const i = inv2(...m), [p, q, r] = panels('ex5', 3, 3.6);
    p.clip().clear().grid(I2).axes().poly(FLAG, I2, 'rgba(245,158,11,.3)', '#b45309'); p.done().title('start');
    q.clip().clear().grid(m).axes().poly(FLAG, m, 'rgba(245,158,11,.3)', '#b45309'); q.done().title('after A');
    if (i.length) { const back = mul2(...i, ...m); r.clip().clear().grid(back).axes().poly(FLAG, back, 'rgba(245,158,11,.3)', '#b45309'); r.done().title('after A⁻¹: back'); $('cap5').textContent = `A⁻¹ = [[${fmt(i[0])}, ${fmt(i[1])}], [${fmt(i[2])}, ${fmt(i[3])}]] puts every point back.`; }
    else { r.clear(); r.title('no A⁻¹: squashed', '#b91c1c'); $('cap5').textContent = 'Your matrix squashes the plane onto a line, so it has no inverse: there is no way back.'; } }
  M6 = m; fold(); }

// step 4: the two orders, each in two stages (after the first move, after the second), played in turn
let M4 = I2, t4 = 1;   // 0 to 1: the first moves, then the second moves
function order() {
  const A = M4, B = rot(Math.PI / 2), k1 = Math.min(1, t4 * 2), k2 = Math.max(0, Math.min(1, t4 * 2 - 1)), e = k => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
  // each row: the first move so far, where the first move ends, the second move so far (on top of the first)
  const rows = [[lerpM(A, e(k1)), A, mul(rot(Math.PI / 2 * e(k2)), A)], [rot(Math.PI / 2 * e(k1)), B, mul(lerpM(A, e(k2)), B)]];
  const titles = [['1. A first', '2. then B: BA'], ['1. B = quarter turn first', '2. then A: AB']];
  const reach = Math.max(2.4, ...[A, mul(B, A), mul(A, B)].flatMap(M => [...FLAG, 1, 0, 0, 1].map((_, i, F) => (i % 2 ? 0 : Math.max(...apply(M, F[i], F[i + 1]).map(Math.abs))))));
  panels('ex4', 4, reach * 1.12).forEach((pl, k) => {
    const r = k >> 1, second = k & 1, mm = rows[r][second ? 2 : 0], ghost = second ? rows[r][1] : I2;
    pl.clip().clear().grid(mm, 'rgba(37,99,235,.25)').axes().poly(FLAG, ghost, null, 'rgba(0,0,0,.25)', 1.5).poly(FLAG, mm, 'rgba(245,158,11,.3)', '#b45309'); basis(pl, mm, false);
    pl.done().title(titles[r][second]);
  });
}
// step 6: a cloud of points round the origin, moved by W, then ReLU folds everything negative onto the axes
let M6 = I2, t6 = 1;
const CLOUD = Array.from({ length: 140 }, (_, k) => { const r = 2.3 * Math.sqrt((k + 0.5) / 140), t = k * 2.39996; return [r * Math.cos(t), r * Math.sin(t)]; });
function fold() {
  const W = M6, e = t6 < 0.5 ? 2 * t6 * t6 : 1 - 2 * (1 - t6) ** 2, moved = CLOUD.map(([x, y]) => apply(W, x, y)), folds = ([x, y]) => x < 0 || y < 0;
  const [p, q] = panels('ex6', 2, Math.max(2.5, ...moved.flat().map(Math.abs)) * 1.15);
  p.clip().clear().grid(W, 'rgba(37,99,235,.2)').axes();
  moved.forEach(pt => p.dot(...pt, 4, folds(pt) ? COL.neg : COL.v)); p.done().title('W x: your matrix');
  q.clip().clear(); const [x0, y0] = q.P(0, 0), [, , w] = q.box; q.c.fillStyle = 'rgba(245,158,11,.08)'; q.c.fillRect(x0, q.box[1], q.box[0] + w - x0, y0 - q.box[1]);
  q.axes('rgba(0,0,0,.5)');
  moved.forEach(([x, y]) => { const f = folds([x, y]), X = x + (Math.max(0, x) - x) * e, Y = y + (Math.max(0, y) - y) * e; if (f) q.line(x, y, X, Y, 'rgba(219,39,119,.25)', 1); q.dot(X, Y, 4, f ? COL.neg : COL.v); });
  q.done().title('ReLU(W x): negatives → 0');
}
// both figures play while on screen and hold their last frame for a moment
let last = 0, ph4 = 0, ph6 = 0;
(function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const seen = id => { const r = $(id).getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  if (seen('ex4')) { ph4 = (ph4 + dt / 5) % 1.4; t4 = Math.min(1, ph4); order(); }   // 2.5 s per move, then 2 s still
  if (seen('ex6')) { ph6 = (ph6 + dt / 2.5) % 1.8; t6 = Math.min(1, Math.max(0, ph6 - 0.4)); fold(); }   // 1 s unfolded, the fold, 2 s folded
  requestAnimationFrame(tick);
})(0);

const TRY = [() => st.set([0, -1, 1, 0], 1), () => { st.set([1, 1, 0, 1], 5); st.play(); }, () => { st.set([1, 2, 0.5, 1], 8); setTimeout(() => $('undo').click(), 900); }, () => { v = [2, 1]; draw(st); }];
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { TRY[+b.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });
st.t = 0; st.update(); st.play();   // play the move once on arrival

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'A quarter turn anticlockwise. î = (1, 0) starts out pointing right. Where does it land?', options: [
      { label: '(0, 1), where ĵ was', right: true, why: 'A quarter turn anticlockwise takes "right" to "up". ĵ in turn lands on (−1, 0), pointing left.' },
      { label: '(−1, 0)', why: 'That is where ĵ lands. î only goes a quarter of the way round, to (0, 1).' },
      { label: '(0, −1)', why: 'That would be a quarter turn clockwise. Anticlockwise, î lands on (0, 1).' }] },
    { prompt: 'The shear has columns (1, 0) and (1, 1): î stays, ĵ leans over. What happens to a point on the x-axis, such as (3, 0)?', options: [
      { label: 'It stays where it is', right: true, why: '(3, 0) is 3 steps of î and none of ĵ, and î has not moved. Only points with some ĵ in them slide.' },
      { label: 'It slides sideways', why: 'Only steps of ĵ slide. (3, 0) has none, so it stays where it is.' },
      { label: 'It moves up', why: 'î still lies along the x-axis, so 3 steps of it stay on the x-axis, exactly where they were.' }] },
    { prompt: 'This matrix sends the whole plane onto one line. Then you press "Undo it". What can the page do?', options: [
      { label: 'Spread the line back out into the plane', why: 'Many different points landed on the same spot, and nothing can tell them apart again. The move cannot be undone.' },
      { label: 'Nothing: this move cannot be undone', right: true, why: 'Many points landed on the same spot, so no move can send each one back to where it came from.' },
      { label: 'Undo it for some of the points', why: 'Every landing spot is shared by a whole line of starting points, so not one of them can be sent back.' }] },
    { prompt: 'v = (2, 1), and î and ĵ have been moved by the matrix. Where does Av land?', options: [
      { label: 'At 2 steps of the moved î plus 1 step of the moved ĵ', right: true, why: 'A linear move keeps the recipe: v was 2 of î plus 1 of ĵ, and Av is 2 of the new î plus 1 of the new ĵ.' },
      { label: 'At 2 steps of the old î plus 1 step of the old ĵ', why: 'That is v itself, before the move. Av uses the same recipe with the moved arrows.' },
      { label: 'It cannot be told from the two arrows alone', why: 'It can: the two landing spots fix the whole move. Av is 2 of the new î plus 1 of the new ĵ.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from linalg.rs.
  const SH = [1, 1, 0, 1], QT = [0, -1, 1, 0], SQ = [1, 2, 0.5, 1], p = [2, 1], w = [0, 2];
  const n = x => String(Math.round(x * 1e4) / 1e4).replace('-', '−'), pt = q => `(${n(q[0])}, ${n(q[1])})`;
  const av = apply2(...SH, ...p), bav = apply2(...QT, ...av), bv = apply2(...QT, ...p), abv = apply2(...SH, ...bv), sv = apply2(...SQ, ...p), sw = apply2(...SQ, ...w);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Where a shear, and then a quarter turn, send v = (2, 1)', intro: 'The shear A has columns (1, 0) and (1, 1). The quarter turn B has columns (0, 1) and (−1, 0).', steps: [
      { text: 'A·v is 2 steps of A’s first column plus 1 step of its second. First number: 2×1 + 1×1 =', answer: av[0], explain: 'The first numbers of the two columns are 1 and 1.' },
      { text: 'Second number: 2×0 + 1×1 =', answer: av[1], explain: `So the shear sends (2, 1) to ${pt(av)}.` },
      { text: `Now B moves ${pt(av)}: 3 steps of (0, 1) plus 1 step of (−1, 0). First number: 3×0 + 1×(−1) =`, answer: bav[0], explain: 'The first numbers of B’s columns are 0 and −1.' },
      { text: 'Second number: 3×1 + 1×0 =', answer: bav[1], explain: `Shear, then turn: (2, 1) ends at ${pt(bav)}. Done in one go, that is the single matrix BA.` }] },
    { kind: 'completion', title: 'The same two moves in the other order: turn first, then shear', intro: 'The same v = (2, 1). The turn is done for you. You do the shear.', steps: [
      { text: 'B·v, first number: 2×0 + 1×(−1) =', answer: bv[0], given: true },
      { text: 'B·v, second number: 2×1 + 1×0 =', answer: bv[1], given: true, explain: `The turn sends (2, 1) to ${pt(bv)}.` },
      { text: `Now the shear A, with columns (1, 0) and (1, 1), moves ${pt(bv)}. First number:`, answer: abv[0], hint: '−1 step of (1, 0) plus 2 steps of (1, 1). Add up the first numbers: −1×1 + 2×1.', explain: '−1 + 2.' },
      { text: 'Second number:', answer: abv[1], hint: '−1×0 + 2×1.', explain: `Turn, then shear, ends at ${pt(abv)}. Shear, then turn, ended at ${pt(bav)}. The order matters, so AB and BA are different matrices.` }] },
    { kind: 'independent', title: 'A squash: where do v = (2, 1) and w = (0, 2) land?', intro: 'The matrix has columns (1, 0.5) and (2, 1). All four numbers are yours.', steps: [
      { text: 'First number of A·v:', answer: sv[0], hint: '2 steps of (1, 0.5) plus 1 step of (2, 1). First numbers: 2×1 + 1×2.', explain: '2 + 2.' },
      { text: 'Second number of A·v:', answer: sv[1], hint: '2×0.5 + 1×1.', explain: `So v lands at ${pt(sv)}.` },
      { text: 'First number of A·w:', answer: sw[0], hint: 'w = (0, 2) takes no step of the first column: 0×1 + 2×2.', explain: 'Two steps of the second column only.' },
      { text: 'Second number of A·w:', answer: sw[1], hint: '0×0.5 + 2×1.', explain: `Two different points, one landing spot: ${pt(sw)}. No move can send it back to both, which is why this matrix has no inverse.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the matrix, how far the move has gone, and the arrow v
const m4 = v => (nums(v, 4)?.length === 4 ? [...v] : null), t01 = t => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1);
share(() => ({ m: st.m, t: st.t, v }), s => {
  const m = m4(s?.m), V = nums(s?.v, 2); if (!m || V?.length !== 2) return;
  st.m = m; st.t = t01(s.t); v = [...V]; st.update();
});
