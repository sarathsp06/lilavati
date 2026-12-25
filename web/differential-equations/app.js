// Differential equations: a rule y′ = f(y) drawn as a field of slope marks, the curve that follows the marks from
// a starting value, and Euler's method stepping along beside it. Maths: pkg/lilavati.js (diffeq.rs).
// The step figures build each result on screen: a height turned into a slope mark with its arithmetic, a curve
// checked against the rule at a moving point, Euler's steps one at a time with their sums, the gap halving with
// the step, the rate plotted against y with dots drifting to or from its zeros, and the start fixing the one
// free number in the family's formula.
import init, { ode_rate, ode_exact, ode_curve, ode_euler, ode_gap, ode_equilibria, ode_stable, ode_constant } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one thing: blue the true curve, amber Euler's steps, red the gap, green where the rate is 0,
// pink the starting value, grey the rule's marks
const BLUE = '#2563eb', AMBER = '#d97706', AMBER_T = '#b45309', RED = '#dc2626', GREEN = '#16a34a', GREEN_T = '#15803d',
  PINK = '#db2777', PINK_T = '#be185d', INK = '#1c1917', INK2 = '#57534e', MARK = 'rgba(87,83,78,.55)';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
function num(v, d) {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1e9) return v < 0 ? 'below −1 billion' : 'over 1 billion';
  if (d === undefined) d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : 3;
  let s = a.toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (+s === 0) return '0';
  if (a >= 1000) s = Math.round(a).toLocaleString('en-GB');
  return (v < 0 ? '−' : '') + s;
}
const paren = v => (v < 0 ? `(${num(v)})` : num(v));
// a rate, with enough digits that rate × step can be checked by hand
const rnum = v => num(v, Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 10 ? 2 : 3);

// ---------- the rules ----------
// T: how much time the picture covers; y: the range drawn; y0 / lim / step: the start; k / klim: the rate constant;
// hs: the step lengths on offer and hi the one to begin with; fam: the starts of the faint family curves
const RULES = [
  { T: 60, y: [0, 100], y0: 90, lim: [0, 100], step: 1, k: 0.05, klim: [0.01, 0.15, 0.01], hs: [20, 10, 5, 2, 1, 0.5], hi: 2, base: 10,
    fam: [5, 35, 50, 65, 80, 100], unit: '°C', tu: 'min', t1: 'minute', per: 'per minute', axes: 'across: time t (minutes) · up: temperature y (°C)', ys: 'y (°C)', ts: 't (min)',
    rule: k => `y′ = −${k}·(y − 20)`, sub: (k, y) => `−${k}·(${num(y)} − 20)`,
    words: k => `y is the coffee's temperature in °C and t is time in minutes. Each minute it loses ${k} °C for every degree it is hotter than the 20 °C room (Newton's law of cooling).` },
  { T: 8, y: [0, 60], y0: 1, lim: [0, 10], step: 0.25, k: 0.5, klim: [0.1, 0.8, 0.05], hs: [2, 1, 0.5, 0.25, 0.1, 0.05], hi: 2, base: 0.25,
    fam: [0.25, 0.5, 2, 4, 7, 10], unit: 'thousand', tu: 'h', t1: 'hour', per: 'per hour', axes: 'across: time t (hours) · up: bacteria y (thousands)', ys: 'y (thousands)', ts: 't (hours)',
    rule: k => `y′ = ${k}·y`, sub: (k, y) => `${k}·${paren(y)}`,
    words: k => `y is the number of bacteria, in thousands, and t is time in hours. Each hour they add ${k} of their own number: the more there are, the faster they multiply.` },
  { T: 20, y: [0, 1500], y0: 50, lim: [0, 1400], step: 10, k: 0.5, klim: [0.2, 0.6, 0.05], hs: [4, 2, 1, 0.5, 0.25, 0.1], hi: 3, base: 2,
    fam: [10, 200, 500, 800, 1200, 1400], unit: 'fish', tu: 'yr', t1: 'year', per: 'per year', axes: 'across: time t (years) · up: fish y', ys: 'y (fish)', ts: 't (years)',
    rule: k => `y′ = ${k}·y·(1 − y ÷ 1000)`, sub: (k, y) => `${k}·${paren(y)}·(1 − ${paren(y)} ÷ 1000)`,
    words: k => `y is the number of fish and t is time in years. A few fish multiply like the bacteria, ${k} of their number a year. The pond feeds 1,000, and the factor (1 − y ÷ 1000) slows the growth to nothing as y gets there.` },
];
let kind = 0, y0 = 90, k = 0.05, hi = 2, showEuler = true;
const RU = () => RULES[kind];
const kStr = () => num(k, 2), stepH = () => RU().hs[hi];
const val = v => `${num(v)} ${RU().unit}`;
const rate = y => ode_rate(kind, y, k);

// ---------- drawing helpers ----------
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, x0, y0, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x0, y0); g.textAlign = 'left';
}
// the size the font really has (fig.js raises small ones on phones)
const pxOf = (g, fallback) => +(/([\d.]+)px/.exec(g.font)?.[1] ?? fallback);
// a label on a white patch; returns its width
function tag(g, s, x0, y0, col, size, z, align = 'left') {
  g.font = `600 ${Math.round(size * z)}px system-ui`;
  const fs = pxOf(g, size * z), w = g.measureText(s).width, W = g.canvas.width;
  let lx = align === 'right' ? x0 - w : align === 'center' ? x0 - w / 2 : x0;
  lx = clamp(lx, 4, Math.max(4, W - w - 4));
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y0 - fs, w + 6, fs * 1.32);
  g.fillStyle = col; g.textAlign = 'left'; g.fillText(s, lx, y0);
  return w;
}
// the lines of words at the top of a step figure: each [words, colour], wrapped to the width of the canvas
function say(g, w, z, items, size = 13) {
  g.font = `600 ${Math.round(size * z)}px system-ui`;
  const fs = pxOf(g, size * z), lh = Math.max(21 * z, fs * 1.3), max = w - 20;
  let y = Math.max(20 * z, fs * 1.05);
  for (const [s, col] of items) {
    if (!s) continue;
    const words = s.split(' '); let line = '';
    const out = () => { if (line) { g.fillStyle = col; g.fillText(line, 10, y); y += lh; } };
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (g.measureText(t).width > max && line) { out(); line = wd; } else line = t;
    }
    out();
  }
}
function frameOf(L, R, T, B, x0, x1, y0, y1) {
  return { X: v => L + (R - L) * (v - x0) / (x1 - x0), Y: v => B - (B - T) * (v - y0) / (y1 - y0), x0, x1, y0, y1, L, R, T, B,
    invY: py => y0 + (B - py) / (B - T) * (y1 - y0) };
}
function niceStep(span, target) { const r = span / target, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
const tick = (v, s) => num(Math.abs(v) < s * 1e-6 ? 0 : v, s >= 1 ? 0 : s >= 0.1 ? 1 : 2);
// grid, tick numbers and the names of the two axes (xn under the picture, yn in its top left corner)
function axes(g, f, z, xn, yn, nx = 6, ny = 5) {
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; g.font = `${Math.round(11 * z)}px system-ui`; g.fillStyle = INK2;
  const sx = niceStep(f.x1 - f.x0, nx), sy = niceStep(f.y1 - f.y0, ny);
  for (let v = Math.ceil(f.x0 / sx - 1e-9) * sx; v <= f.x1 + sx * 1e-6; v += sx) { g.beginPath(); g.moveTo(f.X(v), f.T); g.lineTo(f.X(v), f.B); g.stroke(); g.textAlign = 'center'; g.fillText(tick(v, sx), f.X(v), f.B + 14 * z); }
  for (let v = Math.ceil(f.y0 / sy - 1e-9) * sy; v <= f.y1 + sy * 1e-6; v += sy) { g.beginPath(); g.moveTo(f.L, f.Y(v)); g.lineTo(f.R, f.Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(tick(v, sy), f.L - 5, f.Y(v) + 4 * z); }
  g.textAlign = 'left';
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(f.L, f.T); g.lineTo(f.L, f.B); g.lineTo(f.R, f.B); g.stroke();
  if (f.y0 < 0 && f.y1 > 0) { g.beginPath(); g.moveTo(f.L, f.Y(0)); g.lineTo(f.R, f.Y(0)); g.stroke(); }
  if (xn) text(g, xn, (f.L + f.R) / 2, f.B + 30 * z, INK2, 11, z, 500, 'center');
  if (yn) text(g, yn, f.L + 6, f.T - 6 * z, INK2, 11, z, 500);
}
function clipTo(g, f) { g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip(); }
// values spread evenly over the times t0 … t1, drawn as far as the share `upto` of the way
function plotArr(g, f, arr, t0, t1, col, lw, upto = 1, dash) {
  clipTo(g, f);
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.lineJoin = 'round'; g.beginPath();
  const n = arr.length - 1, span = f.y1 - f.y0, last = Math.min(n, Math.floor(n * upto + 1e-9)); let pen = false;
  for (let i = 0; i <= last; i++) {
    const v = arr[i];
    if (!Number.isFinite(v) || v > f.y1 + 4 * span || v < f.y0 - 4 * span) { pen = false; continue; }
    const px = f.X(t0 + (t1 - t0) * i / n), py = f.Y(v);
    pen ? g.lineTo(px, py) : g.moveTo(px, py); pen = true;
  }
  g.stroke(); g.setLineDash([]); g.restore();
}
function dot(g, px, py, r, fill, stroke) { g.beginPath(); g.arc(px, py, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
function seg(g, x1, y1, x2, y2, col, lw, dash) { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); }
// the little mark at (t, y): a short line with the slope the rule gives there
function mark(g, f, t, y, len, col = MARK, lw = 1.5, r = rate(y)) {
  const dx = (f.R - f.L) / (f.x1 - f.x0), dy = -(f.B - f.T) / (f.y1 - f.y0) * r, n = Math.hypot(dx, dy) || 1;
  const ux = dx / n * len / 2, uy = dy / n * len / 2, px = f.X(t), py = f.Y(y);
  seg(g, px - ux, py - uy, px + ux, py + uy, col, lw);
}
function field(g, f, z, cols, rows, upto = 1, col = MARK) {
  clipTo(g, f);
  const n = Math.round(cols * upto);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++)
    mark(g, f, f.x0 + (f.x1 - f.x0) * (i + 0.5) / cols, f.y0 + (f.y1 - f.y0) * (j + 0.5) / rows, 11 * z, col, 1.4 * Math.min(z, 1.5));
  g.restore();
}
function eqLines(g, f, z, label = true) {
  for (const e of ode_equilibria(kind)) {
    if (e < f.y0 || e > f.y1) continue;
    seg(g, f.L, f.Y(e), f.R, f.Y(e), GREEN, 2 * Math.min(z, 1.5), [7, 5]);
    if (label) tag(g, `rate 0 at ${num(e)}`, f.R - 6, f.Y(e) + (e - f.y0 < (f.y1 - f.y0) * 0.12 ? -8 * z : 17 * z), GREEN_T, 11.5, z, 'right');
  }
}

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F = null, hot = false, drag = false, D = null, clock = 0, ready = false;
// everything the picture needs that only changes when a control does
function compute() {
  const R = RU(), h = stepH(), steps = Math.round(R.T / h);
  const exact = Array.from(ode_curve(kind, y0, k, 0, R.T, 240)), euler = Array.from(ode_euler(kind, y0, k, h, steps));
  // where Euler is furthest from the true curve (the size of that gap comes from ode_gap)
  let at = 0, far = -1;
  euler.forEach((v, i) => { const d = Math.abs(v - ode_exact(kind, y0, k, i * h)); if (d > far) { far = d; at = i; } });
  D = { exact, euler, h, steps, at, gap: ode_gap(kind, y0, k, h, R.T), end: ode_exact(kind, y0, k, R.T),
    family: R.fam.map(s => Array.from(ode_curve(kind, s, k, 0, R.T, 120))) };
}
function drawStage() {
  const R = RU(), W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2);
  c.clearRect(0, 0, W, H);
  const f = F = frameOf(50 * z, W - 16, 58 * z, H - 40 * z, 0, R.T, R.y[0], R.y[1]);
  axes(c, f, z, R.axes, '', 6, 5);
  field(c, f, z, 18, 11);
  for (const a of D.family) plotArr(c, f, a, 0, R.T, 'rgba(37,99,235,.2)', 1.5 * Math.min(z, 1.5));
  eqLines(c, f, z);
  plotArr(c, f, D.exact, 0, R.T, BLUE, 3.2 * Math.min(z, 1.5));
  if (showEuler) {
    plotArr(c, f, D.euler, 0, D.steps * D.h, AMBER, 2.6 * Math.min(z, 1.5));
    clipTo(c, f);
    if (D.steps <= 40) D.euler.forEach((v, i) => { if (Number.isFinite(v)) dot(c, f.X(i * D.h), f.Y(v), 3.6 * z, AMBER); });
    if (D.gap > 0 && Number.isFinite(D.gap)) {
      const tx = D.at * D.h, a = D.euler[D.at], b = ode_exact(kind, y0, k, tx);
      seg(c, f.X(tx), f.Y(clamp(a, f.y0, f.y1)), f.X(tx), f.Y(clamp(b, f.y0, f.y1)), RED, 4 * Math.min(z, 1.5));
    }
    c.restore();
  }
  // the moving point on the true curve, with the slope the rule gives there
  const tm = R.T * (still ? 0.25 : clamp((clock % 12) / 9.5)), ym = ode_exact(kind, y0, k, tm), rm = rate(ym);
  if (Number.isFinite(ym) && ym >= f.y0 && ym <= f.y1) {
    mark(c, f, tm, ym, 64 * z, INK, 2.4 * Math.min(z, 1.5), rm);
    dot(c, f.X(tm), f.Y(ym), 5 * z, INK, '#fff');
  }
  // the start
  dot(c, f.X(0), f.Y(y0), 9 * z, hot || drag ? '#f9a8d4' : PINK, '#fff');
  // the start's label goes on the side the curve does not: above when y falls from here, below when it rises
  const up = rate(y0) <= 0 ? f.Y(y0) > f.T + 22 * z : f.Y(y0) > f.B - 30 * z;
  tag(c, `start ${val(y0)}`, f.X(0) + 14 * z, up ? Math.max(f.Y(y0) - 12 * z, f.T + 15 * z) : f.Y(y0) + 24 * z, PINK_T, 12, z);
  tag(c, `the rule: ${R.rule(kStr())}`, 10, 22 * z, INK, 14, z);
  const here = Number.isFinite(ym) && Math.abs(ym) < 1e6
    ? `at t = ${num(tm, tm >= 10 ? 0 : 1)} ${R.tu}: y = ${num(ym, Math.abs(ym) >= 100 ? 0 : 1)}, rate ${num(rm, Math.abs(rm) >= 10 ? 1 : 2)} ${R.per}`
    : 'the true curve has left the picture';
  tag(c, here, 10, 43 * z, INK2, 12, z);
}
function readout() {
  compute(); drawStage();
  const R = RU(), h = D.h, e = D.euler;
  $('y0Val').textContent = val(y0); $('hVal').textContent = `${num(h)} ${R.tu}`; $('kVal').textContent = `${kStr()} ${R.per}`;
  $('rule').textContent = R.rule(kStr()); $('ruleWords').textContent = R.words(kStr());
  const rows = ['<tr class="head"><td>t</td><td>y</td><td>rate y′</td><td>y + rate·h</td></tr>'];
  for (let i = 0; i < Math.min(5, D.steps); i++) rows.push(`<tr><td>${num(i * h)}</td><td>${num(e[i])}</td><td>${rnum(rate(e[i]))}</td><td>${num(e[i + 1])}</td></tr>`);
  rows.push(`<tr class="sum"><td>${num(D.steps * h)}</td><td>${num(e[D.steps])}</td><td colspan="2">after ${D.steps} steps</td></tr>`);
  rows.push(`<tr><td>${num(R.T)}</td><td>${num(D.end)}</td><td colspan="2">the true curve</td></tr>`);
  $('tbody').innerHTML = rows.join('');
  $('say').innerHTML = `After ${num(R.T)} ${R.tu}: true curve <b class="c-blue">${val(D.end)}</b>` + (showEuler
    ? `, Euler <b class="c-amber">${num(e[D.steps])}</b>. Biggest gap on the way <b class="c-red">${num(D.gap)}</b>.`
    : '.');
  if (ready) redrawFigs();   // the step figures follow at once, on screen or not
}

// ---------- the controls ----------
function useKind(kk, keep = false) {
  kind = kk; const R = RU();
  if (!keep) { y0 = R.y0; k = R.k; hi = R.hi; }
  const ys = $('y0'), ks = $('k'), hs = $('h');
  ys.min = R.lim[0]; ys.max = R.lim[1]; ys.step = R.step; ys.value = y0;
  ks.min = R.klim[0]; ks.max = R.klim[1]; ks.step = R.klim[2]; ks.value = k;
  hs.max = R.hs.length - 1; hs.value = hi;
  $('kind').value = String(kind);
}
const snapY = v => { const R = RU(); return clamp(Math.round(v / R.step) * R.step, R.lim[0], R.lim[1]); };
const snapK = v => { const R = RU(); return +clamp(Math.round(v / R.klim[2]) * R.klim[2], R.klim[0], R.klim[1]).toFixed(2); };
$('kind').addEventListener('change', () => { const kk = clamp(+$('kind').value | 0, 0, 2); if (kk !== kind) useKind(kk); readout(); });
$('y0').addEventListener('input', () => { y0 = snapY(+$('y0').value); readout(); });
$('k').addEventListener('input', () => { k = snapK(+$('k').value); readout(); });
$('h').addEventListener('input', () => { hi = clamp(+$('h').value | 0, 0, RU().hs.length - 1); readout(); });
$('showEuler').addEventListener('change', () => { showEuler = $('showEuler').checked; readout(); });

// dragging the start: only a touch that lands on the pink dot is taken from the page, so a swipe anywhere else on
// the picture still scrolls (no touch-action on the canvas)
function toCanvas(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
function near(e) {
  if (!F) return false; const [px, py] = toCanvas(e), r = Math.max(30, 24 * cv.width / (cv.clientWidth || cv.width));
  return Math.hypot(px - F.X(0), py - F.Y(y0)) < r;
}
cv.addEventListener('touchstart', e => { if (e.touches.length === 1 && near(e.touches[0])) e.preventDefault(); }, { passive: false });
cv.addEventListener('pointerdown', e => { if (!near(e)) return; drag = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); drawStage(); });
cv.addEventListener('pointermove', e => {
  if (!drag) { const h = near(e); if (h !== hot) { hot = h; cv.classList.toggle('grab', h); drawStage(); } return; }
  const v = snapY(F.invY(toCanvas(e)[1]));
  if (v !== y0) { y0 = v; $('y0').value = y0; readout(); }
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { if (drag) { drag = false; drawStage(); } });

// ---------- step figures ----------
// Example inputs (docs/CONCEPT_PAGE.md): a start that sits on an equilibrium never moves, which leaves several
// derivations with nothing to show; those figures borrow the rule's usual start for the moment they draw and say so
const resting = () => Math.abs(rate(y0)) < 1e-12;
function borrow(draw) {
  if (!resting()) return draw('');
  const keep = y0, note = `Your start, ${val(y0)}, is a resting point where nothing changes, so this figure starts from ${val(RU().y0)} instead. `;
  y0 = RU().y0;
  try { draw(note); } finally { y0 = keep; }
}
const stepFrame = (w, h, z, R, top = 92) => frameOf(46 * z, w - 14, top * z, h - 40 * z, 0, R.T, R.y[0], R.y[1]);

// 1: a height goes into the rule, a rate comes out, and the rate is drawn as a slope; then the marks fill the picture
function ex1(sec) {
  const R = RU(), [g, w, h, z] = fig('ex1'), f = stepFrame(w, h, z, R), span = R.y[1] - R.y[0];
  // four heights: your start and three spread over the picture, none too close to another
  const ys = [y0];
  for (const s of [0.82, 0.5, 0.16, 0.66, 0.33]) { const v = snapY(R.y[0] + span * s); if (ys.length < 4 && ys.every(u => Math.abs(u - v) > span * 0.13)) ys.push(v); }
  const per = 2.1, tFill = ys.length * per, cyc = tFill + 2.4 + 2.4, s = still ? cyc - 0.1 : sec % cyc;
  const i = Math.min(ys.length - 1, Math.floor(s / per)), filling = s >= tFill, tc = R.T * 0.14;
  axes(g, f, z, R.ts, R.ys);
  if (filling) field(g, f, z, 14, 9, ease((s - tFill) / 2.4));
  for (let j = 0; j <= i; j++) { mark(g, f, tc, ys[j], 26 * z, j === i && !filling ? INK : INK2, 3); dot(g, f.X(tc), f.Y(ys[j]), 3 * z, j === 0 ? PINK : INK2); }
  const y = ys[i], r = rate(y);
  if (!filling) {
    // the slope triangle: so far along, so far up or down at that rate
    let run = R.T / 5; while (run > R.T / 80 && (y + r * run > R.y[1] || y + r * run < R.y[0])) run /= 2;
    const x1 = f.X(tc), x2 = f.X(tc + run), ya = f.Y(y), yb = f.Y(y + r * run), grow = ease((s - i * per) / 0.9);
    seg(g, x1, ya, x1 + (x2 - x1) * grow, ya + (yb - ya) * grow, INK, 2.5);
    if (grow > 0.98) {
      seg(g, x1, ya, x2, ya, INK2, 1.5, [5, 4]); seg(g, x2, ya, x2, yb, INK2, 1.5, [5, 4]);
      tag(g, `${num(run)} ${R.tu} along`, (x1 + x2) / 2, ya + (r > 0 ? 18 * z : -8 * z), INK2, 11.5, z, 'center');
      if (Math.abs(r) > 1e-12) tag(g, `${r > 0 ? 'up' : 'down'} ${num(Math.abs(r * run))}`, x2 + 8, (ya + yb) / 2 + 5 * z, INK2, 11.5, z);
    }
  }
  say(g, w, z, filling ? [
    [`The rule has no t in it: every time gets the same marks.`, INK],
    [`All the marks together: the slope field of ${R.rule(kStr())}.`, INK2],
  ] : [
    [`${i === 0 ? 'Your start' : 'Another height'}: y = ${num(y)}`, i === 0 ? PINK_T : INK2],
    [`y′ = ${R.sub(kStr(), y)} = ${num(r)} ${R.unit} ${R.per}`, INK],
    [Math.abs(r) < 1e-12 ? 'Rate 0: the mark is flat.' : `So the mark ${r > 0 ? 'climbs' : 'drops'} ${num(Math.abs(r))} for each ${R.t1} along.`, INK2],
  ]);
  $('cap1').textContent = `Your rule, ${R.rule(kStr())}. Four heights go into it one after another, starting with your start, ${val(y0)}. Each comes out as a rate, drawn as the slope of a mark; the dashed triangle shows that slope over a longer stretch. Then the same marks fill every column.`;
}

// 2: a curve is checked against the rule at a moving point: its own slope beside the rate the rule gives there
function ex2(sec) { borrow(note => ex2Draw(sec, note)); }
function ex2Draw(sec, note) {
  const R = RU(), [g, w, h, z] = fig('ex2'), f = stepFrame(w, h, z, R), line = $('cand').value === '1', r0 = rate(y0);
  axes(g, f, z, R.ts, R.ys);
  field(g, f, z, 14, 9, 1, 'rgba(87,83,78,.38)');
  // how far the straight line can go before it leaves the picture
  let tMax = R.T;
  if (line && r0 !== 0) { const out = r0 > 0 ? (R.y[1] - y0) / r0 : (R.y[0] - y0) / r0; tMax = Math.min(R.T, out * 0.98); }
  const p = still ? 0.45 : clamp((sec % 10) / 7.5), tm = Math.max(tMax * p, tMax * 0.02);
  const yAt = t => (line ? y0 + r0 * t : ode_exact(kind, y0, k, t));
  const d = R.T * 1e-4, ym = yAt(tm), slope = line ? r0 : (ode_exact(kind, y0, k, tm + d) - ode_exact(kind, y0, k, tm - d)) / (2 * d), rm = rate(ym);
  const n = 160, arr = Array.from({ length: n + 1 }, (_, i) => yAt(tMax * i / n));
  plotArr(g, f, arr, 0, tMax, line ? 'rgba(28,25,23,.3)' : 'rgba(37,99,235,.3)', 2, 1, line ? [6, 5] : null);
  plotArr(g, f, arr, 0, tMax, line ? INK : BLUE, 3, tm / tMax, line ? [6, 5] : null);
  const same = Math.abs(slope - rm) <= 2e-3 * (1 + Math.abs(rm)), vis = ym >= f.y0 && ym <= f.y1;
  if (vis) {
    clipTo(g, f);
    mark(g, f, tm, ym, 78 * z, 'rgba(87,83,78,.5)', 9, rm);           // what the rule asks for: a wide grey mark
    mark(g, f, tm, ym, 78 * z, line ? INK : BLUE, 3, slope);          // what the curve does
    if (!same) {
      // the red gap between the two directions, at the end of the marks
      const dx = (f.R - f.L) / R.T, sy = -(f.B - f.T) / (R.y[1] - R.y[0]), e = (dy) => { const m = Math.hypot(dx, sy * dy); return [dx / m * 39 * z, sy * dy / m * 39 * z]; };
      const [ax, ay] = e(rm), [bx, by] = e(slope);
      seg(g, f.X(tm) + ax, f.Y(ym) + ay, f.X(tm) + bx, f.Y(ym) + by, RED, 3);
    }
    g.restore();
    dot(g, f.X(tm), f.Y(ym), 4.5 * z, line ? INK : BLUE, '#fff');
  }
  dot(g, f.X(0), f.Y(y0), 6 * z, PINK, '#fff');
  say(g, w, z, [
    [`${line ? 'The line' : 'The curve'} at t = ${num(tm, 1)} ${R.tu}: y = ${num(ym)}, slope ${num(slope)}`, line ? INK : BLUE],
    [`The rule there: ${R.sub(kStr(), +ym.toFixed(2))} = ${num(rm)}`, INK2],
    [same ? '✓ The same: the curve obeys the rule here.' : `✗ Off by ${num(Math.abs(slope - rm))}: not what the rule asks.`, same ? INK : RED],
  ]);
  $('cap2').textContent = `${note}Wide grey mark: the slope the rule ${R.rule(kStr())} asks for at the moving point. ${line
    ? `Dashed black: a straight line that keeps the starting slope, ${num(r0)} ${R.per}. Red: how far its direction is from the rule's.`
    : `Blue: the true curve from ${val(y0)}; its slope lies along the grey mark at every point.`}`;
}

// 3: Euler's steps one at a time: the rate at the point, then along the mark for a time h, with the sums written out
function ex3(sec) { borrow(note => ex3Draw(sec, note)); }
function ex3Draw(sec, note) {
  const R = RU(), [g, w, hh, z] = fig('ex3'), h = stepH(), m = Math.min(Math.round(R.T / h), 6);
  const e = Array.from(ode_euler(kind, y0, k, h, m)), ex = Array.from(ode_curve(kind, y0, k, 0, m * h, 120));
  let lo = Math.min(...e, ...ex.filter(Number.isFinite)), hi2 = Math.max(...e, ...ex.filter(Number.isFinite));
  const pad = (hi2 - lo) * 0.18 || 1; lo -= pad; hi2 += pad;
  const f = frameOf(50 * z, w - 14, 92 * z, hh - 40 * z, 0, m * h, lo, hi2);
  axes(g, f, z, R.ts, R.ys, Math.min(m, 6), 4);
  const per = 2.6, cyc = m * per + 3.2, s = still ? cyc - 0.1 : sec % cyc, done = s >= m * per;
  const j = Math.min(m - 1, Math.floor(s / per)), u = done ? 1 : (s - j * per) / per, go = done ? 1 : ease((u - 0.3) / 0.4);
  plotArr(g, f, ex, 0, m * h, BLUE, 2.5);
  clipTo(g, f);
  for (let i = 0; i < j; i++) seg(g, f.X(i * h), f.Y(e[i]), f.X((i + 1) * h), f.Y(e[i + 1]), AMBER, 3);
  const r = rate(e[j]), x1 = f.X(j * h), y1 = f.Y(e[j]), x2 = f.X((j + 1) * h), y2 = f.Y(e[j + 1]);
  if (!done && u < 0.3) mark(g, f, j * h, e[j], 40 * z, INK, 3, r);
  if (go > 0) {
    seg(g, x1, y1, x1 + (x2 - x1) * go, y1 + (y2 - y1) * go, AMBER, 3);
    if (!done && go > 0.98) { seg(g, x1, y1, x2, y1, INK2, 1.3, [5, 4]); seg(g, x2, y1, x2, y2, INK2, 1.3, [5, 4]); }
  }
  for (let i = 0; i <= j + (go > 0.98 ? 1 : 0); i++) dot(g, f.X(i * h), f.Y(e[i]), 4 * z, AMBER, '#fff');
  if (done) seg(g, f.X(m * h) - 2, f.Y(e[m]), f.X(m * h) - 2, f.Y(ex[120]), RED, 4);
  g.restore();
  dot(g, f.X(0), f.Y(y0), 6 * z, PINK, '#fff');
  if (!done && go > 0.98 && Math.abs(y2 - y1) > 14 * z) tag(g, `${rnum(r)} × ${num(h)}`, x2 - 8, (y1 + y2) / 2 + 5 * z, INK2, 11.5, z, 'right');
  say(g, w, z, done ? [
    [`After ${m} steps Euler is at ${num(e[m])}.`, AMBER_T],
    [`The true curve is at ${num(ex[120])} there.`, BLUE],
    [`Gap: ${num(Math.abs(e[m] - ex[120]))} ${R.unit}. The steps are straight; the curve bends.`, RED],
  ] : [
    [`Step ${j + 1}, from t = ${num(j * h)}: y = ${num(e[j])}`, INK],
    [`rate = ${R.sub(kStr(), +e[j].toFixed(2))} = ${rnum(r)}`, INK2],
    [u >= 0.3 ? `new y = ${num(e[j])} + ${r < 0 ? `(${rnum(r)})` : rnum(r)}·${num(h)} = ${num(e[j + 1])}` : '', AMBER_T],
  ]);
  $('cap3').textContent = `${note}Your rule ${R.rule(kStr())} from ${val(y0)} with your step h = ${num(h)} ${R.tu}: the first ${m} steps. Black mark: the rate at the current point. Amber: the step along it. Blue: the true curve. Red: the gap at the end.`;
}

// 4: Euler's method with the step halved again and again; the biggest gap to the true curve as bars
function ex4(sec) { borrow(note => ex4Draw(sec, note)); }
function ex4Draw(sec, note) {
  const R = RU(), [g, w, h, z] = fig('ex4'), h0 = R.base, hsq = [h0, h0 / 2, h0 / 4, h0 / 8], names = ['1', '½', '¼', '⅛'];
  const gaps = hsq.map(s => ode_gap(kind, y0, k, s, R.T));
  const per = 2.2, cyc = hsq.length * per + 2.6, s = still ? cyc - 0.1 : sec % cyc, cur = Math.min(hsq.length - 1, Math.floor(s / per));
  const split = w * 0.66, f = frameOf(46 * z, split - 10, 92 * z, h - 40 * z, 0, R.T, R.y[0], R.y[1]);
  axes(g, f, z, R.ts, R.ys, 4, 4);
  const exact = Array.from(ode_curve(kind, y0, k, 0, R.T, 200));
  for (let i = 0; i <= cur; i++) {
    const st = hsq[i], n = Math.round(R.T / st), e = Array.from(ode_euler(kind, y0, k, st, n));
    plotArr(g, f, e, 0, n * st, i === cur ? AMBER : 'rgba(217,119,6,.28)', i === cur ? 3 : 1.5);
    if (i === cur) {
      clipTo(g, f);
      if (n <= 16) e.forEach((v, q) => dot(g, f.X(q * st), f.Y(v), 3.2 * z, AMBER));
      let at = 0, far = -1; e.forEach((v, q) => { const dd = Math.abs(v - ode_exact(kind, y0, k, q * st)); if (dd > far) { far = dd; at = q; } });
      seg(g, f.X(at * st), f.Y(clamp(e[at], f.y0, f.y1)), f.X(at * st), f.Y(clamp(ode_exact(kind, y0, k, at * st), f.y0, f.y1)), RED, 4);
      g.restore();
    }
  }
  plotArr(g, f, exact, 0, R.T, BLUE, 2.5);
  dot(g, f.X(0), f.Y(y0), 5 * z, PINK, '#fff');
  // the bars: the biggest gap for each step length, on a plain scale so half looks like half
  const L = split + 16 * z, Rr = w - 10, T = f.T + 8 * z, B = f.B, top = Math.max(...gaps.filter(Number.isFinite), 1e-12), bw = (Rr - L) / hsq.length;
  seg(g, L - 4, B, Rr, B, 'rgba(0,0,0,.45)', 1);
  for (let i = 0; i < hsq.length; i++) {
    if (i <= cur) { const bh = (B - T) * clamp(gaps[i] / top); g.fillStyle = i === cur ? RED : 'rgba(220,38,38,.32)'; g.fillRect(L + i * bw + 3, B - bh, bw - 6, bh); }
    text(g, names[i], L + (i + 0.5) * bw, B + 14 * z, INK2, 11, z, 600, 'center');
  }
  text(g, 'step', (L + Rr) / 2, B + 30 * z, INK2, 11, z, 500, 'center');
  text(g, 'biggest gap', L, f.T - 6 * z, RED, 11, z, 600);
  const ratio = cur > 0 ? gaps[cur - 1] / gaps[cur] : NaN;
  say(g, w, z, [
    [`Step ${num(hsq[cur])} ${R.tu}: ${Math.round(R.T / hsq[cur])} steps to cover ${num(R.T)} ${R.tu}.`, AMBER_T],
    [`Biggest gap to the true curve: ${num(gaps[cur])} ${R.unit}`, RED],
    [cur === 0 ? `Next: half that step.` : `Half the step: the gap went from ${num(gaps[cur - 1])} to ${num(gaps[cur])}, ÷ ${num(ratio, 2)}.`, INK2],
  ]);
  const mine = ode_gap(kind, y0, k, stepH(), R.T);
  $('cap4').textContent = `${note}Your rule ${R.rule(kStr())} from ${val(y0)}. Bars: the biggest gap between Euler's steps and the true curve, for a step of ${num(h0)} ${R.tu} (marked 1), then a half, a quarter and an eighth of it: ${gaps.map(v => num(v)).join(', ')}. Your own step above, ${num(stepH())} ${R.tu}, gives ${num(mine)}.`;
}

// 5: the rate against y; where it is zero nothing moves, and its sign either side says which way y drifts
function ex5(sec) {
  const R = RU(), [g, w, h, z] = fig('ex5'), eq = Array.from(ode_equilibria(kind)), n = 120;
  const rs = Array.from({ length: n + 1 }, (_, i) => rate(R.y[0] + (R.y[1] - R.y[0]) * i / n));
  let lo = Math.min(0, ...rs), hi2 = Math.max(0, ...rs); const pad = (hi2 - lo) * 0.16 || 1; lo -= pad; hi2 += pad;
  const top = kind === 2 ? 112 : 92, f = frameOf(50 * z, w - 14, top * z, h - 40 * z, R.y[0], R.y[1], lo, hi2);
  axes(g, f, z, R.ys, `rate y′ (${R.unit} ${R.per})`, 5, 4);
  // which way y moves: tinted above and below zero, with arrows along the zero line
  clipTo(g, f);
  seg(g, f.L, f.Y(0), f.R, f.Y(0), 'rgba(0,0,0,.55)', 1.5);
  plotArr(g, f, rs, R.y[0], R.y[1], INK2, 3);
  const y0px = f.Y(0);
  for (let i = 0; i < 9; i++) {
    const yv = R.y[0] + (R.y[1] - R.y[0]) * (i + 0.5) / 9, r = rate(yv);
    if (Math.abs(r) < (hi2 - lo) * 0.02) continue;
    const dir = Math.sign(r), px = f.X(yv), a = 13 * z, py = y0px;
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(px - dir * a, py); g.lineTo(px + dir * a, py); g.moveTo(px + dir * (a - 6 * z), py - 5 * z); g.lineTo(px + dir * a, py); g.lineTo(px + dir * (a - 6 * z), py + 5 * z); g.stroke();
  }
  g.restore();
  // dots let go at different values, each moving as its true curve says
  const tm = R.T * (still ? 0.3 : clamp((sec % 9) / 6.5));
  clipTo(g, f);
  for (const s of [...R.fam, y0]) {
    const yv = ode_exact(kind, s, k, tm);
    if (!Number.isFinite(yv) || yv > R.y[1] || yv < R.y[0]) continue;
    dot(g, f.X(yv), y0px, (s === y0 ? 6.5 : 5) * z, BLUE, '#fff');
  }
  g.restore();
  dot(g, f.X(y0), y0px, 9 * z, null, PINK);
  for (const e of eq) { const st = ode_stable(kind, e, k); dot(g, f.X(e), y0px, 7 * z, st ? GREEN : '#fff', GREEN); }
  const zero = kind === 0 ? `−${kStr()}·(y − 20) = 0 only at y = 20` : kind === 1 ? `${kStr()}·y = 0 only at y = 0` : `${kStr()}·y·(1 − y ÷ 1000) = 0 at y = 0 and at y = 1000`;
  say(g, w, z, [
    [`Rate 0: ${zero}.`, GREEN_T],
    ...eq.map(e => [ode_stable(kind, e, k)
      ? `At ${num(e)}: rate + below, − above. Dots run to it: stable.`
      : `At ${num(e)}: rate + just above. Dots run away: unstable.`, INK]),
  ]);
  $('cap5').textContent = `Grey curve: your rule ${R.rule(kStr())} as a graph, the rate for every value of y. Arrows: the way y moves. Blue dots: values let go at t = 0 and followed for ${num(R.T)} ${R.tu}; the pink ring marks your start, ${val(y0)}. Green: the resting points, filled if stable, hollow if unstable.`;
}

// 6: one start after another, each fixing the free number C in the family's formula and so one curve
function ex6(sec) {
  const R = RU(), [g, w, h, z] = fig('ex6'), f = stepFrame(w, h, z, R);
  const starts = [R.fam[1], R.fam[4], R.fam[2], R.fam[5]].filter(s => Math.abs(s - y0) > (R.y[1] - R.y[0]) * 0.04).slice(0, 3).concat([y0]);
  const per = 2.3, cyc = starts.length * per + 2.6, s = still ? cyc - 0.1 : sec % cyc, cur = Math.min(starts.length - 1, Math.floor(s / per));
  const grow = s >= starts.length * per ? 1 : ease((s - cur * per) / 1.3);
  axes(g, f, z, R.ts, R.ys);
  field(g, f, z, 14, 9, 1, 'rgba(87,83,78,.32)');
  for (let i = 0; i <= cur; i++) {
    const arr = Array.from(ode_curve(kind, starts[i], k, 0, R.T, 160));
    plotArr(g, f, arr, 0, R.T, i === cur ? BLUE : 'rgba(37,99,235,.3)', i === cur ? 3 : 1.8, i === cur ? grow : 1);
    dot(g, f.X(0), f.Y(starts[i]), (i === cur ? 6.5 : 4) * z, i === cur ? PINK : 'rgba(219,39,119,.45)', '#fff');
  }
  const s0 = starts[cur], C = ode_constant(kind, s0), mine = cur === starts.length - 1, ks = kStr();
  const sgn = v => (v < 0 ? '−' : '+'), ab = v => num(Math.abs(v), Math.abs(v) < 10 ? 3 : 2);
  let l1, l2;
  if (kind === 0) { l1 = `C = y₀ − 20 = ${num(s0)} − 20 = ${num(C)}`; l2 = C === 0 ? 'y = 20: it never leaves the room temperature' : `y = 20 ${sgn(C)} ${ab(C)}·e^(−${ks}·t)`; }
  else if (kind === 1) { l1 = `C = y₀ = ${num(s0)}`; l2 = C === 0 ? 'y = 0: nothing to multiply' : `y = ${ab(C)}·e^(${ks}·t)`; }
  else if (s0 === 0) { l1 = 'the rate at 0 is 0'; l2 = 'y = 0: no fish, for ever'; }
  else { l1 = `C = 1000 ÷ y₀ − 1 = 1000 ÷ ${num(s0)} − 1 = ${num(C, 3)}`; l2 = Math.abs(C) < 1e-12 ? 'y = 1000: the pond stays full' : `y = 1000 ÷ (1 ${sgn(C)} ${ab(C)}·e^(−${ks}·t))`; }
  say(g, w, z, [
    [`${mine ? 'Your start' : 'A start'}: y₀ = ${val(s0)}`, PINK_T],
    [l1, INK],
    [l2, BLUE],
  ]);
  const fam = kind === 0 ? `y = 20 + C·e^(−${ks}·t)` : kind === 1 ? `y = C·e^(${ks}·t)` : `y = 1000 ÷ (1 + C·e^(−${ks}·t))`;
  $('cap6').textContent = `Every curve that obeys ${R.rule(ks)} has the form ${fam}, with its own number C. Here e = 2.718… and e^(…) means e to that power. Four starts are shown one after another, yours last; each fixes C, and so one curve. The curves never cross.`;
}

// ---------- the animation: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden || still) return;
  if (!drag) clock += dt;
  if (now - lastFigs < 33) return;
  lastFigs = now;
  if (onScreen.has('stage')) drawStage();
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}
function redrawFigs() { for (const id in FIGS) FIGS[id](still ? 1e3 : performance.now() / 1000); }
$('cand').addEventListener('change', redrawFigs);

// ---------- Try this ----------
function setup(kk, start, kv, hIdx, euler = true) {
  useKind(kk); y0 = start; k = kv; hi = hIdx; useKind(kk, true);
  showEuler = euler; $('showEuler').checked = euler; clock = 0;
  readout();
}
// a Try with two or three parts moves on to its next part each time it is pressed; which part comes next is read
// from the picture itself, so people exploring together stay in step
const after = (kk, list, now) => list[(kind === kk ? list.indexOf(now) + 1 : 0) % list.length];
const TRY = [
  () => setup(0, after(0, [5, 20, 90], y0), 0.05, 2),
  () => setup(0, 90, 0.05, after(0, [1, 4], y0 === 90 && k === 0.05 ? hi : -1)),
  () => setup(0, 90, 0.06, 0),
  () => setup(1, after(1, [0, 0.5], y0), 0.5, 3),
  () => setup(2, after(2, [50, 1400], y0), 0.5, 3),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

useKind(0);
ready = true;
readout();
requestAnimationFrame(frame);
new ResizeObserver(() => drawStage()).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
{
  const GUESS = [
    { prompt: 'Start the coffee at exactly 20 °C, the temperature of the room. Its curve will…', options: [
      { label: 'be a flat line', right: true, why: 'At 20 °C the rule gives a rate of 0, so nothing ever changes.' },
      { label: 'fall, more slowly than a hot cup', why: 'The rule cools the coffee by its gap to the room, and here the gap is 0.' },
      { label: 'rise a little, then come back', why: 'To rise it would need a positive rate. At 20 °C the rate is exactly 0, and it stays 0.' }] },
    { prompt: 'With steps of 10 minutes, Euler’s line strays up to 8.3 °C from the true curve. With steps of 1 minute, the biggest gap will be…', options: [
      { label: 'about the same', why: 'Shorter steps give the rate less time to change behind your back, so the gap shrinks.' },
      { label: 'under 1 °C', right: true, why: 'About ten times shorter steps give about ten times less gap: under 0.7 °C.' },
      { label: 'exactly 0', why: 'Each step is still straight while the true curve bends. Small steps shrink the gap but never remove it.' }] },
    { prompt: 'k = 0.06, steps of 20 minutes, coffee at 90 °C in a 20 °C room. Where does Euler’s first step put the coffee?', options: [
      { label: 'Around 41 °C', why: 'The true curve is near there. Euler keeps the starting rate, −4.2 °C a minute, for the whole 20 minutes.' },
      { label: 'At 20 °C exactly', why: 'It overshoots: −4.2 °C a minute for 20 minutes takes off 84 °C.' },
      { label: 'Below the room, at 6 °C', right: true, why: '90 − 4.2 × 20 = 6. The rule is fine; the step is too long for it.' }] },
    { prompt: 'Start with 0 bacteria. After 8 hours there will be…', options: [
      { label: 'still 0', right: true, why: 'The rate is k·y, and with y = 0 that is 0. There is nothing to multiply.' },
      { label: 'a few', why: 'The rule only multiplies what is there. It cannot make the first one.' },
      { label: 'thousands, a little later than usual', why: 'Any start above 0 does take off. Exactly 0 stays 0 for ever.' }] },
    { prompt: 'The pond can feed 1,000 fish. Put in 1,400. The count will…', options: [
      { label: 'stay at 1,400', why: 'Above 1,000 the factor (1 − y ÷ 1000) is negative, so the rate is negative and the count drops.' },
      { label: 'fall to 1,000 and level off', right: true, why: 'Above the ceiling the rate is negative. It shrinks to 0 as the count nears 1,000.' },
      { label: 'fall to 0', why: 'The fall slows as the count nears 1,000, where the rate is 0. It never gets below that.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. The numbers come from diffeq.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4, r1 = v => Math.round(v * 10) / 10;
  const ec = Array.from(ode_euler(0, 90, 0.05, 10, 2)), eb = Array.from(ode_euler(1, 1, 0.5, 1, 2)), ef = Array.from(ode_euler(2, 200, 0.5, 1, 2));
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Two Euler steps for the coffee: y′ = −0.05·(y − 20), from 90 °C, with steps of h = 10 minutes', steps: [
      { text: 'The rate at the start: −0.05·(90 − 20) =', answer: r4(ode_rate(0, ec[0], 0.05)), unit: '°C per minute', explain: 'The coffee is 70 °C above the room.' },
      { text: 'Pretend that rate holds for 10 minutes. New y = 90 + (−3.5)·10 =', answer: r4(ec[1]), unit: '°C', explain: 'new y = y + rate · h.' },
      { text: 'Ask the rule again, at the new temperature: −0.05·(55 − 20) =', answer: r4(ode_rate(0, ec[1], 0.05)), unit: '°C per minute', explain: 'Half the gap to the room, so half the rate.' },
      { text: 'Second step. New y = 55 + (−1.75)·10 =', answer: r4(ec[2]), unit: '°C', explain: 'Euler’s value after 20 minutes.' },
      { text: `The true curve is at ${r1(ode_exact(0, 90, 0.05, 20))} °C after 20 minutes. Euler is ${r1(ode_exact(0, 90, 0.05, 20) - ec[2])} °C too cold.`, explain: 'Each step kept the fast starting rate for the whole 10 minutes, while the real coffee was already cooling more slowly.' }] },
    { kind: 'completion', title: 'Two Euler steps for the bacteria: y′ = 0.5·y, from 1 thousand, with steps of h = 1 hour', intro: 'The first step is done. You take the second: ask the rule for the rate, then step.', steps: [
      { text: 'The rate at the start: 0.5·1 =', answer: r4(ode_rate(1, eb[0], 0.5)), unit: 'thousand per hour', given: true },
      { text: 'First step. New y = 1 + 0.5·1 =', answer: r4(eb[1]), unit: 'thousand', given: true },
      { text: 'The rate at the new value: 0.5·1.5 =', answer: r4(ode_rate(1, eb[1], 0.5)), unit: 'thousand per hour', hint: 'Put the new y, 1.5, into the rule 0.5·y.', explain: 'More bacteria, so a bigger rate than in the first step.' },
      { text: 'Second step. New y =', answer: r4(eb[2]), unit: 'thousand', hint: 'new y = y + rate · h, with y = 1.5, the rate you just found and h = 1.', explain: '1.5 + 0.75·1.' },
      { text: `The true curve is at ${r4(ode_exact(1, 1, 0.5, 2))} thousand after 2 hours (it is e, because k·t = 0.5 × 2 = 1). Euler is ${r4(ode_exact(1, 1, 0.5, 2) - eb[2])} thousand short.`, explain: 'During each hour the real rate kept growing, and Euler held it still.' }] },
    { kind: 'independent', title: 'Two Euler steps for the fish: y′ = 0.5·y·(1 − y ÷ 1000), from 200 fish, with steps of h = 1 year', intro: 'The same two moves, twice: the rate from the rule, then the step. All four numbers are yours.', steps: [
      { text: 'The rate at the start, 0.5·200·(1 − 200 ÷ 1000) =', answer: r4(ode_rate(2, ef[0], 0.5)), unit: 'fish per year', hint: '1 − 200 ÷ 1000 = 0.8. Then 0.5 · 200 · 0.8.', explain: '100 a year if there were no ceiling, slowed to 0.8 of that.' },
      { text: 'First step. New y =', answer: r4(ef[1]), unit: 'fish', hint: 'new y = y + rate · h, with y = 200 and h = 1.', explain: '200 + 80·1.' },
      { text: 'The rate at the new value:', answer: r4(ode_rate(2, ef[1], 0.5)), unit: 'fish per year', tol: 0.5, hint: 'Put y = 280 into the rule: 0.5 · 280 · (1 − 280 ÷ 1000).', explain: '0.5 · 280 · 0.72.' },
      { text: 'Second step. New y =', answer: r4(ef[2]), unit: 'fish', tol: 0.5, hint: 'Add the rate you just found, times 1, to 280.', explain: `280 + 100.8·1. The true curve is at ${r1(ode_exact(2, 200, 0.5, 2))} fish after 2 years, so Euler is ${r1(ode_exact(2, 200, 0.5, 2) - ef[2])} short. A shorter step would close most of that gap.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the rule, k, the step and the start are controls, but the start can also be dragged
// on the picture, and changing the rule resets the others, so the whole set-up is handed over and checked here
share(() => ({ kind, y0, k, hi, euler: showEuler }), s => {
  const kk = s?.kind;
  if (!Number.isInteger(kk) || kk < 0 || kk > 2) return;
  const R = RULES[kk];
  if (![s.y0, s.k].every(v => typeof v === 'number' && Number.isFinite(v)) || !Number.isInteger(s.hi)) return;
  if (s.y0 < R.lim[0] || s.y0 > R.lim[1] || s.k < R.klim[0] - 1e-9 || s.k > R.klim[1] + 1e-9 || s.hi < 0 || s.hi >= R.hs.length) return;
  kind = kk; y0 = snapY(s.y0); k = snapK(s.k); hi = s.hi; useKind(kk, true);
  if (typeof s.euler === 'boolean') { showEuler = s.euler; $('showEuler').checked = s.euler; }
  readout();
});
