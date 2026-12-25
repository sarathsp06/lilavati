// Vectors and the dot product: two arrows you drag, their dot product, angle, shadow and length
// (three norms), and a one-neuron classifier you can train. Maths: pkg/lilavati.js (linalg).
import init, { dot, cosine, norm as vlen, angle_deg } from '../pkg/lilavati.js';
import { Plane, COL, fmt, vec, fitPlane } from '../la.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const F = (...v) => new Float64Array(v);
const P = new Plane($('plane'), 4);
let a = [3, 1], b = [1, 2], mode = 'arrows', norm = '2';
let w = [1, -1], bias = 0.5, learning = null;

const PAIRS = [['Pointing roughly the same way', [3, 1], [1, 2]], ['At right angles', [3, 1], [-1, 3]], ['Opposite', [2, 1], [-2.4, -1.2]], ['Same direction, twice as long', [1.5, 1], [3, 2]]];
PAIRS.forEach(([n], k) => $('pairs').append(new Option(n, k)));
$('pairs').append(Object.assign(new Option('Your own', 'own'), { disabled: true }));
$('pairs').addEventListener('change', () => { if ($('pairs').value === 'own') return; [, a, b] = PAIRS[+$('pairs').value]; a = [...a]; b = [...b]; draw(); });
$('norm').addEventListener('change', e => { norm = e.target.value; draw(); });
$('mode').addEventListener('change', e => { mode = e.target.value; $('arrowsBox').hidden = mode !== 'arrows'; $('neuronBox').hidden = mode !== 'neuron'; draw(); });
$('bias').addEventListener('input', e => { bias = +e.target.value; draw(); });

P.handle(() => (mode === 'arrows' ? a : [NaN, NaN]), (x, y) => { a = [x, y]; $('pairs').value = 'own'; draw(); })
 .handle(() => (mode === 'arrows' ? b : [NaN, NaN]), (x, y) => { b = [x, y]; $('pairs').value = 'own'; draw(); })
 .handle(() => (mode === 'neuron' ? w : [NaN, NaN]), (x, y) => { w = [x, y]; draw(); });

const len = (v, n = norm) => (n === '1' ? Math.abs(v[0]) + Math.abs(v[1]) : n === 'inf' ? Math.max(Math.abs(v[0]), Math.abs(v[1])) : Math.hypot(...v));
// the outline of all arrows with length r in a norm (dashed if asked)
function ball(p, r, n, color, dash, width = 2) {
  const pts = n === '1' ? [r, 0, 0, r, -r, 0, 0, -r] : n === 'inf' ? [r, r, -r, r, -r, -r, r, -r] : Array.from({ length: 96 }, (_, k) => [r * Math.cos(k * Math.PI / 48), r * Math.sin(k * Math.PI / 48)]).flat();
  p.c.setLineDash(dash || []); p.poly(pts, undefined, null, color, width); p.c.setLineDash([]);
}
const fp = v => { const t = fmt(v, 1); return t[0] === '−' ? `(${t})` : t; };   // negatives in brackets: 2×(−1), not 2×-1
const n1 = v => fmt(v, 1).replace(/\.0$/, ''), b1 = v => (v < 0 ? `(${n1(v)})` : n1(v));   // 3, not 3.0; (−2) in a product
const n2 = v => fmt(v, 2).replace(/\.?0+$/, '');
const sgn = v => (v >= 0 ? COL.pos : COL.neg);   // positive / negative (green and red mean across and up)
const deg = v => (v * 180 / Math.PI).toFixed(0);

// ---------- the neuron: two kinds of points, a line that sorts them ----------
let pts = [];
function newPoints(seed = 1) {
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const dir = rnd() * Math.PI * 2, nx = Math.cos(dir), ny = Math.sin(dir), off = (rnd() - 0.5) * 1.2;
  pts = [];
  while (pts.length < 18) { const x = (rnd() - 0.5) * 6.6, y = (rnd() - 0.5) * 6.6, side = x * nx + y * ny + off; if (Math.abs(side) > 0.5) pts.push([x, y, side > 0 ? 1 : -1]); }
}
newPoints(3);
const says = p => w[0] * p[0] + w[1] * p[1] + bias;
const correct = () => pts.filter(p => Math.sign(says(p)) === p[2]).length;
$('shuffle').addEventListener('click', () => { newPoints(Math.floor(Math.random() * 1000) + 2); draw(); });
// the perceptron rule: for a wrong point, w += label · x and the bias w₀ += label (scaled down so you can watch)
$('learn').addEventListener('click', () => {
  if (learning) { clearInterval(learning); learning = null; $('learn').textContent = 'Let it learn'; return; }
  $('learn').textContent = 'Stop'; let k = 0, n = 0;
  learning = setInterval(() => {
    const wrong = pts.filter(p => Math.sign(says(p)) !== p[2]);
    if (!wrong.length || n > 400) { clearInterval(learning); learning = null; $('learn').textContent = 'Let it learn'; draw(); return; }
    const p = wrong[k++ % wrong.length]; n++;
    w = [w[0] + 0.3 * p[2] * p[0], w[1] + 0.3 * p[2] * p[1]]; bias = Math.max(-6, Math.min(6, bias + 0.3 * p[2]));
    const m = Math.hypot(...w); if (m > 3.8) w = w.map(v => v * 3.8 / m);
    $('bias').value = bias; draw(p);
  }, 160);
});

function neuronShade(p, ww, bb, alpha = 0.10) {
  const { c } = p, [l, t, W] = p.box, step = W / 60;
  for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) {
    const x = (l + (i + 0.5) * step - l - W / 2) / p.s, y = (t + W / 2 - (t + (j + 0.5) * step)) / p.s;
    c.fillStyle = ww[0] * x + ww[1] * y + bb > 0 ? `rgba(37,99,235,${alpha})` : `rgba(234,88,12,${alpha * 0.7})`;
    c.fillRect(l + i * step, t + j * step, step + .5, step + .5);
  }
  // the line w·x + b = 0
  const n2 = ww[0] ** 2 + ww[1] ** 2;
  if (n2 > 1e-9) { const px = -bb * ww[0] / n2, py = -bb * ww[1] / n2, dx = -ww[1], dy = ww[0], k = 20 / Math.sqrt(n2); p.line(px - dx * k, py - dy * k, px + dx * k, py + dy * k, '#111', 2.5); }
}
function points(p, hit) {
  for (const q of pts) {
    const ok = Math.sign(says(q)) === q[2];
    if (q[2] > 0) p.dot(q[0], q[1], 8, '#2563eb'); else { const [x, y] = p.P(q[0], q[1]); p.c.fillStyle = '#ea580c'; p.c.fillRect(x - 8, y - 8, 16, 16); }
    if (!ok) p.ring(q[0], q[1], 14, '#dc2626');
    if (hit === q) p.ring(q[0], q[1], 20, '#111');
  }
}

function draw(hit) {
  P.clear().grid(undefined, 'rgba(0,0,0,.07)').axes();
  if (mode === 'arrows') {
    const d = dot(F(...a), F(...b)), aa = a[0] ** 2 + a[1] ** 2, k = aa > 1e-9 ? d / aa : 0, pr = [a[0] * k, a[1] * k];
    ball(P, len(a), norm, 'rgba(245,158,11,.7)', [10, 8]);
    P.through(a[0], a[1], 'rgba(245,158,11,.25)', 1.5);
    P.line(b[0], b[1], pr[0], pr[1], '#888', 1.5, [6, 6]);
    P.line(0, 0, pr[0], pr[1], sgn(d), 12);
    // the angle between them
    const ta = Math.atan2(a[1], a[0]), tb = Math.atan2(b[1], b[0]), [ox, oy] = P.P(0, 0);
    let dt = tb - ta; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI;
    P.c.strokeStyle = '#555'; P.c.lineWidth = 2; P.c.beginPath(); P.c.arc(ox, oy, 46, -ta, -(ta + dt), dt > 0); P.c.stroke();
    P.arrow(a[0], a[1], COL.v, { label: 'a' }).arrow(b[0], b[1], COL.w, { label: 'b' });
    P.dot(a[0], a[1], 7, COL.v).dot(b[0], b[1], 7, COL.w);
    shadowLabel(P, a, b, pr, d);
    const cs = cosine(F(...a), F(...b)), ang = Math.acos(Math.max(-1, Math.min(1, cs)));
    const nm = norm === '1' ? '‖a‖₁' : norm === 'inf' ? '‖a‖∞' : '|a|';
    $('say').innerHTML = `a·b = ${fp(a[0])}×${fp(b[0])} + ${fp(a[1])}×${fp(b[1])} = <b>${fmt(d)}</b>. Angle θ (theta) between them: <b>${deg(ang)}°</b>, cos θ = <b>${fmt(cs)}</b>. Lengths: ${nm} = <b>${fmt(len(a))}</b>, |b| = <b>${fmt(Math.hypot(...b))}</b>.`;
  } else {
    neuronShade(P, w, bias); points(P, hit);
    P.arrow(w[0], w[1], COL.w, { label: 'w' }).dot(w[0], w[1], 7, COL.w);
    $('bVal').textContent = fmt(bias, 1);
    $('say').innerHTML = `The neuron says <b>yes</b> (blue side) when w·x + w₀ = ${fmt(w[0], 1)}·x + ${fmt(w[1], 1)}·y + ${fmt(bias, 1)} &gt; 0. Sorted right: <b>${correct()} of ${pts.length}</b>.`;
  }
  explain();
}

// the shadow of b on a gets its name, beside the bar on the side away from b
function shadowLabel(p, a, b, pr, d, str = 'shadow of b on a') {
  const la = Math.hypot(...a), L = Math.hypot(...pr); if (la < 1e-9 || L < 0.09 * p.range) return;
  let nx = -a[1] / la, ny = a[0] / la; if (nx * b[0] + ny * b[1] > 0) { nx = -nx; ny = -ny; }
  const size = 20 * p.zoom; p.c.font = `600 ${size}px system-ui`;
  const tw = p.c.measureText(str).width / p.s, th = size / p.s, k = 0.06 * p.range + Math.abs(nx) * tw / 2 + Math.abs(ny) * th / 2;
  const mx = pr[0] / 2 + nx * k, my = pr[1] / 2 + ny * k;   // the label's centre; label() writes from 8 px right and up of its point
  p.label(str, mx - tw / 2 - 8 / p.s, my - th / 2 + 8 / p.s, sgn(d), 20);
}
const fp2 = v => { const t = fmt(v); return t[0] === '−' ? `(${t})` : t; };
const NORM = { '2': '#2563eb', '1': '#475569', inf: '#a16207' };

// ---------- the step-by-step figures ----------
function fig(id, range = 4) { const cv = $(id), p = new Plane(cv, range, [(cv.width - cv.height) / 2, 0, cv.height]); p.c.clearRect(0, 0, cv.width, cv.height); return p; }
const WORDS = [['cat', 3, 1.2], ['kitten', 3.2, 0.6], ['dog', 2.8, 1.8], ['puppy', 2.5, 2.3], ['car', -1.4, 3], ['truck', -2, 2.5], ['bicycle', -0.6, 3.2], ['banana', -2.8, -1.4], ['apple', -2.4, -2.1]];
function explain() {
  { const p = fig('ex1'); p.grid(undefined, 'rgba(0,0,0,.07)').axes();
    p.line(0, 0, a[0], 0, COL.i, 4, [8, 6]).line(a[0], 0, a[0], a[1], COL.j, 4, [8, 6]).arrow(a[0], a[1], COL.v, { label: `a = ${vec(a[0], a[1], 1)}` });
    $('cap1').textContent = `Your arrow a: ${fmt(a[0], 1)} across, then ${fmt(a[1], 1)} up. As a list: [${fmt(a[0], 1)}, ${fmt(a[1], 1)}].`; }
  { // every arrow as long as a, in each measure: all three outlines pass through a's tip
    const cv = $('ex2'), z = new Plane(cv).zoom, band = 100 * z, w = Math.min(cv.width, cv.height - band);
    const r1 = len(a, '1'), r2 = len(a, '2'), ri = len(a, 'inf'), p = new Plane(cv, Math.max(1, r1, ri) * 1.12, [(cv.width - w) / 2, band, w]);
    p.c.clearRect(0, 0, cv.width, cv.height); p.clip().grid(undefined, 'rgba(0,0,0,.06)').axes();
    ball(p, r2, '2', NORM['2'], null, 2.5); ball(p, r1, '1', NORM['1'], null, 2.5); ball(p, ri, 'inf', NORM.inf, null, 2.5);
    p.line(0, 0, a[0], 0, COL.i, 4, [8, 6]).line(a[0], 0, a[0], a[1], COL.j, 4, [8, 6]).arrow(a[0], a[1], COL.v, { label: 'a' }).done();
    const ab = v => (v < 0 ? `|${n1(v)}|` : n1(v));
    p.text(`L², straight line: √(${b1(a[0])}² + ${b1(a[1])}²) = ${fmt(r2)}`, 12, 26, NORM['2'], 19)
     .text(`L¹, city blocks: ${ab(a[0])} across + ${ab(a[1])} up = ${n2(r1)}`, 12, 54, NORM['1'], 19)
     .text(`L∞, biggest part: the larger of ${ab(a[0])} and ${ab(a[1])} = ${n2(ri)}`, 12, 82, NORM.inf, 19);
    $('cap2').textContent = `Every arrow as long as your a, in each measure: a circle (L²), a diamond (L¹) and a square (L∞). All three pass through a's tip. Dashed: the city-block walk, ${n1(Math.abs(a[0]))} across then ${n1(Math.abs(a[1]))} up.`; }
  { // multiply matching numbers (columns), then add the products
    const cv = $('ex3'), c = cv.getContext('2d'), z = new Plane(cv).zoom, f = 22 * z, rh = 2 * f, L = 1.8 * f, cw = (cv.width - L - 20) / 2;
    c.clearRect(0, 0, cv.width, cv.height); c.textAlign = 'center'; c.textBaseline = 'middle';
    const font = (wt, sz, str, maxW) => { c.font = `${wt} ${sz}px system-ui`; const tw = c.measureText(str).width; if (maxW && tw > maxW) c.font = `${wt} ${sz * maxW / tw}px system-ui`; };
    const cx = k => L + 10 + cw * (k + 0.5), H = 0.9 * f + 3 * rh + 0.9 * f + rh;
    let y = (cv.height - H) / 2 + 0.45 * f;
    c.fillStyle = '#666'; ['1st numbers', '2nd numbers'].forEach((t, k) => { font(400, 0.75 * f, t); c.fillText(t, cx(k), y); });
    y += 0.45 * f + rh / 2;
    [['a', a, COL.v], ['b', b, COL.w]].forEach(([n, v, col]) => {
      font(600, f, n); c.fillStyle = col; c.fillText(n, L / 2, y);
      v.forEach((x, k) => { c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(cx(k) - cw * 0.38, y - 0.75 * f, cw * 0.76, 1.5 * f); c.fillText(n1(x), cx(k), y); });
      y += rh;
    });
    const pr = [a[0] * b[0], a[1] * b[1]];
    font(600, 0.8 * f, 'a×b'); c.fillStyle = '#333'; c.fillText('a×b', L / 2, y);
    pr.forEach((x, k) => { const t = `${b1(a[k])} × ${b1(b[k])} = ${n2(x)}`; font(600, f, t, cw - 12); c.fillStyle = '#111'; c.fillText(t, cx(k), y); });
    // a bracket under both products, collecting them with a +
    const by = y + 0.8 * f, x1 = cx(0) - cw * 0.3, x2 = cx(1) + cw * 0.3, mid = (cx(0) + cx(1)) / 2;
    c.strokeStyle = '#555'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, by - 0.35 * f); c.lineTo(x1, by); c.lineTo(x2, by); c.lineTo(x2, by - 0.35 * f); c.moveTo(mid, by); c.lineTo(mid, by + 0.4 * f); c.stroke();
    font(700, 1.2 * f, '+'); c.fillStyle = '#555'; c.fillText('+', mid, y);
    y = by + 0.4 * f + rh / 2;
    const tot = `a·b = ${n2(pr[0])} + ${b1(+pr[1].toFixed(2))} = ${n2(pr[0] + pr[1])}`; font(700, 1.15 * f, tot, cv.width - 20); c.fillStyle = '#111'; c.fillText(tot, mid, y);
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; }
  { // the shadow of b on a, worked into |a| × shadow = a·b
    const cv = $('ex4'), z = new Plane(cv).zoom, band = 122 * z, w = Math.min(cv.width, cv.height - band);
    const d = a[0] * b[0] + a[1] * b[1], la = Math.hypot(...a), lb = Math.hypot(...b), cs = la && lb ? d / (la * lb) : 0, sh = la ? d / la : 0, pr = la ? [a[0] * sh / la, a[1] * sh / la] : [0, 0];
    const p = fitPlane(cv, [0, 0, ...a, ...b, ...pr], [0, band, cv.width, cv.height - band]);
    p.c.clearRect(0, 0, cv.width, cv.height); p.clip().axes('rgba(0,0,0,.15)').through(a[0], a[1], 'rgba(245,158,11,.3)', 1.5);
    p.line(b[0], b[1], pr[0], pr[1], '#666', 2, [7, 6]);
    const ux = a[0] / (la || 1), uy = a[1] / (la || 1), gx = b[0] - pr[0], gy = b[1] - pr[1], gl = Math.hypot(gx, gy), q = 13 * z / p.s, sd = Math.sign(sh) || 1;
    if (gl > 2 * q) p.poly([pr[0], pr[1], pr[0] + gx / gl * q, pr[1] + gy / gl * q, pr[0] + gx / gl * q - ux * q * sd, pr[1] + gy / gl * q - uy * q * sd, pr[0] - ux * q * sd, pr[1] - uy * q * sd], undefined, null, '#666', 1.5);
    p.line(0, 0, pr[0], pr[1], sgn(d), 9);
    const [ox, oy] = p.P(0, 0), ta = Math.atan2(a[1], a[0]); let dt = Math.atan2(b[1], b[0]) - ta; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI;
    const ar = 0.32 * Math.min(la, lb) * p.s; p.c.strokeStyle = '#555'; p.c.lineWidth = 2; p.c.beginPath(); p.c.arc(ox, oy, ar, -ta, -(ta + dt), dt > 0); p.c.stroke();
    const tm = ta + dt / 2, tr = (ar + 16 * z) / p.s, th = 20 * z / p.s; if (ar > 12 * z) p.label('θ', tr * Math.cos(tm) - th * 0.3 - 8 / p.s, tr * Math.sin(tm) - th / 2 + 8 / p.s, '#555', 20);
    p.arrow(a[0], a[1], COL.v, { label: 'a' }).arrow(b[0], b[1], COL.w, { label: 'b' });
    shadowLabel(p, a, b, pr, d, `shadow ${fmt(sh)}`); p.done();
    p.text(`|a| = ${fmt(la)},  |b| = ${fmt(lb)},  θ = ${deg(Math.acos(Math.max(-1, Math.min(1, cs))))}°, cos θ = ${fmt(cs)}`, 12, 26, '#333', 18)
     .text(`shadow = |b| × cos θ = ${fmt(lb)} × ${fp2(cs)} = ${fmt(sh)}`, 12, 54, sgn(d), 18)
     .text(`|a| × shadow = ${fmt(la)} × ${fp2(sh)} = ${fmt(d)}`, 12, 82, '#111', 18)
     .text(`and a·b = ${b1(a[0])}×${b1(b[0])} + ${b1(a[1])}×${b1(b[1])} = ${fmt(d)}: the same`, 12, 110, '#111', 18);
    $('cap4').textContent = `Your a and b. The dashed line drops from b's tip onto the line of a at a right angle; the thick bar from 0 to its foot is the shadow of b on a${d < 0 ? ', pointing backwards because the angle is over 90°, so it counts as negative' : ''}.`; }
  { const p = fig('ex5'); p.grid(undefined, 'rgba(0,0,0,.06)').axes();
    const cat = F(3, 1.2);
    for (const [wd, x, y] of WORDS) p.arrow(x, y, wd === 'cat' ? COL.v : 'rgba(79,70,229,.6)', { width: 2.5, head: 10 });
    // labels at 19 px (fig.js keeps them readable on phones; the crowded top has no room for bigger ones) go right of the tip,
    // kept on the canvas as fig.js would; one that would cover a label already placed tries left of it, then lines further up or down
    const c = p.c, boxes = []; c.font = "600 19px system-ui"; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.85)';
    const h = 1.1 * parseFloat(/([\d.]+)px/.exec(c.font)[1]);
    for (const [wd, x, y] of WORDS) {
      const str = `${wd} ${wd === 'cat' ? '' : fmt(cosine(cat, F(x, y)))}`, [px, py] = p.P(x, y), w = c.measureText(str).width, tries = [];
      for (const k of [0, -1, 1, -2, 2, 3]) for (const dx of [8, -8 - w]) tries.push([Math.max(3, Math.min(p.cv.width - 3 - w, px + dx)), py - 8 + k * h]);
      const free = ([l, b]) => b - h >= 0 && b <= p.cv.height && boxes.every(([L, B, W]) => l + w < L || l > L + W || b < B - h || b - h > B);
      const [l, b] = tries.find(free) || tries[0]; boxes.push([l, b, w]);
      c.fillStyle = wd === 'cat' ? '#b45309' : '#3730a3'; c.textAlign = 'left'; c.strokeText(str, l, b); c.fillText(str, l, b);
    } }
  { const p = fig('ex6'); neuronShade(p, w, bias, 0.14); p.axes('rgba(0,0,0,.25)'); points(p); p.arrow(w[0], w[1], COL.w, { label: 'w' });
    $('cap6').textContent = `The neuron from above: w = ${vec(w[0], w[1], 1)}, bias w₀ = ${fmt(bias, 1)}. Blue side: yes. ${correct()} of ${pts.length} points sorted right. Switch the toy to "A neuron" to change it.`; }
}

const TRY = [
  () => { $('mode').value = 'arrows'; $('mode').dispatchEvent(new Event('change')); $('pairs').value = 1; $('pairs').dispatchEvent(new Event('change')); },
  () => { $('mode').value = 'arrows'; $('mode').dispatchEvent(new Event('change')); a = [3, 0]; b = [2, 0.3]; $('pairs').value = 'own'; let t = 0.15; const id = setInterval(() => { t += 0.08; b = [2.5 * Math.cos(t), 2.5 * Math.sin(t)]; draw(); if (t > 2 * Math.PI) clearInterval(id); }, 60); },
  () => { $('mode').value = 'arrows'; $('mode').dispatchEvent(new Event('change')); $('pairs').value = 3; $('pairs').dispatchEvent(new Event('change')); },
  () => { $('mode').value = 'neuron'; $('mode').dispatchEvent(new Event('change')); w = [1, -1]; bias = 0.5; $('bias').value = bias; draw(); $('learn').click(); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });
$('pairs').value = 0;
draw();

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'a = (3, 1) and b = (−1, 3) are at right angles. Their dot product will be…', options: [
      { label: '0', right: true, why: '3×(−1) + 1×3 = 0. At right angles, neither arrow points along the other.' },
      { label: 'about 10', why: 'That is the two lengths multiplied. The dot product also counts how well the arrows line up, and here they do not line up at all: it is 0.' },
      { label: 'negative', why: 'Negative needs the arrows to point apart, more than a right angle. At exactly a right angle it is 0.' }] },
    { prompt: 'b goes once all the way round a, keeping its length. The dot product will…', options: [
      { label: 'stay the same', why: 'The lengths stay, but the angle changes, and the dot product follows the angle: up, through zero, negative and back.' },
      { label: 'rise and fall like a wave, going negative on the far side', right: true, why: 'It is biggest when b lies along a, zero at right angles, and most negative when b points the opposite way.' },
      { label: 'keep growing', why: 'After half a turn b points away from a, so the number has to come down, through zero and below.' }] },
    { prompt: 'b is made twice as long without turning it. What happens to a·b, and to cos θ?', options: [
      { label: 'Both double', why: 'a·b doubles. But cos θ depends only on the angle, and b has not turned.' },
      { label: 'a·b doubles, cos θ stays the same', right: true, why: 'A longer b makes each product twice as big, so a·b doubles. The angle has not changed, so cos θ has not either.' },
      { label: 'Neither changes', why: 'Longer arrows give a bigger dot product: here it doubles. Only cos θ stays the same.' }] },
    { prompt: 'The neuron starts with some points on the side of its line where they should not be. Each time it meets one, the weights are nudged. After a few rounds the line will…', options: [
      { label: 'stay where it is', why: 'Each nudge changes w or w₀, and the line w·x + w₀ = 0 moves with them, until the two kinds of points are apart.' },
      { label: 'turn until the two kinds of points are on opposite sides', right: true, why: 'Every nudge turns or shifts the line a little towards sorting that point properly.' },
      { label: 'bend round the points', why: 'w·x + w₀ = 0 is always a straight line: one neuron cannot bend. It turns and shifts until the two kinds are apart.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from linalg.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4, n = v => String(r4(v)).replace('-', '−');
  const C = [[3, 1], [1, 2]], D = [[4, 3], [0, 5]], E = [[2, 1], [-3, 1]];
  const of = ([p, q]) => ({ d: dot(F(...p), F(...q)), la: vlen(F(...p)), lb: vlen(F(...q)), cs: cosine(F(...p), F(...q)), th: angle_deg(F(...p), F(...q)) });
  const c = of(C), d = of(D), e = of(E);
  modeToggle($('hintmode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The angle between a = (3, 1) and b = (1, 2)', steps: [
      { text: 'Dot product: 3×1 + 1×2 =', answer: c.d, explain: 'Multiply the matching numbers, then add.' },
      { text: 'Length of a: √(3² + 1²) = √10 ≈', answer: r4(c.la), explain: 'Pythagoras: 3 across and 1 up.' },
      { text: 'Length of b: √(1² + 2²) = √5 ≈', answer: r4(c.lb), explain: 'The same, for 1 across and 2 up.' },
      { text: `cos θ = a·b ÷ (|a| × |b|) = ${n(c.d)} ÷ (${n(c.la)} × ${n(c.lb)}) ≈`, answer: r4(c.cs), explain: 'Dividing by both lengths leaves only the angle part.' },
      { text: `The angle whose cosine is ${n(c.cs)}: θ =`, answer: r4(c.th), unit: '°', explain: 'On a calculator, the cos⁻¹ (or acos) key turns a cosine back into its angle. Less than 90°: the arrows point roughly the same way.' }] },
    { kind: 'completion', title: 'The angle between a = (4, 3) and b = (0, 5)', intro: 'The first two moves are done. You make the last three. A calculator is fine (set to degrees).', steps: [
      { text: 'Dot product: 4×0 + 3×5 =', answer: d.d, given: true },
      { text: 'Length of a: √(4² + 3²) = √25 =', answer: r4(d.la), given: true },
      { text: 'Length of b:', answer: r4(d.lb), hint: 'b has no across part: √(0² + 5²).', explain: 'An arrow straight up is as long as its one number.' },
      { text: 'cos θ:', answer: r4(d.cs), tol: 0.005, hint: 'Divide the dot product, 15, by the two lengths multiplied together.', explain: '15 ÷ (5 × 5). Between 0 and 1: closer than a right angle, but not lined up.' },
      { text: 'The angle θ:', answer: r4(d.th), unit: '°', tol: 0.5, hint: 'Use the cos⁻¹ (or acos) key on your last answer.', explain: 'A little over half a right angle.' }] },
    { kind: 'independent', title: 'The angle between a = (2, 1) and b = (−3, 1)', intro: 'All five moves are yours.', steps: [
      { text: 'Dot product a·b:', answer: e.d, hint: 'Multiply the matching numbers and add. Mind the minus sign.', explain: '2×(−3) + 1×1. Negative: the arrows point apart.' },
      { text: 'Length of a:', answer: r4(e.la), tol: 0.01, hint: '√(2² + 1²).', explain: 'That is √5.' },
      { text: 'Length of b:', answer: r4(e.lb), tol: 0.01, hint: '√((−3)² + 1²). A square is never negative.', explain: 'That is √10. The minus sign does not make the arrow shorter.' },
      { text: 'cos θ:', answer: r4(e.cs), tol: 0.005, hint: 'The dot product divided by both lengths. It keeps the sign of the dot product.', explain: `${n(e.d)} ÷ (${n(e.la)} × ${n(e.lb)}).` },
      { text: 'The angle θ:', answer: r4(e.th), unit: '°', tol: 0.5, hint: 'cos⁻¹ of your last answer. It will be more than 90°.', explain: 'More than a right angle, as the negative dot product said. Set these two arrows in the picture at the top to check.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the arrows, the neuron and its points
const pair = v => (nums(v, 2)?.length === 2 ? [...v] : null);
share(() => ({ a, b, w, bias, pts }), s => {
  const A = pair(s?.a), B = pair(s?.b), W = pair(s?.w);
  if (!A || !B || !W || !Number.isFinite(s.bias) || !Array.isArray(s.pts) || s.pts.length > 100) return;
  const P = s.pts.map(p => nums(p, 3)).filter(p => p?.length === 3); if (P.length !== s.pts.length) return;
  a = A; b = B; w = W; bias = s.bias; pts = P; $('bias').value = bias; draw();
});
