// e and exponential growth: £1 in an account whose interest is paid n times a year, as a staircase, against
// the smooth curve for interest paid every instant. Maths: pkg/lilavati.js (growth.rs). The step figures build
// each result on screen: the payments stacking up, the year's total against the number of payments settling on
// e, a shrinking step on the curve whose slope settles on rate × height, the tangent of aˣ reaching the floor
// the same distance back at every x, the equal gaps between doublings, and the race against a line or a power.
import init, { e_number, compound, balance_at, balances, simple, power, secant_slope, ratio_h, slope_ratio, slope,
  time_to_reach, doubling_time, doubling_time_paid, rule_of_70, overtake, power_factor, exp_factor, factor_turn, race_logs, doublings } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const ORANGE = '#ea580c', INK = '#1c1917', INK2 = '#57534e', BLUE = '#2563eb', GREEN = '#16a34a';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const E = e_number();
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = k => String(k).split('').map(c => SUP[+c]).join('');
const group = v => Math.round(v).toLocaleString('en-GB');
function fmt(v, d = 4) {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1e15) { const [m, e] = a.toExponential(2).split('e'); return `${v < 0 ? '−' : ''}${m} × 10${sup(+e)}`; }
  if (a >= 1000) return (v < 0 ? '−' : '') + group(a);
  if (a < 0.5 * 10 ** -d) return '0';
  return v.toFixed(d).replace('-', '−');
}
const trim = (v, d = 4) => fmt(+v.toFixed(d), d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
const money = (v, d = 4) => '£' + (Math.abs(v) >= 100 && Math.abs(v) < 1000 ? fmt(v, 2) : fmt(v, d));
const pctText = p => `${String(p).replace('-', '−')}%`;

// ---------- what the reader sets ----------
// how often the interest is paid: n times a year; n = 0 stands for every instant
const PAY = [
  { n: 1, name: 'once a year' }, { n: 2, name: 'every 6 months' }, { n: 4, name: 'every 3 months' }, { n: 12, name: 'every month' },
  { n: 52, name: 'every week' }, { n: 365, name: 'every day' }, { n: 8760, name: 'every hour' }, { n: 0, name: 'every instant' },
];
let pay = 0, pct = 100, years = 1, auto = !still;
const rate = () => pct / 100, P = () => PAY[pay];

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
function tag(g, s, x0, y0, col, size, z, align = 'left') {
  g.font = `600 ${Math.round(size * z)}px system-ui`;
  const fs = +(/([\d.]+)px/.exec(g.font)?.[1] ?? size * z), w = g.measureText(s).width;
  let lx = align === 'right' ? x0 - w : align === 'center' ? x0 - w / 2 : x0;
  lx = clamp(lx, 4, Math.max(4, g.canvas.width - w - 4));
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y0 - fs, w + 6, fs * 1.32);
  g.fillStyle = col; g.textAlign = 'left'; g.fillText(s, lx, y0);
}
function frameOf(L, R, T, B, x0, x1, y0, y1) {
  return { X: v => L + (R - L) * (v - x0) / (x1 - x0), Y: v => B - (B - T) * (v - y0) / (y1 - y0), x0, x1, y0, y1, L, R, T, B };
}
function niceStep(span, target) { const r = span / target, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
const tick = (v, s) => Math.abs(v) >= 1000 ? group(v) : trim(v, s < 0.1 ? 2 : s < 1 ? 1 : 0);
// grid, numbers and the names of the two axes
function axes(g, f, z, xl, unit = '', nx = 6, ny = 5) {
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; g.font = `${Math.round(11 * z)}px system-ui`; g.fillStyle = INK2;
  const sx = niceStep(f.x1 - f.x0, nx), sy = niceStep(f.y1 - f.y0, ny);
  if (nx) for (let v = Math.ceil(f.x0 / sx - 1e-9) * sx; v <= f.x1 + 1e-9; v += sx) { g.beginPath(); g.moveTo(f.X(v), f.T); g.lineTo(f.X(v), f.B); g.stroke(); g.textAlign = 'center'; g.fillText(tick(v, sx), f.X(v), f.B + 14 * z); }
  if (ny) for (let v = Math.ceil(f.y0 / sy - 1e-9) * sy; v <= f.y1 + 1e-9; v += sy) { g.beginPath(); g.moveTo(f.L, f.Y(v)); g.lineTo(f.R, f.Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(unit + tick(v, sy), f.L - 5, f.Y(v) + 4 * z); }
  g.textAlign = 'left';
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(f.L, f.T); g.lineTo(f.L, f.B); g.lineTo(f.R, f.B); g.stroke();
  if (xl) text(g, xl, (f.L + f.R) / 2, f.B + 29 * z, INK2, 11, z, 500, 'center');
}
// a curve y = fn(x) inside the frame
function plot(g, f, fn, col, lw, dash, from = f.x0, to = f.x1, m = 300) {
  g.save(); g.beginPath(); g.rect(f.L, f.T - 2, f.R - f.L, f.B - f.T + 4); g.clip();
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath();
  const span = f.y1 - f.y0; let pen = false;
  for (let i = 0; i <= m; i++) {
    const xv = from + (to - from) * i / m, yv = fn(xv);
    if (!Number.isFinite(yv) || yv > f.y1 + 3 * span || yv < f.y0 - 3 * span) { pen = false; continue; }
    pen ? g.lineTo(f.X(xv), f.Y(yv)) : g.moveTo(f.X(xv), f.Y(yv)); pen = true;
  }
  g.stroke(); g.setLineDash([]); g.restore();
}
function seg(g, x0, y0, x1, y1, col, lw, dash) { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }
function dot(g, px, py, r, fill, stroke) { g.fillStyle = fill; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
// the staircase of an account: flat between payments (orange), a jump at each payment (green)
function stairs(g, f, r, n, t1, lw) {
  const steps = Math.round(n * t1);
  if (steps > 150) return plot(g, f, t => balance_at(r, n, t), ORANGE, lw, null, 0, t1, 600);
  const b = balances(r, n, t1);
  g.save(); g.beginPath(); g.rect(f.L, f.T - 2, f.R - f.L + 2, f.B - f.T + 4); g.clip();
  for (let k = 0; k < b.length; k++) {
    const xa = f.X(k / n), xb = f.X(Math.min(t1, (k + 1) / n));
    if (k < b.length - 1) seg(g, xa, f.Y(b[k]), xb, f.Y(b[k]), ORANGE, lw);
    if (k > 0) seg(g, xa, f.Y(b[k - 1]), xa, f.Y(b[k]), GREEN, lw);
  }
  g.restore();
}
// (1 + r ÷ n) written out with its numbers
const factorText = (r, n) => `(1 ${r < 0 ? '−' : '+'} ${trim(Math.abs(r), 2)} ÷ ${group(n)})`;

// ---------- the idea: doubling against adding 1 ----------
function drawIdea() {
  const [g, w, h, z] = fig('ideaCanvas'), n = clamp(+$('ideaN').value | 0, 1, 10), d = Array.from(doublings(n));
  $('ideaNVal').textContent = n;
  const top = d[n], f = frameOf(56 * z, w - 14, 40 * z, h - 44 * z, 0, n + 1, 0, top * 1.12), bw = (f.R - f.L) / (n + 1);
  axes(g, f, z, 'steps', '', 0, 4);
  for (let k = 0; k <= n; k++) {
    const x0 = f.L + k * bw + bw * 0.16, bwid = bw * 0.68, was = k ? d[k - 1] : d[0];
    g.fillStyle = ORANGE; g.fillRect(x0, f.Y(was), bwid, f.B - f.Y(was));
    if (k) { g.fillStyle = GREEN; g.fillRect(x0, f.Y(d[k]), bwid, f.Y(was) - f.Y(d[k]) - 1); }
    text(g, String(k), x0 + bwid / 2, f.B + 14 * z, INK2, 11, z, 600, 'center');
    if (n <= 7 || k >= n - 3 || k % 2 === 0) text(g, group(d[k]), x0 + bwid / 2, f.Y(d[k]) - 6 * z, INK, 12, z, 700, 'center');
  }
  // adding 1 each step: a straight line of dots
  g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath();
  for (let k = 0; k <= n; k++) { const px = f.L + (k + 0.5) * bw, py = f.Y(1 + k); k ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
  for (let k = 0; k <= n; k++) dot(g, f.L + (k + 0.5) * bw, f.Y(1 + k), 3.5 * z, BLUE, '#fff');
  tag(g, `after ${n} doublings: ${group(top)}`, f.L + 10 * z, f.T + 16 * z, ORANGE, 14, z);
  tag(g, `adding 1 each step instead: ${1 + n}`, f.L + 10 * z, f.T + 38 * z, BLUE, 13, z);
  $('ideaSum').textContent = `1 ${'× 2 '.repeat(n)}= 2${sup(n)} = ${group(top)}   ·   last step: ${group(d[n - 1])} were there, ${group(d[n - 1])} more were added`;
  $('ideaCap').textContent = 'Orange: what was there before the step. Green: what the step added, always the same as the orange part under it. Blue dots: adding 1 each step, a straight line.';
}
$('ideaN').addEventListener('input', drawIdea);

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2), r = rate(), n = P().n;
  c.clearRect(0, 0, W, H);
  const end = compound(r, n, years), lim = compound(r, 0, years), line = simple(r, years);
  const top = Math.max(1, end, lim, line) * 1.1;
  const f = frameOf((top >= 1000 ? 66 : 50) * z, W - 16, 56 * z, H - 40 * z, 0, years, 0, top);
  axes(c, f, z, 'time (years)', '£', years === 1 ? 4 : Math.min(years, 10), 5);
  plot(c, f, t => simple(r, t), BLUE, 2, [3, 5]);
  if (n) plot(c, f, t => compound(r, 0, t), INK, 2, [7, 5]);
  if (n) stairs(c, f, r, n, years, 3.5); else plot(c, f, t => compound(r, 0, t), ORANGE, 3.5);
  if (n) dot(c, f.X(years), f.Y(lim), 4.5 * z, INK);
  dot(c, f.X(years), f.Y(end), 6 * z, ORANGE, '#fff');
  const steps = n * years;
  tag(c, n ? `paid ${P().name}: £1 × ${factorText(r, n)}${sup(steps)} = ${money(end)}` : `paid every instant: £1 × e^(${trim(r, 2)}·${years}) = ${money(end)}`, f.L + 4, 22 * z, ORANGE, 13.5, z);
  if (n) tag(c, `paid every instant: ${money(lim)}${pct === 100 && years === 1 ? ' = e' : ''} (dashes)`, f.L + 4, 43 * z, INK, 12.5, z);
  else if (pct === 100 && years === 1) tag(c, 'this number is e = 2.71828…', f.L + 4, 43 * z, INK, 12.5, z);
}
function readout() {
  drawStage();
  const r = rate(), n = P().n, end = compound(r, n, years), lim = compound(r, 0, years);
  $('payVal').textContent = P().name; $('rateVal').textContent = pctText(pct); $('yearsVal').textContent = years;
  $('tabTitle').textContent = `£1 after ${years} year${years > 1 ? 's' : ''} at ${pctText(pct)} a year`;
  const d = Math.max(end, lim) >= 100 ? 2 : 5;
  $('tbody').innerHTML = '<tr class="head"><td>interest paid</td><td>you have</td></tr>' + PAY.map((p, i) =>
    `<tr${i === pay ? ' class="on"' : ''}><td>${p.name}</td><td>${money(compound(r, p.n, years), d)}</td></tr>`).join('');
  const t2 = doubling_time_paid(r, n);
  $('dbl').textContent = pct === 0 ? 'At 0% nothing changes, however often it is paid.'
    : !(t2 > 0) ? 'At −100% paid once a year, the first payment takes everything.'
    : `Paid ${P().name}, the balance ${r > 0 ? 'doubles' : 'halves'} every ${trim(t2, 2)} year${trim(t2, 2) === '1' ? '' : 's'}. The rule of 70 says 70 ÷ ${Math.abs(pct)} = ${trim(rule_of_70(pct), 2)}.`;
  $('say').innerHTML = n ? `£1 becomes <b>${money(end, d)}</b> · every instant <b>${money(lim, d)}</b>` : `£1 becomes <b>${money(end, d)}</b>${pct === 100 && years === 1 ? ', the number e' : ''}`;
}

// ---------- the controls ----------
let autoT = 0;
function setPay(i) { pay = clamp(Math.round(i), 0, PAY.length - 1); $('pay').value = pay; }
function setAuto(on) { auto = on; $('auto').textContent = on ? '■ Stop' : '▶ Pay more and more often'; if (on) { autoT = 0; setPay(0); } }
$('pay').addEventListener('input', () => { setAuto(false); setPay(+$('pay').value); readout(); });
$('rate').addEventListener('input', () => { pct = clamp(Math.round(+$('rate').value), -100, 100); readout(); });
$('years').addEventListener('input', () => { years = clamp(Math.round(+$('years').value), 1, 10); readout(); });
$('auto').addEventListener('click', () => { setAuto(!auto); readout(); });

// ---------- step figures ----------
// Example inputs (docs/CONCEPT_PAGE.md): at 0% nothing grows and every figure would be flat, so the figures
// use 100% then and say so
const figRate = () => (pct === 0 ? [1, 'Your rate is 0%, where nothing changes, so this figure uses 100%. '] : [rate(), '']);

// 1: one year of payments as bars; each new bar is the old one plus its share
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), [r, note0] = figRate(), n0 = P().n, n = n0 >= 1 && n0 <= 12 ? n0 : 12;
  const note = note0 + (n !== n0 ? `Paid ${P().name} the bars would be too thin to see, so this figure pays every month. ` : '');
  const b = Array.from(balances(r, n, 1)), per = n <= 4 ? 1.3 : 0.65;
  const k = still ? n : Math.min(n, Math.floor((sec % (n * per + per + 3)) / per));
  const f = frameOf(46 * z, w - 14, 64 * z, h - 44 * z, 0, n + 1, 0, Math.max(...b) * 1.1), bw = (f.R - f.L) / (n + 1);
  axes(g, f, z, 'payments made', '£', 0, 4);
  for (let j = 0; j <= k; j++) {
    const x0 = f.L + j * bw + bw * 0.14, bwid = bw * 0.72, was = j ? b[j - 1] : b[0], lo = Math.min(was, b[j]);
    g.fillStyle = j === k ? ORANGE : 'rgba(234,88,12,.55)'; g.fillRect(x0, f.Y(lo), bwid, f.B - f.Y(lo));
    if (j && r > 0) { g.fillStyle = j === k ? GREEN : 'rgba(22,163,74,.55)'; g.fillRect(x0, f.Y(b[j]), bwid, f.Y(was) - f.Y(b[j])); }
    if (j && r < 0) { g.strokeStyle = GREEN; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(x0 + 1, f.Y(was), bwid - 2, f.Y(b[j]) - f.Y(was)); g.setLineDash([]); }
    text(g, String(j), x0 + bwid / 2, f.B + 14 * z, INK2, 11, z, 600, 'center');
  }
  const part = `${trim(Math.abs(r) * 100 / n, 2)}%`;
  tag(g, k === 0 ? `start: £1. Each payment is ${part} of the balance` : `payment ${k}: ${part} of ${money(b[k - 1])} = ${money(Math.abs(b[k] - b[k - 1]))} ${r > 0 ? 'added' : 'taken'}`, 10, 22 * z, GREEN, 13, z);
  tag(g, k === 0 ? 'balance: £1' : `balance: £1 × ${trim(1 + r / n, 4)}${k > 1 ? sup(k) : ''} = ${money(b[k])}`, 10, 44 * z, ORANGE, 13, z);
  $('cap1').textContent = `${note}One year at ${pctText(Math.round(r * 100))}, paid ${n} time${n > 1 ? 's' : ''}. ${r > 0 ? `Orange: the balance before each payment. Green: the payment, ${part} of the orange bar under it, so the payments grow with the balance.` : `Orange: the balance after each payment. Green dashes: what the payment took, ${part} of the bar before it, so the payments shrink with the balance.`} The year ends on ${factorText(r, n)}${sup(n)} = ${money(b[n])}.`;
}

// 2: the year's total for 1, 2, 4, 12 … payments, each arriving from its own staircase, settling on e^r
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), [r, note] = figRate(), vals = PAY.map(p => compound(r, p.n, 1)), lim = vals[PAY.length - 1];
  const per = 1.25, k = still ? PAY.length - 1 : Math.min(PAY.length - 1, Math.floor((sec % (PAY.length * per + 3)) / per));
  const lo = Math.min(1, ...vals), hi = Math.max(1, ...vals), pad = (hi - lo) * 0.2 || 0.2;
  const T = 66 * z, B = h - 58 * z;
  const y0 = Math.max(0, lo - pad), fa = frameOf(44 * z, w * 0.44, T, B, 0, 1, y0, hi + pad), fb = frameOf(w * 0.52, w - 16, T, B, -0.5, PAY.length - 0.5, y0, hi + pad);
  axes(g, fa, z, 'one year', '£', 0, 4);
  // the staircase for this many payments
  if (PAY[k].n) stairs(g, fa, r, PAY[k].n, 1, 3); else plot(g, fa, t => compound(r, 0, t), ORANGE, 3);
  dot(g, fa.X(1), fa.Y(vals[k]), 5 * z, ORANGE, '#fff');
  // the totals so far, against the number of payments
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(fb.L, fb.B); g.lineTo(fb.R, fb.B); g.stroke();
  seg(g, fb.L, fb.Y(lim), fb.R, fb.Y(lim), INK, 1.8, [7, 5]);
  PAY.forEach((p, i) => text(g, p.n ? (p.n === 8760 ? '8,760' : String(p.n)) : 'instant', fb.X(i), fb.B + (i % 2 ? 30 : 15) * z, i === k ? ORANGE : INK2, 10.5, z, i === k ? 800 : 500, 'center'));
  text(g, 'payments in the year', (fb.L + fb.R) / 2, fb.B + 46 * z, INK2, 11, z, 500, 'center');
  g.strokeStyle = 'rgba(234,88,12,.5)'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= k; i++) i ? g.lineTo(fb.X(i), fb.Y(vals[i])) : g.moveTo(fb.X(i), fb.Y(vals[i]));
  g.stroke();
  seg(g, fa.X(1), fa.Y(vals[k]), fb.X(k), fb.Y(vals[k]), 'rgba(234,88,12,.6)', 1.5, [2, 4]);
  for (let i = 0; i <= k; i++) dot(g, fb.X(i), fb.Y(vals[i]), (i === k ? 6 : 4) * z, ORANGE, i === k ? '#fff' : null);
  tag(g, r === 1 ? `e = ${fmt(lim, 5)}…` : `e^${trim(r, 2)} = ${fmt(lim, 5)}`, fb.L + 4, fb.Y(lim) - 8 * z, INK, 12, z);
  const n = PAY[k].n;
  tag(g, n ? `${group(n)} payment${n > 1 ? 's' : ''} of ${trim(Math.abs(r) * 100 / n, n > 365 ? 4 : 2)}%: £1 → ${money(vals[k], 5)}` : `every instant: £1 → ${money(vals[k], 5)}`, 10, 22 * z, ORANGE, 13, z);
  tag(g, k === 0 ? 'now split the payment into smaller pieces' : k < PAY.length - 1 ? `gained over the last picture: ${money(Math.abs(vals[k] - vals[k - 1]), 5)}` : `the totals settle here, on ${fmt(lim, 5)}`, 10, 44 * z, k === PAY.length - 1 ? INK : GREEN, 13, z);
  $('cap2').textContent = `${note}Left: one year at ${pctText(Math.round(r * 100))} with the interest split into more and more payments. Right: where each year ends, against the number of payments. The dots close in on the dashed line at ${fmt(lim, 5)}${r === 1 ? ', the number e' : `, which is e multiplied by itself ${trim(r, 2)} times`}.`;
}

// 3: on the smooth curve, the slope over a shrinking step settles on rate × height
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), [r, note] = figRate(), a = compound(r, 0, 1);   // the curve is a^t with a = e^r
  const W = clamp(2 / Math.abs(r), 0.5, 10), t0 = clamp(+$('tPick').value, 0.1, 0.7) * W;
  $('tVal').textContent = `t = ${trim(t0, 2)} year${trim(t0, 2) === '1' ? '' : 's'}`;
  const HS = [0.28, 0.14, 0.05, 0.01], ph = still ? HS.length : Math.min(HS.length, Math.floor((sec % (HS.length * 1.5 + 4.5)) / 1.5));
  const hgt = power(a, t0), exact = slope(a, t0), hStep = ph < HS.length ? HS[ph] * W : 0, s = hStep ? secant_slope(a, t0, hStep) : exact;
  const f = frameOf(46 * z, w - 16, 66 * z, h - 44 * z, 0, W, 0, Math.max(1, power(a, W)) * 1.06);
  axes(g, f, z, 'time (years)', '£', 4, 4);
  plot(g, f, t => power(a, t), INK, 2.5);
  // the height at t (orange), the line through the two points or the tangent (green)
  seg(g, f.X(t0), f.B, f.X(t0), f.Y(hgt), ORANGE, 4);
  plot(g, f, t => hgt + s * (t - t0), GREEN, 2.2, null, Math.max(0, t0 - 0.35 * W), Math.min(W, t0 + 0.45 * W));
  if (hStep) {
    const y1 = power(a, t0 + hStep);
    seg(g, f.X(t0), f.Y(hgt), f.X(t0 + hStep), f.Y(hgt), GREEN, 2, [4, 3]);
    seg(g, f.X(t0 + hStep), f.Y(hgt), f.X(t0 + hStep), f.Y(y1), GREEN, 4);
    dot(g, f.X(t0 + hStep), f.Y(y1), 4.5 * z, GREEN, '#fff');
  }
  dot(g, f.X(t0), f.Y(hgt), 5.5 * z, ORANGE, '#fff');
  tag(g, `height ${money(hgt)}`, f.X(t0) + (r > 0 ? 8 : -8) * z, (f.B + f.Y(hgt)) / 2 + 6 * z, ORANGE, 12, z, r > 0 ? 'left' : 'right');
  tag(g, hStep ? `step h = ${trim(hStep, 3)}: rise ${fmt(s * hStep, 4)} ÷ ${trim(hStep, 3)} = slope ${fmt(s, 4)}` : `step shrunk to nothing: slope ${fmt(exact, 4)} £ a year`, 10, 22 * z, GREEN, 13, z);
  tag(g, `rate × height = ${trim(r, 2)} × ${fmt(hgt, 4)} = ${fmt(exact, 4)}`, 10, 44 * z, ORANGE, 13, z);
  $('cap3').textContent = `${note}Your rate, ${pctText(Math.round(r * 100))} a year, paid every instant: the curve e^(${trim(r, 2)}·t). Green: the line through the curve at t = ${trim(t0, 2)} and a step h later, then the tangent. As h shrinks, its slope settles on ${fmt(exact, 4)}, which is the rate times the orange height${r === 1 ? ': for 100% the slope is the height itself' : ''}.`;
}

// 4: the tangent of a^x reaches the floor the same distance back at every x; slope ÷ height against the base
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), raw = clamp(+$('base').value, 1.5, 4), isE = Math.abs(raw - E) < 0.006, a = isE ? E : raw, k = slope_ratio(a), back = 1 / k;
  $('baseVal').textContent = isE ? 'e = 2.718…' : a.toFixed(2);
  const cyc = sec % 9, xp = still ? 1 : 0.1 + 1.3 * (cyc < 6 ? 0.5 - 0.5 * Math.cos(Math.PI * cyc / 6) : 1);
  const f = frameOf(40 * z, w - 16, 88 * z, h - 44 * z, -0.75 - back, 1.6, 0, power(a, 1.6) * 1.06), hgt = power(a, xp), s = slope(a, xp);
  axes(g, f, z, 'x', '', 5, 4);
  plot(g, f, x => power(a, x), INK, 2.5);
  // the triangle under the tangent: its base along the floor, the height, the tangent
  seg(g, f.X(xp - back), f.B, f.X(xp), f.B, INK, 5);
  seg(g, f.X(xp), f.B, f.X(xp), f.Y(hgt), ORANGE, 4);
  plot(g, f, x => hgt + s * (x - xp), GREEN, 2.5, null, xp - back, Math.min(1.6, xp + 0.3));
  dot(g, f.X(xp), f.Y(hgt), 5.5 * z, ORANGE, '#fff');
  tag(g, `base ${fmt(back, 3)}`, f.X(xp - back / 2), f.B - 9 * z, INK, 12, z, 'center');
  // the small picture: slope ÷ height for every base, crossing 1 at e
  const q = frameOf(f.L + 12 * z, f.L + 12 * z + (f.R - f.L) * 0.4, f.T + 20 * z, f.T + 20 * z + (f.B - f.T) * 0.34, 1.5, 4, 0.3, 1.45);
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(q.L - 4, q.T - 18 * z, q.R - q.L + 8, q.B - q.T + 36 * z);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(q.L, q.T, q.R - q.L, q.B - q.T);
  seg(g, q.L, q.Y(1), q.R, q.Y(1), INK2, 1, [4, 3]);
  seg(g, q.X(E), q.Y(1), q.X(E), q.B, INK2, 1, [4, 3]);
  plot(g, q, slope_ratio, INK2, 2);
  dot(g, q.X(a), q.Y(k), 5 * z, GREEN, '#fff');
  text(g, 'slope ÷ height', q.L, q.T - 5 * z, INK2, 10.5, z, 600);
  text(g, '1', q.L + 4, q.Y(1) - 4 * z, INK2, 10.5, z, 600);
  text(g, 'e', q.X(E), q.B + 13 * z, INK, 10.5, z, 800, 'center');
  text(g, 'base a →', q.R, q.B + 13 * z, INK2, 10.5, z, 500, 'right');
  tag(g, `at x = ${fmt(xp, 2)}: height ${fmt(hgt, 3)}`, 10, 22 * z, ORANGE, 13, z);
  tag(g, `slope = height ÷ base = ${fmt(hgt, 3)} ÷ ${fmt(back, 3)} = ${fmt(s, 3)}`, 10, 44 * z, GREEN, 13, z);
  tag(g, `slope ÷ height = ${fmt(k, 3)} at every x${Math.abs(k - 1) < 0.003 ? ': they are equal' : k < 1 ? ': slope is smaller' : ': slope is bigger'}`, 10, 66 * z, INK, 13, z);
  $('cap4').textContent = `The curve ${isE ? 'eˣ' : `${a.toFixed(2)}ˣ`}. The green tangent reaches the floor ${fmt(back, 3)} back from x, wherever x is (black bar), so slope ÷ height is always 1 ÷ ${fmt(back, 3)} = ${fmt(k, 3)}. From shrinking steps, (aʰ − 1) ÷ h for h = 1, 0.1, 0.01, 0.001: ${[1, 0.1, 0.01, 0.001].map(hh => fmt(ratio_h(a, hh), 4)).join(', ')}. Small picture: that number for every base; it is 1 at a = e.`;
}
function setBase(v) { $('base').value = String(v); }
for (const b of document.querySelectorAll('[data-base]')) b.addEventListener('click', () => setBase(b.dataset.base === 'e' ? 2.72 : +b.dataset.base));

// 5: the levels 2, 4, 8 (or ½, ¼, ⅛) are reached at equal gaps of ln 2 ÷ r
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), [r, note] = figRate(), up = r > 0, t2 = doubling_time(r), ln2 = time_to_reach(1, 2);
  const levels = up ? [2, 4, 8] : [0.5, 0.25, 0.125], names = up ? ['£2', '£4', '£8'] : ['£½', '£¼', '£⅛'];
  const f = frameOf(46 * z, w - 16, 66 * z, h - 46 * z, 0, 3.45 * t2, 0, up ? 9.6 : 1.08);
  const per = 1.7, cyc = sec % (3 * per + 4), ph = still ? 3 : Math.min(3, Math.floor(cyc / per)), part = still ? 1 : (cyc - ph * per) / per;
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(f.L, f.T); g.lineTo(f.L, f.B); g.lineTo(f.R, f.B); g.stroke();
  text(g, 'time (years)', (f.L + f.R) / 2, f.B + 34 * z, INK2, 11, z, 500, 'center');
  text(g, '£1', f.L - 5, f.Y(1) + 4 * z, INK2, 11, z, 600, 'right'); text(g, '0', f.L, f.B + 15 * z, INK2, 11, z, 600, 'center');
  plot(g, f, t => compound(r, 0, t), INK, 2.5);
  dot(g, f.X(0), f.Y(1), 4.5 * z, ORANGE);
  for (let i = 0; i < 3; i++) {
    if (i > ph) break;
    const across = i < ph ? 1 : ease(part / 0.45), down = i < ph ? 1 : ease((part - 0.45) / 0.35), tx = (i + 1) * t2, y = f.Y(levels[i]);
    seg(g, f.L, y, f.L + (f.X(tx) - f.L) * across, y, ORANGE, 2.2);
    text(g, names[i], f.L - 5, y + 4 * z, ORANGE, 11, z, 700, 'right');
    if (across >= 1) { seg(g, f.X(tx), y, f.X(tx), y + (f.B - y) * down, INK2, 1.5, [4, 3]); dot(g, f.X(tx), y, 4.5 * z, ORANGE, '#fff'); }
    if (down >= 1) {
      text(g, trim(tx, 2), f.X(tx), f.B + 15 * z, INK, 11, z, 700, 'center');
      // the gap just covered, along the floor
      seg(g, f.X(tx - t2) + 3, f.B - 7 * z, f.X(tx) - 3, f.B - 7 * z, GREEN, 4);
    }
  }
  const T = trim(t2, 2);
  tag(g, `r·t = ${up ? '' : '−'}${fmt(ln2, 3)} gives ${up ? '×2' : '×½'}, so t = ${fmt(ln2, 3)} ÷ ${trim(Math.abs(r), 2)} = ${T} years`, 10, 22 * z, INK, 12.5, z);
  tag(g, ph >= 3 ? `every green gap is ${T} years: one ${up ? 'doubling' : 'halving'} each` : `${up ? 'doubling' : 'halving'} ${ph + 1}: ${up ? 'up' : 'down'} to ${names[ph]}`, 10, 44 * z, ph >= 3 ? GREEN : ORANGE, 13, z);
  const p = Math.abs(Math.round(r * 100)), n = P().n, paid = doubling_time_paid(r, n);
  $('cap5').textContent = `${note}Your rate, ${pctText(Math.round(r * 100))} a year, paid every instant. ${up ? 'It reaches £2, £4 and £8' : 'It falls to a half, a quarter and an eighth'} at equal gaps of ${fmt(ln2, 4)} ÷ ${trim(Math.abs(r), 2)} = ${T} years${up ? '' : ', the half-life'}. The rule of 70 says 70 ÷ ${p} = ${trim(rule_of_70(p), 2)} years${n && paid > 0 ? `; paid ${P().name}, as you set above, it is ${trim(paid, 2)}` : ''}.`;
}

// 6: e^(r·x) against a line or a power, on a scale of powers of ten, and what one more step multiplies each by
const RIVALS = [{ p: 1, c: 1000, name: '1,000·x' }, { p: 2, c: 1000, name: '1,000·x²' }, { p: 10, c: 1, name: 'x¹⁰' }];
const big = l => (l < 15 ? (l < 2 ? trim(10 ** l, 2) : group(10 ** l)) : `${(10 ** (l - Math.floor(l))).toFixed(1)} × 10${sup(Math.floor(l))}`);
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), rv = RIVALS[clamp(+$('rival').value | 0, 0, RIVALS.length - 1)], r = rate() > 0 ? rate() : 0.1;
  const note = rate() > 0 ? '' : `Your rate is ${pctText(pct)}, which does not grow, so this figure uses 10%. `;
  const X = overtake(r, rv.p, rv.c), x1 = (X || 10 / r) * 1.4, x0 = x1 / 400, fac = exp_factor(r), turn = factor_turn(r, rv.p);
  const prog = still ? 1 : clamp((sec % 10) / 6), xr = x0 + (x1 - x0) * prog, [le, lr] = race_logs(r, rv.p, rv.c, xr);
  const top = Math.max(...race_logs(r, rv.p, rv.c, x1)) * 1.04;
  const fa = frameOf(58 * z, w - 16, 62 * z, h * 0.56, 0, x1, -0.4, top), fb = frameOf(58 * z, w - 16, h * 0.56 + 34 * z, h - 44 * z, 0, x1, 1, 1 + (fac - 1) * 2.6);
  // top: sizes on a scale of powers of ten
  const de = Math.max(1, Math.ceil(top / 5));
  for (let e = 0; e <= top; e += de) { seg(g, fa.L, fa.Y(e), fa.R, fa.Y(e), 'rgba(0,0,0,.07)', 1); text(g, '£' + (e <= 3 ? group(10 ** e) : `10${sup(e)}`), fa.L - 5, fa.Y(e) + 4 * z, INK2, 10.5, z, 500, 'right'); }
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(fa.L, fa.T); g.lineTo(fa.L, fa.B); g.lineTo(fa.R, fa.B); g.stroke();
  plot(g, fa, x => race_logs(r, rv.p, rv.c, x)[1], BLUE, 2.8, null, x0, xr);
  plot(g, fa, x => race_logs(r, rv.p, rv.c, x)[0], ORANGE, 2.8, null, x0, xr);
  // bottom: the multiplier for one more step of x
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(fb.L, fb.T); g.lineTo(fb.L, fb.B); g.lineTo(fb.R, fb.B); g.stroke();
  text(g, '×1', fb.L - 5, fb.B + 4 * z, INK2, 10.5, z, 500, 'right');
  text(g, `×${trim(fac, 3)}`, fb.L - 5, fb.Y(fac) + 4 * z, ORANGE, 10.5, z, 700, 'right');
  text(g, 'times bigger after one more year', fb.L + 6 * z, fb.T - 8 * z, INK2, 11, z, 600);
  plot(g, fb, x => power_factor(rv.p, x), BLUE, 2.5, null, x0, xr);
  plot(g, fb, () => fac, ORANGE, 2.5, null, x0, xr);
  const sx = niceStep(x1, 5);
  for (let v = 0; v <= x1; v += sx) text(g, tick(v, sx), fb.X(v), fb.B + 14 * z, INK2, 10.5, z, 500, 'center');
  text(g, 'x (years)', (fb.L + fb.R) / 2, fb.B + 29 * z, INK2, 11, z, 500, 'center');
  // the moment the rival's multiplier drops below the exponential's, and the moment it is passed
  if (xr >= turn) { seg(g, fb.X(turn), fb.T, fb.X(turn), fb.B, INK2, 1.2, [4, 3]); }
  if (X && xr >= X) {
    seg(g, fa.X(X), fa.T, fa.X(X), fb.B, INK, 1.2, [4, 3]);
    dot(g, fa.X(X), fa.Y(race_logs(r, rv.p, rv.c, X)[0]), 5.5 * z, ORANGE, '#fff');
    tag(g, `ahead for good after x = ${trim(X, 1)}`, fa.X(X) - 8 * z, fa.T + 16 * z, INK, 12, z, 'right');
  }
  tag(g, `e^(${trim(r, 2)}·x) at x = ${trim(xr, xr < 10 ? 1 : 0)}: ${big(le)}`, 10, 22 * z, ORANGE, 13, z);
  tag(g, `${rv.name}: ${big(lr)}`, 10, 44 * z, BLUE, 13, z);
  $('cap6').textContent = `${note}Orange: £1 at ${pctText(Math.round(r * 100))} a year, paid every instant. Blue: ${rv.name}. Top: their sizes, each line on the scale ten times the one below. Bottom: what one more year multiplies each by. Orange stays at ×${trim(fac, 3)}; blue sinks towards ×1 and drops below orange at x = ${trim(turn, 1)}. From there orange gains every year, and ${X ? `after x = ${trim(X, 1)} it is ahead for good` : 'it is ahead all the way'}.`;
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
  if (document.hidden) return;
  if (auto) {
    autoT += dt;
    // one step every 1.1 s; the last one, every instant, is held longer
    if (autoT > 1.1 && (pay < PAY.length - 1 || autoT > 3.2)) { autoT = 0; setPay(pay < PAY.length - 1 ? pay + 1 : 0); if (onScreen.has('stage')) readout(); }
  }
  if (now - lastFigs < 33) return;
  lastFigs = now;
  const sec = now / 1000;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](sec);
}

// ---------- Try this ----------
function setup(p, pc, y, play = false) {
  pct = pc; years = y; $('rate').value = pc; $('years').value = y;
  setAuto(play); if (!play) setPay(p);
  readout();
}
const TRY = [
  () => setup(0, 100, 1, true),
  () => setup(0, 7, 10),
  () => setup(7, 50, 2),
  () => setup(7, 100, 10),
  () => setup(7, -50, 1),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

setAuto(auto); if (!auto) setPay(3);
readout();
for (const id in FIGS) FIGS[id](still ? 1e3 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => readout()).observe(cv);
drawIdea(); new ResizeObserver(drawIdea).observe($('ideaCanvas'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
{
  const GUESS = [
    { prompt: '£1 at 100% a year. Paid once, at the end, you have £2. Pay the same 100% in more and more, smaller and smaller pieces. The year-end total will…', options: [
      { label: 'stay at £2', why: 'It grows a little: interest paid early starts earning interest itself.' },
      { label: 'grow, but settle below £3', right: true, why: 'Each extra split gains less than the one before, and the totals settle on £2.71828.' },
      { label: 'keep growing without end', why: 'Each extra split gains less than the last. The totals never pass £2.71828.' }] },
    { prompt: 'At 7% a year, about what does £1 become in 10 years?', options: [
      { label: '£1.70', why: 'That adds 7p ten times, with no interest on the interest. Each year’s 7% is taken of a bigger balance.' },
      { label: 'about £2', right: true, why: 'It has about doubled: £1.9672 paid yearly, £2.0138 paid every instant.' },
      { label: 'about £7', why: 'The 7 is a percent a year, not a multiplier. Ten years at 7% about doubles the £1.' }] },
    { prompt: 'Paid every instant, 100% for 1 year turns £1 into £2.71828. Half the rate for twice the time, 50% for 2 years, gives…', options: [
      { label: 'less', why: 'Paid every instant, a slower rate over a longer time comes to the same thing.' },
      { label: 'the same £2.71828', right: true, why: 'Only the rate times the time matters: 1 × 1 = 0.5 × 2.' },
      { label: 'more', why: 'The extra year is paid for by the halved rate, exactly.' }] },
    { prompt: '100% a year for 10 years, paid once a year: the £1 doubles every year. It ends at…', options: [
      { label: '£11', why: 'That adds £1 a year: the straight line. Doubling multiplies by 2 each year.' },
      { label: '£20', why: 'That is 2 × 10. Ten doublings are 2 multiplied by itself 10 times.' },
      { label: '£1,024', right: true, why: '2 multiplied by itself 10 times.' }] },
    { prompt: 'At −50% a year, taken off every instant, £1 halves about every 1.39 years. Will it ever reach £0?', options: [
      { label: 'Yes, after 2 years', why: 'Only if 50p were taken each year. Each moment takes a share of what is left, and that keeps shrinking.' },
      { label: 'Yes, after 2.78 years', why: 'That is two halvings, which leaves a quarter: 25p.' },
      { label: 'No, never quite', right: true, why: 'Half of something is never nothing: 50p, 25p, 12.5p, and so on.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. The numbers come from growth.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4, r2 = v => Math.round(v * 100) / 100;
  const d5 = doubling_time(0.05), d2 = doubling_time(0.02), h10 = doubling_time(-0.1);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Savings grow at 5% a year, added every instant. How long until they double?', steps: [
      { text: 'The quick way, the rule of 70: 70 ÷ 5 =', answer: rule_of_70(5), unit: 'years', explain: 'Divide 70 by the percent a year.' },
      { text: 'More exactly: 5% is r = 0.05, and the doubling time is 0.693 ÷ r = 0.693 ÷ 0.05 =', answer: r2(d5), unit: 'years', explain: 'The rule of 70 is this, with 69.3 rounded up.' },
      { text: 'Check: £1 after 13.86 years is e^(0.05 × 13.86) =', answer: r4(compound(0.05, 0, d5)), explain: 'It has doubled.' },
      { text: 'The next doubling takes just as long. After 2 × 13.86 = 27.73 years, £1 has become', answer: r4(compound(0.05, 0, 2 * d5)), explain: 'Every doubling takes the same time, whether from £1 to £2 or from £2 to £4.' }] },
    { kind: 'completion', title: 'A town grows by 2% a year. When is it twice as big, and when four times?', intro: 'The quick rule is done. You find the more exact time, then the time to four times the size.', steps: [
      { text: 'The rule of 70: 70 ÷ 2 =', answer: rule_of_70(2), unit: 'years', given: true },
      { text: 'More exactly, with r = 0.02: 0.693 ÷ 0.02 =', answer: r2(d2), unit: 'years', tol: 0.1, hint: 'Dividing by 0.02 is the same as multiplying by 50.', explain: 'A little under the rule’s 35.' },
      { text: 'Four times as big is two doublings. That takes', answer: r2(2 * d2), unit: 'years', tol: 0.2, hint: 'Twice the doubling time you just found.', explain: 'Not four times as long: twice as long. Each doubling takes the same time.' },
      { text: 'Check: e^(0.02 × 69.31) =', answer: r4(compound(0.02, 0, 2 * d2)), given: true, explain: 'Four times the size.' }] },
    { kind: 'independent', title: 'A sum shrinks at 10% a year (rate −10%), taken off every instant. How long is its half-life?', intro: 'A negative rate halves where a positive one doubles, in the same length of time. All four numbers are yours.', steps: [
      { text: 'The rule of 70 gives a half-life of about', answer: rule_of_70(-10), unit: 'years', tol: 0.15, hint: '70 ÷ the percent a year. Leave the minus sign out.', explain: '70 ÷ 10.' },
      { text: 'More exactly, 0.693 ÷ 0.10 =', answer: r2(h10), unit: 'years', tol: 0.02, hint: 'Dividing by 0.10 is multiplying by 10.', explain: 'After this long, half is left.' },
      { text: 'After two half-lives (13.86 years), the fraction of the sum still left is', answer: r4(compound(-0.1, 0, 2 * h10)), tol: 0.005, hint: 'Half, then half of that. Write it as a decimal.', explain: 'A half of a half: one quarter.' },
      { text: 'Only an eighth is left after how many years?', answer: r2(3 * h10), unit: 'years', tol: 0.25, hint: 'An eighth is a half of a half of a half: three half-lives.', explain: `Three half-lives. Check: e^(−0.10 × ${r2(3 * h10)}) = ${r4(compound(-0.1, 0, 3 * h10))}.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the sliders and buttons are controls and are shared as they are; whether the
// payments are being stepped through by themselves, and how far that has got, live here
share(() => ({ auto, pay, pct, years }), s => {
  if (!s || !Number.isInteger(s.pay) || s.pay < 0 || s.pay >= PAY.length) return;
  if (Number.isInteger(s.pct) && s.pct >= -100 && s.pct <= 100) { pct = s.pct; $('rate').value = pct; }
  if (Number.isInteger(s.years) && s.years >= 1 && s.years <= 10) { years = s.years; $('years').value = years; }
  if (typeof s.auto === 'boolean' && s.auto !== auto) setAuto(s.auto);
  setPay(s.pay);
  readout();
});
