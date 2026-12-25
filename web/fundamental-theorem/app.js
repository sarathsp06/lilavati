// The fundamental theorem of calculus: the area so far under a curve, and why its slope is the curve's height.
// Maths: pkg/lilavati.js (ftc.rs). The step figures build each result on screen: areas plotted as dots, the
// sliver between two boxes, the squeeze as h halves, the constant gap between F and A, rectangles against one
// subtraction, the area so far going down below the axis, and the start sliding to show the "+ C".
import init, { ftc_f, ftc_anti, ftc_area, ftc_domain, ftc_heights, ftc_area_curve, ftc_sum, ftc_sums_doubling, ftc_sliver, ftc_squeeze, ftc_slope_of_area, ftc_zeros, ftc_signed } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one meaning: green is area (and A, the area so far), slate is area below the axis, amber is the
// height f(x) and the slope of A (the same number), purple is F, blue and pink are the lowest and highest heights
const INK = '#1c1917', INK2 = '#57534e', GREEN = '#047857', DGREEN = '#065f46', AMBER = '#d97706', DAMBER = '#b45309';
const SLATE = '#475569', PURPLE = '#7c3aed', BLUE = '#2563eb', PINK = '#db2777';
const AREA = 'rgba(4,120,87,.30)', AREA_PALE = 'rgba(4,120,87,.13)', AREA_STRONG = 'rgba(4,120,87,.62)';
const BELOW = 'rgba(71,85,105,.38)', BELOW_PALE = 'rgba(71,85,105,.16)', BELOW_STRONG = 'rgba(71,85,105,.7)';
const UNITS = [{ x: 'min', f: 'L/min', A: 'L' }, null, null, null, null];
const FORM_F = ['f(x) = 5 + 10·cos(0.55·x)', 'f(x) = x', 'f(x) = x·x', 'f(x) = sin x', 'f(x) = e^(−x·x)'];
const FORM_BIG = ['5·x + 18.18·sin(0.55·x)', 'x·x ÷ 2', 'x·x·x ÷ 3', '−cos x', 'x − x³÷3 + x⁵÷10 − …'];
const PI = Math.PI;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
// numbers the way people write them: a real minus sign, about four significant digits
function fmt(v, d) {
  if (!Number.isFinite(v)) return '–';
  const m = Math.abs(v), p = d ?? (m >= 100 ? 1 : m >= 10 ? 2 : m >= 1 ? 3 : 4);
  if (m < 0.5 * 10 ** -p) return '0';
  return v.toFixed(p).replace('-', '−');
}
const f4 = v => (Math.abs(v) < 5e-5 ? 0 : v).toFixed(4).replace('-', '−');
const paren = (v, d) => (v < 0 && fmt(v, d) !== '0' ? `(${fmt(v, d)})` : fmt(v, d));
const unit = which => (UNITS[kind] ? ' ' + UNITS[kind][which] : '');

// ---------- state ----------
let kind = 0, a = 0, x = 3, auto = !still, D = [0, 10, 0, 3];
let fR = [0, 1], AR = [0, 1];   // the heights shown in the top picture and in the bottom one
const span = () => D[1] - D[0];
const hs = (lo, hi, n, k = kind) => Array.from(ftc_heights(k, lo, hi, n));
const As = (lo, hi, n, k = kind, start = a) => Array.from(ftc_area_curve(k, start, lo, hi, n));
// the smallest and largest of some values, with 0 always in view and a little room
function rangeOf(vals, pad = 0.1) {
  let lo = 0, hi = 0;
  for (const v of vals) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const p = (hi - lo) * pad || 1;
  return [lo < 0 ? lo - p : 0, hi > 0 ? hi + p : p];
}
function useKind(k, keep = false) {
  kind = k; D = Array.from(ftc_domain(k));
  if (!keep) { a = D[2]; x = D[3]; }
  fR = rangeOf(hs(D[0], D[1], 200)); AR = rangeOf(As(D[0], D[1], 200));
}
function setA(v) { a = clamp(v, D[0], D[1] - 0.1 * span()); if (x < a) x = a; }
function setX(v) { x = clamp(v, a, D[1]); }

// ---------- drawing helpers ----------
// a figure's 2D context, cleared; z makes writing bigger when the canvas is shown small (phones)
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, px, py, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, px, py); g.textAlign = 'left';
}
function tag(g, s, px, py, col, size, z, align = 'left') {
  g.font = `600 ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, room = g.canvas.width - 6;
  let lx = align === 'right' ? px - w : align === 'center' ? px - w / 2 : px;
  lx = clamp(lx, 4, Math.max(4, room - w));
  const fs = +(/([\d.]+)px/.exec(g.font)?.[1] ?? size * z);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, py - fs, w + 6, fs * 1.3);
  g.fillStyle = col; g.textAlign = 'left'; g.fillText(s, lx, py);
}
// a mapping from (x, y) to the canvas, for the box [L, R] × [T, B]
function frameOf(L, R, T, B, x0, x1, y0, y1) {
  return { X: v => L + (R - L) * (v - x0) / (x1 - x0 || 1), Y: v => B - (B - T) * (v - y0) / (y1 - y0 || 1), L, R, T, B, x0, x1, y0, y1 };
}
function line(g, x0, y0, x1, y1, col, w = 1, dash) {
  g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
}
function dot(g, px, py, r, fill, stroke, lw = 2) {
  g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
const axisLine = (g, f) => line(g, f.L, f.Y(0), f.R, f.Y(0), 'rgba(0,0,0,.4)', 1);
// values evenly spaced from lo to hi, joined up (only from index i0 to i1 if given)
function plotVals(g, f, ys, lo, hi, col, w, dash, i0 = 0, i1 = ys.length - 1) {
  g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.lineJoin = 'round'; g.beginPath();
  const n = ys.length - 1;
  for (let i = i0; i <= i1; i++) { const px = f.X(lo + (hi - lo) * i / n), py = f.Y(ys[i]); i === i0 ? g.moveTo(px, py) : g.lineTo(px, py); }
  g.stroke(); g.setLineDash([]);
}
const plotF = (g, f, lo, hi, col, w, k = kind, dash) => plotVals(g, f, hs(lo, hi, 200, k), lo, hi, col, w, dash);
// the area between the curve and the axis from lo to hi: one colour above the axis, another below
function fillSigned(g, f, lo, hi, up = AREA, down = BELOW, k = kind) {
  if (!(hi > lo)) return;
  const m = Math.max(8, Math.ceil(240 * (hi - lo) / (f.x1 - f.x0))), ys = hs(lo, hi, m, k);
  for (const [cut, col] of [[v => Math.max(v, 0), up], [v => Math.min(v, 0), down]]) {
    g.beginPath(); g.moveTo(f.X(lo), f.Y(0));
    ys.forEach((v, i) => g.lineTo(f.X(lo + (hi - lo) * i / m), f.Y(cut(v))));
    g.lineTo(f.X(hi), f.Y(0)); g.closePath(); g.fillStyle = col; g.fill();
  }
}
function niceStep(range, target) { const r = range / target, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
const dec = s => (s < 1 ? Math.min(3, Math.ceil(-Math.log10(s) - 1e-9)) : 0);
// numbers up the left side of a frame
function yNums(g, f, z, n = 3) {
  const s = niceStep(f.y1 - f.y0, n);
  for (let v = Math.ceil(f.y0 / s - 1e-9) * s; v <= f.y1 + 1e-9; v += s) {
    if (f.Y(v) < f.T + 4 || f.Y(v) > f.B + 2) continue;
    line(g, f.L, f.Y(v), f.R, f.Y(v), 'rgba(0,0,0,.06)');
    text(g, fmt(Math.abs(v) < 1e-9 ? 0 : v, dec(s)), f.L - 5, f.Y(v) + 4 * z, INK2, 11, z, 500, 'right');
  }
}
// numbers along the bottom of a frame, leaving room on the right for the axis name
function xNums(g, f, z, name, n = 6) {
  const s = niceStep(f.x1 - f.x0, n), y = f.B + 14 * z;
  g.font = `500 ${Math.round(11 * z)}px system-ui`;
  const stop = f.R - g.measureText(name).width - 14 * z;
  for (let v = Math.ceil(f.x0 / s - 1e-9) * s; v <= f.x1 + 1e-9; v += s) {
    if (f.X(v) > stop) continue;
    text(g, fmt(Math.abs(v) < 1e-9 ? 0 : v, dec(s)), f.X(v), y, INK2, 11, z, 500, 'center');
  }
  text(g, name, f.R, y, INK2, 11, z, 600, 'right');
}
const xName = () => (UNITS[kind] ? 'x: time (min)' : 'x');
const fName = (k = kind) => (UNITS[k] ? 'flow into the bath, f(x), in L/min' : 'the curve: its height f(x)');
const aName = (k = kind) => (UNITS[k] ? 'water in the bath, A(x), in L' : 'the area so far, A(x)');
// a short line touching a graph at (px, py) with the given slope (in graph units)
function tangent(g, f, vx, vy, slope, half, col = AMBER, w = 3) {
  g.save(); g.beginPath(); g.rect(f.L, f.T - 2, f.R - f.L, f.B - f.T + 4); g.clip();
  line(g, f.X(vx - half), f.Y(vy - slope * half), f.X(vx + half), f.Y(vy + slope * half), col, w);
  g.restore();
}
// a gap between two heights at one x: a line with caps
function bracket(g, px, y0, y1, col, z, w = 2) {
  line(g, px, y0, px, y1, col, w); line(g, px - 5 * z, y0, px + 5 * z, y0, col, w); line(g, px - 5 * z, y1, px + 5 * z, y1, col, w);
}

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F1 = null;   // the top picture's mapping, for dragging
let hot = null, drag = null, glide = null;
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2), [d0, d1] = D;
  c.clearRect(0, 0, W, H);
  // the area so far over the whole stretch; while the start is being moved the scale only grows, so the graph is seen to slide
  const all = As(d0, d1, 240), want = rangeOf(all);
  AR = drag === 'a' || glide ? [Math.min(AR[0], want[0]), Math.max(AR[1], want[1])] : want;
  const L = 50 * z, R = W - 14 * z;
  const f1 = F1 = frameOf(L, R, 24 * z, H / 2 - 22 * z, d0, d1, fR[0], fR[1]);
  const f2 = frameOf(L, R, H / 2 + 16 * z, H - 22 * z, d0, d1, AR[0], AR[1]);
  text(c, fName(), L, 15 * z, INK, 12, z, 700); text(c, aName(), L, H / 2 + 8 * z, GREEN, 12, z, 700);
  yNums(c, f1, z); yNums(c, f2, z); xNums(c, f2, z, xName(), 8);
  const fx = ftc_f(kind, x), Ax = ftc_area(kind, a, x), slope = ftc_slope_of_area(kind, x, 1e-3);
  // top: the curve, the area from a to x, the height at x
  fillSigned(c, f1, a, x); axisLine(c, f1);
  plotF(c, f1, d0, d1, INK, 2.6);
  line(c, f1.X(x), f1.Y(0), f1.X(x), f2.Y(Ax), 'rgba(28,25,23,.35)', 1, [4, 4]);
  line(c, f1.X(x), f1.Y(0), f1.X(x), f1.Y(fx), AMBER, 4 * z);
  const right = f1.X(x) > R - 190 * z;
  tag(c, `height f(x) = ${fmt(fx)}`, f1.X(x) + (right ? -9 : 9) * z, clamp(f1.Y(fx / 2) + 4 * z, f1.T + 14 * z, f1.B - 16 * z), DAMBER, 12, z, right ? 'right' : 'left');
  for (const [v, name] of [[a, 'a'], [x, 'x']]) {
    dot(c, f1.X(v), f1.Y(0), 9 * z, hot === name ? '#fde68a' : '#fff', INK, 2.5);
    text(c, name, f1.X(v), f1.Y(0) + 4 * z, INK, 12, z, 800, 'center');
  }
  // bottom: the area so far, drawn strongly up to x, and the line that touches it there
  axisLine(c, f2);
  plotVals(c, f2, all, d0, d1, 'rgba(4,120,87,.35)', 1.5, [5, 5]);
  const i0 = Math.round((a - d0) / (d1 - d0) * 240), i1 = Math.round((x - d0) / (d1 - d0) * 240);
  if (i1 > i0) plotVals(c, f2, all, d0, d1, GREEN, 3, null, i0, i1);
  dot(c, f2.X(a), f2.Y(0), 4 * z, '#fff', GREEN, 2);
  tangent(c, f2, x, Ax, slope, (d1 - d0) * 0.1);
  dot(c, f2.X(x), f2.Y(Ax), 5.5 * z, GREEN, '#fff', 2);
  const up = f2.Y(Ax) > f2.T + 34 * z;
  tag(c, `slope ${fmt(slope)}`, f2.X(x) + (right ? -10 : 10) * z, f2.Y(Ax) + (up ? -14 : 26) * z, DAMBER, 12, z, right ? 'right' : 'left');
  return [fx, Ax, slope];
}
function readout() {
  const [fx, Ax, slope] = drawStage(), [up, down] = Array.from(ftc_signed(kind, a, x));
  $('say').innerHTML = `Height f(x) <b>${fmt(fx)}</b> = slope of A <b>${fmt(slope)}</b>${unit('f')} · area so far <b>${fmt(Ax)}${unit('A')}</b>`;
  $('xVal').textContent = fmt(x, 2);
  if (!sliding) $('xs').value = Math.round((x - D[0]) / span() * 1000);
  $('tA').textContent = fmt(a, 2) + unit('x'); $('tX').textContent = fmt(x, 2) + unit('x');
  $('tF').textContent = fmt(fx) + unit('f'); $('tS').textContent = fmt(slope) + unit('f');
  $('tArea').textContent = fmt(Ax) + unit('A'); $('tUp').textContent = fmt(up) + unit('A'); $('tDown').textContent = (down > 0 ? '− ' : '') + fmt(down) + unit('A');
  const Fx = ftc_anti(kind, x), Fa = ftc_anti(kind, a);
  $('tSub').textContent = `${fmt(Fx)} − ${paren(Fa)} = ${fmt(Fx - Fa)}`;
  $('formula').textContent = kind === 4
    ? `Here ${FORM_F[4]}. No finite formula has this slope; the page uses the endless sum F(x) = ${FORM_BIG[4]} (x³ is x·x·x).`
    : `Here ${FORM_F[kind]}${kind === 0 ? ', with x the time in minutes' : ''}. A function with this slope is F(x) = ${FORM_BIG[kind]}.`;
}

// ---------- the controls ----------
let autoT = 0, sliding = false;
function setAuto(on) { auto = on; $('auto').textContent = on ? '■ Stop' : '▶ Sweep the edge'; if (on) { autoT = 0; x = a; } }
$('auto').addEventListener('click', () => setAuto(!auto));
$('kind').addEventListener('change', () => { const k = clamp(+$('kind').value | 0, 0, 4); if (k !== kind) { useKind(k); if (auto) setAuto(true); } readout(); });
$('xs').addEventListener('input', () => { sliding = true; setAuto(false); setX(D[0] + span() * +$('xs').value / 1000); readout(); sliding = false; });

// dragging the two dots; they snap to round numbers, and on the wave to quarter turns
function toCanvas(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
function near(e) {
  if (!F1) return null;
  const [px, py] = toCanvas(e), r = Math.max(26, 22 * cv.width / (cv.clientWidth || cv.width));
  const da = Math.hypot(px - F1.X(a), py - F1.Y(0)), dx = Math.hypot(px - F1.X(x), py - F1.Y(0));
  return da < r || dx < r ? (dx <= da ? 'x' : 'a') : null;
}
function snap(v) {
  const marks = kind === 3 ? [PI / 2, PI, 3 * PI / 2, 2 * PI] : [];
  for (let i = Math.ceil(D[0]); i <= D[1]; i++) marks.push(i);
  for (const s of marks) if (Math.abs(v - s) < span() * 0.012) return s;
  return Math.round(v * 100) / 100;
}
cv.addEventListener('pointerdown', e => { const h = near(e); if (!h) return; drag = h; glide = null; setAuto(false); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
cv.addEventListener('pointermove', e => {
  if (!drag) { const h = near(e); if (h !== hot) { hot = h; cv.classList.toggle('grab', !!h); } return; }
  const [px] = toCanvas(e), v = snap(clamp(D[0] + (px - F1.L) / (F1.R - F1.L) * span(), D[0], D[1]));
  if (drag === 'a') setA(v); else setX(v);
  readout();
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = null; });

// ---------- step figures ----------
const TOP = 20, GAP = 20;   // where a figure's lines of writing start, and how far apart they are (times z)
const say = (g, z, i, s, col = INK, size = 14) => tag(g, s, 12 * z, (TOP + GAP * i) * z, col, size, z);
// a name for a frame's vertical axis, written just above the frame
const title = (g, f, z, s, col) => text(g, s, f.L, f.T - 7 * z, col, 11, z, 700);

// 1: stop the edge at eight places; each area becomes a dot; the dots are the graph of A
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), wide = x - a >= 0.25 * span(), e = wide ? x : D[1];
  const M = 8, per = 0.85, tDraw = 1.4, cyc = M * per + tDraw + 2.4, t = still ? cyc : sec % cyc;
  const k = Math.min(M, Math.floor(t / per)), u = clamp((t - k * per) / per);
  const stops = Array.from({ length: M }, (_, i) => a + (e - a) * (i + 1) / M), areas = stops.map(v => ftc_area(kind, a, v));
  const curveA = As(a, e, 120), fv = hs(a, e, 120), L = 44 * z, R = w - 14 * z, mid = h * 0.53;
  const f1 = frameOf(L, R, 74 * z, mid - 10 * z, a, e, ...rangeOf(fv)), f2 = frameOf(L, R, mid + 30 * z, h - 22 * z, a, e, ...rangeOf(curveA));
  yNums(g, f1, z, 2); yNums(g, f2, z, 2); xNums(g, f2, z, xName());
  // the edge glides from the last stop to the next one, waits, and the dot drops in
  const prev = k ? stops[k - 1] : a, cur = k < M ? prev + (stops[k] - prev) * ease(u / 0.55) : e, placed = k < M && u > 0.6;
  fillSigned(g, f1, a, cur); axisLine(g, f1); plotVals(g, f1, fv, a, e, INK, 2.2);
  title(g, f1, z, fName(), INK); title(g, f2, z, aName(), GREEN);
  axisLine(g, f2);
  if (k < M) line(g, f1.X(cur), f1.Y(0), f1.X(cur), placed ? f2.Y(areas[k]) : f2.T, 'rgba(28,25,23,.4)', 1, [4, 4]);
  if (k >= M) plotVals(g, f2, curveA, a, e, GREEN, 2.6, null, 0, Math.round(120 * ease((t - M * per) / tDraw)));
  stops.forEach((v, i) => { if (i < k || (i === k && placed)) dot(g, f2.X(v), f2.Y(areas[i]), (i === k ? 6 : 4.5) * z, GREEN, '#fff', 1.5); });
  if (k < M) {
    say(g, z, 0, `edge at x = ${fmt(stops[k], 2)}: the shaded area is ${fmt(areas[k])}${unit('A')}`, DGREEN);
    if (placed) say(g, z, 1, `so the dot above x = ${fmt(stops[k], 2)} goes ${fmt(areas[k])} high`, INK2);
  } else {
    say(g, z, 0, 'join the dots: the graph of A(x), the area so far', DGREEN);
    say(g, z, 1, `it ends ${fmt(areas[M - 1])}${unit('A')} high: the whole shaded area`, INK2);
  }
  $('cap1').textContent = `Your curve from the start a = ${fmt(a, 2)} to ${wide ? `your edge x = ${fmt(x, 2)}` : `the end of the picture (your edge is close to the start, so the figure goes on to ${fmt(e, 2)})`}. Top: the area shaded so far. Bottom: that area, plotted as a dot at each stop.`;
}

// the stretch of the curve that steps 2 and 3 magnify: a little before x, and room for the widest sliver
function sliverWindow() { const h0 = span() / 8; return [x - 0.45 * h0, x + 1.4 * h0, h0]; }
// the sliver from x to x + h with its inner and outer boxes
function drawSliver(g, f, z, hh, lo, hi, names) {
  fillSigned(g, f, f.x0, x, AREA_PALE, BELOW_PALE);
  fillSigned(g, f, x, x + hh, AREA_STRONG, BELOW_STRONG);
  axisLine(g, f);
  for (const [v, col, dash] of [[hi, PINK, null], [lo, BLUE, [6, 4]]]) {
    g.strokeStyle = col; g.lineWidth = 2.2; g.setLineDash(dash || []);
    g.strokeRect(f.X(x), Math.min(f.Y(v), f.Y(0)), f.X(x + hh) - f.X(x), Math.abs(f.Y(v) - f.Y(0))); g.setLineDash([]);
  }
  plotF(g, f, f.x0, f.x1, INK, 2.4);
  if (names) {
    tag(g, `highest ${fmt(hi, 3)}`, f.X(x + hh) + 8 * z, f.Y(hi) - 5 * z, PINK, 12, z);
    tag(g, `lowest ${fmt(lo, 3)}`, f.X(x + hh) + 8 * z, f.Y(lo) + 16 * z, BLUE, 12, z);
  }
  // the step h, marked under the picture
  const y = f.B + 9 * z;
  // a bracket while it is wide enough to read; once the step is thinner than that, one tick (two ticks that close look like a letter H)
  const xa = f.X(x), xb = f.X(x + hh);
  if (xb - xa < 9 * z) line(g, (xa + xb) / 2, y - 4 * z, (xa + xb) / 2, y + 4 * z, INK, 2);
  else { line(g, xa, y, xb, y, INK, 2); line(g, xa, y - 4 * z, xa, y + 4 * z, INK, 2); line(g, xb, y - 4 * z, xb, y + 4 * z, INK, 2); }
}
function sliverFrame(L, R, T, B) {
  const [w0, w1] = sliverWindow();
  return frameOf(L, R, T, B, w0, w1, ...rangeOf(hs(w0, w1, 80), 0.14));
}

// 2: the sliver added by a step h lies between two boxes
function ex2() {
  const [g, w, h, z] = fig('ex2'), h0 = sliverWindow()[2], k = clamp(+$('hK').value | 0, 0, 5), hh = h0 / 2 ** k;
  $('hVal').textContent = fmt(hh);
  const [area, lo, hi] = Array.from(ftc_sliver(kind, x, hh)), f = sliverFrame(46 * z, w - 16 * z, 92 * z, h - 40 * z);
  yNums(g, f, z);
  drawSliver(g, f, z, hh, lo, hi, true);
  text(g, 'x', f.X(x), f.B + 30 * z, INK, 12, z, 700, 'center');
  text(g, `x + h   (h = ${fmt(hh)})`, f.X(x + hh) + 4 * z, f.B + 30 * z, INK, 12, z, 700);
  tag(g, 'area so far', f.L + 6, f.Y(0) + (ftc_f(kind, x) >= 0 ? -8 : 18) * z, DGREEN, 11, z);
  say(g, z, 0, `blue box: h × lowest = ${fmt(hh)} × ${paren(lo, 3)} = ${fmt(hh * lo)}`, BLUE);
  say(g, z, 1, `the sliver's area: ${fmt(area)}${unit('A')}`, DGREEN);
  say(g, z, 2, `pink box: h × highest = ${fmt(hh)} × ${paren(hi, 3)} = ${fmt(hh * hi)}`, PINK);
  $('cap2').textContent = `Your curve, magnified around your edge x = ${fmt(x, 2)}. The dark sliver is what a step of h = ${fmt(hh)} adds to the area. ${lo >= 0 ? 'It contains the dashed blue box and fits inside the pink one' : hi <= 0 ? 'Here the curve is below the axis, so heights and areas are negative numbers, and the sliver takes area away' : 'Here the curve crosses the axis inside the sliver, so one box is above the axis and one below'}: its area, ${fmt(area)}, lies between ${fmt(hh * lo)} and ${fmt(hh * hi)}.`;
}

// 3: halve h again and again; lowest, sliver ÷ h and highest all close on f(x)
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), h0 = sliverWindow()[2], K = 7, q = Array.from(ftc_squeeze(kind, x, h0, K));
  const per = 1.1, cyc = K * per + 3.2, t = still ? cyc : sec % cyc, k = Math.min(K - 1, Math.floor(t / per)), done = t >= K * per;
  const row = i => q.slice(4 * i, 4 * i + 4), [hh, lo, ratio, hi] = row(k), fx = ftc_f(kind, x);
  // left: the sliver itself, getting thinner
  const f = sliverFrame(14 * z, w * 0.36, 96 * z, h - 44 * z);
  drawSliver(g, f, z, hh, lo, hi, false);
  text(g, `h = ${fmt(hh)}`, (f.L + f.R) / 2, f.B + 30 * z, INK, 12, z, 700, 'center');
  // right: for each h, the lowest and highest heights and, between them, sliver ÷ h
  const vals = q.filter((_, i) => i % 4), lo0 = Math.min(...vals, fx), hi0 = Math.max(...vals, fx), pad = (hi0 - lo0) * 0.2 || Math.abs(fx) * 0.05 || 0.1;
  const c2 = frameOf(w * 0.36 + 62 * z, w - 16 * z, 96 * z, h - 44 * z, -0.6, K - 0.4, lo0 - pad, hi0 + pad);
  const s = niceStep(c2.y1 - c2.y0, 3);
  for (let v = Math.ceil(c2.y0 / s) * s; v <= c2.y1; v += s) { line(g, c2.L, c2.Y(v), c2.R, c2.Y(v), 'rgba(0,0,0,.06)'); text(g, fmt(v, dec(s)), c2.L - 5, c2.Y(v) + 4 * z, INK2, 11, z, 500, 'right'); }
  line(g, c2.L, c2.Y(fx), c2.R, c2.Y(fx), AMBER, 2, [7, 5]);
  for (let i = 0; i <= k; i++) {
    const [, l, r, hgt] = row(i), px = c2.X(i);
    line(g, px, c2.Y(l), px, c2.Y(hgt), i === k ? 'rgba(28,25,23,.55)' : 'rgba(28,25,23,.25)', 2);
    line(g, px - 7 * z, c2.Y(hgt), px + 7 * z, c2.Y(hgt), PINK, 3); line(g, px - 7 * z, c2.Y(l), px + 7 * z, c2.Y(l), BLUE, 3);
    dot(g, px, c2.Y(r), 4.5 * z, GREEN, '#fff', 1.5);
  }
  for (let i = 0; i < K; i += 2) text(g, i ? `h÷${2 ** i}` : 'h', c2.X(i), c2.B + 16 * z, INK2, 11, z, 600, 'center');
  text(g, 'the step, halved each time →', c2.R, c2.B + 34 * z, INK2, 11, z, 500, 'right');
  tag(g, `f(x) = ${fmt(fx, 3)}`, c2.R - 4, c2.Y(fx) + (fx - lo0 > hi0 - fx ? 18 : -8) * z, DAMBER, 12, z, 'right');
  say(g, z, 0, `step h = ${fmt(h0)}${k ? ` ÷ ${2 ** k} = ${fmt(hh)}` : ''}`, INK);
  say(g, z, 1, `lowest ${fmt(lo, 3)} ≤ sliver ÷ h = ${fmt(ratio, 3)} ≤ highest ${fmt(hi, 3)}`, INK);
  if (done) say(g, z, 2, `all three close on f(x) = ${fmt(fx, 3)}: the slope of A at x`, DAMBER);
  $('cap3').textContent = `At your edge x = ${fmt(x, 2)}. Left: the sliver for each step h. Right: the lowest height in it (blue), the highest (pink) and the sliver's area ÷ h (green dot), for h halved six times. The dashed line is the height of the curve at x, ${fmt(fx, 3)}${unit('f')}.`;
}

// the constant the reader lifts F by in step 4, in round units that suit the curve
function liftC() {
  const Fv = [0, 0.25, 0.5, 0.75, 1].map(u => ftc_anti(kind, D[0] + span() * u)), step = niceStep(Math.max(...Fv) - Math.min(...Fv) || 1, 6);
  return clamp(+$('cK').value | 0, -3, 3) * step;
}

// 4: F and A are equally steep everywhere, so the gap between them never changes
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), [d0, d1] = D, C = liftC(), Fa = ftc_anti(kind, a) + C;
  $('cVal').textContent = fmt(C);
  const Av = As(d0, d1, 200), Fv = Av.map(v => v + Fa);
  const f = frameOf(44 * z, w - 16 * z, 92 * z, h - 26 * z, d0, d1, ...rangeOf(Av.concat(Fv)));
  yNums(g, f, z); xNums(g, f, z, xName()); axisLine(g, f);
  const cyc = 9, t = still ? 3.2 : sec % cyc, xr = d0 + span() * clamp(t / 6.5, 0.04, 0.96), Ar = ftc_area(kind, a, xr), slope = ftc_f(kind, xr);
  line(g, f.X(a), f.T, f.X(a), f.B, 'rgba(28,25,23,.35)', 1, [4, 4]);
  plotVals(g, f, Av, d0, d1, GREEN, 2.6); plotVals(g, f, Fv, d0, d1, PURPLE, 2.6);
  const upper = Fa >= 0;   // F is the upper curve
  const lx = d0 + span() * 0.86;
  tag(g, 'F', f.X(lx), clamp(f.Y(Fv[172]) + (upper ? -12 : 24) * z, f.T + 12 * z, f.B - 6 * z), PURPLE, 14, z, 'center');
  tag(g, 'A', f.X(lx), clamp(f.Y(Av[172]) + (upper ? 24 : -12) * z, f.T + 12 * z, f.B - 6 * z), GREEN, 14, z, 'center');
  dot(g, f.X(a), f.Y(0), 4.5 * z, '#fff', GREEN, 2); dot(g, f.X(a), f.Y(Fa), 4.5 * z, '#fff', PURPLE, 2);
  tag(g, 'start a', f.X(a) + 6 * z, f.B - 6 * z, INK2, 11, z);
  // the ruler: the gap at xr, and the two graphs' slopes there
  tangent(g, f, xr, Ar, slope, span() * 0.07); tangent(g, f, xr, Ar + Fa, slope, span() * 0.07);
  bracket(g, f.X(xr), f.Y(Ar), f.Y(Ar + Fa), INK, z);
  dot(g, f.X(xr), f.Y(Ar), 4 * z, GREEN, '#fff', 1.5); dot(g, f.X(xr), f.Y(Ar + Fa), 4 * z, PURPLE, '#fff', 1.5);
  const side = f.X(xr) > f.R - 120 * z;
  tag(g, `gap ${fmt(Fa)}`, f.X(xr) + (side ? -10 : 10) * z, (f.Y(Ar) + f.Y(Ar + Fa)) / 2 + 4 * z, INK, 12, z, side ? 'right' : 'left');
  say(g, z, 0, `F(x) = ${FORM_BIG[kind]}${C ? ` ${C > 0 ? '+' : '−'} ${fmt(Math.abs(C))}` : ''}`, PURPLE);
  say(g, z, 1, `at x = ${fmt(xr, 2)}:  F − A = ${fmt(Ar + Fa)} − ${paren(Ar)} = ${fmt(Fa)}`, INK);
  say(g, z, 2, `the same everywhere: it is F(a) = ${fmt(Fa)}, as A(a) = 0`, INK2);
  $('cap4').textContent = `Green: the area so far from your start a = ${fmt(a, 2)}. Purple: F, ${kind === 4 ? 'the endless sum that has the bell curve as its slope' : 'the formula whose slope is your curve'}, lifted by C = ${fmt(C)}. The short amber lines show the two slopes at the ruler: equal, both f(x) = ${fmt(slope)}. So the gap stays ${fmt(Fa)}, and A(x) = F(x) − F(a).`;
}

// 5: rectangles doubling towards the area, beside F(x) − F(a)
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), [d0, d1] = D, own = x - a >= 0.05 * span(), b = own ? x : d1, K = 11;
  const sums = Array.from(ftc_sums_doubling(kind, a, b, K)), C = liftC(), Fa = ftc_anti(kind, a) + C, Fb = ftc_anti(kind, b) + C, exact = Fb - Fa;
  const per = 0.7, cyc = K * per + 3.2, t = still ? cyc : sec % cyc, k = Math.min(K - 1, Math.floor(t / per)), n = 2 ** k, dx = (b - a) / n;
  // left: n rectangles, each as tall as the curve at its middle
  const f = frameOf(36 * z, w * 0.55, 92 * z, h - 26 * z, a, b, ...rangeOf(hs(a, b, 120)));
  yNums(g, f, z); xNums(g, f, z, 'x', 3); axisLine(g, f);
  const mids = n > 1 ? hs(a + dx / 2, b - dx / 2, n - 1) : [ftc_f(kind, (a + b) / 2)];
  mids.forEach((v, i) => {
    const px = f.X(a + i * dx), pw = f.X(a + (i + 1) * dx) - px, py = Math.min(f.Y(v), f.Y(0)), ph = Math.abs(f.Y(v) - f.Y(0));
    g.fillStyle = v < 0 ? BELOW : AREA; g.fillRect(px, py, pw + (n > 64 ? 0.5 : 0), ph);
    if (n <= 64) { g.strokeStyle = v < 0 ? SLATE : GREEN; g.lineWidth = 1; g.strokeRect(px, py, pw, ph); }
  });
  plotF(g, f, a, b, INK, 2.2);
  // right: F, read at the two ends
  const Fv = As(d0, d1, 160).map(v => v + Fa), f2 = frameOf(w * 0.55 + 56 * z, w - 30 * z, 92 * z, h - 26 * z, d0, d1, ...rangeOf(Fv.concat(Fa, Fb)));
  yNums(g, f2, z); axisLine(g, f2); plotVals(g, f2, Fv, d0, d1, PURPLE, 2.4);
  const bx = f2.R + 14 * z;
  for (const [v, Fvv, name] of [[a, Fa, 'F(a)'], [b, Fb, 'F(x)']]) {
    line(g, f2.X(v), f2.Y(Fvv), bx, f2.Y(Fvv), 'rgba(124,58,237,.55)', 1.2, [4, 3]);
    dot(g, f2.X(v), f2.Y(Fvv), 4.5 * z, PURPLE, '#fff', 1.5);
    tag(g, name, f2.X(v) - 6 * z, f2.Y(Fvv) + (name === 'F(a)' ? (Fb >= Fa ? 18 : -8) : (Fb >= Fa ? -8 : 18)) * z, PURPLE, 11, z, 'right');
  }
  bracket(g, bx, f2.Y(Fa), f2.Y(Fb), INK, z, 2.5);
  text(g, 'F', f2.L + 6, f2.T + 12 * z, PURPLE, 12, z, 800);
  say(g, z, 0, `${n.toLocaleString('en')} rectangle${n > 1 ? 's' : ''} add up to ${f4(sums[k])}`, DGREEN);
  say(g, z, 1, `F(x) − F(a) = ${fmt(Fb)} − ${paren(Fa)} = ${f4(exact)}`, PURPLE);
  say(g, z, 2, `apart by ${f4(Math.abs(sums[k] - exact))}`, INK2);
  $('cap5').textContent = `The area from your start a = ${fmt(a, 2)} to ${own ? `your edge x = ${fmt(x, 2)}` : `the end of the picture, ${fmt(b, 2)} (your edge is at the start, where the area is 0)`}. Left: 1, 2, 4 … 1,024 rectangles. Right: F from step 4, with your C = ${fmt(C)}, read at the two ends; the black bar is F(x) − F(a) = ${f4(exact)}${unit('A')}.`;
}

// 6: sweep the edge across a stretch where the curve goes below the axis: A climbs, then comes down
function ex6(sec) {
  const [g, w, h, z] = fig('ex6');
  const dips = Math.min(...hs(a, D[1], 200)) < -1e-9, k6 = dips ? kind : 3, s0 = dips ? a : 0, s1 = dips ? D[1] : 2 * PI;
  const T = 7, cyc = T + 2.4, t = still ? cyc : sec % cyc, xe = s0 + (s1 - s0) * clamp(t / T);
  const fv = hs(s0, s1, 200, k6), Av = As(s0, s1, 200, k6, s0), L = 44 * z, R = w - 14 * z, mid = h * 0.53;
  const f1 = frameOf(L, R, 74 * z, mid - 10 * z, s0, s1, ...rangeOf(fv)), f2 = frameOf(L, R, mid + 30 * z, h - 22 * z, s0, s1, ...rangeOf(Av));
  title(g, f1, z, fName(k6), INK); title(g, f2, z, aName(k6), GREEN);
  yNums(g, f1, z, 2); yNums(g, f2, z, 2); xNums(g, f2, z, UNITS[k6] ? 'x: time (min)' : 'x');
  fillSigned(g, f1, s0, xe, AREA, BELOW, k6); axisLine(g, f1); plotVals(g, f1, fv, s0, s1, INK, 2.2);
  axisLine(g, f2);
  // the area so far: green while it climbs (curve above the axis), slate while it falls
  const iE = Math.round(200 * (xe - s0) / (s1 - s0));
  for (let i = 0; i < iE; i++) plotVals(g, f2, Av, s0, s1, fv[i] + fv[i + 1] >= 0 ? GREEN : SLATE, 3, null, i, i + 1);
  for (const v of Array.from(ftc_zeros(k6, s0, s1))) {
    if (v > xe) continue;
    line(g, f1.X(v), f1.Y(0), f1.X(v), f2.B, 'rgba(28,25,23,.4)', 1, [4, 4]);
    const falling = ftc_f(k6, v + 1e-3) < 0;
    tag(g, falling ? 'f = 0: A is at a top' : 'f = 0: A is at a bottom', f2.X(v), falling ? f2.B - 8 * z : f2.T + 14 * z, INK2, 11, z, 'center');
  }
  const fe = ftc_f(k6, xe), Ae = ftc_area(k6, s0, xe), [up, down] = Array.from(ftc_signed(k6, s0, xe));
  line(g, f1.X(xe), f1.Y(0), f1.X(xe), f1.Y(fe), AMBER, 3.5 * z);
  dot(g, f2.X(xe), f2.Y(Ae), 5 * z, fe >= 0 ? GREEN : SLATE, '#fff', 1.5);
  say(g, z, 0, `above the axis ${fmt(up)} − below ${fmt(down)} = ${fmt(Ae)}`, INK);
  say(g, z, 1, Math.abs(fe) < 0.02 * (f1.y1 - f1.y0) ? `height ${fmt(fe)}: A is level here` : fe > 0 ? `height ${fmt(fe)}, above the axis: A is climbing` : `height ${fmt(fe)}, below the axis: A is coming down`, fe >= 0 ? DGREEN : SLATE);
  $('cap6').textContent = (dips ? `Your curve from your start a = ${fmt(a, 2)} to the end of the picture.` : 'Your curve stays above the axis from your start on, so this is the wave y = sin x from 0 to 2π.')
    + ' Top: green area adds, grey area (below the axis) takes away. Bottom: the area so far, green where it climbs and grey where it comes down.';
  $('useWave').hidden = dips;
}

// 7: slide the start: every area so far changes by the same amount, the area between the two starts
function ex7(sec) {
  const [g, w, h, z] = fig('ex7'), [d0, d1] = D, left = a - d0 >= 0.3 * span(), target = left ? Math.max(d0, a - 0.45 * span()) : Math.min(d1, a + 0.4 * span());
  const cyc = 8, t = still ? cyc : sec % cyc, p = ease((t - 1) / 4), a2 = a + (target - a) * p, C = ftc_area(kind, a2, a), Cend = ftc_area(kind, target, a);
  const fv = hs(d0, d1, 200), Av = As(d0, d1, 200), L = 44 * z, R = w - 14 * z, mid = h * 0.5;
  const f1 = frameOf(L, R, 94 * z, mid - 2 * z, d0, d1, ...rangeOf(fv)), f2 = frameOf(L, R, mid + 44 * z, h - 22 * z, d0, d1, ...rangeOf(Av.concat(Av.map(v => v + Cend))));
  title(g, f1, z, fName(), INK); title(g, f2, z, aName(), GREEN);
  yNums(g, f1, z, 2); yNums(g, f2, z, 2); xNums(g, f2, z, xName());
  // top: the area between the two starts
  fillSigned(g, f1, Math.min(a, a2), Math.max(a, a2), 'rgba(87,83,78,.34)', 'rgba(87,83,78,.34)'); axisLine(g, f1); plotVals(g, f1, fv, d0, d1, INK, 2.2);
  dot(g, f1.X(a), f1.Y(0), 6 * z, '#fff', GREEN, 2.5); dot(g, f1.X(a2), f1.Y(0), 6 * z, DGREEN, '#fff', 1.5);
  const leftward = a2 <= a, between = ftc_area(kind, Math.min(a, a2), Math.max(a, a2));
  tag(g, 'your start a', f1.X(a), f1.Y(0) + 20 * z, GREEN, 11, z, 'center');
  if (p > 0.05) tag(g, 'new start', f1.X(a2) + (leftward ? -9 : 9) * z, f1.Y(0) - 10 * z, DGREEN, 11, z, leftward ? 'right' : 'left');
  // bottom: the old area so far and the new one
  axisLine(g, f2);
  plotVals(g, f2, Av, d0, d1, GREEN, 2.6); plotVals(g, f2, Av.map(v => v + C), d0, d1, DGREEN, 2.6, [7, 5]);
  dot(g, f2.X(a), f2.Y(0), 4 * z, '#fff', GREEN, 2); dot(g, f2.X(a2), f2.Y(0), 4 * z, DGREEN, '#fff', 1.5);
  const xr = clamp(x, d0 + 0.12 * span(), d1 - 0.12 * span()), Ar = ftc_area(kind, a, xr), slope = ftc_f(kind, xr);
  if (p > 0.05) {
    tangent(g, f2, xr, Ar, slope, span() * 0.06); tangent(g, f2, xr, Ar + C, slope, span() * 0.06);
    bracket(g, f2.X(xr), f2.Y(Ar), f2.Y(Ar + C), INK, z);
    tag(g, fmt(Math.abs(C)), f2.X(xr) + 9 * z, (f2.Y(Ar) + f2.Y(Ar + C)) / 2 + 4 * z, INK, 12, z);
  }
  say(g, z, 0, `start moved from ${fmt(a, 2)} to ${fmt(a2, 2)}`, DGREEN);
  say(g, z, 1, `area between the two starts (grey): ${fmt(between)}${unit('A')}`, INK);
  say(g, z, 2, `every area so far is ${fmt(Math.abs(C))} ${C >= 0 ? 'more' : 'less'}${p > 0.98 ? ': same shape, same slopes' : ''}`, INK2);
  $('cap7').textContent = `Top: your curve, with the start sliding from a = ${fmt(a, 2)} to ${fmt(target, 2)}; the grey area lies between the two starts. Bottom: the area so far from your start (solid) and from the new start (dashed). The black bar, drawn at x = ${fmt(xr, 2)}, is the same length wherever you put it.`;
}
$('useWave').addEventListener('click', () => { $('kind').value = '3'; useKind(3); a = 0; x = 2 * PI; setAuto(false); readout(); });
$('hK').addEventListener('input', () => ex2());
$('cK').addEventListener('input', () => ex4(performance.now() / 1000));

// ---------- the animation ----------
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (auto) {
    // the edge sweeps from the start to the end of the picture, waits there, and starts again
    autoT += dt;
    const run = Math.max(0.1, (D[1] - a) / span() * 8);
    if (autoT > run + 1.8) autoT = 0;
    x = a + (D[1] - a) * clamp(autoT / run);
  }
  if (glide) {
    glide.t += dt;
    setA(glide.from + (glide.to - glide.from) * ease(glide.t / 2.4));
    if (glide.t >= 2.4) glide = null;
  }
  readout();
  const sec = now / 1000;
  ex1(sec); ex2(); ex3(sec); ex4(sec); ex5(sec); ex6(sec); ex7(sec);
}

// ---------- Try this ----------
function setup(k, start, edge, play = false) {
  $('kind').value = String(k); useKind(k); glide = null;
  if (start != null) a = start;
  if (edge != null) x = edge;
  setAuto(play);
  readout();
}
const TRY = [
  () => setup(0, 0, null, true),
  () => setup(0, 0, Array.from(ftc_zeros(0, 0, 10))[0]),
  () => setup(1, 0, 3),
  () => { setup(2, 0, 2); glide = still ? null : { from: 0, to: -1.5, t: -0.6 }; if (still) setA(-1.5); },
  () => setup(4, null, null, true),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });

useKind(0); setAuto(auto);
readout();
requestAnimationFrame(frame);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
{
  const GUESS = [
    { prompt: 'The flow into the bath is highest at the start, and then the tap is slowly turned down. The water in the bath (the lower graph) will climb…', options: [
      { label: 'fastest at the start', right: true, why: 'The water rises exactly as fast as the flow is high, and the flow is highest at the start.' },
      { label: 'at a steady pace', why: 'Only a steady flow would do that. This flow keeps dropping, so the climb keeps easing off.' },
      { label: 'fastest later, when more water is in', why: 'How much is already in does not matter. The climb at each moment is set by the flow at that moment.' }] },
    { prompt: 'At x = 3.81 the flow is exactly 0: the tap just keeps up with the open plug. At that moment the water in the bath is…', options: [
      { label: 'at 0: the bath is empty', why: 'It is the flow that is 0, not the water. Everything that ran in before is still there.' },
      { label: 'at its highest', right: true, why: 'Up to here the flow was above 0 and added water. After it the flow is below 0 and takes water away.' },
      { label: 'at its lowest', why: 'The flow was above 0 all the way to this moment, so the water has been rising, not falling.' }] },
    { prompt: 'Under the line y = x from 0 to 3 there is a triangle, 3 wide and 3 tall. Its area is…', options: [
      { label: '3', why: 'That is the height of the line at x = 3, which is the slope of the area there. The area is half of 3 · 3.' },
      { label: '4.5', right: true, why: 'Half of base times height: ½ · 3 · 3.' },
      { label: '9', why: 'That is the whole 3 by 3 square. The triangle is half of it.' }] },
    { prompt: 'Slide the start a to the left under the parabola, so that more area is counted at every x. The slope of the lower graph at x will…', options: [
      { label: 'get steeper', why: 'The lower graph gets higher, not steeper. Its slope at x is the height of the curve at x, and that has not moved.' },
      { label: 'stay exactly the same', right: true, why: 'A new start adds the same extra area at every x: a constant. The slope at x is still the curve’s height there.' },
      { label: 'get flatter', why: 'The slope at x is the height of the curve at x, wherever the area starts.' }] },
    { prompt: 'Nobody can write a formula in ordinary functions for the area under the bell curve. Is the slope of its area so far still the height of the bell?', options: [
      { label: 'Yes, at every x', right: true, why: 'The theorem is about the area, not about a formula for it. The area so far exists, and it grows as fast as the bell is high.' },
      { label: 'No: without a formula there is no area function', why: 'The area is there whether or not anyone can write it down. The page measures it by adding up.' },
      { label: 'Only near the middle', why: 'It holds at every x. Out in the tails the bell is low, so the area grows slowly there, as the theorem says.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. The numbers come from ftc.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4;
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The area under y = x·x from 1 to 2', steps: [
      { text: 'A function whose slope is x·x is F(x) = x·x·x ÷ 3. At the far end, F(2) = 8 ÷ 3 =', answer: r4(ftc_anti(2, 2)), explain: 'Step 4 of this page names this F for the parabola.' },
      { text: 'At the start, F(1) = 1 ÷ 3 =', answer: r4(ftc_anti(2, 1)), explain: 'Two values of F are all the theorem needs.' },
      { text: 'Subtract: F(2) − F(1) =', answer: r4(ftc_area(2, 1, 2)), explain: 'That is the exact area, 7 ÷ 3.' },
      { text: 'Check the slow way: 4 rectangles, each as tall as the curve at its middle, add up to', answer: r4(ftc_sum(2, 1, 2, 4)), explain: 'Close already, and more rectangles creep closer. The subtraction was exact at once.' }] },
    { kind: 'completion', title: 'The area under the line y = x from 1 to 4', intro: 'The value at the far end is done. You find the value at the start and subtract.', steps: [
      { text: 'A function whose slope is x is F(x) = x·x ÷ 2. At the far end, F(4) = 16 ÷ 2 =', answer: ftc_anti(1, 4), given: true },
      { text: 'At the start, F(1) =', answer: ftc_anti(1, 1), hint: 'Put x = 1 into x·x ÷ 2.', explain: '1·1 ÷ 2.' },
      { text: 'The area, F(4) − F(1) =', answer: ftc_area(1, 1, 4), hint: '8 take away the value you just found.', explain: 'The shape is a trapezoid, 3 wide, 1 tall at one end and 4 at the other: 3 × (1 + 4) ÷ 2 gives the same.' },
      { text: 'Check: 3 rectangles, 1 wide, as tall as the line at 1.5, 2.5 and 3.5, add up to', answer: ftc_sum(1, 1, 4, 3), given: true, explain: 'For a straight line the middle rectangles are exact.' }] },
    { kind: 'independent', title: 'The area under the wave y = sin x from 0 to π', intro: 'You will need: a function whose slope is sin x is F(x) = −cos x. Also cos(π) = −1 and cos(0) = 1. Mind the minus signs.', steps: [
      { text: 'At the far end, F(π) = −cos(π) =', answer: r4(ftc_anti(3, Math.PI)), hint: 'cos(π) = −1, and F has a minus in front.', explain: 'Minus (−1) is +1.' },
      { text: 'At the start, F(0) = −cos(0) =', answer: r4(ftc_anti(3, 0)), hint: 'cos(0) = 1, and F has a minus in front.', explain: 'F does not have to be 0 at the start. Only the difference matters.' },
      { text: 'The area, F(π) − F(0) =', answer: r4(ftc_area(3, 0, Math.PI)), hint: 'Taking away −1 is adding 1.', explain: '1 − (−1). One whole hump of the sine wave has area exactly 2.' },
      { text: 'Check: 4 middle rectangles add up to', answer: r4(ftc_sum(3, 0, Math.PI, 4)), given: true, explain: `With 1,024 rectangles the sum is ${ftc_sum(3, 0, Math.PI, 1024).toFixed(6)}. The subtraction gave 2 at once.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the curve, the edge slider and the two step sliders are controls; the start,
// the exact edge and whether the edge is sweeping by itself live here
share(() => ({ k: kind, a, x, auto }), s => {
  const k = s?.k;
  if (!Number.isInteger(k) || k < 0 || k > 4 || typeof s.a !== 'number' || typeof s.x !== 'number' || !Number.isFinite(s.a) || !Number.isFinite(s.x)) return;
  const d = Array.from(ftc_domain(k));
  if (!(s.a >= d[0] - 1e-9 && s.a <= s.x + 1e-9 && s.x <= d[1] + 1e-9)) return;
  if (k !== kind) { $('kind').value = String(k); useKind(k); }
  glide = null; setA(s.a); setX(s.x);
  if (typeof s.auto === 'boolean' && s.auto !== auto) setAuto(s.auto);
  readout();
});
