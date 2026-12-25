// Correlation: dots you drag, the averages as dashed lines, the quarters where dots agree (blue) or disagree
// (pink), and r. Maths: pkg/lilavati.js (correlation.rs). The step figures follow the reader's dots: measuring
// from the averages, each dot's signed rectangle (staged with Back/Next), the rectangles laid end to end into the
// covariance, dividing by the spreads (and why units cancel), a U shape and Anscombe's quartet, a hidden third
// factor (temperature behind ice cream and drownings), and r² as the share a line explains.
import init, { corr_stats, corr_products, corr_line, corr_generate, corr_anscombe, corr_confounded, corr_r } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one meaning: blue agrees, pink disagrees, orange is the best line, warm browns are temperature
const AG = '#2563eb', DIS = '#db2777', AG_F = 'rgba(37,99,235,.09)', DIS_F = 'rgba(219,39,119,.09)';
const LINE = '#ea580c', INK = '#1c1917', INK2 = '#57534e', GRID = 'rgba(0,0,0,.07)', NEUT = '#78716c';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, d = 2) => Number.isFinite(v) ? (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−') : '–';
const sgn = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? '' : v > 0 ? '+' : '−') + num(Math.abs(v), d);
const pct = v => `${Math.round(v * 100)} %`;
const arr = a => Array.from(a);
const hb = s => s.replace(/x̄/g, '<span class="ov">x</span>');
const colOf = p => (p > 1e-9 ? AG : p < -1e-9 ? DIS : NEUT);

// ---------- drawing helpers ----------
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, x, y, col, size, z, weight = 600, align = 'left') { rich(g, String(s), x, y, col, size, z, weight, align); }
// text with subscripts and bars: "s_x" draws s with a small lowered x; "x̄" draws x with a line over it (the
// combining macron sits off to one side in many fonts)
function rich(g, s, x, y, col, size, z, weight = 600, align = 'left', bg = false) {
  const parts = s.split(/(_[a-z]|x̄)/).filter(Boolean), big = Math.round(size * z), small = Math.round(size * z * 0.72);
  const widths = parts.map(p => { g.font = `${weight} ${p[0] === '_' ? small : big}px system-ui`; return g.measureText(p[0] === '_' ? p[1] : p === 'x̄' ? 'x' : p).width; });
  const W = widths.reduce((a, v) => a + v, 0);
  let cx = align === 'right' ? x - W : align === 'center' ? x - W / 2 : x;
  cx = clamp(cx, 3, g.canvas.width - 3 - W);
  if (bg) { g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(cx - 3, y - big, W + 6, big * 1.36); }
  g.fillStyle = col; g.textAlign = 'left';
  parts.forEach((p, i) => {
    const sub = p[0] === '_';
    g.font = `${weight} ${sub ? small : big}px system-ui`;
    g.fillText(sub ? p[1] : p === 'x̄' ? 'x' : p, cx, sub ? y + big * 0.28 : y);
    if (p === 'x̄') g.fillRect(cx + widths[i] * 0.12, y - big * 0.74, widths[i] * 0.76, Math.max(1, big * 0.075));
    cx += widths[i];
  });
  return W;
}
const tag = (g, s, x, y, col, size, z, align = 'left', weight = 600) => rich(g, s, x, y, col, size, z, weight, align, true);
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function arrow(g, x0, y0, x1, y1, col, w = 2.5) {
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), hd = Math.min(10, L * 0.4);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w;
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(a) * hd * 0.8, y1 - Math.sin(a) * hd * 0.8); g.stroke();
  if (L > 3) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - hd * Math.cos(a - 0.45), y1 - hd * Math.sin(a - 0.45)); g.lineTo(x1 - hd * Math.cos(a + 0.45), y1 - hd * Math.sin(a + 0.45)); g.fill(); }
}
// a plot area: data x0..x1 across L..R, y0..y1 up B..T
function box(L, T, R, B, x0 = 0, x1 = 10, y0 = 0, y1 = 10) {
  return { L, T, R, B, X: x => L + (x - x0) / (x1 - x0) * (R - L), Y: y => B - (y - y0) / (y1 - y0) * (B - T), x0, x1, y0, y1,
    ix: px => x0 + (px - L) / (R - L) * (x1 - x0), iy: py => y0 + (B - py) / (B - T) * (y1 - y0) };
}
function axes(g, P, z, step = 2, xl = 'x', yl = 'y', size = 13) {
  g.strokeStyle = GRID; g.lineWidth = 1;
  for (let v = Math.ceil(P.x0 / step) * step; v <= P.x1 + 1e-9; v += step) { g.beginPath(); g.moveTo(P.X(v), P.T); g.lineTo(P.X(v), P.B); g.stroke(); }
  for (let v = Math.ceil(P.y0 / step) * step; v <= P.y1 + 1e-9; v += step) { g.beginPath(); g.moveTo(P.L, P.Y(v)); g.lineTo(P.R, P.Y(v)); g.stroke(); }
  g.strokeStyle = '#a8a29e'; g.lineWidth = 1.5; g.strokeRect(P.L, P.T, P.R - P.L, P.B - P.T);
  for (let v = Math.ceil(P.x0 / step) * step; v <= P.x1 + 1e-9; v += step) text(g, String(+v.toFixed(2)), P.X(v), P.B + 6 + size * z, INK2, size, z, 600, 'center');
  for (let v = Math.ceil(P.y0 / step) * step; v <= P.y1 + 1e-9; v += step) text(g, String(+v.toFixed(2)), P.L - 7, P.Y(v) + 5, INK2, size, z, 600, 'right');
  if (xl) text(g, xl, P.R, P.B + 10 + 2 * size * z, INK2, size, z, 700, 'right');
  if (yl) text(g, yl, P.L + 8, P.T - 10, INK2, size, z, 700, 'left');
}
// the four quarters around the averages: blue where dots agree, pink where they disagree
function quarters(g, P, mx, my, a = 1) {
  const X = clamp(P.X(mx), P.L, P.R), Y = clamp(P.Y(my), P.T, P.B);
  g.globalAlpha = a;
  g.fillStyle = AG_F; g.fillRect(X, P.T, P.R - X, Y - P.T); g.fillRect(P.L, Y, X - P.L, P.B - Y);
  g.fillStyle = DIS_F; g.fillRect(P.L, P.T, X - P.L, Y - P.T); g.fillRect(X, Y, P.R - X, P.B - Y);
  g.globalAlpha = 1;
}
function meanLines(g, P, mx, my, a = 1, w = 1.6) {
  g.globalAlpha = a; g.strokeStyle = INK2; g.lineWidth = w; g.setLineDash([7, 6]);
  g.beginPath(); g.moveTo(P.X(mx), P.T); g.lineTo(P.X(mx), P.B); g.moveTo(P.L, P.Y(my)); g.lineTo(P.R, P.Y(my)); g.stroke();
  g.setLineDash([]); g.globalAlpha = 1;
}
function rectOf(g, P, mx, my, x, y, a = 1, fillA = 0.16, lw = 1.5) {
  const p = (x - mx) * (y - my), col = colOf(p);
  const x0 = P.X(mx), y0 = P.Y(my), x1 = P.X(x), y1 = P.Y(y);
  g.globalAlpha = a * fillA; g.fillStyle = col; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  g.globalAlpha = 1;
}

// ---------- the reader's dots ----------
const N0 = 24, MAXN = 60;
let pts = [], seed = 11, ver = 0, S = null, PR = [], LN = null;
let sweeping = !still, sweepT0 = performance.now() / 1000;
const flat = (p = pts) => new Float64Array(p.flat());
function changed() {
  ver++;
  S = arr(corr_stats(flat())); PR = arr(corr_products(flat())); LN = arr(corr_line(flat()));
}
function generate(r) { const a = arr(corr_generate(N0, r, seed)); pts = []; for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1]]); changed(); }
function uShape() { pts = []; for (let x = 1; x <= 9.001; x += 0.5) pts.push([x, 1 + 0.5 * (x - 5) ** 2]); changed(); }
const rOf = () => S[6];

// ---------- Play ----------
const cv = $('stage');
const SP = box(80, 92, 770, 572);
let hot = -1, drag = -1;
function drawStage() {
  const [g, w, , z] = fig('stage'), P = SP, [n, mx, my] = S, r = rOf();
  quarters(g, P, mx, my);
  axes(g, P, z, 2, 'x', 'y ↑', 14);
  // quarter names, in the corners
  const qs = 13;
  tag(g, 'agree: both above average', P.R - 6, P.T + 22, AG, qs, z, 'right', 700);
  tag(g, 'agree: both below', P.L + 6, P.B - 10, AG, qs, z, 'left', 700);
  tag(g, 'disagree', P.L + 6, P.T + 22, DIS, qs, z, 'left', 700);
  tag(g, 'disagree', P.R - 6, P.B - 10, DIS, qs, z, 'right', 700);
  meanLines(g, P, mx, my);
  if ($('rects').checked) pts.forEach(([x, y]) => rectOf(g, P, mx, my, x, y, 0.9, 0.1, 1.2));
  pts.forEach(([x, y], i) => {
    const c = colOf(PR[i]);
    if (i === hot || i === drag) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(P.X(x), P.Y(y), 15, 0, 7); g.stroke(); }
    dot(g, P.X(x), P.Y(y), 8.5, c); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(P.X(x), P.Y(y), 8.5, 0, 7); g.stroke();
  });
  // the averages, named where their lines meet the edges
  tag(g, `x̄ = ${num(mx, 1)}`, clamp(P.X(mx), P.L + 40, P.R - 40), P.B - 34, INK, 14, z, 'center', 700);
  tag(g, `ȳ = ${num(my, 1)}`, P.R - 6, clamp(P.Y(my), P.T + 50, P.B - 50) - 8, INK, 14, z, 'right', 700);
  // r, big
  text(g, `r = ${num(r)}`, P.L, 50, r > 0.005 ? AG : r < -0.005 ? DIS : INK, 30, z, 800);
  const words = Math.abs(r) > 0.95 ? (r > 0 ? 'almost a rising line' : 'almost a falling line') : Math.abs(r) > 0.6 ? (r > 0 ? 'strong, rising' : 'strong, falling') : Math.abs(r) > 0.25 ? (r > 0 ? 'weak, rising' : 'weak, falling') : 'little straight-line link';
  text(g, words, P.R, 48, INK2, 16, z, 700, 'right');
}
function panel() {
  const [n, mx, my, sx, sy, cov, r, r2, A, D] = S, nA = PR.filter(p => p > 1e-9).length, nD = PR.filter(p => p < -1e-9).length;
  $('tN').textContent = n; $('tM').textContent = `${num(mx)}, ${num(my)}`;
  $('tA').textContent = nA; $('tD').textContent = nD;
  $('tAr').textContent = sgn(A); $('tDr').textContent = sgn(D);
  $('tC').textContent = `${sgn(A + D)} ÷ ${n} = ${num(cov)}`;
  $('tS').textContent = `${num(sx)}, ${num(sy)}`;
  $('tR').textContent = num(r); $('tR2').textContent = pct(r2);
  $('rVal').textContent = num(sweeping ? r : +$('rset').value);
  $('sweep').textContent = sweeping ? 'Pause' : '▶ Sweep r';
  $('say').innerHTML = `<b>${nA}</b> dot${nA === 1 ? '' : 's'} agree, <b>${nD}</b> disagree. ${sweeping ? 'r is sweeping from −0.9 to 0.9; drag a dot or the slider to take over.' : 'Drag a dot and watch r.'}`;
  const p0 = pts.findIndex((_, i) => Math.abs(PR[i]) > 0.01), [x, y] = pts[Math.max(p0, 0)] || [0, 0];
  $('f1').innerHTML = hb(`rectangle = (x − x̄) · (y − ȳ),  e.g. (${num(x)} − ${num(mx)}) × (${num(y)} − ${num(my)}) = ${num((x - mx) * (y - my))}`);
  $('f2').innerHTML = hb(`covariance = Σ (x − x̄) · (y − ȳ) ÷ n = (${num(A)} − ${num(-D)}) ÷ ${n} = ${num(cov)}`);
  $('f3').innerHTML = hb(`r = covariance ÷ (s<sub>x</sub> · s<sub>y</sub>) = ${num(cov)} ÷ (${num(sx)} × ${num(sy)}) = ${num(r)}`);
  $('f4').innerHTML = hb(`r² = 1 − (left over from the line) ÷ (all the up-and-down) = ${num(r)}² = ${pct(r2)}`);
}

// dragging dots: a tap on an empty spot adds one, a dot dragged off the plot is removed
function at(e) {
  const b = cv.getBoundingClientRect(), k = cv.width / b.width;
  return [(e.clientX - b.left) * k, (e.clientY - b.top) * k, k];
}
function near(e) {
  const [px, py, k] = at(e); let best = -1, bd = 26 * Math.max(k, 1);
  pts.forEach(([x, y], i) => { const d = Math.hypot(SP.X(x) - px, SP.Y(y) - py); if (d < bd) { bd = d; best = i; } });
  return best;
}
function stopSweep() { if (sweeping) { sweeping = false; $('rset').value = num(rOf()); } }
cv.addEventListener('pointerdown', e => {
  stopSweep();
  let i = near(e);
  if (i < 0) {
    const [px, py] = at(e);
    if (px < SP.L || px > SP.R || py < SP.T || py > SP.B || pts.length >= MAXN) return;
    pts.push([SP.ix(px), SP.iy(py)]); i = pts.length - 1; changed();
  }
  drag = hot = i; cv.setPointerCapture(e.pointerId); e.preventDefault(); redraw();
});
cv.addEventListener('pointermove', e => {
  if (drag < 0) { const h = near(e); if (h !== hot) { hot = h; cv.classList.toggle('grab', h >= 0); drawStage(); } return; }
  const [px, py] = at(e);
  pts[drag] = [clamp(SP.ix(px), -1.5, 11.5), clamp(SP.iy(py), -1.5, 11.5)]; changed(); redraw();
});
function drop() {
  if (drag < 0) return;
  const [x, y] = pts[drag];
  if (x < 0 || x > 10 || y < 0 || y > 10) { if (pts.length > 3) pts.splice(drag, 1); else pts[drag] = [clamp(x, 0, 10), clamp(y, 0, 10)]; changed(); }
  drag = -1; hot = -1; redraw();
}
cv.addEventListener('pointerup', drop);
cv.addEventListener('pointercancel', drop);
cv.addEventListener('pointerleave', () => { if (drag < 0 && hot >= 0) { hot = -1; drawStage(); } });

// ---------- step 1: measure every dot from the averages ----------
function ex1(sec) {
  const [g, w, , z] = fig('ex1'), P = box(64, 44, 600, 352), [n, mx, my] = S;
  const D = 10, tt = still ? D : sec % D;
  const drop = ease(tt / 1.6), avg = ease((tt - 1.4) / 0.6), lines = ease((tt - 2.2) / 1), move = ease((tt - 3.6) / 1.2), arrows = ease((tt - 5.2) / 1.2);
  g.globalAlpha = 1 - 0.6 * move; axes(g, P, z, 2, 'x', 'y', 13); g.globalAlpha = 1;
  // every dot's x falls onto the bottom edge and its y onto the left edge: their averages are x̄ and ȳ
  pts.forEach(([x, y]) => {
    g.strokeStyle = 'rgba(87,83,78,.5)'; g.lineWidth = 2;
    const fy = lerp(P.Y(y), P.B, drop), fx = lerp(P.X(x), P.L, drop);
    g.beginPath(); g.moveTo(P.X(x), fy - 5); g.lineTo(P.X(x), fy + 5); g.moveTo(fx - 5, P.Y(y)); g.lineTo(fx + 5, P.Y(y)); g.stroke();
  });
  if (avg > 0) {
    g.globalAlpha = avg;
    g.fillStyle = INK; g.beginPath(); g.moveTo(P.X(mx), P.B - 2); g.lineTo(P.X(mx) - 8, P.B + 12); g.lineTo(P.X(mx) + 8, P.B + 12); g.fill();
    g.beginPath(); g.moveTo(P.L + 2, P.Y(my)); g.lineTo(P.L - 12, P.Y(my) - 8); g.lineTo(P.L - 12, P.Y(my) + 8); g.fill();
    tag(g, `x̄ = ${num(mx)}`, P.X(mx) + 12, P.B - 12, INK, 14, z, 'left', 700);
    tag(g, `ȳ = ${num(my)}`, P.L + 8, P.Y(my) - 8, INK, 14, z, 'left', 700);
    g.globalAlpha = 1;
  }
  if (lines > 0) {
    g.strokeStyle = INK2; g.lineWidth = lerp(1.6, 2.6, move); g.setLineDash(move > 0.5 ? [] : [7, 6]);
    g.beginPath(); g.moveTo(P.X(mx), P.B); g.lineTo(P.X(mx), lerp(P.B, P.T, lines)); g.moveTo(P.L, P.Y(my)); g.lineTo(lerp(P.L, P.R, lines), P.Y(my)); g.stroke(); g.setLineDash([]);
  }
  if (move > 0) {
    g.globalAlpha = move;
    arrow(g, P.X(mx), P.Y(my), P.R + 2, P.Y(my), INK, 2.6); arrow(g, P.X(mx), P.Y(my), P.X(mx), P.T - 4, INK, 2.6);
    g.globalAlpha = 1;
  }
  // one dot, the one farthest from the centre, gets its two distances
  let far = 0, fd = -1;
  pts.forEach(([x, y], i) => { const d = Math.hypot(P.X(x) - P.X(mx), P.Y(y) - P.Y(my)); if (d > fd) { fd = d; far = i; } });
  pts.forEach(([x, y], i) => dot(g, P.X(x), P.Y(y), i === far && arrows > 0 ? 7.5 : 6, i === far && arrows > 0 ? INK : NEUT));
  const [fx, fy] = pts[far] || [mx, my], dx = fx - mx, dy = fy - my;
  if (arrows > 0 && pts.length) {
    const ex = lerp(P.X(mx), P.X(fx), ease(arrows * 2)), ey = lerp(P.Y(my), P.Y(fy), ease(arrows * 2 - 1));
    arrow(g, P.X(mx), P.Y(my), ex, P.Y(my), INK, 3);
    if (arrows > 0.5) arrow(g, P.X(fx), P.Y(my), P.X(fx), ey, INK, 3);
    const below = dy > 0, roomLeft = (dx > 0) !== (dx > 0 ? P.R - P.X(fx) > 135 * z : P.X(fx) - P.L > 135 * z);
    tag(g, `x − x̄ = ${sgn(dx)}`, (P.X(mx) + P.X(fx)) / 2, P.Y(my) + (below ? 26 : -12) * z, INK, 15, z, 'center', 800);
    if (arrows > 0.6) tag(g, `y − ȳ = ${sgn(dy)}`, P.X(fx) + (roomLeft ? -12 : 12), (P.Y(my) + P.Y(fy)) / 2 + 5, INK, 15, z, roomLeft ? 'right' : 'left', 800);
  }
  $('cap1').innerHTML = hb(`Your ${n} dots average x̄ = ${num(mx)} across and ȳ = ${num(my)} up. The dot farthest from the centre, at (${num(fx)}, ${num(fy)}), is ${num(Math.abs(dx))} ${dx >= 0 ? 'right of' : 'left of'} x̄ and ${num(Math.abs(dy))} ${dy >= 0 ? 'above' : 'below'} ȳ.`);
}

// ---------- step 2: each dot's signed rectangle, staged ----------
let st2 = 0, st2At = 0;
const ST2 = 4;
function pick2() {
  const [, mx, my] = S, want = [[1, 1], [-1, -1], null];
  const pickQ = (sx, sy) => { let best = -1, bp = 0; pts.forEach(([x, y], i) => { const p = (x - mx) * (y - my); if (Math.sign(x - mx) === sx && Math.sign(y - my) === sy && Math.abs(p) > bp) { bp = Math.abs(p); best = i; } }); return best; };
  const out = [];
  for (const [k, q] of want.entries()) {
    if (q) { const i = pickQ(...q); out.push(i >= 0 ? { p: pts[i], mine: true } : { p: [clamp(mx + 2.2 * q[0], 0.5, 9.5), clamp(my + 1.6 * q[1], 0.5, 9.5)], mine: false }); }
    else {
      const a = pickQ(-1, 1), b = pickQ(1, -1), pa = a >= 0 ? Math.abs(PR[a]) : -1, pb = b >= 0 ? Math.abs(PR[b]) : -1;
      const i = pa >= pb ? a : b;
      out.push(i >= 0 ? { p: pts[i], mine: true } : { p: [clamp(mx - 2.2, 0.5, 9.5), clamp(my + 1.6, 0.5, 9.5)], mine: false });
    }
  }
  return out;
}
function ex2(sec) {
  const [g, w, , z] = fig('ex2'), P = box(56, 40, 410, 370), [n, mx, my, , , , , , A, D] = S;
  const grow = still ? 1 : ease((performance.now() / 1000 - st2At) / 0.8);
  quarters(g, P, mx, my); axes(g, P, z, 2, 'x', 'y', 13); meanLines(g, P, mx, my);
  const picks = pick2(), TX = 432;
  if (st2 < 3) {
    const { p: [x, y], mine } = picks[st2], dx = x - mx, dy = y - my, a = dx * dy, col = colOf(a);
    pts.forEach(([px, py]) => dot(g, P.X(px), P.Y(py), 5, 'rgba(120,113,108,.35)'));
    // earlier stages stay, faint
    for (let k = 0; k < st2; k++) rectOf(g, P, mx, my, ...picks[k].p, 0.35, 0.12);
    rectOf(g, P, mx, my, lerp(mx, x, grow), lerp(my, y, grow), 1, 0.22, 2.5);
    dot(g, P.X(x), P.Y(y), 8, col);
    tag(g, `x − x̄ = ${sgn(dx)}`, (P.X(mx) + P.X(x)) / 2, P.Y(my) + (dy > 0 ? 22 : -10) * z, INK, 14, z, 'center', 800);
    const roomLeft = (dx > 0) !== (dx > 0 ? P.R - P.X(x) > 125 * z : P.X(x) - P.L > 125 * z);
    tag(g, `y − ȳ = ${sgn(dy)}`, P.X(x) + (roomLeft ? -10 : 10), (P.Y(my) + P.Y(y)) / 2 + 5, INK, 14, z, roomLeft ? 'right' : 'left', 800);
    const signs = `${dx > 0 ? '+' : '−'} × ${dy > 0 ? '+' : '−'} = ${a > 0 ? '+' : '−'}`;
    text(g, ['Above and right', 'Below and left', dx < 0 ? 'Above and left' : 'Below and right'][st2], TX, 70, INK, 17, z, 800);
    text(g, 'area of the rectangle', TX, 108, INK2, 14, z, 600);
    text(g, `= (${sgn(dx)}) × (${sgn(dy)})`, TX, 136, INK, 16, z, 700);
    text(g, `= ${sgn(a)}`, TX, 166, col, 22, z, 800);
    text(g, `signs: ${signs}`, TX, 210, INK, 16, z, 700);
    text(g, a > 0 ? 'the dot agrees' : 'the dot disagrees', TX, 246, col, 18, z, 800);
    if (!mine) text(g, '(an example dot)', TX, 280, INK2, 14, z, 600);
  } else {
    pts.forEach(([x, y], i) => rectOf(g, P, mx, my, lerp(mx, x, grow), lerp(my, y, grow), 0.85, 0.1, 1.3));
    pts.forEach(([x, y], i) => dot(g, P.X(x), P.Y(y), 6, colOf(PR[i])));
    const nA = PR.filter(p => p > 1e-9).length, nD = PR.filter(p => p < -1e-9).length;
    text(g, `All ${n} rectangles`, TX, 70, INK, 17, z, 800);
    text(g, `${nA} blue (agree)`, TX, 110, AG, 16, z, 800);
    text(g, `areas add to ${sgn(A)}`, TX, 136, AG, 15, z, 700);
    text(g, `${nD} pink (disagree)`, TX, 180, DIS, 16, z, 800);
    text(g, `areas add to ${sgn(D)}`, TX, 206, DIS, 15, z, 700);
    text(g, 'big rectangles,', TX, 256, INK2, 14, z, 600);
    text(g, 'far from the centre,', TX, 278, INK2, 14, z, 600);
    text(g, 'count the most', TX, 300, INK2, 14, z, 600);
  }
  $('s2no').textContent = `${st2 + 1} of ${ST2}`; $('s2back').disabled = st2 === 0; $('s2next').textContent = st2 === ST2 - 1 ? 'Start again' : 'Next →';
  const ex = picks.slice(0, 3).some((q, k) => k <= st2 && !q.mine);
  const caps = [
    'A dot up and to the right of the centre: both distances are plus, so its rectangle counts plus. Blue.',
    'A dot down and to the left: both distances are minus, and minus times minus is plus. Blue too.',
    'A dot above but left (or below but right): one plus, one minus, so the area counts minus. Pink.',
    `All your dots at once. Blue areas push r up, pink pull it down; here the blue add to ${sgn(A)} and the pink to ${sgn(D)}.`,
  ];
  $('cap2').innerHTML = hb(caps[st2] + (ex && st2 < 3 ? ' None of your dots sits in that quarter, so this uses an example dot.' : ''));
}
function go2(k) { st2 = ((k % ST2) + ST2) % ST2; st2At = performance.now() / 1000; ex2(clock('ex2')); }
$('s2back').addEventListener('click', () => go2(st2 - 1));
$('s2next').addEventListener('click', () => go2(st2 + 1));

// ---------- step 3: lay the rectangles end to end: the covariance ----------
function ex3(sec) {
  const [g, w, , z] = fig('ex3'), P = box(46, 40, 290, 250), [n, mx, my, , , cov, , , A, D] = S;
  const blue = pts.map((p, i) => [i, PR[i]]).filter(v => v[1] > 1e-9).sort((a, b) => b[1] - a[1]);
  const pink = pts.map((p, i) => [i, PR[i]]).filter(v => v[1] < -1e-9).sort((a, b) => a[1] - b[1]);
  const order = [...blue, ...pink], per = Math.min(0.32, 6 / Math.max(order.length, 1));
  const D3 = 1 + order.length * per + 4.5, tt = still ? D3 : sec % D3;
  const shown = still ? order.length : clamp(Math.floor((tt - 1) / per) + 1, 0, order.length), cur = shown > 0 && shown <= order.length && tt < 1 + order.length * per ? order[shown - 1][0] : -1;
  const done = still || tt >= 1 + order.length * per + 0.3;
  // the dots and their rectangles; the one being added is bright
  quarters(g, P, mx, my); g.strokeStyle = '#a8a29e'; g.lineWidth = 1.2; g.strokeRect(P.L, P.T, P.R - P.L, P.B - P.T); meanLines(g, P, mx, my, 0.8, 1.2);
  pts.forEach(([x, y], i) => rectOf(g, P, mx, my, x, y, i === cur ? 1 : 0.3, i === cur ? 0.35 : 0.06, i === cur ? 2.5 : 1));
  pts.forEach(([x, y], i) => dot(g, P.X(x), P.Y(y), i === cur ? 6 : 4, colOf(PR[i])));
  text(g, 'your dots and their rectangles', P.L, P.T - 12, INK2, 13, z, 600);
  // the line of areas: blue to the right from 0, pink back from where blue ended
  const span = Math.max(A, -D, 1e-9), LL = 46, RR = 600, k = (RR - LL) / span, x0 = LL + (A + D < 0 ? (-(A + D)) * k : 0);
  const Y1 = 300, Y2 = 336, BH = 24;
  g.strokeStyle = '#a8a29e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(LL, Y2 + BH + 8); g.lineTo(RR, Y2 + BH + 8); g.stroke();
  let run = 0, sumB = 0, sumP = 0;
  order.slice(0, shown).forEach(([i, a]) => {
    if (a > 0) { g.fillStyle = AG; g.globalAlpha = i === cur ? 1 : 0.7; g.fillRect(x0 + run * k, Y1, a * k, BH); sumB += a; }
    else { g.fillStyle = DIS; g.globalAlpha = i === cur ? 1 : 0.7; g.fillRect(x0 + (run + a) * k, Y2, -a * k, BH); sumP += a; }
    g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.strokeRect(a > 0 ? x0 + run * k : x0 + (run + a) * k, a > 0 ? Y1 : Y2, Math.abs(a) * k, BH);
    run += a;
  });
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, Y1 - 8); g.lineTo(x0, Y2 + BH + 14); g.stroke();
  text(g, '0', x0, Y2 + BH + 30, INK, 14, z, 700, 'center');
  if (done) {
    const xs = x0 + (A + D) * k;
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(xs, Y1 - 12); g.lineTo(xs, Y2 + BH + 14); g.stroke();
    tag(g, `sum = ${num(A + D)}`, xs, Y2 + BH + 30, INK, 15, z, Math.abs(xs - x0) < 50 ? (xs >= x0 ? 'left' : 'right') : 'center', 800);
  }
  // the running sums
  const TX = 320;
  text(g, 'Add the areas', TX, 64, INK, 17, z, 800);
  text(g, `blue so far: ${sgn(sumB)}`, TX, 98, AG, 16, z, 800);
  text(g, `pink so far: ${sgn(sumP)}`, TX, 126, DIS, 16, z, 800);
  if (done) {
    text(g, `sum: ${num(A)} − ${num(-D)} = ${num(A + D)}`, TX, 164, INK, 16, z, 700);
    text(g, `÷ ${n} dots`, TX, 192, INK2, 15, z, 700);
    text(g, `covariance = ${num(cov)}`, TX, 230, cov > 0 ? AG : cov < 0 ? DIS : INK, 20, z, 800);
  }
  $('cap3').innerHTML = hb(`Blue bars: your ${blue.length} agreeing rectangles, by area, end to end (${num(A)} in all). Pink bars: the ${pink.length} disagreeing ones, laid back (${num(-D)}). They stop at ${num(A + D)}; ÷ ${n} dots gives the covariance, ${num(cov)}.`);
}

// ---------- step 4: divide by the spreads ----------
function ex4(sec) {
  const [g, w, , z] = fig('ex4'), [n, , , sx, sy, cov, r] = S;
  const D4 = 10, tt = still ? D4 : sec % D4, row2 = ease((tt - 1.6) / 1.4), gauge = ease((tt - 4) / 1.2);
  const X0 = 160, U = 150, sxy = sx * sy || 1e-9, bc = Math.abs(cov) / sxy * U, ccol = cov > 0 ? AG : cov < 0 ? DIS : INK;
  function row(y, f, head, a) {
    g.globalAlpha = a;
    text(g, head, 20, y, INK, 16, z, 800);
    rich(g, 'covariance', X0 - 12, y + 30, INK2, 14, z, 700, 'right');
    g.fillStyle = ccol; g.fillRect(X0, y + 14, bc * f, 22);
    rich(g, num(cov * f), X0 + bc * f + 8, y + 31, ccol, 15, z, 800);
    rich(g, 's_x · s_y', X0 - 12, y + 64, INK2, 14, z, 700, 'right');
    g.fillStyle = '#a8a29e'; g.fillRect(X0, y + 48, U * f, 22);
    rich(g, num(sxy * f), X0 + U * f + 8, y + 65, INK2, 15, z, 800);
    rich(g, `r = ${num(cov * f)} ÷ (${num(sx * f)} × ${num(sy)}) = ${num(r)}`, 20, y + 100, INK, 16, z, 800);
    g.globalAlpha = 1;
  }
  row(34, 1, 'Your dots', 1);
  if (row2 > 0) row(176, lerp(1, 2, row2), 'Every x doubled (as if in half-units)', 1);
  // the gauge from −1 to 1
  const GL = 70, GR = 570, GY = 362, gx = v => GL + (v + 1) / 2 * (GR - GL);
  const grad = g.createLinearGradient(GL, 0, GR, 0); grad.addColorStop(0, DIS); grad.addColorStop(0.5, '#e7e5e4'); grad.addColorStop(1, AG);
  g.fillStyle = grad; g.fillRect(GL, GY - 5, GR - GL, 10);
  for (const v of [-1, 0, 1]) { text(g, String(v), gx(v), GY + 28, INK, 14, z, 800, 'center'); }
  text(g, 'a falling line', GL, GY + 50, DIS, 13, z, 700, 'left');
  text(g, 'a rising line', GR, GY + 50, AG, 13, z, 700, 'right');
  if (gauge > 0) {
    const x = gx(lerp(0, r, gauge));
    g.fillStyle = INK; g.beginPath(); g.moveTo(x, GY - 8); g.lineTo(x - 9, GY - 24); g.lineTo(x + 9, GY - 24); g.fill();
    tag(g, `r = ${num(r)}`, x, GY - 30, INK, 15, z, 'center', 800);
  }
  $('cap4').innerHTML = hb(`Covariance ${num(cov)}, spreads s_x = ${num(sx)} and s_y = ${num(sy)}: r = ${num(cov)} ÷ (${num(sx)} × ${num(sy)}) = ${num(r)}. Double every x and the covariance and s_x both double, so r stays ${num(r)}. The grey bar is the most the covariance could ever be.`.replace(/s_x/g, 's<sub>x</sub>').replace(/s_y/g, 's<sub>y</sub>'));
}

// ---------- step 5: straight lines only ----------
const U5 = (() => { const p = []; for (let x = 1; x <= 9.001; x += 0.5) p.push([x, 1 + 0.5 * (x - 5) ** 2]); return p; })();
const QUART = (() => { const a = arr(corr_anscombe()), out = []; for (let s = 0; s < 4; s++) { const q = []; for (let i = 0; i < 11; i++) q.push([a[s * 22 + 2 * i], a[s * 22 + 2 * i + 1]]); out.push(q); } return out; })();
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  if ($('case').value === 'q') {
    const names = ['I', 'II', 'III', 'IV'];
    QUART.forEach((q, k) => {
      const c = k % 2, rr = Math.floor(k / 2), P = box(50 + c * 300, 40 + rr * 196, 300 + c * 300, 190 + rr * 196, 2, 20, 2, 14);
      const s = arr(corr_stats(new Float64Array(q.flat()))), l = arr(corr_line(new Float64Array(q.flat())));
      quarters(g, P, s[1], s[2]); axes(g, P, z, 4, '', '', 11); meanLines(g, P, s[1], s[2], 0.7, 1.2);
      g.save(); g.beginPath(); g.rect(P.L, P.T, P.R - P.L, P.B - P.T); g.clip();
      g.strokeStyle = LINE; g.lineWidth = 2.2; g.beginPath(); g.moveTo(P.X(2), P.Y(l[0] * 2 + l[1])); g.lineTo(P.X(20), P.Y(l[0] * 20 + l[1])); g.stroke(); g.restore();
      const pr = arr(corr_products(new Float64Array(q.flat())));
      q.forEach(([x, y], i) => dot(g, P.X(x), P.Y(y), 5, colOf(pr[i])));
      tag(g, `${names[k]}   r = ${num(s[6])}`, P.L + 6, P.T + 18, INK, 14, z, 'left', 800);
    });
    $('cap5').innerHTML = hb('Anscombe’s quartet: in all four, x̄ = 9.00, ȳ = 7.50, r = 0.82 (0.816 to three places) and the best line (orange) is y = 3.00 + 0.50 · x. I is a fair cloud, II a curve, III a straight line spoiled by one point, IV no link at all except one far point.');
    return;
  }
  const P = box(56, 40, 410, 370), pts5 = U5, s = arr(corr_stats(new Float64Array(pts5.flat()))), pr = arr(corr_products(new Float64Array(pts5.flat())));
  const [, mx, my] = s, per = 0.35, D5 = 1 + pts5.length * per + 4, tt = still ? D5 : sec % D5, shown = still ? pts5.length : clamp(Math.floor((tt - 1) / per) + 1, 0, pts5.length);
  quarters(g, P, mx, my); axes(g, P, z, 2, 'x', 'y', 13); meanLines(g, P, mx, my);
  let b = 0, p = 0;
  pts5.forEach(([x, y], i) => { if (i < shown) { rectOf(g, P, mx, my, x, y, i === shown - 1 && tt < D5 - 4 ? 1 : 0.6, 0.1, 1.3); if (pr[i] > 0) b += pr[i]; else p += pr[i]; } });
  pts5.forEach(([x, y], i) => dot(g, P.X(x), P.Y(y), 6, i < shown ? colOf(pr[i]) : NEUT));
  const TX = 432;
  text(g, 'y = 1 + ½ · (x − 5)²', TX, 66, INK, 15, z, 700);
  text(g, 'y is fixed by x exactly', TX, 92, INK2, 14, z, 600);
  text(g, `blue: ${sgn(b)}`, TX, 140, AG, 17, z, 800);
  text(g, `pink: ${sgn(p)}`, TX, 170, DIS, 17, z, 800);
  if (shown >= pts5.length) {
    text(g, `sum: ${num(b + p)}`, TX, 214, INK, 17, z, 800);
    text(g, `r = ${num(s[6])}`, TX, 258, INK, 24, z, 800);
    text(g, 'the arms cancel', TX, 290, INK2, 14, z, 600);
  }
  $('cap5').innerHTML = hb(`${pts5.length} dots on a U. The falling left arm is all pink, the rising right arm all blue, and their areas cancel exactly: r = ${num(s[6])}, although every y follows from its x.`);
}
$('case').addEventListener('change', () => { since.ex5 = performance.now() / 1000; ex5(0); });

// ---------- step 6: the hidden third factor ----------
const WEEKS = (() => { const a = arr(corr_confounded(150, 3)), out = []; for (let i = 0; i < a.length; i += 3) out.push(a.slice(i, i + 3)); return out; })();
const BANDS = [[14, 18], [18, 22], [22, 26], [26, 30], [30, 34]];
const heat = t => { const u = clamp((t - 14) / 20); return `rgb(${Math.round(lerp(250, 127, u))},${Math.round(lerp(204, 29, u))},${Math.round(lerp(21, 29, u))})`; };
const rWith = (rows, a, b) => corr_r(new Float64Array(rows.flatMap(v => [v[a], v[b]])));
const R6 = { all: rWith(WEEKS, 1, 2), ti: rWith(WEEKS, 0, 1), ta: rWith(WEEKS, 0, 2), bands: BANDS.map(([lo, hi]) => rWith(WEEKS.filter(v => v[0] >= lo && v[0] < hi), 1, 2)) };
function ex6(sec) {
  const [g, w, , z] = fig('ex6'), P = box(60, 46, 380, 340, 0, 180, 0, 10);
  const D6 = 3 + BANDS.length * 1.8 + 3.5, tt = still ? D6 : sec % D6, bi = tt < 3 || tt >= 3 + BANDS.length * 1.8 ? -1 : Math.floor((tt - 3) / 1.8);
  const inB = v => bi < 0 || (v[0] >= BANDS[bi][0] && v[0] < BANDS[bi][1]);
  axes(g, P, z, 0, '', '', 12);
  for (let v = 0; v <= 180; v += 40) text(g, String(v), P.X(v), P.B + 18, INK2, 12, z, 600, 'center');
  for (let v = 0; v <= 10; v += 2) text(g, String(v), P.L - 7, P.Y(v) + 5, INK2, 12, z, 600, 'right');
  text(g, 'ice creams sold (hundreds a week)', (P.L + P.R) / 2, P.B + 40, INK2, 13, z, 700, 'center');
  text(g, 'drownings a week', P.L, P.T - 10, INK2, 13, z, 700);
  WEEKS.forEach(v => { if (!inB(v)) dot(g, P.X(v[1]), P.Y(v[2]), 4, 'rgba(168,162,158,.3)'); });
  WEEKS.forEach(v => { if (inB(v)) { dot(g, P.X(v[1]), P.Y(v[2]), bi < 0 ? 4.5 : 6, heat(v[0])); } });
  if (bi < 0) tag(g, `all weeks: r = ${num(R6.all)}`, P.L + 8, P.T + 20, INK, 15, z, 'left', 800);
  else tag(g, `only ${BANDS[bi][0]}–${BANDS[bi][1]} °C: r = ${num(R6.bands[bi])}`, P.L + 8, P.T + 20, INK, 15, z, 'left', 800);
  // the cause: temperature drives both
  const small = [[box(440, 46, 620, 160, 14, 34, 0, 180), 1, 'ice creams', R6.ti], [box(440, 226, 620, 340, 14, 34, 0, 10), 2, 'drownings', R6.ta]];
  for (const [Q, k, name, rr] of small) {
    g.strokeStyle = '#a8a29e'; g.lineWidth = 1.2; g.strokeRect(Q.L, Q.T, Q.R - Q.L, Q.B - Q.T);
    if (bi >= 0) { g.fillStyle = 'rgba(28,25,23,.07)'; g.fillRect(Q.X(BANDS[bi][0]), Q.T, Q.X(BANDS[bi][1]) - Q.X(BANDS[bi][0]), Q.B - Q.T); }
    WEEKS.forEach(v => dot(g, Q.X(v[0]), Q.Y(v[k]), 2.6, inB(v) ? heat(v[0]) : 'rgba(168,162,158,.35)'));
    text(g, name, Q.L, Q.T - 9, INK, 13, z, 800); tag(g, `r = ${num(rr)}`, Q.L + 5, Q.T + 17, INK, 13, z, 'left', 800);
    text(g, '14 °C', Q.L, Q.B + 16, INK2, 11, z, 600, 'left'); text(g, '34 °C', Q.R, Q.B + 16, INK2, 11, z, 600, 'right');
  }
  text(g, 'colour: temperature, yellow cool to dark red hot', 20, 408, INK2, 12, z, 600);
  const bandList = BANDS.map(([lo, hi], i) => `${lo}–${hi} °C: ${num(R6.bands[i])}`).join(', ');
  $('cap6').innerHTML = hb(`Made-up data: each week's temperature sets both its ice cream sales and its drownings, plus chance. Over all weeks r = ${num(R6.all)}. Inside each temperature band r is much smaller (${bandList}). Hot weeks were behind it all along.`);
}

// ---------- step 7: r² ----------
function ex7(sec) {
  const [g, w, , z] = fig('ex7'), P = box(50, 40, 370, 350), [n, mx, my, , , , r, r2] = S, [m, b, all, left] = LN;
  const D7 = 11, tt = still ? D7 : sec % D7, tilt = ease((tt - 2.4) / 2.2), fin = still || tt > 5;
  const slope = lerp(0, m, tilt), lineY = x => my + slope * (x - mx);
  let cur = 0; pts.forEach(([x, y]) => { cur += (y - lineY(x)) ** 2; });
  axes(g, P, z, 2, 'x', 'y', 13);
  g.save(); g.beginPath(); g.rect(P.L, P.T, P.R - P.L, P.B - P.T); g.clip();
  pts.forEach(([x, y]) => { g.strokeStyle = 'rgba(87,83,78,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(P.X(x), P.Y(y)); g.lineTo(P.X(x), P.Y(lineY(x))); g.stroke(); });
  g.strokeStyle = tilt > 0 ? LINE : INK2; g.lineWidth = 3; g.setLineDash(tilt > 0 ? [] : [7, 6]);
  g.beginPath(); g.moveTo(P.X(-1), P.Y(lineY(-1))); g.lineTo(P.X(11), P.Y(lineY(11))); g.stroke(); g.setLineDash([]);
  g.restore();
  pts.forEach(([x, y]) => dot(g, P.X(x), P.Y(y), 5.5, NEUT));
  tag(g, tilt > 0 ? 'misses from the best line' : 'misses from ȳ', P.L + 8, P.T + 20, INK, 14, z, 'left', 800);
  // the bars: all the up-and-down, and what is left over once the line is drawn
  const BL = 420, BW = 70, BT = 62, BB = 262, BH = BB - BT, hl = all > 0 ? cur / all * BH : 0, B2 = BL + BW + 46;
  text(g, 'squared misses, added', (BL + B2 + BW) / 2, 24, INK2, 13, z, 700, 'center');
  g.fillStyle = '#d6d3d1'; g.fillRect(BL, BT, BW, BH);
  text(g, num(all, 1), BL + BW / 2, BT - 8, INK, 14, z, 800, 'center');
  text(g, 'all', BL + BW / 2, BB + 22, INK, 14, z, 800, 'center');
  if (fin && all > 0) { g.fillStyle = 'rgba(234,88,12,.22)'; g.fillRect(B2, BT, BW, BH - hl); g.strokeStyle = LINE; g.setLineDash([5, 4]); g.lineWidth = 1.5; g.strokeRect(B2, BT, BW, BH - hl); g.setLineDash([]); }
  g.fillStyle = '#78716c'; g.fillRect(B2, BB - hl, BW, hl);
  text(g, num(cur, 1), B2 + BW / 2, hl > 30 * z ? BB - hl + 20 * z : BB - hl - 8, hl > 30 * z ? '#fff' : INK, 14, z, 800, 'center');
  text(g, 'left over', B2 + BW / 2, BB + 22, INK, 14, z, 800, 'center');
  if (fin && all > 0 && BH - hl > 50 * z) { text(g, 'explained', B2 + BW / 2, BT + (BH - hl) / 2, LINE, 13, z, 800, 'center'); text(g, pct(r2), B2 + BW / 2, BT + (BH - hl) / 2 + 20 * z, LINE, 14, z, 800, 'center'); }
  if (fin && all > 0) {
    text(g, 'explained', 400, 318, INK, 14, z, 800);
    text(g, `= 1 − ${num(left, 1)} ÷ ${num(all, 1)}`, 400, 318 + 24 * z, INK, 14, z, 700);
    text(g, `= ${pct(1 - left / all)} = r²`, 400, 318 + 48 * z, LINE, 14, z, 800);
  }
  $('cap7').innerHTML = hb(`Squared misses from ȳ add to ${num(all, 1)}; from the best line (orange, slope r · s_y ÷ s_x = ${num(m)}) only ${num(left, 1)} are left. The line explains 1 − ${num(left, 1)} ÷ ${num(all, 1)} = ${pct(r2)}, which is r² = ${num(r)} × ${num(r)}.`.replace(/s_x/g, 's<sub>x</sub>').replace(/s_y/g, 's<sub>y</sub>'));
}

// ---------- drawing only what is on screen ----------
const onScreen = new Set();
// each figure's animation starts from its beginning when it comes on screen
const since = {}, clock = id => performance.now() / 1000 - (since[id] ?? 0);
const io = new IntersectionObserver(es => {
  for (const e of es) {
    if (e.isIntersecting) { if (!onScreen.has(e.target.id)) since[e.target.id] = performance.now() / 1000; onScreen.add(e.target.id); }
    else onScreen.delete(e.target.id);
  }
}, { rootMargin: '0px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6, ex7 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function redraw() { drawStage(); panel(); for (const id in FIGS) if (onScreen.has(id) || still) FIGS[id](clock(id)); }
function drawAll() { drawStage(); panel(); for (const id in FIGS) FIGS[id](clock(id)); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  if (sweeping && !onScreen.has('stage') && performance.now() > 3000) stopSweep();
  if (sweeping) { generate(0.9 * Math.sin((sec - sweepT0) * 0.42 + Math.asin(0.7 / 0.9))); if (onScreen.has('stage')) drawStage(); panel(); }
  if (still) return;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](clock(id));
}

// ---------- controls ----------
$('rset').addEventListener('input', () => { sweeping = false; generate(clamp(+$('rset').value, -1, 1)); redraw(); });
$('rects').addEventListener('change', () => drawStage());
$('sweep').addEventListener('click', () => {
  sweeping = !sweeping;
  if (sweeping) { sweepT0 = performance.now() / 1000 - (Math.asin(clamp(rOf() / 0.9, -1, 1)) - Math.asin(0.7 / 0.9)) / 0.42; }
  else $('rset').value = num(rOf());
  redraw();
});
$('fresh').addEventListener('click', () => { stopSweep(); seed = (seed * 48271) % 2147483647 || 11; generate(clamp(+$('rset').value, -1, 1)); redraw(); });
$('ushape').addEventListener('click', () => { stopSweep(); uShape(); redraw(); });

// ---------- Try this ----------
function setR(r) { sweeping = false; $('rset').value = r; generate(r); }
const TRY = [
  () => setR(1),
  () => { setR(0); $('rects').checked = true; },
  () => setR(-0.8),
  () => { setR(0.9); pts[0] = [0.6, 9.4]; changed(); },
  () => { sweeping = false; uShape(); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); redraw(); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

if (still) generate(0.7); else generate(0.7);
drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Slide r all the way to 1. How many of the dots will be pink, the colour for "disagree"?', options: [
    { label: 'None', right: true, why: 'At r = 1 every dot is on one rising line: above average in x means above average in y, every time.' },
    { label: 'About half', why: 'That is what r = 0 looks like. At r = 1 every dot agrees.' },
    { label: 'A few', why: 'Even one disagreeing dot would pull r below 1. At exactly 1 every dot is on the line.' }] },
  { prompt: 'Slide r to 0 and turn on the rectangles. What will you see?', options: [
    { label: 'No rectangles at all', why: 'The dots are still away from the averages, so each still has a rectangle.' },
    { label: 'Blue and pink rectangles that cancel', right: true, why: 'r = 0 does not mean nothing is there. It means agree and disagree add up to the same area.' },
    { label: 'Only blue rectangles', why: 'All blue would give a clearly positive r. At 0 the pink area matches the blue.' }] },
  { prompt: 'Slide r to −0.8. Most of the dots will be…', options: [
    { label: 'blue', why: 'Blue dots agree and push r up. A negative r needs more pink area than blue.' },
    { label: 'pink', right: true, why: 'When x is above its average, y tends to be below: those dots disagree.' },
    { label: 'half blue, half pink', why: 'That is r near 0. At −0.8 the disagreeing dots clearly win.' }] },
  { prompt: 'Start from r = 0.9 and drag a single dot into the top-left corner. What happens to r?', options: [
    { label: 'Hardly anything: it is one dot among many', why: 'A dot counts by the area of its rectangle, and a dot in a corner has a huge one.' },
    { label: 'It drops a long way', right: true, why: 'Top-left is far below average in x and far above in y: one huge pink rectangle.' },
    { label: 'It rises', why: 'Top-left means low x and high y. That dot disagrees, so it pulls r down.' }] },
  { prompt: 'Put the dots on a U shape, so that y follows x exactly along the curve. What is r?', options: [
    { label: '1', why: 'r = 1 needs every dot on one rising straight line. A U falls and then rises.' },
    { label: '0', right: true, why: 'The left arm falls (pink) and the right arm rises (blue), and they cancel. r only sees straight lines.' },
    { label: '−1', why: 'That needs every dot on one falling straight line. Only half the U falls.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from correlation.rs.
{
  const r3 = v => Math.round(v * 1e3) / 1e3, signed = v => (v < 0 ? '−' : '') + Math.abs(v);
  const dots = (xs, ys) => {
    const xy = new Float64Array(xs.flatMap((x, i) => [x, ys[i]])), s = corr_stats(xy), pr = Array.from(corr_products(xy)).map(r3);
    return { pts: xs.map((x, i) => `(${x}, ${ys[i]})`).join(', '), mx: r3(s[1]), my: r3(s[2]), sx: r3(s[3]), sy: r3(s[4]), ss: r3(s[3] * s[4]), cov: r3(s[5]), r: r3(s[6]), sum: r3(pr.reduce((t, v) => t + v, 0)), pr: pr.map(signed).join(', ') };
  };
  const X = [1, 2, 3, 4, 5], A = dots(X, [2, 1, 3, 5, 4]), B = dots(X, [5, 2, 3, 4, 1]), C = dots(X, [4, 2, 6, 10, 8]);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: `Five dots: ${A.pts}`, intro: `The averages are <span class="ov">x</span> = ${A.mx} and ȳ = ${A.my}.`, steps: [
      { text: `Each dot’s rectangle, (x − <span class="ov">x</span>) · (y − ȳ): the first is (1 − 3) · (2 − 3) = (−2) · (−1) = 2. All five: ${A.pr}. Add them:`, answer: A.sum, explain: 'Every rectangle is plus or zero: each dot is on the same side of both averages.' },
      { text: 'Divide by the 5 dots. The covariance, the average rectangle, is 8 ÷ 5 =', answer: A.cov, explain: 'Positive: the cloud leans up.' },
      { text: `The spreads are s<sub>x</sub> = ${A.sx} and s<sub>y</sub> = ${A.sy} (both are √2). Multiply them:`, answer: A.ss, explain: 'The covariance can never be bigger than this.' },
      { text: 'r = covariance ÷ (s<sub>x</sub> · s<sub>y</sub>) = 1.6 ÷ 2 =', answer: A.r, explain: 'Close to 1: the dots lie fairly near a rising line.' }] },
    { kind: 'completion', title: `Five dots: ${B.pts}`, intro: `The x’s are the same and the y’s are the same five numbers in another order, so <span class="ov">x</span> = ${B.mx}, ȳ = ${B.my} and s<sub>x</sub> · s<sub>y</sub> = ${B.ss} as before. The rectangles are done. Type a minus sign where one is needed.`, steps: [
      { text: `The five rectangles are ${B.pr}. Added up:`, answer: B.sum, given: true },
      { text: 'The covariance:', answer: B.cov, hint: 'Divide the sum of the rectangles by the 5 dots. Keep the minus sign.', explain: '−6 ÷ 5. Negative: more disagreeing than agreeing area, so the cloud leans down.' },
      { text: 'r:', answer: B.r, hint: 'Divide the covariance by s<sub>x</sub> · s<sub>y</sub> = 2.', explain: '−1.2 ÷ 2. The same numbers as before, paired differently, and the link has turned round.' }] },
    { kind: 'independent', title: `Five dots: ${C.pts}`, intro: `<span class="ov">x</span> = ${C.mx} as before, and s<sub>x</sub> = ${C.sx}. The rest is yours. Round to two decimal places where you need to.`, steps: [
      { text: 'The average of the y’s, ȳ:', answer: C.my, hint: 'Add the five y’s and divide by 5.', explain: '30 ÷ 5.' },
      { text: 'The five rectangles (x − <span class="ov">x</span>) · (y − ȳ), added up:', answer: C.sum, hint: 'The first is (1 − 3) · (4 − 6) = (−2) · (−2) = 4. Do the same for the other four dots and add.', explain: `The rectangles are ${C.pr}.` },
      { text: 'The covariance:', answer: C.cov, hint: 'Divide the sum by the 5 dots.', explain: '16 ÷ 5.' },
      { text: 's<sub>x</sub> · s<sub>y</sub>:', answer: C.ss, tol: 0.03, hint: `For s<sub>y</sub>: square each y’s distance to ȳ, average the squares, take the square root. Then multiply by s<sub>x</sub> = ${C.sx}.`, explain: `The squares are 4, 16, 0, 16, 4, their average is 8, so s<sub>y</sub> = √8 = ${C.sy}. And √2 · √8 = 4.` },
      { text: 'r:', answer: C.r, tol: 0.01, hint: 'The covariance divided by s<sub>x</sub> · s<sub>y</sub>.', explain: `3.2 ÷ 4. These y’s are exactly twice the y’s of the first example. The covariance doubled, the spread of y doubled, and r stayed ${A.r}: it does not care about units.` }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the slider and the Rectangles box are shared as controls; the dots themselves are
// handed over here, so a dragged dot moves for everyone. The sweep is each person's own (data-local).
share(() => ({ pts: pts.flat(), seed }), s => {
  const p = nums(s?.pts, 2 * MAXN);
  if (!p || p.length < 6 || p.length % 2 || p.some(v => v < -2 || v > 12)) return;
  sweeping = false;
  pts = []; for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
  if (Number.isInteger(s.seed) && s.seed > 0 && s.seed < 2147483647) seed = s.seed;
  changed(); redraw();
});
