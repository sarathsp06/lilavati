// Gradient descent: a ball dropped on a landscape walks downhill in steps of −η·∇f. Maths: pkg/lilavati.js
// (descent.rs). The idea figure does it on one curve; the step figures derive each part on screen from where
// the reader dropped the ball: the two slopes measured by shrinking steps, the arrow they make, the dot product
// that makes it the steepest way up, one step against the tangent's prediction, the (1 − η·k) factors near the
// bottom, and a line fitted to points by walking down its error.
import init, { gd_height, gd_grad, gd_window, gd_path, gd_bottom, gd_curv, gd_1d, gd_line_loss, gd_line_grad, gd_line_path, gd_line_grid } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const ACC = '#c026d3', INK = '#1c1917', INK2 = '#57534e', RED = '#dc2626', GREEN = '#16a34a', BLUE = '#2563eb', ORANGE = '#ea580c';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
function fmt(v, d = 2) {
  if (!Number.isFinite(v)) return '–';
  if (Math.abs(v) >= 1e4) return v.toExponential(1).replace('-', '−');
  if (Math.abs(v) < 0.5 * 10 ** -d) return '0';
  return v.toFixed(d).replace('-', '−');
}
const fmtEta = e => fmt(e, e < 0.1 ? 3 : 2);
const H = (k, x, y) => gd_height(k, x, y);
const G = (k, x, y) => Array.from(gd_grad(k, x, y));
const LIM = 3;   // the map is −3 ≤ x, y ≤ 3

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
function arrow(g, x1, y1, x2, y2, col, lw, z, head = 9) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), hd = Math.min(head * z, L * 0.6);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6); g.stroke();
  if (L < 1) return;
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42)); g.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42)); g.closePath(); g.fill();
}
function ball(g, x, y, z, r = 8) {
  g.fillStyle = INK; g.strokeStyle = '#fff'; g.lineWidth = 2 * z; g.beginPath(); g.arc(x, y, r * z, 0, 7); g.fill(); g.stroke();
}
function dot(g, x, y, z, fill, stroke = '#fff', r = 5) {
  g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * z, 0, 7); g.fill(); g.stroke();
}
// a square-scaled window of the plane around (cx, cy), halfW wide each way, fitted into a rectangle
function win(L, T, W, Hh, cx, cy, halfW) {
  const s = W / (2 * halfW), halfH = Hh / (2 * s);
  return { s, x0: cx - halfW, x1: cx + halfW, y0: cy - halfH, y1: cy + halfH, L, T, W, H: Hh,
    X: x => L + (x - (cx - halfW)) * s, Y: y => T + ((cy + halfH) - y) * s, x: px => cx - halfW + (px - L) / s, y: py => cy + halfH - (py - T) / s };
}

// ---------- the landscape as a coloured map with contour lines ----------
const RANGE = {};
function range(k) {
  if (!RANGE[k]) { const v = gd_window(k, 120, 120, -LIM, LIM, -LIM, LIM); let lo = Infinity, hi = -Infinity; for (const a of v) { lo = Math.min(lo, a); hi = Math.max(hi, a); } RANGE[k] = [lo, hi]; }
  return RANGE[k];
}
const STOPS = [[0, [191, 219, 254]], [0.3, [204, 251, 241]], [0.6, [254, 249, 195]], [1, [253, 205, 160]]];
function ramp(t) {
  for (let i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
    const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], u = (t - a) / (b - a);
    return [0, 1, 2].map(j => ca[j] + (cb[j] - ca[j]) * u);
  }
  return STOPS[STOPS.length - 1][1];
}
const BANDS = 16, heatCache = new Map();
// an image of heights over [x0, x1] × [y0, y1]: colours by height (low blue, high orange), darker contour lines
function heatImage(vals, nx, ny, lo, hi) {
  const t = new Float32Array(nx * ny), band = new Int16Array(nx * ny);
  for (let i = 0; i < vals.length; i++) { t[i] = Math.sqrt(clamp((vals[i] - lo) / (hi - lo))); band[i] = Math.min(BANDS - 1, Math.floor(t[i] * BANDS)); }
  const img = new ImageData(nx, ny);
  for (let r = 0; r < ny; r++) for (let q = 0; q < nx; q++) {
    const i = r * nx + q, col = ramp(t[i]);
    let f = band[i] % 2 ? 0.975 : 1;
    if ((q + 1 < nx && band[i + 1] !== band[i]) || (r + 1 < ny && band[i + nx] !== band[i])) f = 0.72;
    img.data[4 * i] = col[0] * f; img.data[4 * i + 1] = col[1] * f; img.data[4 * i + 2] = col[2] * f; img.data[4 * i + 3] = 255;
  }
  const cvs = document.createElement('canvas'); cvs.width = nx; cvs.height = ny; cvs.getContext('2d').putImageData(img, 0, 0);
  return cvs;
}
function heat(k, x0, x1, y0, y1, nx, ny) {
  const key = [k, x0, x1, y0, y1].map(v => v.toFixed(4)).join(',') + `,${nx},${ny}`;
  if (!heatCache.has(key)) {
    if (heatCache.size > 24) heatCache.clear();
    const [lo, hi] = range(k);
    heatCache.set(key, heatImage(gd_window(k, nx, ny, x0, x1, y0, y1), nx, ny, lo, hi));
  }
  return heatCache.get(key);
}
function drawHeat(g, k, f, res = 0.5) {
  const nx = Math.max(40, Math.round(f.W * res)), ny = Math.max(30, Math.round(f.H * res));
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(heat(k, f.x0, f.x1, f.y0, f.y1, nx, ny), f.L, f.T, f.W, f.H); g.restore();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(f.L, f.T, f.W, f.H);
}

// ---------- state ----------
const DEF = [{ p: [-2.4, 1.8], eta: 0.3 }, { p: [-2.6, 0.4], eta: 0.28 }, { p: [-2.7, 2.4], eta: 0.6 }];
let kind = 1, p0 = DEF[1].p.slice(), eta = DEF[1].eta, arrows = false;
let path = [], ai = 0, at = 0, playing = !still;   // the ball is moving from path[ai] to path[ai + 1], at fraction at
const MAXSTEPS = 150;
const etaOf = v => 0.01 * 250 ** (v / 100), sliderOf = e => Math.round(100 * Math.log(e / 0.01) / Math.log(250));
function rebuild(play = true) {
  const a = Array.from(gd_path(kind, p0[0], p0[1], eta, MAXSTEPS));
  path = []; for (let i = 0; i < a.length; i += 2) path.push([a[i], a[i + 1]]);
  ai = 0; at = 0; playing = play && !still;
  if (still) ai = path.length - 1;
}
const stepDur = i => (i < 8 ? 0.55 : i < 20 ? 0.3 : 0.12);
const flown = () => Math.hypot(...path[path.length - 1]) > 6;
function arrived() {
  const n = path.length;
  if (n < 2) return true;
  const [a, b] = [path[n - 2], path[n - 1]];
  return Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3 || Math.hypot(...G(kind, ...b)) < 1e-3;
}

// ---------- the idea: one curve, f(x) = (x − 3)² ÷ 2 + 1 ----------
const f1 = x => (x - 3) ** 2 / 2 + 1, X0 = -0.6;
let eta1 = 0.4, p1 = [], t1 = 0;
function rebuild1() { p1 = Array.from(gd_1d(X0, eta1, 14)); t1 = still ? 99 : 0; }
const STEP1 = 1.3;
function ideaFig(dt = 0) {
  const [g, w, h, z] = fig('ideaCanvas');
  t1 += dt;
  // how many steps fit the picture: stop once arrived, or once the ball leaves it
  let n = p1.findIndex((x, i) => i > 0 && (Math.abs(x - 3) < 0.01 || Math.abs(x - 3) > 7));
  n = n < 0 ? p1.length - 1 : n;
  const total = n * STEP1 + 2.2;
  if (t1 > total) t1 = still ? total : 0;
  const k = Math.min(n, Math.floor(t1 / STEP1)), u = k < n ? (t1 - k * STEP1) / STEP1 : 1;
  const XL = -1.5, XR = 7.5, YT = 9, L = 40 * z, R = w - 20, T = 30 * z, B = h - 76 * z;
  const X = x => L + (R - L) * (x - XL) / (XR - XL), Y = y => B - (B - T) * y / YT;
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
  for (let x = -1; x <= 7; x++) { g.beginPath(); g.moveTo(X(x), B); g.lineTo(X(x), B + 4); g.stroke(); text(g, String(x).replace('-', '−'), X(x), B + 18 * z, INK2, 11, z, 500, 'center'); }
  text(g, 'x', R - 4, B - 6, INK2, 12, z, 600, 'right');
  g.save(); g.beginPath(); g.rect(L, 0, R - L, B); g.clip();
  g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
  for (let i = 0; i <= 200; i++) { const x = XL + (XR - XL) * i / 200, y = f1(x); i ? g.lineTo(X(x), Y(Math.min(y, YT * 1.2))) : g.moveTo(X(x), Y(Math.min(y, YT * 1.2))); }
  g.stroke(); g.restore();
  g.strokeStyle = 'rgba(192,38,211,.5)'; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(X(3), T + 8 * z); g.lineTo(X(3), B); g.stroke(); g.setLineDash([]);
  text(g, 'bottom at x = 3', X(3), T, ACC, 12, z, 600, 'center');
  // the steps so far, as hops along the axis
  for (let i = 0; i < k; i++) {
    const a = p1[i], b = p1[i + 1];
    if (Math.abs(b - 3) > 7) break;
    g.strokeStyle = 'rgba(234,88,12,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(a), Y(f1(a))); g.lineTo(X(a), B); g.stroke();
    dot(g, X(a), Y(f1(a)), z, 'rgba(28,25,23,.35)', '#fff', 4);
  }
  const x = p1[k], slope = x - 3, xn = p1[Math.min(k + 1, p1.length - 1)];
  const phase = u < 0.45 ? 0 : 1, mv = ease((u - 0.45) / 0.45);
  if (k < n) {
    // the tangent at x: its slope is what you feel underfoot
    const span = 1.4;
    g.strokeStyle = BLUE; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(x - span), Y(f1(x) - slope * span)); g.lineTo(X(x + span), Y(f1(x) + slope * span)); g.stroke(); g.setLineDash([]);
    // the step along the axis: − η × slope
    const by = B + 44 * z;
    arrow(g, X(x), by, X(lerp(x, xn, phase ? mv : 0.0001) ), by, ORANGE, 3, z);
    if (Math.abs(xn - 3) <= 7) arrow(g, X(x), by, X(xn), by, 'rgba(234,88,12,.35)', 2, z);
    tag(g, `slope = x − 3 = ${fmt(slope)}`, X(x) + (slope < 0 ? 10 : -10) * z, Y(f1(x)) - 14 * z, BLUE, 13, z, slope < 0 ? 'left' : 'right');
    tag(g, `step = −η × slope = ${fmt(-eta1 * slope)}`, X(clamp((x + xn) / 2, XL + 1, XR - 1)), by + 22 * z, ORANGE, 12, z, 'center');
  }
  const bx = k < n ? lerp(x, xn, phase ? mv : 0) : x;
  if (Math.abs(bx - 3) <= 7) ball(g, X(bx), Y(Math.min(f1(bx), YT * 1.2)), z);
  tag(g, 'f(x) = (x − 3)² ÷ 2 + 1', R - 6, B - 12 * z, INK2, 13, z, 'right');
  $('eVal1').textContent = fmt(eta1);
  const cap = k < n
    ? `step ${k + 1}: x_new = x − η × slope = ${fmt(x)} − ${fmt(eta1)} × (${fmt(slope)}) = ${fmt(xn)}; the gap to 3 goes from ${fmt(Math.abs(x - 3))} to ${fmt(Math.abs(xn - 3))}`
    : Math.abs(p1[n] - 3) < 0.01 ? `arrived: after ${n} steps x = ${fmt(p1[n], 3)}, where the slope is 0` : `η = ${fmt(eta1)} is above 2: each step lands farther from 3 than it started, and the ball leaves the picture`;
  if ($('ideaCap').textContent !== cap) $('ideaCap').textContent = cap;
}
$('eta1').addEventListener('input', () => { eta1 = clamp(+$('eta1').value, 0.05, 2.2); rebuild1(); ideaFig(); });
$('again1').addEventListener('click', () => { rebuild1(); ideaFig(); });

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F = null;
function ballAt() {
  const a = path[ai], b = path[Math.min(ai + 1, path.length - 1)];
  return playing ? [lerp(a[0], b[0], ease(at)), lerp(a[1], b[1], ease(at))] : a;
}
function drawStage() {
  const W = cv.width, Hh = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.4);
  c.clearRect(0, 0, W, Hh);
  const m = 10, f = F = win(m, m, W - 2 * m, Hh - 2 * m, 0, 0, LIM);
  drawHeat(c, kind, f, 1);
  c.save(); c.beginPath(); c.rect(f.L, f.T, f.W, f.H); c.clip();
  // downhill arrows on a grid
  if (arrows) {
    const sc = [2.2, 7, 0.7][kind];
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
      const x = -LIM + 6 * (i + 0.5) / 13, y = -LIM + 6 * (j + 0.5) / 13, [gx, gy] = G(kind, x, y), n = Math.hypot(gx, gy);
      if (n < 1e-9) continue;
      const L = 24 * z * Math.tanh(n / sc) + 4 * z;
      arrow(c, f.X(x), f.Y(y), f.X(x) - gx / n * L, f.Y(y) + gy / n * L, 'rgba(30,41,59,.6)', 1.6, z, 7);
    }
  }
  // the path so far
  const pos = ballAt();
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(f.X(path[0][0]), f.Y(path[0][1]));
  for (let i = 1; i <= ai; i++) c.lineTo(f.X(path[i][0]), f.Y(path[i][1]));
  c.lineTo(f.X(pos[0]), f.Y(pos[1])); c.stroke();
  for (let i = 1; i <= ai; i++) dot(c, f.X(path[i][0]), f.Y(path[i][1]), z, 'rgba(28,25,23,.55)', '#fff', 3.5);
  // the start
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(f.X(p0[0]), f.Y(p0[1]), 10 * z, 0, 7); c.stroke();
  // the gradient (uphill) and the step (against it) at the point the ball is leaving
  const here = path[ai], [gx, gy] = G(kind, ...here), n = Math.hypot(gx, gy);
  if (ai < path.length - 1 && n > 1e-6) {
    const len = Math.min(1.3, 0.25 + n * 0.5) / n;
    arrow(c, f.X(here[0]), f.Y(here[1]), f.X(here[0] + gx * len), f.Y(here[1] + gy * len), BLUE, 3, z);
    c.font = `700 ${Math.round(14 * z)}px system-ui`; c.fillStyle = BLUE; c.fillText('∇f', f.X(here[0] + gx * len) + 6, f.Y(here[1] + gy * len) - 4);
    const nx = path[ai + 1];
    arrow(c, f.X(here[0]), f.Y(here[1]), f.X(nx[0]), f.Y(nx[1]), ORANGE, 3, z);
  }
  c.restore();
  if (Math.abs(pos[0]) < LIM + 0.3 && Math.abs(pos[1]) < LIM + 0.3) ball(c, f.X(pos[0]), f.Y(pos[1]), z, 9);
  // the numbers
  const done = !playing && ai >= path.length - 1, steps = path.length - 1;
  $('tStep').textContent = `${ai} of ${steps}`;
  $('tF').textContent = fmt(H(kind, ...here));
  $('tG').textContent = `(${fmt(gx)}, ${fmt(gy)})`;
  $('tN').textContent = fmt(n);
  $('tS').textContent = fmt(eta * n);
  $('eVal').textContent = fmtEta(eta);
  let say;
  if (done && flown()) say = `Flew off after <b>${steps}</b> steps: η = ${fmtEta(eta)} is too big for this landscape.`;
  else if (done && arrived()) say = `Arrived after <b>${steps}</b> steps, at height <b>${fmt(H(kind, ...here))}</b>, where the gradient is 0.`;
  else if (done) say = `Still walking after <b>${steps}</b> steps: with η = ${fmtEta(eta)} the steps are tiny.`;
  else say = `Step <b>${ai}</b>: height <b>${fmt(H(kind, ...here))}</b>, steepness |∇f| = <b>${fmt(n)}</b>`;
  if ($('say').innerHTML !== say) $('say').innerHTML = say;
}
cv.addEventListener('click', e => {
  if (!F) return;
  const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height;
  const x = F.x(px), y = F.y(py);
  if (Math.abs(x) > LIM || Math.abs(y) > LIM) return;
  p0 = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
  rebuild(); drawStage(); refigs();
});

// ---------- the controls ----------
function setKind(k, defaults = true) {
  kind = k;
  for (let i = 0; i < 3; i++) $('k' + i).classList.toggle('secondary', i !== kind);
  if (defaults) { p0 = DEF[k].p.slice(); setEta(DEF[k].eta, false); }
}
function setEta(e, again = true) {
  eta = clamp(e, 0.01, 2.5); $('eta').value = sliderOf(eta); $('eVal').textContent = fmtEta(eta);
  if (again) { rebuild(); drawStage(); refigs(); }
}
for (let i = 0; i < 3; i++) $('k' + i).addEventListener('click', () => { setKind(i); rebuild(); drawStage(); refigs(); });
$('eta').addEventListener('input', () => setEta(etaOf(+$('eta').value)));
$('roll').addEventListener('click', () => { rebuild(); drawStage(); });
$('one').addEventListener('click', () => {
  if (playing) { playing = false; at = 0; }
  if (ai >= path.length - 1) ai = 0; else ai++;
  drawStage();
});
$('arrows').addEventListener('change', () => { arrows = $('arrows').checked; drawStage(); });

// ---------- step figures (from where the ball was dropped) ----------
const here0 = () => ({ p: p0, f0: H(kind, ...p0), g: G(kind, ...p0) });
const tiny = g => Math.hypot(...g) < 1e-4;
function flat(g, w, h, z, id) {
  text(g, 'The ball starts on flat ground here: the gradient is 0.', w / 2, h / 2, INK2, 14, z, 600, 'center');
  text(g, 'Tap the map above somewhere on a slope.', w / 2, h / 2 + 22 * z, INK2, 13, z, 500, 'center');
  $(id).textContent = 'At a bottom every slope is 0, so there is nothing to draw.';
}
// a graph of a function of s in a rectangle; returns its mapping
function graph(g, L, T, W, Hh, s0, s1, fn, extra = []) {
  const ys = []; for (let i = 0; i <= 100; i++) ys.push(fn(s0 + (s1 - s0) * i / 100));
  let lo = Math.min(...ys, ...extra), hi = Math.max(...ys, ...extra); const pad = (hi - lo) * 0.12 || 0.5; lo -= pad; hi += pad;
  const X = s => L + W * (s - s0) / (s1 - s0), Y = v => T + Hh - Hh * (v - lo) / (hi - lo);
  g.fillStyle = '#fafaf9'; g.fillRect(L, T, W, Hh); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.strokeRect(L, T, W, Hh);
  g.save(); g.beginPath(); g.rect(L, T, W, Hh); g.clip();
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  ys.forEach((v, i) => { const x = X(s0 + (s1 - s0) * i / 100); i ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v)); }); g.stroke();
  g.restore();
  return { X, Y, lo, hi };
}

// 1: the slope along x and along y, measured with shrinking steps
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), { p, f0, g: gr } = here0();
  const cyc = 7, t = still ? cyc : sec % cyc, hh = 1.2 * (0.02 / 1.2) ** clamp(t / 4.5);
  const rows = [[RED, 'walking east: x changes, y stays', s => H(kind, p[0] + s, p[1]), gr[0], '∂f/∂x'], [GREEN, 'walking north: y changes, x stays', s => H(kind, p[0], p[1] + s), gr[1], '∂f/∂y']];
  const L = 16 * z, W = w - 2 * L, gap = 30 * z, Hh = (h - 3 * gap) / 2;
  rows.forEach(([col, title, fn, slope, name], j) => {
    const T = gap + j * (Hh + gap), q = graph(g, L, T, W, Hh, -1.4, 1.4, fn);
    text(g, title, L, T - 8 * z, INK2, 12, z, 600);
    g.save(); g.beginPath(); g.rect(L, T, W, Hh); g.clip();
    const f1v = fn(hh);
    // the rise over the run
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(q.X(0), q.Y(f0)); g.lineTo(q.X(hh), q.Y(f0)); g.lineTo(q.X(hh), q.Y(f1v)); g.stroke(); g.setLineDash([]);
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.X(-0.4), q.Y(f0 - 0.4 * (f1v - f0) / hh)); g.lineTo(q.X(hh + 0.4), q.Y(f1v + 0.4 * (f1v - f0) / hh)); g.stroke();
    if (t > 4.6) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.5; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(q.X(-1.4), q.Y(f0 - 1.4 * slope)); g.lineTo(q.X(1.4), q.Y(f0 + 1.4 * slope)); g.stroke(); g.setLineDash([]); }
    g.restore();
    dot(g, q.X(0), q.Y(f0), z, INK, '#fff', 6);
    const est = (f1v - f0) / hh;
    tag(g, t > 4.6 ? `${name} = ${fmt(slope, 3)}` : `rise ${fmt(f1v - f0, 3)} ÷ run ${fmt(hh, 3)} = ${fmt(est, 3)}`, L + W - 8 * z, T + 20 * z, col, 13, z, 'right');
  });
  $('cap1').textContent = tiny(gr) ? 'The ball starts on flat ground: both slopes are 0.' : `At (${fmt(p[0])}, ${fmt(p[1])}): as the run shrinks, rise ÷ run settles on ∂f/∂x = ${fmt(gr[0], 3)} and ∂f/∂y = ${fmt(gr[1], 3)}.`;
}

// the contour line through p: walk along it both ways (at right angles to the gradient), staying on its height
function contour(p, R) {
  const f0 = H(kind, ...p), side = [[], []];
  [1, -1].forEach((d, j) => {
    let [x, y] = p;
    for (let i = 0; i < 300; i++) {
      let [gx, gy] = G(kind, x, y), n = Math.hypot(gx, gy);
      if (n < 1e-9) break;
      x += d * 0.015 * -gy / n; y += d * 0.015 * gx / n;
      [gx, gy] = G(kind, x, y); const n2 = gx * gx + gy * gy, df = H(kind, x, y) - f0;
      x -= df * gx / n2; y -= df * gy / n2;
      if (Math.hypot(x - p[0], y - p[1]) > R) break;
      side[j].push([x, y]);
    }
  });
  return [...side[1].reverse(), p, ...side[0]];
}

// 2: the two slopes as arrows, added tip to tail, crossing the contour line at a right angle
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), { p, g: gr } = here0();
  const f = win(0, 0, w, h, p[0], p[1], 1.4);
  drawHeat(g, kind, f, 0.5);
  if (tiny(gr)) return flat(g, w, h, z, 'cap2');
  const cyc = 8, t = still ? cyc : sec % cyc, n = Math.hypot(...gr), sc = 0.85 / n;
  const ax = f.X(p[0]), ay = f.Y(p[1]), ex = gr[0] * sc * ease(t / 1.4), ey = gr[1] * sc * ease((t - 1.6) / 1.4);
  if (t > 4.4) {
    const cl = contour(p, 1.6);
    g.strokeStyle = INK; g.lineWidth = 2.5; g.setLineDash([7, 4]); g.beginPath(); cl.forEach(([x, y], i) => i ? g.lineTo(f.X(x), f.Y(y)) : g.moveTo(f.X(x), f.Y(y))); g.stroke(); g.setLineDash([]);
    // the right angle
    const ux = gr[0] / n, uy = gr[1] / n, s = 14 * z;
    g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(ax + ux * s, ay - uy * s); g.lineTo(ax + ux * s - uy * s, ay - uy * s - ux * s); g.lineTo(ax - uy * s, ay - ux * s); g.stroke();
    const end = cl[Math.floor(cl.length * 0.8)];
    tag(g, 'contour line: same height', clamp(f.X(end[0]), 90 * z, w - 90 * z), clamp(f.Y(end[1]) - 8 * z, 20 * z, h - 10 * z), INK, 12, z, 'center');
  }
  if (t > 0.1) arrow(g, ax, ay, ax + ex * f.s, ay, RED, 3.5, z);
  if (t > 0.1) tag(g, `∂f/∂x = ${fmt(gr[0])}`, ax + ex * f.s / 2, ay + (gr[1] > 0 ? 22 : -10) * z, RED, 13, z, 'center');
  if (t > 1.6) { arrow(g, ax + gr[0] * sc * f.s, ay, ax + gr[0] * sc * f.s, ay - ey * f.s, GREEN, 3.5, z); tag(g, `∂f/∂y = ${fmt(gr[1])}`, ax + gr[0] * sc * f.s + (gr[0] > 0 ? 8 : -8) * z, ay - ey * f.s / 2, GREEN, 13, z, gr[0] > 0 ? 'left' : 'right'); }
  if (t > 3.1) {
    const u = ease((t - 3.1) / 1.2);
    arrow(g, ax, ay, ax + gr[0] * sc * f.s * u, ay - gr[1] * sc * f.s * u, BLUE, 4.5, z, 12);
    if (u > 0.9) tag(g, `∇f = (${fmt(gr[0])}, ${fmt(gr[1])})`, ax + gr[0] * sc * f.s * 0.55, ay - gr[1] * sc * f.s * 0.55 - 14 * z, BLUE, 14, z, 'center');
  }
  ball(g, ax, ay, z, 7);
  $('cap2').textContent = `Zoomed in round the start (${fmt(p[0])}, ${fmt(p[1])}); the arrows are drawn ${fmt(sc, 3)} times their size. The gradient has length |∇f| = √(${fmt(gr[0])}² + ${fmt(gr[1])}²) = ${fmt(n)}.`;
}

// 3: face every direction in turn; the rise is ∇f·u, a wave whose top is along ∇f
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), { p, f0, g: gr } = here0();
  const S = h - 20 * z, f = win(10 * z, 10 * z, S, S, p[0], p[1], 0.9);
  drawHeat(g, kind, f, 0.5);
  if (tiny(gr)) return flat(g, w, h, z, 'cap3');
  const n = Math.hypot(...gr), ag = Math.atan2(gr[1], gr[0]), cyc = 8, t = still ? 6.6 : sec % cyc, th = 2 * Math.PI * clamp(t / 6.6);
  const ax = f.X(p[0]), ay = f.Y(p[1]), r = 0.6 * f.s;
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.arc(ax, ay, r, 0, 7); g.stroke();
  arrow(g, ax, ay, ax + Math.cos(ag) * r, ay - Math.sin(ag) * r, 'rgba(37,99,235,.45)', 3, z);
  text(g, '∇f', ax + Math.cos(ag) * (r + 14 * z) - 8 * z, ay - Math.sin(ag) * (r + 14 * z) + 5 * z, BLUE, 13, z, 700);
  const rise = gr[0] * Math.cos(th) + gr[1] * Math.sin(th);
  arrow(g, ax, ay, ax + Math.cos(th) * r, ay - Math.sin(th) * r, rise >= 0 ? ORANGE : '#0891b2', 3.5, z);
  text(g, 'u', ax + Math.cos(th) * (r + 12 * z) - 4 * z, ay - Math.sin(th) * (r + 12 * z) + 5 * z, INK, 13, z, 700);
  ball(g, ax, ay, z, 6);
  // the wave of rises
  const L = S + 40 * z, R = w - 14 * z, T = 92 * z, B = h - 34 * z, mid = (T + B) / 2, A = (B - T) / 2 * 0.85;
  const X = a => L + (R - L) * a / (2 * Math.PI), Y = v => mid - A * v / n;
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, mid); g.lineTo(R, mid); g.moveTo(L, T - 10 * z); g.lineTo(L, B); g.stroke();
  for (const d of [0, 90, 180, 270, 360]) text(g, d + '°', X(d * Math.PI / 180), B + 16 * z, INK2, 11, z, 500, 'center');
  text(g, 'rise per unit, facing θ', L + 4, T - 16 * z, INK2, 12, z, 600);
  g.strokeStyle = 'rgba(0,0,0,.15)'; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(L, Y(n)); g.lineTo(R, Y(n)); g.moveTo(L, Y(-n)); g.lineTo(R, Y(-n)); g.stroke(); g.setLineDash([]);
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 120; i++) { const a = th * i / 120, v = gr[0] * Math.cos(a) + gr[1] * Math.sin(a); i ? g.lineTo(X(a), Y(v)) : g.moveTo(X(a), Y(v)); }
  g.stroke();
  const top = ((ag % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (th >= top) { dot(g, X(top), Y(n), z, BLUE, '#fff', 5); text(g, `most: |∇f| = ${fmt(n)}`, X(top), Y(n) - 10 * z, BLUE, 11, z, 700, X(top) > R - 60 * z ? 'right' : X(top) < L + 60 * z ? 'left' : 'center'); }
  const bot = (top + Math.PI) % (2 * Math.PI);
  if (th >= bot) { dot(g, X(bot), Y(-n), z, '#0891b2', '#fff', 5); text(g, 'steepest down', X(bot), Y(-n) + 18 * z, '#0891b2', 11, z, 700, X(bot) > R - 60 * z ? 'right' : X(bot) < L + 60 * z ? 'left' : 'center'); }
  dot(g, X(th), Y(rise), z, rise >= 0 ? ORANGE : '#0891b2', '#fff', 6);
  const meas = (H(kind, p[0] + 1e-4 * Math.cos(th), p[1] + 1e-4 * Math.sin(th)) - f0) / 1e-4;
  tag(g, `θ = ${Math.round(th * 180 / Math.PI)}°: ${fmt(gr[0])}·cos θ + ${fmt(gr[1])}·sin θ`, w - 10 * z, 20 * z, INK, 12, z, 'right');
  tag(g, `= ${fmt(rise)}`, w - 10 * z, 38 * z, rise >= 0 ? ORANGE : '#0891b2', 13, z, 'right');
  tag(g, `measured with a tiny step: ${fmt(meas)}`, w - 10 * z, 56 * z, INK2, 11, z, 'right');
  $('cap3').textContent = `Facing along ∇f (${Math.round(top * 180 / Math.PI)}°) the ground rises fastest, by |∇f| = ${fmt(n)} per unit; at right angles (along the contour line) it doesn't rise at all; facing the other way it falls fastest. That is why the step goes along −∇f.`;
}

// 4: one step along −∇f: the tangent line's prediction against the real ground
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), { p, f0, g: gr } = here0();
  if (tiny(gr)) return flat(g, w, h, z, 'cap4');
  const n = Math.hypot(...gr), dx = -gr[0] / n, dy = -gr[1] / n, Ls = eta * n;
  const s1 = Math.max(Ls * 1.35, 0.6), s0 = -0.25 * s1, fn = s => H(kind, p[0] + s * dx, p[1] + s * dy);
  const pred = f0 - eta * n * n, real = fn(Ls);
  const L = 50 * z, T = 34 * z, W = w - L - 20 * z, Hh = h - T - 44 * z;
  const q = graph(g, L, T, W, Hh, s0, s1, fn, [pred, real, f0]);
  text(g, 'the ground cut along the step (downhill direction)', L, T - 12 * z, INK2, 12, z, 600);
  text(g, 'distance walked', L + W, h - 12 * z, INK2, 11, z, 500, 'right');
  const cyc = 6, t = still ? cyc : sec % cyc, u = ease((t - 0.6) / 2);
  g.save(); g.beginPath(); g.rect(L, T, W, Hh); g.clip();
  g.strokeStyle = BLUE; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(q.X(s0), q.Y(f0 - n * s0)); g.lineTo(q.X(s1), q.Y(f0 - n * s1)); g.stroke(); g.setLineDash([]);
  g.restore();
  // the step along the ground
  arrow(g, q.X(0), q.Y(q.lo) - 14 * z, q.X(Ls), q.Y(q.lo) - 14 * z, ORANGE, 3, z);
  // its label goes under the picture: the predicted drop lands at the bottom, right where the arrow is
  tag(g, `step length η·|∇f| = ${fmt(eta)} × ${fmt(n)} = ${fmt(Ls)}`, L, q.Y(q.lo) + 18 * z, ORANGE, 12, z);
  if (t > 2.6) {
    // the drop labels sit beside their dots, on the side with room, clear of the ball
    const beside = str => { g.font = `600 ${Math.round(12 * z)}px system-ui`; const right = q.X(Ls) + 14 * z + g.measureText(str).width > L + W;
      return [right ? q.X(Ls) - 14 * z : q.X(Ls) + 14 * z, right ? 'right' : 'left']; };
    const sp = `predicted drop η·|∇f|² = ${fmt(f0 - pred)}`, sr = `real drop = ${fmt(f0 - real)}`, [xp, ap] = beside(sp), [xr, ar] = beside(sr);
    g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); g.moveTo(q.X(Ls) - 6 * z, q.Y(f0)); g.lineTo(q.X(Ls) + 6 * z, q.Y(f0)); g.stroke();
    g.setLineDash([3, 3]); g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(q.X(0), q.Y(f0)); g.lineTo(q.X(Ls), q.Y(f0)); g.stroke(); g.setLineDash([]);
    dot(g, q.X(Ls), q.Y(pred), z, BLUE, '#fff', 5);
    dot(g, q.X(Ls), q.Y(real), z, ORANGE, '#fff', 6);
    // the predicted one just above its dot (below it runs the step arrow); the real one by its dot, or above the other if they meet
    const yp = q.Y(pred) - 8 * z, yr = Math.abs(q.Y(real) + 5 * z - yp) < 18 * z ? yp - 18 * z : q.Y(real) + 5 * z;
    tag(g, sp, xp, yp, BLUE, 12, z, ap);
    tag(g, sr, xr, yr, ORANGE, 12, z, ar);
  }
  const sb = Ls * u;
  ball(g, q.X(sb), q.Y(fn(sb)), z, 7);
  $('cap4').textContent = `From height ${fmt(f0)}: the tangent line (blue, slope −|∇f| = −${fmt(n)}) predicts ${fmt(pred)}; the ground really is at ${fmt(real)}. ${real > f0 ? 'The step is so long the ball lands higher than it started.' : Math.abs(real - pred) < 0.15 * Math.abs(f0 - pred) ? 'A short step: the prediction is close.' : 'The ground curves up again before the step ends.'}`;
}

// 5: near the bottom, each direction's distance is multiplied by (1 − η·k) every step
function ex5(sec) {
  const [g, w, h, z] = fig('ex5');
  const B0 = Array.from(gd_bottom(kind, ...p0)), K = Array.from(gd_curv(kind, B0[0], B0[1])), kg = K[0], ks = K[1];
  const fs = 1 - eta * ks, fg = 1 - eta * kg;
  // left: the factors as eta grows
  const L = 44 * z, T = 34 * z, W = w * 0.42, Hh = h - T - 44 * z, emax = Math.max(2.6 / ks, eta * 1.2);
  const X = e => L + W * e / emax, Y = v => T + Hh * (1.25 - v) / 3.5;
  g.fillStyle = 'rgba(22,163,74,.1)'; g.fillRect(L, Y(1), W, Y(-1) - Y(1));
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(L, T, W, Hh);
  for (const v of [1, 0, -1, -2]) { text(g, String(v).replace('-', '−'), L - 6 * z, Y(v) + 4 * z, INK2, 11, z, 500, 'right'); g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(L + W, Y(v)); g.strokeStyle = 'rgba(0,0,0,.08)'; g.stroke(); }
  text(g, 'shrinks', L + 6 * z, Y(-0.85), GREEN, 11, z, 700);
  text(g, 'factor 1 − η·k', L, T - 12 * z, INK2, 12, z, 600);
  text(g, 'η →', L + W, h - 16 * z, INK2, 11, z, 500, 'right');
  g.save(); g.beginPath(); g.rect(L, T, W, Hh); g.clip();
  for (const [k, col] of [[ks, RED], [kg, GREEN]]) { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(1)); g.lineTo(X(emax), Y(1 - emax * k)); g.stroke(); }
  g.strokeStyle = ACC; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(eta), T); g.lineTo(X(eta), T + Hh); g.stroke(); g.setLineDash([]);
  g.restore();
  dot(g, X(eta), Y(clamp(fs, -2.25, 1.25)), z, RED, '#fff', 5); dot(g, X(eta), Y(clamp(fg, -2.25, 1.25)), z, GREEN, '#fff', 5);
  tag(g, `your η = ${fmtEta(eta)}`, X(eta), T + 14 * z, ACC, 11, z, X(eta) > L + W * 0.6 ? 'right' : 'left');
  text(g, `2 ÷ k = ${fmt(2 / ks, 3)}`, X(2 / ks), Y(-1) + 16 * z, RED, 11, z, 600, 'center');
  // right: the distances, step after step
  const RL = L + W + 30 * z, RW = w - RL - 12 * z, rows = [[RED, `across (steep, k = ${fmt(ks)})`, fs], [GREEN, `along (gentle, k = ${fmt(kg)})`, fg]];
  const nb = 12, cyc = nb * 0.35 + 2, t = still ? cyc : sec % cyc, shown = Math.min(nb, Math.floor(t / 0.35) + 1), bw = RW / nb;
  rows.forEach(([col, title, fac], j) => {
    const top = T + j * (Hh / 2 + 6 * z), mid = top + Hh / 4 + 14 * z, A = Hh / 4 - 16 * z;
    text(g, title, RL, top + 2 * z, col, 12, z, 700);
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(RL, mid); g.lineTo(RL + RW, mid); g.stroke();
    for (let i = 0; i < shown; i++) {
      const v = fac ** i, d = clamp(v, -1.6, 1.6) / 1.6;
      g.fillStyle = Math.abs(v) > 1.6 ? 'rgba(220,38,38,.9)' : col === RED ? 'rgba(220,38,38,.55)' : 'rgba(22,163,74,.55)';
      g.fillRect(RL + i * bw + 2, Math.min(mid, mid - d * A), bw - 4, Math.abs(d) * A);
    }
    const last = fac ** (shown - 1);
    text(g, `× ${fmt(fac)} each step → ${fmt(last, 3)}`, RL, top + 17 * z, INK2, 11, z, 600);
  });
  text(g, 'distance from the bottom after each step (1 at the start)', RL, h - 16 * z, INK2, 11, z, 500);
  $('cap5').textContent = `Near the bottom at (${fmt(B0[0])}, ${fmt(B0[1])}) the ground curves by k = ${fmt(ks)} across and ${fmt(kg)} along. With η = ${fmtEta(eta)}: 1 − ${fmtEta(eta)} × ${fmt(ks)} = ${fmt(fs)} across, 1 − ${fmtEta(eta)} × ${fmt(kg)} = ${fmt(fg)} along. ${Math.abs(fs) >= 1 ? 'Across, the factor is beyond −1: the distance grows and the ball flies off.' : fs < 0 ? 'The negative factor flips the ball from side to side: the zig-zag.' : 'Both factors are positive: no zig-zag.'} It shrinks only while η < 2 ÷ ${fmt(ks)} = ${fmt(2 / ks, 3)}.`;
}

// 6: a line learns its points by walking down its error
const PTS = [[0.5, 1.6], [1.0, 1.5], [1.5, 2.6], [2.0, 2.4], [2.5, 3.3], [3.0, 3.1], [3.5, 4.2], [4.0, 3.9]];
const LX = new Float64Array(PTS.map(p => p[0])), LY = new Float64Array(PTS.map(p => p[1]));
const M0 = -0.6, B00 = 3.6, MR = [-1, 2.5], BR = [-1.5, 4.5];
// how sharply the error curves (the largest eigenvalue of its second derivatives) sets the learning rates
const mx = PTS.reduce((s, p) => s + p[0], 0) / PTS.length, mxx = PTS.reduce((s, p) => s + p[0] * p[0], 0) / PTS.length;
const KMAX = (2 * mxx + 2 + Math.sqrt((2 * mxx - 2) ** 2 + 16 * mx * mx)) / 2;
const LR = [0.3 / KMAX, 1.6 / KMAX, 2.15 / KMAX];
let lr = 1, lpath = [];
function rebuild6() { const a = Array.from(gd_line_path(LX, LY, M0, B00, LR[lr], 160)); lpath = []; for (let i = 0; i < a.length; i += 2) lpath.push([a[i], a[i + 1]]); }
let lineImg = null;
function ex6(sec) {
  const [g, w, h, z] = fig('ex6');
  // left: the points and the current line
  const pl = 30 * z, pt = 52 * z, pw = w * 0.46, ph = h - pt - 30 * z, PX = x => pl + pw * x / 4.5, PY = y => pt + ph - ph * y / 5;
  g.fillStyle = '#fafaf9'; g.fillRect(pl, pt, pw, ph); g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(pl, pt, pw, ph);
  // time along the path: slow first steps, then faster
  const n = lpath.length - 1, times = []; let acc = 0;
  for (let i = 0; i < n; i++) { times.push(acc); acc += i < 6 ? 0.45 : i < 20 ? 0.12 : 0.04; }
  const cyc = acc + 2.5, t = still ? cyc : sec % cyc;
  let k = 0; while (k < n && times[k + 1] !== undefined && times[k + 1] <= t) k++;
  if (t >= acc) k = n;
  const [m, b] = lpath[k], gE = Array.from(gd_line_grad(LX, LY, m, b)), E = gd_line_loss(LX, LY, m, b);
  g.save(); g.beginPath(); g.rect(pl, pt, pw, ph); g.clip();
  for (const [x, y] of PTS) { g.strokeStyle = 'rgba(234,88,12,.8)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(PX(x), PY(y)); g.lineTo(PX(x), PY(m * x + b)); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = ACC; g.lineWidth = 3; g.beginPath(); g.moveTo(PX(0), PY(b)); g.lineTo(PX(4.5), PY(m * 4.5 + b)); g.stroke();
  g.restore();
  for (const [x, y] of PTS) dot(g, PX(x), PY(y), z, '#fff', INK, 4.5);
  text(g, `y = ${fmt(m)}·x ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`, pl + 6 * z, pt + 18 * z, ACC, 13, z, 700);
  text(g, 'the points and the line', pl, pt - 10 * z, INK2, 12, z, 600);
  // right: the error over (m, b)
  const rl = pl + pw + 34 * z, rw = w - rl - 12 * z, rt = pt, rh = ph;
  const MX = v => rl + rw * (v - MR[0]) / (MR[1] - MR[0]), BY = v => rt + rh - rh * (v - BR[0]) / (BR[1] - BR[0]);
  if (!lineImg) {
    const N = 160, vals = Array.from(gd_line_grid(LX, LY, N, MR[0], MR[1], BR[0], BR[1]));
    lineImg = heatImage(vals, N, N, Math.min(...vals), Math.max(...vals));
  }
  g.drawImage(lineImg, rl, rt, rw, rh); g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(rl, rt, rw, rh);
  text(g, 'the error E over every (m, b)', rl, pt - 10 * z, INK2, 12, z, 600);
  text(g, 'slope m →', rl + rw, rt + rh + 16 * z, INK2, 11, z, 500, 'right');
  text(g, 'height b ↑', rl + 4 * z, rt + 14 * z, INK2, 11, z, 500);
  g.save(); g.beginPath(); g.rect(rl, rt, rw, rh); g.clip();
  g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); lpath.slice(0, k + 1).forEach(([a, c], i) => i ? g.lineTo(MX(a), BY(c)) : g.moveTo(MX(a), BY(c))); g.stroke();
  const gn = Math.hypot(gE[0] * rw / (MR[1] - MR[0]), gE[1] * rh / (BR[1] - BR[0])) || 1, al = Math.min(40 * z, gn * 0.1);
  if (k < n) arrow(g, MX(m), BY(b), MX(m) + gE[0] * rw / (MR[1] - MR[0]) / gn * al, BY(b) - gE[1] * rh / (BR[1] - BR[0]) / gn * al, BLUE, 2.5, z);
  g.restore();
  if (Math.abs(m) < 50 && Math.abs(b) < 50) ball(g, Math.min(Math.max(MX(m), rl), rl + rw), Math.min(Math.max(BY(b), rt), rt + rh), z, 6);
  const fly = Math.abs(m) > 8 || Math.abs(b) > 12;
  tag(g, fly ? `step ${k}: the error is ${fmt(E, 1)} and growing; the steps are too big` : `step ${k}: E = ${fmt(E, 3)} · ∂E/∂m = −(2/n)·Σ x·r = ${fmt(gE[0])} · ∂E/∂b = −(2/n)·Σ r = ${fmt(gE[1])}`, 10 * z, 16 * z, fly ? RED : INK, 12, z);
  $('cap6').textContent = `Learning rate ${fmt(LR[lr], 3)}. The error curves by up to k = ${fmt(KMAX)} here, so steps shrink only while η < 2 ÷ ${fmt(KMAX)} = ${fmt(2 / KMAX, 3)}. ${lr === 0 ? 'Small steps: safe, but the line is still far off after 160 of them.' : lr === 1 ? 'The line swings into place; the last part creeps along the long valley of the error.' : 'Too big: every step overshoots by more, the line whips about, and the error explodes.'}`;
}
for (const btn of document.querySelectorAll('[data-lr]')) btn.addEventListener('click', () => {
  lr = +btn.dataset.lr; rebuild6();
  for (const b of document.querySelectorAll('[data-lr]')) b.classList.toggle('secondary', +b.dataset.lr !== lr);
  lr6t = performance.now() / 1000; ex6(0);
});
let lr6t = 0;

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
for (const id of ['stage', 'ideaCanvas', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6']) io.observe($(id));
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6: s => ex6(s - lr6t) };
function refigs(sec = performance.now() / 1000) { for (const id in FIGS) if (onScreen.has(id) || still) FIGS[id](still ? 1e3 : sec); }
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  if (playing) {
    at += dt / stepDur(ai);
    if (at >= 1) { at = 0; ai++; if (ai >= path.length - 1) { ai = path.length - 1; playing = false; } }
    if (onScreen.has('stage') || !playing) drawStage();
  }
  if (onScreen.has('ideaCanvas') && !still) ideaFig(dt);
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

// ---------- Try this ----------
function setup(k, p, e, opts = {}) {
  setKind(k, false); p0 = p.slice(); setEta(e, false);
  arrows = !!opts.arrows; $('arrows').checked = arrows;
  rebuild(); drawStage(); refigs();
}
const TRY = [
  () => setup(0, [-2.4, 1.8], 0.3),
  () => setup(0, [-2.4, 1.8], 2.1),
  () => setup(1, [-2.6, 0.4], 0.3),
  () => setup(2, [2.6, -2.6], 0.6),
  () => setup(kind, p0, eta, { arrows: true }),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

setKind(kind, false); setEta(eta, false); rebuild(); rebuild1(); rebuild6();
drawStage(); ideaFig();
for (const id in FIGS) FIGS[id](still ? 1e3 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => { drawStage(); ideaFig(); refigs(); }).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'η stays the same all the way. As the ball nears the bottom of the bowl, its steps will…', options: [
      { label: 'stay the same length', why: 'A step is η times the slope, and the slope shrinks as the ground flattens. So the steps get shorter.' },
      { label: 'get shorter', right: true, why: 'A step is η times the slope. Near the bottom the ground flattens, so the same η gives a smaller step.' },
      { label: 'get longer', why: 'The ground flattens towards the bottom, and a step is η times the slope: the steps get shorter.' }] },
    { prompt: 'On the bowl, the slope at distance d from the bottom is d. With η = 2.1 one step moves the ball 2.1 × d towards the bottom. It lands…', options: [
      { label: 'at the bottom', why: 'That takes a step of exactly d, which is η = 1. A step of 2.1 × d overshoots to 1.1 × d on the other side.' },
      { label: 'on the other side, further away than it started', right: true, why: '2.1 × d carries it past the bottom to 1.1 × d on the other side. Every step puts it 1.1 times further out.' },
      { label: 'on the other side, but closer than it started', why: 'That is what an η between 1 and 2 does. At 2.1 it lands 1.1 × d away, further than the d it started with.' }] },
    { prompt: 'In a long narrow valley the ground is steep across and gentle along. The ball’s path to the bottom will…', options: [
      { label: 'run straight down the valley floor', why: 'The gradient points the steepest way, which is mostly across the valley. So the ball zig-zags from wall to wall.' },
      { label: 'zig-zag from wall to wall while it creeps along', right: true, why: 'The steepest way down is mostly across the valley, so each step overshoots the floor and only edges along it.' },
      { label: 'go in a straight line to the lowest point', why: 'The gradient does not point at the bottom. It points across the contour lines, here mostly across the valley: a zig-zag.' }] },
    { prompt: 'The ball starts in a corner of the hills, next to a shallow pit. A deeper pit is not far away. The ball ends up…', options: [
      { label: 'in the deepest pit', why: 'It only feels the ground under its feet, and that slopes into the shallow pit beside it.' },
      { label: 'in the shallow pit near it', right: true, why: 'Gradient descent only knows the ground under its feet: it finds a bottom, not the lowest one.' },
      { label: 'between the two pits', why: 'Between two pits is a ridge, and the ground slopes away from it on both sides. The ball settles in the shallow pit near it.' }] },
    { prompt: 'A downhill arrow is drawn at every spot. Where an arrow meets a contour line (a line of equal height), it will…', options: [
      { label: 'run along the line', why: 'Along a contour line the height does not change, so that way is neither up nor down. The arrows cross at a right angle.' },
      { label: 'cross it at a right angle', right: true, why: 'Along the line the height stays the same, so the steepest way down has no part along it.' },
      { label: 'cross it at any angle', why: 'Any slant along the line would be wasted, since the height does not change that way. The arrows cross at a right angle.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from descent.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4, n = v => String(r4(v)).replace('-', '−'), NF = v => new Float64Array(v);
  const g1 = gd_grad(0, -2.4, 1.8), s1 = gd_path(0, -2.4, 1.8, 0.3, 1), h0 = gd_height(0, -2.4, 1.8), h1 = gd_height(0, s1[2], s1[3]);
  const X = NF([1, 2]), Y = NF([2, 4]), g2 = gd_line_grad(X, Y, 0, 0), s2 = gd_line_path(X, Y, 0, 0, 0.1, 1), e0 = gd_line_loss(X, Y, 0, 0), e1 = gd_line_loss(X, Y, s2[2], s2[3]);
  const s3 = gd_path(0, 2, -1, 2.5, 1), k0 = gd_height(0, 2, -1), k1 = gd_height(0, s3[2], s3[3]);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'One step on the bowl, from (−2.4, 1.8) with η = 0.3', intro: `The bowl is f(x, y) = (x·x + y·y) ÷ 2. Its slope in the x direction is x, and its slope in the y direction is y. The height at the start is ${n(h0)}.`, steps: [
      { text: '∂f/∂x at x = −2.4:', answer: r4(g1[0]), explain: 'Negative: walking east from here, the ground falls.' },
      { text: '∂f/∂y at y = 1.8:', answer: r4(g1[1]), explain: 'So the gradient is (−2.4, 1.8). It points uphill, straight away from the bottom at (0, 0).' },
      { text: 'New x = x − η × ∂f/∂x = −2.4 − 0.3×(−2.4) =', answer: r4(s1[2]), explain: 'Minus a negative: x moves east, which is downhill.' },
      { text: 'New y = y − η × ∂f/∂y = 1.8 − 0.3×1.8 =', answer: r4(s1[3]), explain: 'Both numbers are now 0.7 of what they were: 1 − η.' },
      { text: 'The height at the new spot, (1.68² + 1.26²) ÷ 2 =', answer: r4(h1), explain: `Down from ${n(h0)}. Press "Show me" on the first Try this above to watch this very step.` }] },
    { kind: 'completion', title: 'One step of learning: the line y = m·x + b and the points (1, 2) and (2, 4)', intro: `Start from m = 0 and b = 0, with η = 0.1. The line lies flat at height 0, so the misses r are 2 and 4, and the error E (the average squared miss) is ${n(e0)}. The slopes are ∂E/∂m = −(2/n)·Σ x·r and ∂E/∂b = −(2/n)·Σ r, with n = 2 points.`, steps: [
      { text: '∂E/∂m = −(2/2) × (1×2 + 2×4) =', answer: r4(g2[0]), given: true, explain: 'Each miss times its x, added up, with the minus sign in front.' },
      { text: '∂E/∂b = −(2/2) × (2 + 4) =', answer: r4(g2[1]), hint: 'Add the two misses, then put the minus sign in front.', explain: 'Both slopes are negative: raising m or raising b lowers the error.' },
      { text: 'New m = m − η × ∂E/∂m:', answer: r4(s2[2]), hint: '0 − 0.1 × (−10). Minus a negative is a plus.', explain: 'The line tilts upwards.' },
      { text: 'New b = b − η × ∂E/∂b:', answer: r4(s2[3]), hint: '0 − 0.1 × (−6).', explain: `The line is now y = ${n(s2[2])}·x + ${n(s2[3])}. Its misses are 0.4 and 1.4, and the error has dropped from ${n(e0)} to ${n(e1)} in one step.` }] },
    { kind: 'independent', title: 'A giant step on the bowl: from (2, −1) with η = 2.5', intro: `The same bowl, with slopes x and y. The height at the start is ${n(k0)}.`, steps: [
      { text: 'New x:', answer: r4(s3[2]), hint: 'x − η × ∂f/∂x, and ∂f/∂x is just x: 2 − 2.5×2.', explain: 'Past the bottom, and out the other side.' },
      { text: 'New y:', answer: r4(s3[3]), hint: '−1 − 2.5×(−1).', explain: `The ball has jumped across the bottom to (${n(s3[2])}, ${n(s3[3])}).` },
      { text: 'The height at the new spot:', answer: r4(k1), tol: 0.01, hint: '(x·x + y·y) ÷ 2, with the new x and y.', explain: `(9 + 2.25) ÷ 2. Higher than the ${n(k0)} it started at: on this bowl, with η above 2, every step lands further out than the one before.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the landscape buttons, the slider and the checkbox are shared as controls;
// where the ball was dropped, the learning rate and the line figure's rate live here
share(() => ({ kind, p: p0, eta, lr }), s => {
  const p = nums(s?.p, 2);
  if (!p || p.length !== 2 || p.some(v => Math.abs(v) > LIM)) return;
  if (![0, 1, 2].includes(s.kind) || typeof s.eta !== 'number' || !(s.eta >= 0.01 && s.eta <= 2.5)) return;
  setKind(s.kind, false); p0 = p.slice(); setEta(s.eta, false);
  if ([0, 1, 2].includes(s.lr) && s.lr !== lr) { lr = s.lr; rebuild6(); for (const b of document.querySelectorAll('[data-lr]')) b.classList.toggle('secondary', +b.dataset.lr !== lr); }
  rebuild(); drawStage(); refigs();
});
