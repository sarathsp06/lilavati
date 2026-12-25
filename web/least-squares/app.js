// Least squares: points you drag, the line (or curve) whose squared misses add up least, and your own
// line to compare. Maths: pkg/lilavati.js (lstsq.rs). The step figures build each result on screen: the
// squares slid into a bar, the bowl of totals as the line tilts, the misses balancing out, the two normal
// equations crossing, the best fit as a shadow, and the pseudoinverse's weights adding up to the slope.
import init, { ls_fit, ls_misses, ls_sse, ls_sums, ls_bowl, ls_pinv, ls_project } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const ACC = '#4d7c0f', ACC2 = 'rgba(77,124,15,', INK = '#1c1917', INK2 = '#57534e', RED = '#dc2626', BLUE = '#2563eb', ORANGE = '#ea580c';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const XW = 12, YH = 9, MAXP = 24;   // the box the points live in: x from 0 to 12, y from 0 to 9
function fmt(v, d) {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v), p = d ?? (a >= 100 ? 1 : a >= 10 ? 2 : 2);
  if (a < 0.5 * 10 ** -p) return '0';
  return v.toFixed(p).replace('-', '−');
}
const sgn = v => (v < 0 ? '−' : '+') + ' ' + fmt(Math.abs(v));
const F64 = a => new Float64Array(a);
const at = (c, x) => c.reduceRight((s, a) => s * x + a, 0);
function fitStr(c) {
  let s = `y = ${fmt(c[0])} ${sgn(c[1])}·x`;
  if (c.length > 2) s += ` ${sgn(c[2])}·x²`;
  return s;
}
// the fit and its numbers for a set of points
function fitOf(P, d) {
  const xs = F64(P.map(p => p[0])), ys = F64(P.map(p => p[1]));
  const c = Array.from(ls_fit(xs, ys, d));
  return { xs, ys, c, r: Array.from(ls_misses(xs, ys, F64(c))), sse: ls_sse(xs, ys, F64(c)) };
}
const hue = i => `hsla(${(i * 47 + 90) % 360}, 65%, 45%,`;

// ---------- state ----------
const START = [[0.8, 2.1], [1.9, 2.0], [3.1, 3.6], [4.2, 3.0], [5.3, 4.9], [6.4, 4.2], [7.6, 5.9], [8.7, 5.4], [9.9, 7.4], [11.0, 6.9]];
let pts = START.map(p => p.slice()), deg = 1, showSq = true, mine = false, myEnds = [2.5, 4.5];
const XA = 1, XB = 11;   // where your line's two ends are
let wob = still ? -1 : 0;   // seconds into the wobble, or −1 when the line holds still
const WOB = 9;

// ---------- drawing helpers ----------
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, x, y, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left';
}
function tag(g, s, x, y, col, size, z, align = 'left') {
  g.font = `600 ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.3);
  text(g, s, x, y, col, size, z, 600, align);
}
// equal scales on both axes, so a square looks square: the box [0, XW] × [0, YH] fitted into L, T, R, B
function plane(L, T, R, B, xw = XW, yh = YH) {
  const s = Math.min((R - L) / xw, (B - T) / yh), ox = L + ((R - L) - s * xw) / 2, oy = B - ((B - T) - s * yh) / 2;
  return { s, X: x => ox + s * x, Y: y => oy - s * y, x: px => (px - ox) / s, y: py => (oy - py) / s, L: ox, R: ox + s * xw, T: oy - s * yh, B: oy };
}
function box(g, f, z, labels = true) {
  g.fillStyle = '#fff'; g.fillRect(f.L, f.T, f.R - f.L, f.B - f.T);
  g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1;
  for (let x = 0; x <= XW; x++) { g.beginPath(); g.moveTo(f.X(x), f.T); g.lineTo(f.X(x), f.B); g.stroke(); }
  for (let y = 0; y <= YH; y++) { g.beginPath(); g.moveTo(f.L, f.Y(y)); g.lineTo(f.R, f.Y(y)); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(f.L, f.T, f.R - f.L, f.B - f.T);
  if (labels) for (let x = 0; x <= XW; x += 2) text(g, String(x), f.X(x), f.B + 14 * z, INK2, 11, z, 500, 'center');
}
function curvePath(g, f, c, col, lw, dash) {
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath();
  for (let i = 0; i <= 120; i++) { const x = -0.5 + (XW + 1) * i / 120; i ? g.lineTo(f.X(x), f.Y(at(c, x))) : g.moveTo(f.X(x), f.Y(at(c, x))); }
  g.stroke(); g.restore();
}
// a point's miss as a square: one side the gap from the point to the line, the square to its right (left near the edge)
function squareOf(f, x, y, fx) {
  const r = Math.abs(y - fx), right = x + r <= XW + 0.01;
  return { x: f.X(right ? x : x - r), y: f.Y(Math.max(y, fx)), w: r * f.s, h: r * f.s };
}
function dot(g, x, y, z, fill = '#fff', stroke = INK, rad = 5) {
  g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 2; g.beginPath(); g.arc(x, y, rad * z, 0, 7); g.fill(); g.stroke();
}
function missLine(g, f, x, y, fx, col) {
  g.strokeStyle = col; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(f.X(x), f.Y(y)); g.lineTo(f.X(x), f.Y(fx)); g.stroke(); g.setLineDash([]);
}
const myLine = () => { const m = (myEnds[1] - myEnds[0]) / (XB - XA); return [myEnds[0] - m * XA, m]; };

// ---------- the idea: one number from five measurements ----------
const MEAS = [182, 185, 181, 186, 184], MEAN = MEAS.reduce((s, v) => s + v, 0) / MEAS.length;
const C0 = 178, C1 = 189;
let cg = 179, cAnim = null;
const Ec = c => MEAS.reduce((s, v) => s + (v - c) ** 2, 0);
function ideaFig() {
  const [g, w, h, z] = fig('ideaCanvas');
  const L = 24, R = w * 0.6, base = h - 46 * z, px = (R - L) / (C1 - C0), X = v => L + (v - C0) * px;
  // the number line
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, base); g.lineTo(R, base); g.stroke();
  for (let v = C0; v <= C1; v++) { g.beginPath(); g.moveTo(X(v), base); g.lineTo(X(v), base + 5); g.stroke(); text(g, String(v), X(v), base + 20 * z, INK2, 11, z, 500, 'center'); }
  text(g, 'cm', R, base + 36 * z, INK2, 11, z, 500, 'right');
  // the squares of the misses, standing on the line between each measurement and the guess
  MEAS.forEach((v, i) => {
    const a = Math.min(v, cg), s = Math.abs(v - cg) * px;
    g.fillStyle = hue(i) + '.13)'; g.strokeStyle = hue(i) + '.9)'; g.lineWidth = 1.5;
    g.fillRect(X(a), base - s, s, s); g.strokeRect(X(a), base - s, s, s);
  });
  MEAS.forEach((v, i) => dot(g, X(v), base, z, hue(i) + '1)', '#fff', 6));
  // the guess
  g.strokeStyle = ORANGE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(cg), base + 4); g.lineTo(X(cg), 26 * z); g.stroke();
  tag(g, `guess c = ${fmt(cg, 1)}`, X(cg) + 6, 24 * z, ORANGE, 13, z, X(cg) > R - 120 ? 'right' : 'left');
  // the total as a stacked bar, then the curve of totals for every guess
  const EMAX = 180, bx = R + 34 * z, bw = 26 * z, bt = 30 * z, bb = base, BY = v => bb - (bb - bt) * v / EMAX;
  let acc = 0;
  MEAS.forEach((v, i) => { const e = (v - cg) ** 2; g.fillStyle = hue(i) + '.75)'; g.fillRect(bx, BY(acc + e), bw, BY(acc) - BY(acc + e)); acc += e; });
  g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(bx, BY(acc), bw, bb - BY(acc));
  text(g, 'total', bx + bw / 2, bb + 20 * z, INK2, 11, z, 500, 'center');
  const gl = bx + bw + 26 * z, gr = w - 14, GX = c => gl + (gr - gl) * (c - C0) / (C1 - C0);
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(gl, bt); g.lineTo(gl, bb); g.lineTo(gr, bb); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 80; i++) { const c = C0 + (C1 - C0) * i / 80; i ? g.lineTo(GX(c), BY(Ec(c))) : g.moveTo(GX(c), BY(Ec(c))); }
  g.stroke();
  g.strokeStyle = 'rgba(77,124,15,.8)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(GX(MEAN), BY(Ec(MEAN))); g.lineTo(GX(MEAN), bb); g.stroke(); g.setLineDash([]);
  text(g, `lowest at ${fmt(MEAN, 1)}`, GX(MEAN), bb + 20 * z, ACC, 11, z, 700, 'center');
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(bx + bw, BY(acc)); g.lineTo(GX(cg), BY(acc)); g.stroke(); g.setLineDash([]);
  dot(g, GX(cg), BY(Ec(cg)), z, ORANGE, '#fff', 6);
  text(g, 'total of the squares for each guess', gl + 4, bt - 8 * z, INK2, 11, z, 500);
  $('cVal').textContent = fmt(cg, 1);
  $('ideaCap').textContent = `Guess ${fmt(cg, 1)} cm: the squares add to ${fmt(Ec(cg), 1)}. The least possible total is ${fmt(Ec(MEAN), 1)}, at ${fmt(MEAN, 1)} cm, the average of the five.`;
}
$('cGuess').addEventListener('input', () => { cAnim = null; cg = clamp(+$('cGuess').value, C0, C1); ideaFig(); });
$('cBest').addEventListener('click', () => { if (still) { cg = MEAN; $('cGuess').value = cg; ideaFig(); } else cAnim = { from: cg, t: 0 }; });

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F = null, hot = null, drag = null;
function shown(best) {
  // while wobbling, the line turns about the middle of the points and settles on the best one
  if (wob < 0) return best.c;
  const xm = best.xs.reduce((s, v) => s + v, 0) / best.xs.length, d = 0.55 * Math.sin(wob * 1.7) * Math.exp(-wob / 3.2) * (wob < WOB ? 1 : 0);
  const out = best.c.slice(); out[0] -= d * xm; out[1] += d; return out;
}
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.4);
  c.clearRect(0, 0, W, H);
  const f = F = plane(14, 14, W - 14, H - 28 * z);
  box(c, f, z);
  const best = fitOf(pts, deg), line = shown(best), mc = myLine();
  const sq = mine ? mc : line, sqCol = mine ? 'rgba(234,88,12,' : ACC2;
  c.save(); c.beginPath(); c.rect(f.L, f.T, f.R - f.L, f.B - f.T); c.clip();
  if (showSq) pts.forEach(([x, y]) => {
    const s = squareOf(f, x, y, at(sq, x));
    c.fillStyle = sqCol + '.16)'; c.fillRect(s.x, s.y, s.w, s.h); c.strokeStyle = sqCol + '.7)'; c.lineWidth = 1.2; c.strokeRect(s.x, s.y, s.w, s.h);
  });
  pts.forEach(([x, y]) => missLine(c, f, x, y, at(sq, x), sqCol + '.9)'));
  c.restore();
  curvePath(c, f, line, mine ? 'rgba(77,124,15,.75)' : ACC, mine ? 2.5 : 3.5, mine ? [8, 6] : null);
  if (mine) {
    curvePath(c, f, mc, ORANGE, 3);
    for (const [k, x] of [[0, XA], [1, XB]]) dot(c, f.X(x), f.Y(myEnds[k]), z, hot === 'e' + k ? ORANGE : '#fff', ORANGE, 8);
  }
  pts.forEach(([x, y], i) => {
    const out = x < 0 || x > XW || y < 0 || y > YH;
    dot(c, f.X(x), f.Y(y), z, hot === i ? '#d9f99d' : out ? 'rgba(255,255,255,.4)' : '#fff', out ? 'rgba(28,25,23,.35)' : INK, 7);
  });
  const sseNow = ls_sse(best.xs, best.ys, F64(line));
  if (mine) {
    const ms = ls_sse(best.xs, best.ys, F64(mc));
    $('say').innerHTML = `Your line: squares add to <b>${fmt(ms)}</b> · best ${deg === 1 ? 'line' : 'curve'}: <b>${fmt(best.sse)}</b>`;
    $('tMine').textContent = fmt(ms);
  } else if (wob >= 0 && wob < WOB) $('say').innerHTML = `This line: squares add to <b>${fmt(sseNow)}</b> · the best: <b>${fmt(best.sse)}</b>`;
  else $('say').innerHTML = `Best ${deg === 1 ? 'line' : 'curve'}: <b>${fitStr(best.c)}</b> · squares add to <b>${fmt(best.sse)}</b>`;
  $('tFit').textContent = fitStr(best.c);
  $('tSse').textContent = fmt(best.sse);
  $('tSum').textContent = fmt(best.r.reduce((s, v) => s + v, 0)) + ' (always)';
  $('rowMine').hidden = !mine;
}

// dragging points and your line's ends; a tap on an empty spot adds a point, a point dropped outside the box goes
function toCanvas(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
function near(e) {
  if (!F) return null;
  const [px, py] = toCanvas(e), rad = Math.max(22, 22 * cv.width / (cv.clientWidth || cv.width));
  let bestI = null, bd = rad;
  pts.forEach(([x, y], i) => { const d = Math.hypot(px - F.X(x), py - F.Y(y)); if (d < bd) { bd = d; bestI = i; } });
  if (mine) for (const [k, x] of [[0, XA], [1, XB]]) { const d = Math.hypot(px - F.X(x), py - F.Y(myEnds[k])); if (d < bd) { bd = d; bestI = 'e' + k; } }
  return bestI;
}
cv.addEventListener('pointerdown', e => {
  let h = near(e);
  if (h === null) {
    const [px, py] = toCanvas(e), x = F.x(px), y = F.y(py);
    if (x < 0 || x > XW || y < 0 || y > YH || pts.length >= MAXP) return;
    pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]); h = pts.length - 1;
  }
  drag = h; hot = h; stopWobble(); cv.setPointerCapture(e.pointerId); e.preventDefault(); drawStage(); refigs();
});
cv.addEventListener('pointermove', e => {
  if (drag === null) { const h = near(e); if (h !== hot) { hot = h; cv.classList.toggle('grab', h !== null); drawStage(); } return; }
  const [px, py] = toCanvas(e), x = Math.round(F.x(px) * 10) / 10, y = Math.round(F.y(py) * 10) / 10;
  if (typeof drag === 'string') myEnds[+drag[1]] = clamp(y, -2, YH + 2);
  else pts[drag] = [clamp(x, -1, XW + 1), clamp(y, -1, YH + 1)];
  drawStage(); refigs();
});
function drop() {
  if (typeof drag === 'number') {
    const [x, y] = pts[drag];
    if (x < 0 || x > XW || y < 0 || y > YH) { if (pts.length > 2) pts.splice(drag, 1); else pts[drag] = [clamp(x, 0, XW), clamp(y, 0, YH)]; }
  }
  drag = null; hot = null; drawStage(); refigs();
}
cv.addEventListener('pointerup', drop);
cv.addEventListener('pointercancel', drop);

// ---------- the controls ----------
function setDeg(d) { deg = d === 2 ? 2 : 1; $('deg1').classList.toggle('secondary', deg !== 1); $('deg2').classList.toggle('secondary', deg !== 2); drawStage(); }
$('deg1').addEventListener('click', () => setDeg(1));
$('deg2').addEventListener('click', () => setDeg(2));
$('squares').addEventListener('change', () => { showSq = $('squares').checked; drawStage(); });
function setMine(on) {
  mine = on; $('mine').checked = on;
  if (on) { const b = fitOf(pts, 1).c; myEnds = [clamp(at(b, XA) + 1.6, 0, YH), clamp(at(b, XB) - 1.4, 0, YH)]; stopWobble(); }
  drawStage();
}
$('mine').addEventListener('change', () => setMine($('mine').checked));
function stopWobble() { wob = -1; $('wobble').textContent = '▶ Wobble the line'; }
$('wobble').addEventListener('click', () => { if (wob >= 0) stopWobble(); else { setMine(false); wob = 0; $('wobble').textContent = '■ Stop'; } });
function freshPoints() {
  const m = 0.2 + Math.random() * 0.6, b = 0.6 + Math.random() * 2, n = 8 + Math.floor(Math.random() * 5);
  pts = Array.from({ length: n }, (_, i) => { const x = 0.6 + (XW - 1.2) * (i + Math.random() * 0.8) / n; return [Math.round(x * 10) / 10, Math.round(clamp(b + m * x + (Math.random() - 0.5) * 2.4, 0.2, YH - 0.2) * 10) / 10]; });
}
$('fresh').addEventListener('click', () => { freshPoints(); stepPair = 0; drawStage(); refigs(); });

// ---------- step figures (always the best straight line through the reader's points) ----------
const line = () => fitOf(pts, 1);
const byX = () => pts.map((p, i) => [p[0], p[1], i]).sort((a, b) => a[0] - b[0]);

// 1: the squares slide into a bar, one at a time
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), L = line(), n = pts.length;
  const f = plane(10, 52 * z, w - 130 * z, h - 22 * z);
  box(g, f, z, false);
  const per = 0.7, cyc = n * per + 3, t = still ? cyc : sec % cyc, k = Math.floor(t / per), u = ease((t - k * per) / per);
  const bx = w - 92 * z, bw = 46 * z, bb = h - 22 * z, bt = 60 * z, scale = (bb - bt) / Math.max(L.sse, 1e-9);
  curvePath(g, f, L.c, ACC, 3);
  let acc = 0;
  pts.forEach(([x, y], i) => {
    const fx = at(L.c, x), s = squareOf(f, x, y, fx), a = L.r[i] ** 2, sh = a * scale;
    const slot = { x: bx, y: bb - (acc + a) * scale, w: bw, h: sh };
    const v = i < k ? 1 : i === k ? u : 0, r = { x: s.x + (slot.x - s.x) * v, y: s.y + (slot.y - s.y) * v, w: s.w + (slot.w - s.w) * v, h: s.h + (slot.h - s.h) * v };
    if (i > k) { g.fillStyle = hue(i) + '.15)'; g.fillRect(s.x, s.y, s.w, s.h); g.strokeStyle = hue(i) + '.7)'; g.lineWidth = 1; g.strokeRect(s.x, s.y, s.w, s.h); }
    else { if (v < 1) { g.strokeStyle = hue(i) + '.35)'; g.setLineDash([3, 3]); g.strokeRect(s.x, s.y, s.w, s.h); g.setLineDash([]); } g.fillStyle = hue(i) + '.6)'; g.fillRect(r.x, r.y, r.w, r.h); }
    missLine(g, f, x, y, fx, hue(i) + '1)');
    acc += a;
  });
  pts.forEach(([x, y], i) => dot(g, f.X(x), f.Y(y), z, i === k ? hue(i) + '1)' : '#fff', INK, 4.5));
  g.strokeStyle = INK; g.lineWidth = 1.2; g.strokeRect(bx, bt, bw, bb - bt);
  text(g, 'total', bx + bw / 2, bt - 8 * z, INK2, 12, z, 600, 'center');
  const sofar = L.r.slice(0, Math.min(k, n)).reduce((s, v) => s + v * v, 0);
  text(g, fmt(k >= n ? L.sse : sofar), bx + bw / 2, bb + 16 * z, INK, 12, z, 700, 'center');
  if (k < n) tag(g, `point ${k + 1}: miss r = ${fmt(L.r[k])}, square r·r = ${fmt(L.r[k] ** 2)}`, 12 * z, 22 * z, hue(k) + '1)', 14, z);
  else tag(g, `all ${n} squares add up to ${fmt(L.sse)}`, 12 * z, 22 * z, INK, 14, z);
  tag(g, `best line ${fitStr(L.c)}`, 12 * z, 42 * z, ACC, 12, z);
  $('cap1').textContent = `Your ${n} points and their best line. Each miss is squared and the squares stack up in the bar: ${fmt(L.sse)} in all. No other line makes a shorter stack.`;
}

// 2: tilt the line; the total of squares as the slope changes is a bowl
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), L = line(), m0 = L.c[1], A = 0.5;
  const m = still ? m0 + A * 0.6 : m0 + A * Math.sin(sec * 0.9), [b, e] = Array.from(ls_bowl(L.xs, L.ys, m));
  const f = plane(10, 52 * z, w * 0.5, h - 22 * z);
  box(g, f, z, false);
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
  pts.forEach(([x, y]) => { const s = squareOf(f, x, y, b + m * x); g.fillStyle = ACC2 + '.18)'; g.fillRect(s.x, s.y, s.w, s.h); g.strokeStyle = ACC2 + '.7)'; g.lineWidth = 1; g.strokeRect(s.x, s.y, s.w, s.h); });
  g.restore();
  curvePath(g, f, [L.c[0], m0], 'rgba(77,124,15,.45)', 1.5, [5, 4]);
  curvePath(g, f, [b, m], ORANGE, 3);
  pts.forEach(([x, y]) => dot(g, f.X(x), f.Y(y), z, '#fff', INK, 4));
  // the bowl
  const gl = w * 0.5 + 44 * z, gr = w - 14, gt = 60 * z, gb = h - 40 * z, ml = m0 - A * 1.15, mr = m0 + A * 1.15;
  const emax = Math.max(ls_bowl(L.xs, L.ys, ml)[1], ls_bowl(L.xs, L.ys, mr)[1]);
  const GX = v => gl + (gr - gl) * (v - ml) / (mr - ml), GY = v => gb - (gb - gt) * v / (emax || 1);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(gl, gt - 10); g.lineTo(gl, gb); g.lineTo(gr, gb); g.stroke();
  text(g, 'total', gl - 6, gt, INK2, 11, z, 500, 'right'); text(g, 'slope m →', gr, gb + 18 * z, INK2, 11, z, 500, 'right');
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 60; i++) { const v = ml + (mr - ml) * i / 60, y = GY(ls_bowl(L.xs, L.ys, v)[1]); i ? g.lineTo(GX(v), y) : g.moveTo(GX(v), y); }
  g.stroke();
  // the flat bottom and the tangent where the line is now
  g.strokeStyle = ACC; g.lineWidth = 2.5; g.beginPath(); g.moveTo(GX(m0) - 30 * z, GY(L.sse)); g.lineTo(GX(m0) + 30 * z, GY(L.sse)); g.stroke();
  text(g, `flat at m = ${fmt(m0)}`, GX(m0), GY(L.sse) + 18 * z, ACC, 12, z, 700, 'center');
  const dm = 1e-3, slope = (ls_bowl(L.xs, L.ys, m + dm)[1] - ls_bowl(L.xs, L.ys, m - dm)[1]) / (2 * dm), half = A * 0.28;
  g.strokeStyle = ORANGE; g.lineWidth = 1.8; g.beginPath(); g.moveTo(GX(m - half), GY(e - slope * half)); g.lineTo(GX(m + half), GY(e + slope * half)); g.stroke();
  dot(g, GX(m), GY(e), z, ORANGE, '#fff', 5.5);
  tag(g, `slope m = ${fmt(m)}: total ${fmt(e)}`, 12 * z, 22 * z, ORANGE, 14, z);
  tag(g, `the bowl is ${Math.abs(slope) < 0.05 * emax ? 'nearly flat here' : slope > 0 ? 'rising here: go left' : 'falling here: go right'}`, 12 * z, 42 * z, INK2, 12, z);
  $('cap2').textContent = `Left: your points with a line of slope m, lifted to its best height. Right: the total of its squares for every slope. The bottom of the bowl, where it is flat, is the best slope ${fmt(m0)} and the least total ${fmt(L.sse)}.`;
}

// 3: at the best line the misses add to 0, and so do the misses times their x's
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), L = line(), P = byX(), n = P.length;
  const r = P.map(p => L.r[p[2]]), xr = P.map((p, j) => p[0] * r[j]);
  const per = 0.55, cyc = n * per + 3, t = still ? cyc : sec % cyc, k = Math.min(n, Math.floor(t / per) + 1);
  const rows = [{ v: r, name: 'miss r', label: 'Σ r' }, { v: xr, name: 'x × miss', label: 'Σ x·r' }];
  const top = 54 * z, rowH = (h - top - 10 * z) / 2, bl = 14 * z, br = w - 140 * z;
  rows.forEach((row, ri) => {
    const mid = top + rowH * ri + rowH / 2, big = Math.max(...row.v.map(Math.abs), 1e-9), sc = (rowH / 2 - 14 * z) / big, bw = (br - bl) / n;
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bl, mid); g.lineTo(br, mid); g.stroke();
    text(g, row.name, bl, mid - rowH / 2 + 14 * z, INK2, 12, z, 600);
    row.v.forEach((v, j) => {
      g.fillStyle = j < k ? (v >= 0 ? 'rgba(37,99,235,.7)' : 'rgba(220,38,38,.7)') : 'rgba(0,0,0,.1)';
      g.fillRect(bl + j * bw + bw * 0.18, Math.min(mid, mid - v * sc), bw * 0.64, Math.abs(v) * sc);
    });
    // the running total, as a gauge on the right
    const sum = row.v.slice(0, k).reduce((s, v) => s + v, 0), tot = row.v.reduce((s, v) => s + Math.abs(v), 0) / 2 || 1;
    const gx = w - 70 * z, gsc = (rowH / 2 - 14 * z) / tot;
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(gx, mid - rowH / 2 + 12 * z); g.lineTo(gx, mid + rowH / 2 - 12 * z); g.stroke();
    g.beginPath(); g.moveTo(gx - 10, mid); g.lineTo(gx + 10, mid); g.stroke();
    const yy = mid - clamp(sum * gsc, -rowH / 2 + 12 * z, rowH / 2 - 12 * z);
    g.fillStyle = k >= n ? ACC : INK; g.beginPath(); g.moveTo(gx + 3, yy); g.lineTo(gx + 14, yy - 6); g.lineTo(gx + 14, yy + 6); g.fill();
    text(g, `${row.label} = ${fmt(sum)}`, gx - 14 * z, mid - rowH / 2 + 14 * z, k >= n ? ACC : INK, 12, z, 700, 'right');
  });
  const j = Math.min(k, n) - 1;
  tag(g, k >= n ? 'both totals land on 0: the best line balances the misses' : `point ${j + 1} from the left: x = ${fmt(P[j][0], 1)}, r = ${fmt(r[j])}, x·r = ${fmt(xr[j])}`, 12 * z, 22 * z, k >= n ? ACC : INK, 14, z);
  $('cap3').textContent = `Your points from left to right, with the best line's misses (blue above the line, red below). Added up they give 0, and so do the misses times x. Any other line fails at least one of the two.`;
}

// 4: the two normal equations as two lines in the (m, b) plane; they cross at the best line
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), L = line(), [n, sx, sxx, sy, sxy] = Array.from(ls_sums(L.xs, L.ys));
  const [b0, m0] = L.c, mw = 0.7, bwid = Math.max(1, 1.1 * mw * Math.max(Math.abs(sx / n), Math.abs(sx) > 1e-9 ? Math.abs(sxx / sx) : 0));
  const f = { L: 50 * z, R: w - 16, T: 92 * z, B: h - 34 * z };
  const X = m => f.L + (f.R - f.L) * (m - (m0 - mw)) / (2 * mw), Y = b => f.B - (f.B - f.T) * (b - (b0 - bwid)) / (2 * bwid);
  g.fillStyle = '#fff'; g.fillRect(f.L, f.T, f.R - f.L, f.B - f.T); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.strokeRect(f.L, f.T, f.R - f.L, f.B - f.T);
  text(g, 'slope m →', f.R, f.B + 18 * z, INK2, 11, z, 500, 'right'); text(g, 'height b', f.L - 6, f.T + 12 * z, INK2, 11, z, 500, 'right');
  text(g, fmt(m0 - mw), f.L, f.B + 18 * z, INK2, 11, z, 500); text(g, fmt(b0 - bwid, 1), f.L - 6, f.B, INK2, 11, z, 500, 'right');
  const t = still ? 9 : sec % 9, p1 = ease(t / 1.6), p2 = ease((t - 1.6) / 1.6), p3 = ease((t - 3.4) / 0.6);
  const eqs = [{ col: BLUE, b: m => (sy - sx * m) / n, p: p1, s: `${fmt(n, 0)}·b + ${fmt(sx, 1)}·m = ${fmt(sy, 1)}`, why: 'from Σ r = 0' },
    { col: ORANGE, b: m => (sxy - sxx * m) / sx, p: p2, s: `${fmt(sx, 1)}·b + ${fmt(sxx, 1)}·m = ${fmt(sxy, 1)}`, why: 'from Σ x·r = 0' }];
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
  for (const q of eqs) {
    if (q.p <= 0 || !Number.isFinite(q.b(m0))) continue;
    const m1 = m0 - mw + 2 * mw * q.p;
    g.strokeStyle = q.col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(m0 - mw), Y(q.b(m0 - mw))); g.lineTo(X(m1), Y(q.b(m1))); g.stroke();
  }
  g.restore();
  eqs.forEach((q, i) => tag(g, `${q.s}   (${q.why})`, 12 * z, (22 + 22 * i) * z, q.col, 14, z));
  if (p3 > 0) {
    g.globalAlpha = p3;
    dot(g, X(m0), Y(b0), z, ACC, '#fff', 7);
    tag(g, `they cross at m = ${fmt(m0)}, b = ${fmt(b0)}`, X(m0) + (X(m0) > w * 0.6 ? -12 : 12) * z, Y(b0) - 10 * z, ACC, 13, z, X(m0) > w * 0.6 ? 'right' : 'left');
    tag(g, `m = (n·Σxy − Σx·Σy) ÷ (n·Σx² − (Σx)²) = ${fmt(n * sxy - sx * sy, 1)} ÷ ${fmt(n * sxx - sx * sx, 1)}`, 12 * z, 66 * z, ACC, 12, z);
    g.globalAlpha = 1;
  }
  $('cap4').textContent = `From your ${fmt(n, 0)} points: Σx = ${fmt(sx, 1)}, Σx² = ${fmt(sxx, 1)}, Σy = ${fmt(sy, 1)}, Σx·y = ${fmt(sxy, 1)}. Each equation is a line of (m, b) pairs; the crossing is the best line, y = ${fmt(b0)} ${sgn(m0)}·x.`;
}

// 5: two points as two arrows; the best guess m·x is the shadow of y on the x arrow
let stepPair = 0;
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), n = pts.length, i = stepPair % n, j = (stepPair + 1) % n;
  const [x1, y1] = pts[i], [x2, y2] = pts[j], [t0, px, py] = Array.from(ls_project(x1, x2, y1, y2));
  const span = Math.max(1, x1, x2, y1, y2, px, py) * 1.15;
  const f = { L: 40 * z, B: h - 30 * z }, s = Math.min((w * 0.62 - f.L) / span, (f.B - 60 * z) / span), X = v => f.L + s * v, Y = v => f.B - s * v;
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), Y(span)); g.lineTo(X(0), Y(0)); g.lineTo(X(span), Y(0)); g.stroke();
  text(g, `point ${i + 1} →`, X(span), Y(0) + 18 * z, INK2, 11, z, 500, 'right'); text(g, `point ${j + 1}`, X(0) + 6, Y(span) + 4, INK2, 11, z, 500);
  // the line of all guesses m·x
  const L2 = Math.hypot(x1, x2) || 1, ext = span * 1.5 / L2;
  g.strokeStyle = 'rgba(77,124,15,.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(x1 * ext), Y(x2 * ext)); g.stroke();
  const arrow = (ax, ay, col, lw, name) => {
    const a = Math.atan2(-(Y(ay) - Y(0)), X(ax) - X(0));
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(ax), Y(ay)); g.stroke();
    g.beginPath(); g.moveTo(X(ax), Y(ay)); g.lineTo(X(ax) - 11 * z * Math.cos(a - 0.4), Y(ay) + 11 * z * Math.sin(a - 0.4)); g.lineTo(X(ax) - 11 * z * Math.cos(a + 0.4), Y(ay) + 11 * z * Math.sin(a + 0.4)); g.fill();
    if (name) text(g, name, X(ax) + 6 * z, Y(ay) - 6 * z, col, 13, z, 700);
  };
  arrow(x1, x2, ACC, 2.5, `x = (${fmt(x1, 1)}, ${fmt(x2, 1)})`);
  arrow(y1, y2, BLUE, 2.5, `y = (${fmt(y1, 1)}, ${fmt(y2, 1)})`);
  // a guess sliding along, with its miss; it settles at the shadow
  const m = still ? t0 : t0 + 0.45 * Math.max(Math.abs(t0), 0.3) * Math.sin(sec * 0.9) * (sec % 12 < 9 ? 1 : 0);
  const gx = m * x1, gy = m * x2, miss = Math.hypot(y1 - gx, y2 - gy), best = Math.hypot(y1 - px, y2 - py);
  g.strokeStyle = RED; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(gx), Y(gy)); g.lineTo(X(y1), Y(y2)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(77,124,15,.8)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(px), Y(py)); g.lineTo(X(y1), Y(y2)); g.stroke(); g.setLineDash([]);
  // the right angle at the shadow
  const ux = x1 / L2, uy = x2 / L2, nx = (y1 - px), ny = (y2 - py), nl = Math.hypot(nx, ny) || 1, q = 10 / s;
  g.strokeStyle = INK2; g.lineWidth = 1.2; g.beginPath();
  g.moveTo(X(px + ux * q), Y(py + uy * q)); g.lineTo(X(px + ux * q + nx / nl * q), Y(py + uy * q + ny / nl * q)); g.lineTo(X(px + nx / nl * q), Y(py + ny / nl * q)); g.stroke();
  dot(g, X(px), Y(py), z, ACC, '#fff', 4.5);
  dot(g, X(gx), Y(gy), z, ORANGE, '#fff', 6);
  // the numbers
  const tx = w * 0.64;
  text(g, `guess m·x with m = ${fmt(m)}`, tx, 70 * z, ORANGE, 13, z, 700);
  text(g, `miss length ${fmt(miss)}`, tx, 92 * z, RED, 13, z, 700);
  text(g, `shortest: ${fmt(best)}, at right angles`, tx, 124 * z, ACC, 12, z, 700);
  text(g, `x·y = ${fmt(x1 * y1 + x2 * y2, 1)}`, tx, 156 * z, INK, 12, z, 600);
  text(g, `x·x = ${fmt(x1 * x1 + x2 * x2, 1)}`, tx, 176 * z, INK, 12, z, 600);
  text(g, `m = x·y ÷ x·x = ${fmt(t0)}`, tx, 200 * z, ACC, 13, z, 700);
  tag(g, `points ${i + 1} and ${j + 1}, fitted by y = m·x`, 12 * z, 22 * z, INK, 14, z);
  $('cap5').textContent = `Points ${i + 1} (x = ${fmt(x1, 1)}, y = ${fmt(y1, 1)}) and ${j + 1} (x = ${fmt(x2, 1)}, y = ${fmt(y2, 1)}) as two arrows. The green line holds every guess m·x; the closest to y is its shadow, where the miss stands at right angles.`;
}
$('pickPts').addEventListener('click', () => { stepPair = (stepPair + 1) % pts.length; ex5(performance.now() / 1000); });

// 6: the pseudoinverse's slope row: one weight per point; weight × height, added up, is the slope
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), L = line(), n = pts.length, Pn = Array.from(ls_pinv(L.xs, 1)), wt = Pn.slice(n);
  const order = byX().map(p => p[2]), xbar = L.xs.reduce((s, v) => s + v, 0) / n;
  const per = 0.55, cyc = n * per + 3, t = still ? cyc : sec % cyc, k = Math.min(n, Math.floor(t / per) + 1);
  const bl = 30 * z, br = w - 130 * z, XS = x => bl + (br - bl) * x / XW;
  // top: the weights, a bar at each point's x
  const mid1 = 120 * z, big = Math.max(...wt.map(Math.abs), 1e-9), sc1 = 48 * z / big;
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bl, mid1); g.lineTo(br, mid1); g.stroke();
  g.strokeStyle = 'rgba(77,124,15,.6)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(XS(xbar), mid1 - 56 * z); g.lineTo(XS(xbar), mid1 + 56 * z); g.stroke(); g.setLineDash([]);
  text(g, 'middle x̄', XS(xbar) + 4, mid1 + 54 * z, ACC, 11, z, 600);
  text(g, 'weight of each point', bl, mid1 - 52 * z, INK2, 12, z, 600);
  order.forEach(i => { const v = wt[i]; g.fillStyle = v >= 0 ? 'rgba(37,99,235,.7)' : 'rgba(220,38,38,.7)'; g.fillRect(XS(L.xs[i]) - 5 * z, Math.min(mid1, mid1 - v * sc1), 10 * z, Math.abs(v) * sc1); });
  // bottom: weight × height for each point, added in order into a running total that lands on the slope
  const mid2 = h - 96 * z, cont = order.map(i => wt[i] * L.ys[i]), bigc = Math.max(...cont.map(Math.abs), 1e-9), sc2 = 60 * z / bigc;
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(bl, mid2); g.lineTo(br, mid2); g.stroke();
  text(g, 'weight × height y', bl, mid2 - 66 * z, INK2, 12, z, 600);
  order.forEach((i, j) => { const v = cont[j]; g.fillStyle = j < k ? (v >= 0 ? 'rgba(37,99,235,.7)' : 'rgba(220,38,38,.7)') : 'rgba(0,0,0,.1)'; g.fillRect(XS(L.xs[i]) - 5 * z, Math.min(mid2, mid2 - v * sc2), 10 * z, Math.abs(v) * sc2); });
  // the gauge
  const sum = cont.slice(0, k).reduce((s, v) => s + v, 0), gx = w - 60 * z, gt = 40 * z, gb = h - 20 * z;
  const lo = Math.min(0, L.c[1], ...cont.map((_, j) => cont.slice(0, j + 1).reduce((s, v) => s + v, 0))), hi = Math.max(0, L.c[1], ...cont.map((_, j) => cont.slice(0, j + 1).reduce((s, v) => s + v, 0)));
  const GY = v => gb - (gb - gt) * (v - lo) / ((hi - lo) || 1);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(gx, gt); g.lineTo(gx, gb); g.stroke();
  g.beginPath(); g.moveTo(gx - 10, GY(0)); g.lineTo(gx + 10, GY(0)); g.stroke(); text(g, '0', gx - 14, GY(0) + 4, INK2, 11, z, 500, 'right');
  g.strokeStyle = ACC; g.lineWidth = 2; g.beginPath(); g.moveTo(gx - 16, GY(L.c[1])); g.lineTo(gx + 16, GY(L.c[1])); g.stroke();
  g.fillStyle = k >= n ? ACC : INK; g.beginPath(); g.moveTo(gx + 3, GY(sum)); g.lineTo(gx + 14, GY(sum) - 6); g.lineTo(gx + 14, GY(sum) + 6); g.fill();
  text(g, fmt(sum), gx + 18, GY(sum) + 4, k >= n ? ACC : INK, 12, z, 700);
  const j = k - 1, i = order[Math.max(0, j)];
  tag(g, k >= n ? `added up: slope m = ${fmt(L.c[1])}, the best line's slope` : `x = ${fmt(L.xs[i], 1)}: weight ${fmt(wt[i], 3)} × y = ${fmt(L.ys[i], 1)} → ${fmt(cont[j], 3)}`, 12 * z, 22 * z, k >= n ? ACC : INK, 14, z);
  $('cap6').textContent = `The slope row of A⁺ for your points: weight = (x − x̄) ÷ Σ(x − x̄)², with x̄ = ${fmt(xbar)} the middle of the x's. The weights add to 0, so lifting every point leaves the slope alone; far-out points weigh most.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
for (const id of ['stage', 'ideaCanvas', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6']) io.observe($(id));
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
function refigs(sec = performance.now() / 1000) { for (const id in FIGS) if (onScreen.has(id) || still) FIGS[id](still ? 1e3 : sec); }
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  if (wob >= 0) { wob += dt; if (wob >= WOB) stopWobble(); if (onScreen.has('stage') || wob < 0) drawStage(); }
  if (cAnim) {
    cAnim.t += dt; cg = cAnim.from + (MEAN - cAnim.from) * ease(cAnim.t / 1.2); $('cGuess').value = cg;
    if (cAnim.t >= 1.2) { cg = MEAN; cAnim = null; }
    ideaFig();
  }
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

// ---------- Try this ----------
function setup(P, d, opts = {}) {
  if (P) pts = P.map(p => p.slice());
  stopWobble(); setDeg(d); setMine(!!opts.mine);
  showSq = true; $('squares').checked = true;
  drawStage(); refigs();
}
const TRY = [
  () => setup(null, 1, { mine: true }),
  () => { const P = START.map(p => p.slice()); P[8] = [9.9, 0.4]; setup(P, 1); },
  () => setup([[1, 1.5], [2.5, 2.4], [4, 3.3], [5.5, 4.2], [7, 5.1], [8.5, 6], [10, 6.9], [11.5, 7.8]], 1),
  () => setup([[0.5, 7.6], [1.8, 5.2], [3, 3.6], [4.3, 2.3], [5.6, 1.7], [6.9, 1.8], [8.2, 2.6], [9.5, 4], [10.8, 6.1], [11.6, 7.6]], 1),
  () => setup(pts.map(([x, y]) => [x, clamp(y + 1, 0, YH)]), deg),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

if (still) $('wobble').textContent = '▶ Wobble the line'; else $('wobble').textContent = '■ Stop';
drawStage(); ideaFig();
for (const id in FIGS) FIGS[id](still ? 1e3 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => { drawStage(); ideaFig(); refigs(); }).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'You draw a line of your own and may drag it anywhere. Can its squares add up to less than the best line’s?', options: [
      { label: 'Yes, with some patience', why: 'The best line is the one with the least total there is. Any other line has more; at best you end up copying it.' },
      { label: 'No, never', right: true, why: 'The best line has the least total of all lines. Get close to that total and you will find you have copied it.' },
      { label: 'Only if it passes through more of the points', why: 'Passing through points is not the aim. The total of all the squares is, and no line gets below the best line’s.' }] },
    { prompt: 'One point is dragged far away from the others. The best line will…', options: [
      { label: 'hardly move: it is one point among many', why: 'A miss twice as big costs four times as much, so one far point counts heavily and the line tilts towards it.' },
      { label: 'tilt towards that point', right: true, why: 'A big miss is very costly once it is squared, so the line gives way to make it smaller.' },
      { label: 'pass exactly through that point', why: 'That would make the other points’ squares large. The line tilts towards it, but only part of the way.' }] },
    { prompt: 'Every point is put exactly on one straight line. For the best line, the squares add up to…', options: [
      { label: '0', right: true, why: 'A line passes through all of them, so every miss is 0, and least squares finds exactly that line.' },
      { label: 'something small, but not 0', why: 'When one line passes through every point, every miss is exactly 0, and so is the total.' },
      { label: 'It cannot be worked out', why: 'It can: the best line is the line the points lie on, and its total is 0.' }] },
    { prompt: 'The points now follow a U-shaped curve, and you fit a straight line. The misses will be…', options: [
      { label: 'above and below the line with no pattern', why: 'A straight line cannot follow the bend, so the misses follow it instead: above at both ends, below in the middle.' },
      { label: 'above the line at both ends, below it in the middle', right: true, why: 'The line cuts straight through the U, so the ends stick up above it and the middle hangs below.' },
      { label: 'all 0', why: 'No straight line passes through points on a curve. The misses are above at the ends and below in the middle.' }] },
    { prompt: 'Every point is lifted by exactly 1. The best line will…', options: [
      { label: 'lift by 1 and keep its slope', right: true, why: 'Lifting the line by 1 as well leaves every miss as it was, so the total is still the least.' },
      { label: 'lift by 1 and get steeper', why: 'Nothing has changed from left to right, so the slope stays. The line just lifts by 1.' },
      { label: 'stay where it is', why: 'Then every miss would grow by 1. Lifting the line by 1 keeps every miss as it was.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from lstsq.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4, n = v => String(r4(v)).replace('-', '−'), NF = v => new Float64Array(v);
  const of = (xs, ys) => { const X = NF(xs), Y = NF(ys), c = ls_fit(X, Y, 1), s = ls_sums(X, Y), r = Array.from(ls_misses(X, Y, c)); return { sx: s[1], sxx: s[2], sy: s[3], sxy: s[4], b: r4(c[0]), m: r4(c[1]), r, sum: r4(r.reduce((p, q) => p + q, 0)), sse: r4(ls_sse(X, Y, c)) }; };
  const list = r => r.map(n).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const p1 = of([1, 2, 3], [1, 3, 2]), p2 = of([0, 1, 2], [0, 3, 3]), p3 = of([0, 1, 2, 3], [5, 3, 4, 0]);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The best line through (1, 1), (2, 3) and (3, 2)', intro: `The line is y = b + m·x. The normal equations are n·b + (Σ x)·m = Σ y and (Σ x)·b + (Σ x·x)·m = Σ x·y. Here n = 3 points, Σ x = ${n(p1.sx)} and Σ y = ${n(p1.sy)}.`, steps: [
      { text: 'Σ x·x = 1×1 + 2×2 + 3×3 =', answer: p1.sxx, explain: 'Each x times itself, added up.' },
      { text: 'Σ x·y = 1×1 + 2×3 + 3×2 =', answer: p1.sxy, explain: 'Each x times its y, added up. The two equations are now 3·b + 6·m = 6 and 6·b + 14·m = 13.' },
      { text: 'Take twice the first equation from the second: 2·m = 13 − 12, so m =', answer: p1.m, explain: 'Twice the first is 6·b + 12·m = 12, so the b’s cancel.' },
      { text: 'Put m into the first equation: 3·b + 3 = 6, so b =', answer: p1.b, explain: `The best line is y = ${n(p1.b)} + ${n(p1.m)}·x.` },
      { text: `Its misses are ${list(p1.r)}. Their squares add to 0.25 + 1 + 0.25 =`, answer: p1.sse, explain: 'No other line gets below this total. And the misses themselves add to 0, as step 3 above said they must.' }] },
    { kind: 'completion', title: 'The best line through (0, 0), (1, 3) and (2, 3)', intro: `Again n = 3. Here Σ x = ${n(p2.sx)} and Σ y = ${n(p2.sy)}. The two sums are done. You solve the equations.`, steps: [
      { text: 'Σ x·x = 0×0 + 1×1 + 2×2 =', answer: p2.sxx, given: true },
      { text: 'Σ x·y = 0×0 + 1×3 + 2×3 =', answer: p2.sxy, given: true, explain: 'The two equations: 3·b + 3·m = 6 and 3·b + 5·m = 9.' },
      { text: 'The slope m:', answer: p2.m, hint: 'Take the first equation from the second. The b’s cancel and 2·m = 9 − 6.', explain: '2·m = 3.' },
      { text: 'The height b:', answer: p2.b, hint: 'Put your m into 3·b + 3·m = 6.', explain: `3·b = 6 − 4.5. The best line is y = ${n(p2.b)} + ${n(p2.m)}·x.` },
      { text: 'At x = 0, 1 and 2 this line is at height 0.5, 2 and 3.5. The total of its squared misses:', answer: p2.sse, hint: 'The misses are 0 − 0.5, 3 − 2 and 3 − 3.5. Square each one and add.', explain: `The misses are ${list(p2.r)}: 0.25 + 1 + 0.25.` }] },
    { kind: 'independent', title: 'The best line through (0, 5), (1, 3), (2, 4) and (3, 0)', intro: `Four points now, so n = 4. Σ x = ${n(p3.sx)} and Σ y = ${n(p3.sy)}. All five moves are yours.`, steps: [
      { text: 'Σ x·x:', answer: p3.sxx, hint: '0×0 + 1×1 + 2×2 + 3×3.', explain: 'Each x times itself, added up.' },
      { text: 'Σ x·y:', answer: p3.sxy, hint: '0×5 + 1×3 + 2×4 + 3×0.', explain: 'The two equations: 4·b + 6·m = 12 and 6·b + 14·m = 11.' },
      { text: 'The slope m:', answer: p3.m, hint: 'Multiply the first equation by 1.5 so that both start with 6·b, then take it from the second: 5·m = 11 − 18.', explain: '5·m = −7. Negative: the line falls from left to right.' },
      { text: 'The height b:', answer: p3.b, hint: 'Put your m into 4·b + 6·m = 12. Mind the sign.', explain: `4·b = 12 + 8.4. The best line is y = ${n(p3.b)} − ${n(-p3.m)}·x.` },
      { text: `The misses of this line are ${list(p3.r)}. What do they add up to?`, answer: p3.sum, tol: 0.005, hint: 'Add them, signs and all.', explain: 'Always 0 for the best line: the misses above and the misses below balance. Put these four points in the picture at the top to see the line.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the fit buttons and checkboxes are shared as controls; the points, your
// line's two ends and the fit's degree live here
share(() => ({ pts, deg, ends: myEnds }), s => {
  const e = nums(s?.ends, 2);
  if (!Array.isArray(s?.pts) || s.pts.length < 2 || s.pts.length > MAXP || !e || e.length !== 2) return;
  const P = s.pts.map(p => nums(p, 2));
  if (P.some(p => !p || p.length !== 2 || p[0] < -1 || p[0] > XW + 1 || p[1] < -1 || p[1] > YH + 1)) return;
  if (e.some(v => v < -2 || v > YH + 2)) return;
  pts = P.map(p => p.slice()); myEnds = e.slice();
  if (s.deg === 1 || s.deg === 2) setDeg(s.deg);
  stepPair %= pts.length;
  drawStage(); refigs();
});
