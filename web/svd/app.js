// The singular value decomposition: any matrix = turn (Vᵀ), stretch (Σ), turn (U). Slide through
// the three moves; compress a picture with the SVD; find principal components of a data cloud.
// Maths: pkg/lilavati.js (linalg); drawing: ../la.js.
import init, { svd2, pca2, Svd, apply2, det2, norm } from '../pkg/lilavati.js';
import { Plane, COL, I2, apply, rot, mul, fmt, matrixToy, basis, figPlane, clearFig } from '../la.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const P = new Plane($('plane'), 4);
let stage = 3, anim = null;
const st = matrixToy(P, { start: 5, change: s => { if (!anim) stage = 3; $('stage').value = stage; draw(s); } });
$('stage').addEventListener('input', e => { stage = +e.target.value; draw(st); });
$('rank1').addEventListener('change', () => draw(st));
$('playMove').addEventListener('click', () => {
  if (anim) cancelAnimationFrame(anim);
  const t0 = performance.now(), go = now => { stage = Math.min(3, (now - t0) / 1300); $('stage').value = stage; draw(st); anim = stage < 3 ? requestAnimationFrame(go) : null; };
  anim = requestAnimationFrame(go);
});

const clamp01 = x => Math.max(0, Math.min(1, x));
// the decomposition of A (or its rank-1 part), and the matrix after s of the three moves (0..3)
function parts(m) { const [tv, s1, s2, tu, f] = svd2(...m); return { tv, s1, s2: $('rank1').checked ? 0 : s2, tu, f }; }
function at(d, s) {
  const t1 = clamp01(s), t2 = clamp01(s - 1), t3 = clamp01(s - 2);
  // the stretches stay positive; a mirror (d.f = −1) is part of the last turn, U, which flips the second axis over
  const D = [1 + (d.s1 - 1) * t2, 0, 0, 1 + (d.s2 - 1) * t2], U = mul(rot(d.tu * t3), [1, 0, 0, 1 + (d.f - 1) * t3]);
  return mul(U, mul(D, rot(-d.tv * t1)));
}
const deg = t => `${Math.round(t * 180 / Math.PI)}°`.replace('-', '−');
const STAGES = ['start', 'after Vᵀ (turn)', 'after Σ (stretch)', 'after U (turn): A'], uName = d => (d.f < 0 ? 'turn and flip' : 'turn');

function drawSvd(p, d, s, labels = true) {
  const M = at(d, s), v1 = [Math.cos(d.tv), Math.sin(d.tv)], v2 = [-Math.sin(d.tv), Math.cos(d.tv)];
  p.grid(M, 'rgba(37,99,235,.22)').axes().circle(I2, null, 'rgba(0,0,0,.2)', 2).circle(M, 'rgba(14,165,233,.15)', '#0369a1', 3);
  const a1 = apply(M, ...v1), a2 = apply(M, ...v2);
  p.arrow(...a1, COL.w, { width: 4, label: labels ? (s >= 3 ? 'σ₁·u₁' : 'v₁') : '' }).arrow(...a2, COL.blue, { width: 4, label: labels ? (s >= 3 ? 'σ₂·u₂' : 'v₂') : '' });
}
function draw(s) {
  const d = parts(s.m);
  P.clear(); drawSvd(P, d, stage);
  if (stage >= 3 && !$('rank1').checked) basis(P, s.m);
  const k = Math.min(3, Math.floor(stage + 1e-6));
  $('sVal').textContent = k === 3 ? `after U (${uName(d)}): A` : STAGES[k];
  $('say').innerHTML = `Turn <b>${deg(-d.tv)}</b>, stretch by <b>σ₁ = ${fmt(d.s1)}</b> and <b>σ₂ = ${fmt(d.s2)}</b>, turn <b>${deg(d.tu)}</b>${d.f < 0 ? ' and flip one axis over' : ''}.${$('rank1').checked ? ' Rank 1: only the biggest stretch kept.' : ''}`;
  explain(s.m, d);
}

// a 48 × 48 picture made from numbers: a smiling face on a soft gradient, with stripes
const N = 48, IMG = new Float64Array(N * N);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x = (j - 23.5) / 20, y = (i - 23.5) / 20, r = Math.hypot(x, y);
  let v = 0.35 + 0.25 * (j / N) + (i > 40 && (j >> 2) % 2 ? 0.25 : 0);
  if (r < 0.95) v = 0.85;
  if (Math.hypot(x + 0.35, y + 0.3) < 0.13 || Math.hypot(x - 0.35, y + 0.3) < 0.13) v = 0.1;
  if (Math.abs(r - 0.55) < 0.07 && y > 0.15) v = 0.15;
  IMG[i * N + j] = v;
}
const svdImg = new Svd(IMG, N, N);
const KS = [1, 2, 5, 10, 48], RECON = KS.map(k => svdImg.approx(k));
function picture(c, data, x0, y0, size) {
  const px = size / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const g = Math.round(255 * Math.max(0, Math.min(1, data[i * N + j]))); c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(x0 + j * px, y0 + i * px, px + 0.6, px + 0.6); }
}
// a round blob of 240 points (fixed, seeded), for PCA
const BLOB = []; { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 240; k++) { const a = Math.sqrt(-2 * Math.log(r() + 1e-12)), t = 2 * Math.PI * r(); BLOB.push(0.55 * a * Math.cos(t), 0.55 * a * Math.sin(t)); } }

// a label beside the point (x, y), pushed off it by gap px towards the world direction (nx, ny)
function side(p, text, x, y, nx, ny, color, size = 20, gap = 12) {
  const n = Math.hypot(nx, ny) || 1, ux = nx / n, uy = -ny / n, z = p.zoom, [px, py] = p.P(x, y), { c } = p;
  c.save(); c.font = `600 ${size * z}px system-ui`; c.fillStyle = color; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)';
  c.textAlign = ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center'; c.textBaseline = uy > 0.35 ? 'top' : uy < -0.35 ? 'bottom' : 'middle';
  const X = px + ux * gap * z, Y = py + uy * gap * z; c.strokeText(text, X, Y); c.fillText(text, X, Y); c.restore();
}
// a figure that animates only while it is on screen; frame(t) draws it t seconds after it came into view,
// and a redraw from the toy shows the frame it has reached (before that, the frame at still seconds)
const ramp = (t, a, b) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
function animated(id, frame, still) {
  const cv = $(id); let t = still, t0 = 0, id2 = 0, on = false;
  const tick = now => { t = (now - t0) / 1000; frame(t); id2 = on ? requestAnimationFrame(tick) : 0; };
  new IntersectionObserver(([en]) => { on = en.isIntersecting; if (on && !id2) { t0 = performance.now(); id2 = requestAnimationFrame(tick); } }, { threshold: 0.4 }).observe(cv);
  return () => frame(t);
}
let D = null;
// Step 3: one picture going through the three moves, with the move it is on written above it
const LOOP = 8.4;
const ex3 = animated('ex3', t => {
  const d = D, cv = clearFig('ex3'), c = cv.getContext('2d'), W = cv.width, top = 66, size = cv.height - top - 6;
  const p = new Plane(cv, Math.max(1.8, d.s1 + 0.6), [(W - size) / 2, top, size]), u = t % LOOP;
  let s = 0; for (let k = 0; k < 3; k++) s += ramp(u, 0.8 + 2 * k, 2.1 + 2 * k);
  p.clip(); drawSvd(p, d, s); p.done();
  const k = s < 0.01 ? 0 : Math.min(3, Math.ceil(s - 0.01));
  const say = ['Start: the circle, with v₁ and v₂ at right angles', `Move 1 of 3 · Vᵀ: turn by ${deg(-d.tv)}`,
    `Move 2 of 3 · Σ: stretch by σ₁ = ${fmt(d.s1)} and σ₂ = ${fmt(d.s2)}`, `Move 3 of 3 · U: turn by ${deg(d.tu)}${d.f < 0 ? ', flipping one axis' : ''}`][k];
  c.font = '600 18px system-ui'; c.fillStyle = '#333'; c.textAlign = 'center'; c.fillText(say, W / 2, 26); c.textAlign = 'left';
  // three bars that fill as each move happens
  const bw = (W - 64) / 3; for (let j = 0; j < 3; j++) { c.fillStyle = '#e7e5e4'; c.fillRect(16 + j * (bw + 16), 40, bw, 7); c.fillStyle = '#0369a1'; c.fillRect(16 + j * (bw + 16), 40, bw * clamp01(s - j), 7); }
}, 7.4);

function explain(m, d) {
  D = d;
  { const p = figPlane('ex1', 3.4); clearFig('ex1'); p.clip(); drawSvd(p, d, 3, false); p.done();
    p.text(`σ₁ = ${fmt(d.s1)} (longest radius)`, 14, 30, COL.w, 18).text(`σ₂ = ${fmt(d.s2)} (shortest)`, 14, 54, COL.blue, 18); }
  // Step 2: zoomed in so the circle is big; each label sits just past its arrow's tip
  { clearFig('ex2'); const p = figPlane('ex2', Math.max(1.75, d.s1 + 0.6)), M = at(d, 3), v1 = [Math.cos(d.tv), Math.sin(d.tv)], v2 = [-Math.sin(d.tv), Math.cos(d.tv)];
    const a1 = apply(M, ...v1), a2 = apply(M, ...v2);
    p.clip().axes().circle(I2, null, 'rgba(0,0,0,.25)').circle(M, null, '#0369a1');
    p.arrow(...v1, 'rgba(124,58,237,.45)', { width: 3 }).arrow(...v2, 'rgba(37,99,235,.45)', { width: 3 });
    p.arrow(...a1, COL.w, { width: 4 }).arrow(...a2, COL.blue, { width: 4 }).done();
    side(p, 'v₁', ...v1, ...v1, 'rgba(124,58,237,.8)', 20); side(p, 'v₂', ...v2, ...v2, 'rgba(37,99,235,.8)', 20);
    if (Math.hypot(...a1) > 0.05) side(p, 'Av₁', ...a1, ...a1, COL.w, 20);
    if (Math.hypot(...a2) > 0.05) side(p, 'Av₂', ...a2, ...a2, COL.blue, 20);
    // what they are, in the bottom corner, well outside the ellipse
    const { c } = p, z = p.zoom, W = p.cv.width, H = p.cv.height; c.font = `600 ${18 * z}px system-ui`; c.textAlign = 'right';
    c.fillStyle = COL.w; c.fillText('Av₁ = σ₁·u₁', W - 12, H - 14 - 26 * z); c.fillStyle = COL.blue; c.fillText('Av₂ = σ₂·u₂', W - 12, H - 14); c.textAlign = 'left'; }
  ex3();
  // Step 4: the picture from 1, 2, 5, 10 and 48 layers, and below, how big each layer is
  { const cv = clearFig('ex4'), c = cv.getContext('2d'), w = cv.width / 5, size = w - 14, vals = svdImg.values();
    RECON.forEach((img, k) => { picture(c, img, k * w + 7, 40, size); c.fillStyle = '#333'; c.font = '600 15px system-ui'; c.fillText(`${KS[k]} layer${KS[k] > 1 ? 's' : ''}`, k * w + 10, 28); c.textAlign = 'center'; c.font = '600 15px system-ui'; c.fillText((KS[k] === N ? N * N : KS[k] * (2 * N + 1)).toLocaleString('en-GB'), k * w + w / 2, 40 + size + 22);
      c.font = '13px system-ui'; c.fillStyle = '#555'; c.fillText('numbers', k * w + w / 2, 40 + size + 42); c.textAlign = 'left'; });
    const n = 20, x0 = 40, x1 = cv.width - 14, y0 = cv.height - 30, h = y0 - (40 + size + 86), bw = (x1 - x0) / n;
    c.fillStyle = '#333'; c.font = '600 14px system-ui'; c.fillText('the size σ of each layer, biggest first', x0, y0 - h - 10);
    for (let k = 0; k < n; k++) { c.fillStyle = k < 5 ? '#0369a1' : '#9fb7c9'; const bh = h * vals[k] / vals[0]; c.fillRect(x0 + k * bw + 2, y0 - bh, bw - 4, bh); }
    c.fillStyle = '#555'; c.font = '13px system-ui'; c.textAlign = 'center';
    for (const k of [1, 5, 10, 15, 20]) c.fillText(String(k), x0 + (k - 0.5) * bw, y0 + 18);
    c.textAlign = 'left'; c.fillRect(x0, y0, x1 - x0, 1); }
  { const p = figPlane('ex5', 4); clearFig('ex5'); p.clip().axes();
    const pts = []; for (let k = 0; k < BLOB.length; k += 2) pts.push(...apply(m, BLOB[k], BLOB[k + 1]));
    const [mx, my, l1, l2, ux, uy] = pca2(new Float64Array(pts));
    for (let k = 0; k < pts.length; k += 2) { const t = (pts[k] - mx) * ux + (pts[k + 1] - my) * uy; p.line(pts[k], pts[k + 1], mx + t * ux, my + t * uy, 'rgba(0,0,0,.08)', 1); p.dot(pts[k], pts[k + 1], 3, 'rgba(37,99,235,.55)'); p.dot(mx + t * ux, my + t * uy, 2.5, 'rgba(124,58,237,.6)'); }
    const r1 = 2 * Math.sqrt(l1), r2 = 2 * Math.sqrt(l2);
    p.arrow(ux * r1, uy * r1, COL.w, { from: [mx, my], width: 4, label: 'PC 1' }).arrow(-uy * r2, ux * r2, COL.blue, { from: [mx, my], width: 4, label: 'PC 2' }).done();
    let diff = Math.abs(Math.atan2(uy, ux) - d.tu) % Math.PI; diff = Math.min(diff, Math.PI - diff);
    $('cap5').textContent = `240 points: a round blob moved by your matrix. PCA's first direction is ${Math.round(diff * 180 / Math.PI)}° from your matrix's u₁, and the spreads are in the ratio ${fmt(Math.sqrt(l1 / Math.max(l2, 1e-12)), 1)} : 1 (σ₁/σ₂ = ${fmt(d.s1 / Math.max(d.s2, 1e-12), 1)}). Purple dots: the data squeezed to one number each.`; }
}

const TRY = [() => { stage = 0; $('stage').value = 0; draw(st); let s = 0; const id = setInterval(() => { s += 0.03; stage = Math.min(3, s); $('stage').value = stage; draw(st); if (s >= 3) clearInterval(id); }, 40); },
  () => st.set([0.866, -0.5, 0.5, 0.866], 2), () => { st.set([1, 1, 0, 1], 5); $('rank1').checked = true; draw(st); }, () => { $('rank1').checked = false; st.set([-1, 0, 0, 1], 6); $('playMove').click(); }];
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { if (+b.dataset.try !== 2) $('rank1').checked = false; TRY[+b.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });
st.update();
// play the three moves once, so the turn, stretch and turn are seen before anything is touched
setTimeout(() => { if (stage === 3) $('playMove').click(); }, 700);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'The matrix is played as three moves: a turn, a stretch along the axes, a turn. During which move does the circle stop being a circle?', options: [
      { label: 'The first turn', why: 'Turning a circle leaves a circle. Only the stretch changes its shape.' },
      { label: 'The stretch along the axes', right: true, why: 'A turn keeps every length, so only the stretch can make the circle into an ellipse.' },
      { label: 'The last turn', why: 'By then it is already an ellipse. The last turn only swings it into place; the stretch made it.' }] },
    { prompt: 'This matrix is a pure turn by 30°. Its two stretches σ₁ and σ₂ are…', options: [
      { label: '1 and 1', right: true, why: 'A turn makes nothing longer or shorter, so the circle stays a circle of radius 1.' },
      { label: '30 and 30', why: 'σ₁ and σ₂ are stretch factors, not angles. A turn stretches nothing: 1 and 1.' },
      { label: '1 and 0', why: 'A 0 would squash the circle flat. A turn keeps every length: 1 and 1.' }] },
    { prompt: 'You keep only the biggest stretch and set the other to 0. The ellipse will…', options: [
      { label: 'collapse onto its long axis', right: true, why: 'With σ₂ set to 0 nothing is left across the ellipse, only the long radius σ₁.' },
      { label: 'collapse onto its short axis', why: 'The short axis is the one that is dropped. What stays is the long axis, the biggest stretch.' },
      { label: 'shrink into a smaller ellipse', why: 'One of its two radii becomes exactly 0, so it has no width at all: it collapses onto its long axis.' }] },
    { prompt: 'A mirror flips space over, left for right. Its two stretches σ₁ and σ₂ are…', options: [
      { label: '1 and −1', why: 'A stretch is never negative. The flip is put into one of the turns, and both stretches are 1.' },
      { label: '1 and 1', right: true, why: 'Nothing gets longer or shorter. The flip is put into one of the turns, so both stretches stay positive.' },
      { label: '1 and 0', why: 'Nothing is squashed: the circle stays a circle. Both stretches are 1.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from linalg.rs.
  const r4 = x => Math.round(x * 1e4) / 1e4, n = x => String(r4(x)).replace('-', '−');
  const of = m => { const s = svd2(...m), v = [r4(Math.cos(s[0])), r4(Math.sin(s[0]))], av = apply2(...m, ...v); return { v, av, s1: s[1], s2: s[2], det: det2(...m), len: norm(new Float64Array(av)) }; };
  const k1 = of([3, 0, 4, 5]), k2 = of([1, 1, 0, 1]), k3 = of([1, 2, 2, 1]);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The two stretches of the matrix with rows 3, 0 and 4, 5', intro: `The arrow on the circle that lands on the ellipse’s longest radius is v₁ ≈ (${n(k1.v[0])}, ${n(k1.v[1])}). The page’s maths found it for you.`, steps: [
      { text: `A v₁, first number: 3×${n(k1.v[0])} + 0×${n(k1.v[1])} ≈`, answer: r4(k1.av[0]), explain: 'The top row times v₁.' },
      { text: `A v₁, second number: 4×${n(k1.v[0])} + 5×${n(k1.v[1])} ≈`, answer: r4(k1.av[1]), explain: 'The bottom row times v₁.' },
      { text: `σ₁ is the length of that arrow: √(${n(k1.av[0])}² + ${n(k1.av[1])}²) ≈`, answer: r4(k1.len), explain: 'v₁ had length 1, so the length it lands with is the stretch: the ellipse’s longest radius.' },
      { text: 'The determinant: 3×5 − 0×4 =', answer: k1.det, explain: 'The area factor (part 3 of the chapter). The circle of area π becomes an ellipse of area π·σ₁·σ₂, so σ₁·σ₂ = 15.' },
      { text: `σ₂ = 15 ÷ ${n(k1.len)} ≈`, answer: r4(k1.s2), explain: 'The ellipse’s shortest radius. Every arrow on the circle is stretched by something between these two.' }] },
    { kind: 'completion', title: 'The shear: rows 1, 1 and 0, 1', intro: `Here v₁ ≈ (${n(k2.v[0])}, ${n(k2.v[1])}). The first two moves are done. You make the last three, with a calculator.`, steps: [
      { text: `A v₁, first number: 1×${n(k2.v[0])} + 1×${n(k2.v[1])} ≈`, answer: r4(k2.av[0]), given: true },
      { text: `A v₁, second number: 0×${n(k2.v[0])} + 1×${n(k2.v[1])} ≈`, answer: r4(k2.av[1]), given: true },
      { text: `σ₁, the length of (${n(k2.av[0])}, ${n(k2.av[1])}):`, answer: r4(k2.s1), tol: 0.01, hint: `Pythagoras: √(${n(k2.av[0])}² + ${n(k2.av[1])}²).`, explain: 'The longest radius of the ellipse a shear makes out of the circle.' },
      { text: 'The determinant of the shear:', answer: k2.det, hint: 'a·d − b·c = 1×1 − 1×0.', explain: 'A shear keeps every area.' },
      { text: 'σ₂:', answer: r4(k2.s2), tol: 0.005, hint: 'σ₁·σ₂ equals the determinant, so divide the determinant by σ₁.', explain: `1 ÷ ${n(k2.s1)}. Stretched one way and squeezed the other, and the area stays 1.` }] },
    { kind: 'independent', title: 'The matrix with rows 1, 2 and 2, 1', intro: `Here v₁ ≈ (${n(k3.v[0])}, ${n(k3.v[1])}). All five moves are yours.`, steps: [
      { text: 'A v₁, first number:', answer: r4(k3.av[0]), tol: 0.01, hint: `The top row times v₁: 1×${n(k3.v[0])} + 2×${n(k3.v[1])}.`, explain: 'Three times 0.7071.' },
      { text: 'A v₁, second number:', answer: r4(k3.av[1]), tol: 0.01, hint: `The bottom row times v₁: 2×${n(k3.v[0])} + 1×${n(k3.v[1])}.`, explain: 'The same again.' },
      { text: 'σ₁:', answer: r4(k3.s1), tol: 0.01, hint: 'The length of the arrow you just found, by Pythagoras.', explain: `√(${n(k3.av[0])}² + ${n(k3.av[1])}²) ≈ 3.` },
      { text: 'The determinant:', answer: k3.det, hint: 'a·d − b·c = 1×1 − 2×2.', explain: 'Negative: this matrix flips space over.' },
      { text: 'σ₂ (a stretch is never negative):', answer: r4(k3.s2), tol: 0.005, hint: 'Take the size of the determinant, 3, and divide by σ₁.', explain: '3 ÷ 3. The flip is put into one of the turns, so σ₂ is 1, not −1. The eigenvalues of this matrix are 3 and −1: not the same thing as its singular values.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the matrix and which stage of the move is shown
const m4 = v => (nums(v, 4)?.length === 4 ? [...v] : null), t01 = t => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1);
share(() => ({ m: st.m, t: st.t, stage }), s => {
  const m = m4(s?.m); if (!m || !Number.isFinite(s.stage)) return;
  st.m = m; st.t = t01(s.t); st.update(); stage = Math.max(0, Math.min(3, s.stage)); $('stage').value = stage; draw(st);
});
