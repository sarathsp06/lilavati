// The determinant: the unit square becomes a parallelogram whose (signed) area is det A.
// Maths: pkg/lilavati.js (linalg); drawing: ../la.js.
import init, { det2, mul2, dot } from '../pkg/lilavati.js';
import { Plane, COL, FLAG, I2, apply, fmt, matrixToy, basis, figPlane, clearFig, panels, fitPlane } from '../la.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const P = new Plane($('plane'), 4);
const SQ = [0, 0, 1, 0, 1, 1, 0, 1];
// positive area blue-green, flipped (negative) pink: green and red mean î and ĵ
const fill = d => (d > 1e-9 ? 'rgba(8,145,178,.25)' : d < -1e-9 ? 'rgba(219,39,119,.25)' : 'rgba(0,0,0,.2)');
const edge = d => (d > 1e-9 ? '#0e7490' : d < -1e-9 ? '#be185d' : '#444');
const fp = v => { const t = fmt(v, 1); return t[0] === '−' ? `(${t})` : t; };   // negatives in brackets: 0.6×(−0.4), not 0.6×-0.4
const st = matrixToy(P, { start: 7, change: draw });   // [[2, 1], [1, 2]]: all four numbers positive, so step 3 can use it
$('showCircle').addEventListener('change', () => draw(st));

function draw(s) {
  const m = s.mt, d = det2(...m);
  P.clear().grid(I2, COL.old).grid(m).axes();
  P.poly(SQ, I2, null, 'rgba(0,0,0,.25)', 2);
  if ($('showCircle').checked) P.circle(I2, null, 'rgba(0,0,0,.18)', 2).circle(m, 'rgba(124,58,237,.10)', '#7c3aed', 2);
  P.poly(SQ, m, fill(d), edge(d), 3);
  const [cx, cy] = apply(m, 0.5, 0.5); P.label(fmt(d), cx - 0.3, cy - 0.1, edge(d), 26);
  basis(P, m);
  const D = det2(...s.m);
  $('say').innerHTML = `det = a·d − b·c = ${fp(s.m[0])}×${fp(s.m[3])} − ${fp(s.m[1])}×${fp(s.m[2])} = <b>${fmt(D)}</b>. ` +
    (Math.abs(D) < 1e-9 ? 'Every area becomes <b>0</b>: space is squashed flat.' : `Every area × <b>${fmt(Math.abs(D))}</b>${D < 0 ? ', and space is <b>flipped</b> over.' : '.'}`);
  explain(s.m);
}

function explain(m) {
  const d = det2(...m);
  { const p = figPlane('ex1', 3.5); clearFig('ex1'); p.clip().grid(m, 'rgba(37,99,235,.18)').axes().poly(SQ, I2, null, 'rgba(0,0,0,.3)', 2).poly(SQ, m, fill(d), edge(d), 3); basis(p, m); p.done();
    $('cap1').textContent = `The square of area 1 becomes a parallelogram of area ${fmt(Math.abs(d))}${d < 0 ? ' (flipped, so the determinant is ' + fmt(d) + ')' : ''}.`; }
  { // the circle as little squares: each square's area is multiplied by the same number, so the circle's is too
    const k = Math.abs(d), h = 0.25, R = Math.max(1.2, Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) * 1.45, [p, q] = panels('ex2', 2, R), sq = [];
    for (let x = -1; x < 1; x += h) for (let y = -1; y < 1; y += h) if (Math.hypot(x + h / 2, y + h / 2) < 1) sq.push([x, y, x + h, y, x + h, y + h, x, y + h]);
    for (const [pl, mm, lines] of [[p, I2, ['before: area π = 3.14', `each square: ${h * h}`]], [q, m, [`after: 3.14 × ${fmt(k)} = ${fmt(Math.PI * k)}`, `each: ${h * h} × ${fmt(k)} = ${fmt(h * h * k, 3)}`]]]) {
      pl.clip().clear().grid(mm, 'rgba(37,99,235,.15)').axes();
      for (const pts of sq) pl.poly(pts, mm, 'rgba(124,58,237,.16)', 'rgba(124,58,237,.55)', 1);
      pl.circle(mm, null, '#7c3aed', 2.5); pl.done().title(lines[0], '#5b21b6');
      const [l, t, w] = pl.box, z = pl.zoom, c = pl.c; let fs = 16 * z; c.font = `${fs}px system-ui`; const tw = c.measureText(lines[1]).width; if (tw > w - 16) { fs *= (w - 16) / tw; c.font = `${fs}px system-ui`; }
      c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(lines[1], l + 8, t + w - 10); c.fillStyle = '#333'; c.fillText(lines[1], l + 8, t + w - 10);
    }
    $('cap2').textContent = `The circle (area π ≈ 3.14) as ${sq.length} little squares. Your matrix makes each square ${fmt(k)} times as big, so the whole circle goes from 3.14 to ${fmt(Math.PI * k)}.`; }
  M3 = m; box();
  { const M = d < 0 ? m : [-1, 0, 0, 1], [p, q] = panels('ex4', 2, 3.2);
    for (const [pl, mm, t] of [[p, I2, 'before'], [q, M, d < 0 ? 'your matrix' : 'a mirror']]) {
      pl.clip().clear().grid(mm, 'rgba(37,99,235,.2)').axes().poly(FLAG, mm, 'rgba(245,158,11,.3)', '#b45309'); basis(pl, mm, false);
      const [ix, iy] = apply(mm, 1, 0), [jx, jy] = apply(mm, 0, 1), [ox, oy] = pl.P(0, 0), a1 = Math.atan2(iy, ix), a2 = Math.atan2(jy, jx); let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      pl.c.strokeStyle = da > 0 ? COL.pos : COL.neg; pl.c.lineWidth = 3; pl.c.beginPath(); pl.c.arc(ox, oy, 34, -a1, -(a1 + da), da > 0); pl.c.stroke();
      pl.done().title(`${t}: î → ĵ ${da > 0 ? 'anticlockwise' : 'clockwise'}`); } }
  { const M = Math.abs(d) < 1e-9 ? m : [1, 2, 0.5, 1], p = figPlane('ex5', 4); clearFig('ex5');
    p.clip().grid(M, 'rgba(37,99,235,.35)').axes();
    const [ix, iy] = apply(M, 1, 0); p.through(ix || 1, iy, '#334155', 3);
    for (const [x, y, col] of [[2, -1, '#2563eb'], [0, 0, '#ea580c'], [-2, 1, '#7c3aed']]) { p.dot(x, y, 8, col); const [X, Y] = apply(M, x, y); p.line(x, y, X, Y, col, 1.5, [5, 5]); }
    const [X, Y] = apply(M, 2, -1); p.ring(X, Y, 14, '#111').done().title(`${Math.abs(d) < 1e-9 ? 'your matrix' : '[[1, 2], [0.5, 1]]'}: three points, one landing spot`); }
  { const B = [2, 0, 0, 2], BA = mul2(...m, ...B), all = [B, m, BA], reach = Math.max(1.2, ...all.flatMap(M => [M[0], M[2], M[1], M[3], M[0] + M[1], M[2] + M[3]].map(Math.abs)));
    const area = (n, dd) => `${n}: area × ${fmt(Math.abs(dd))}${dd < -1e-9 ? ', flipped' : ''}`;
    panels('ex6', 3, reach * 1.4).forEach((pl, k) => { const mm = all[k], dd = det2(...mm);
      pl.clip().clear().grid(mm, 'rgba(37,99,235,.2)').axes().poly(SQ, I2, null, 'rgba(0,0,0,.3)', 1.5).poly(SQ, mm, fill(dd), edge(dd), 2.5); pl.done().title(area(['B, doubling', 'A, your matrix', 'AB, B then A'][k], dd)); });
    $('cap6').textContent = `det(AB) = det(A) × det(B) = ${fmt(d)} × 4 = ${fmt(4 * d)}. The grey square is the start, area 1.`; }
}

// step 3: where a·d − b·c comes from. The parallelogram sits in a box of width a + b and height c + d; the six corner
// pieces around it are taken away one by one, with a running total, and a·d − b·c is what is left
let M3 = I2, t3 = 0;
const EXAMPLE = [3, 1, 1, 2];
function box() {
  const own = M3.every(x => x >= 0) && det2(...M3) > 1e-9, [a, b, c, d] = own ? M3 : EXAMPLE, W = a + b, H = c + d;
  const cv = clearFig('ex3'), z = new Plane(cv).zoom, band = 96 * z, p = fitPlane(cv, [0, 0, W, H], [0, band, cv.width, cv.height - band], 0.12);
  const n = x => fmt(x, 2).replace(/\.?0+$/, '');
  const pieces = [
    ['triangle a·c/2', `${n(a)}·${n(c)}/2`, a * c / 2, [0, 0, a, 0, a, c], '#ea580c'],
    ['triangle a·c/2', `${n(a)}·${n(c)}/2`, a * c / 2, [W, H, b, H, b, d], '#ea580c'],
    ['triangle b·d/2', `${n(b)}·${n(d)}/2`, b * d / 2, [0, 0, b, d, 0, d], '#2563eb'],
    ['triangle b·d/2', `${n(b)}·${n(d)}/2`, b * d / 2, [W, H, a, c, W, c], '#2563eb'],
    ['rectangle b·c', `${n(b)}·${n(c)}`, b * c, [a, 0, W, 0, W, c, a, c], '#7c3aed'],
    ['rectangle b·c', `${n(b)}·${n(c)}`, b * c, [0, d, b, d, b, H, 0, H], '#7c3aed'],
  ];
  const k = Math.floor(t3 - 1), f = Math.max(0, Math.min(1, t3 - 1 - k)), gone = j => (j < k ? 1 : j === k ? f : 0);
  p.clip().poly([0, 0, W, 0, W, H, 0, H], I2, null, '#333', 2);
  const det = a * d - b * c; p.poly([0, 0, a, c, W, H, b, d], I2, fill(det), edge(det), 3);
  pieces.forEach(([, , , pts, col], j) => { const g = gone(j); if (g >= 1) { p.poly(pts, I2, null, 'rgba(0,0,0,.25)', 1); return; }
    p.c.globalAlpha = 1 - g; p.poly(pts, I2, col + '40', col, j === k ? 3.5 : 2); p.c.globalAlpha = 1; });
  // the sides of the box, cut into a, b (along) and c, d (up)
  const side = (x1, y1, x2, y2, str, dx, dy) => { const [px, py] = p.P((x1 + x2) / 2, (y1 + y2) / 2); p.c.font = `600 ${17 * z}px system-ui`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle';
    p.c.lineWidth = 4; p.c.strokeStyle = '#fff'; p.c.strokeText(str, px + dx * z, py + dy * z); p.c.fillStyle = '#333'; p.c.fillText(str, px + dx * z, py + dy * z); p.c.textAlign = 'left'; p.c.textBaseline = 'alphabetic'; };
  p.done();
  side(0, 0, a, 0, `a = ${n(a)}`, 0, 14); side(a, 0, W, 0, `b = ${n(b)}`, 0, 14); side(b, H, W, H, `a`, 0, -12); side(0, H, b, H, `b`, 0, -12);
  side(0, 0, 0, d, `d = ${n(d)}`, -34, 0); side(0, d, 0, H, `c = ${n(c)}`, -34, 0); side(W, 0, W, c, 'c', 14, 0); side(W, c, W, H, 'd', 14, 0);
  // the running total
  const taken = pieces.slice(0, Math.max(0, k + (f > 0.5 ? 1 : 0))), left = W * H - taken.reduce((s, q) => s + q[2], 0);
  p.text(`box (a + b) × (c + d) = ${n(W)} × ${n(H)} = ${n(W * H)}`, 10, 24, '#333', 17);
  p.text(taken.length ? `${n(W * H)} − ${taken.map(q => n(q[2])).join(' − ')} = ${n(left)}` : 'take away the six corner pieces…', 10, 50, '#333', 17);
  const now = pieces[k];
  p.text(k >= pieces.length ? `left: ${n(left)} = a·d − b·c = ${n(a)}·${n(d)} − ${n(b)}·${n(c)}` : now ? `taking away a ${now[0]} = ${now[1]} = ${n(now[2])}` : '', 10, 76, k >= pieces.length ? edge(det) : now ? now[4] : '#333', 17);
  $('cap3').textContent = own ? `Your matrix [[${n(a)}, ${n(b)}], [${n(c)}, ${n(d)}]]: the box is ${n(W * H)}, the corners add up to ${n(W * H - det)}, and ${n(det)} is left, which is a·d − b·c.`
    : `This picture needs four positive numbers and no flip, so it uses [[3, 1], [1, 2]]; the same subtraction gives a·d − b·c for your matrix too.`;
}
let last = 0, ph3 = 0;
(function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; const r = $('ex3').getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) { ph3 = (ph3 + dt) % 11.5; t3 = Math.min(7.2, ph3 * 0.75 + 0.2); box(); }   // 1 s to look, a piece every 1.3 s, 2.5 s to read the end
  requestAnimationFrame(tick);
})(0);

const TRY = [() => { st.set([1, 1, 0, 1], 5); st.play(); }, () => { st.set([1, 0.5, 0.3, 1]); let k = 0; const id = setInterval(() => { k += 0.04; st.m = [1, 0.5 + 0.9 * k, 0.3, 1 - 1.5 * k]; st.update(); if (k >= 1) clearInterval(id); }, 50); }, () => { st.set([2, 0, 0, 2], 3); st.play(); }, () => { st.set([1, 2, 0.5, 1], 8); st.play(); }];
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { TRY[+b.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });
st.update();

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'The shear leans the square over into a parallelogram. Its area becomes…', options: [
      { label: 'more than 1', why: 'The parallelogram has the same base and the same height as the square, so its area is still exactly 1.' },
      { label: 'exactly 1', right: true, why: 'Same base, same height: sliding the top sideways changes no area. a·d − b·c = 1×1 − 1×0 = 1.' },
      { label: 'less than 1', why: 'It looks thinner, but base and height are unchanged: the area is still exactly 1.' }] },
    { prompt: 'ĵ swings round until it crosses to the other side of î. At the moment the two arrows lie along one line, the area is…', options: [
      { label: '0, and after that it counts as negative', right: true, why: 'Two arrows on one line span no area. Past that, ĵ is clockwise from î: space is flipped, and the minus sign says so.' },
      { label: 'small, but not 0', why: 'Two arrows on one line span no area at all: it is exactly 0, and negative once ĵ has crossed.' },
      { label: '0, and after that positive again', why: 'The size does come back, but ĵ is now on the other side of î. That is a flip, and the determinant shows it as negative.' }] },
    { prompt: 'Every length doubles. The area of the square becomes…', options: [
      { label: '2', why: 'It doubles across and it doubles up, both: 2 × 2 = 4.' },
      { label: '4', right: true, why: 'Twice as wide and twice as tall: a·d − b·c = 2×2 − 0×0 = 4.' },
      { label: '8', why: 'That would be a cube in space, doubling three ways. In the plane it is 2 × 2 = 4.' }] },
    { prompt: 'The columns of this matrix, (1, 0.5) and (2, 1), point along the same line. Its determinant is…', options: [
      { label: '0', right: true, why: '1×1 − 2×0.5 = 0. Two arrows on one line span no area.' },
      { label: '1', why: 'That is a·d alone. Take away b·c = 2×0.5 = 1 and nothing is left: 0.' },
      { label: 'negative', why: 'Negative would mean a flip with some area left. Here the arrows lie on one line, so the area is exactly 0.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from linalg.rs.
  const NF = (...v) => new Float64Array(v), times = (p, q) => dot(NF(p), NF(q));
  const of = ([a, b, c, d], area) => { const det = det2(a, b, c, d); return { ad: times(a, d), bc: times(b, c), det, area: times(area, Math.abs(det)) }; };
  const m1 = of([2, 1, 1, 3], 3), m2 = of([1, 3, 2, 1], 3), m3 = of([3, -2, -6, 4], 5);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The matrix with top row 2, 1 and bottom row 1, 3', intro: 'So a = 2, b = 1, c = 1 and d = 3. A triangle of area 3 is moved by it.', steps: [
      { text: 'a·d = 2 × 3 =', answer: m1.ad, explain: 'The two numbers on the diagonal from the top left.' },
      { text: 'b·c = 1 × 1 =', answer: m1.bc, explain: 'The other two.' },
      { text: 'det = a·d − b·c = 6 − 1 =', answer: m1.det, explain: 'Positive, so nothing is flipped. Every area grows 5 times.' },
      { text: 'The triangle’s new area: 3 × 5 =', answer: m1.area, explain: 'Every shape scales by the same factor as the unit square.' }] },
    { kind: 'completion', title: 'Top row 1, 3 and bottom row 2, 1', intro: 'The same four numbers in other places, and a triangle of area 3 again. The two products are done.', steps: [
      { text: 'a·d = 1 × 1 =', answer: m2.ad, given: true },
      { text: 'b·c = 3 × 2 =', answer: m2.bc, given: true },
      { text: 'det = a·d − b·c =', answer: m2.det, hint: '1 − 6. It is allowed to be negative.', explain: 'Negative: space is flipped over like a mirror image. ĵ now lies clockwise from î.' },
      { text: 'The triangle’s new area (an area is never negative):', answer: m2.area, hint: 'The size of the determinant, 5, is the area factor.', explain: '3 × 5, the same as before. The minus sign only says the triangle is now a mirror image.' }] },
    { kind: 'independent', title: 'Top row 3, −2 and bottom row −6, 4', intro: 'So a = 3, b = −2, c = −6 and d = 4. A shape of area 5 is moved by it.', steps: [
      { text: 'a·d =', answer: m3.ad, hint: '3 × 4.', explain: 'The diagonal from the top left.' },
      { text: 'b·c =', answer: m3.bc, hint: '(−2) × (−6). Minus times minus is plus.', explain: 'The two minus signs cancel.' },
      { text: 'det =', answer: m3.det, hint: 'a·d − b·c, with your two answers.', explain: '12 − 12. The columns (3, −6) and (−2, 4) lie on one line: the plane is squashed flat.' },
      { text: 'The shape’s new area:', answer: m3.area, hint: 'Multiply 5 by the size of the determinant.', explain: 'Everything lands on one line, so no area is left, and the move cannot be undone. Type this matrix into the picture at the top to see it.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the matrix and how far the move has gone
const m4 = v => (nums(v, 4)?.length === 4 ? [...v] : null), t01 = t => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1);
share(() => ({ m: st.m, t: st.t }), s => { const m = m4(s?.m); if (!m) return; st.m = m; st.t = t01(s.t); st.update(); });
