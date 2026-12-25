// Limits: a curve near a point a, a tolerance band around a target height L, and the window around a that
// keeps the curve inside the band (or the news that no window does). Maths: pkg/lilavati.js (limits.rs).
// The step figures build each idea on screen: Zeno's halfway walk adding up, x closing in from both sides with
// the division worked out, a value at a that changes nothing, the window narrowing until no red is left,
// a jump and a wobble that fail every band, and a line through two points turning into the slope at one.
import init, { limits_f, limits_info, limits_parts, limits_window, limits_zeno, limits_zeno_steps, limits_wobble_peak, limits_base, limits_secant, limits_tangent } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one meaning: blue is the target L and its band, amber the window around a, red is curve outside
// the band, purple comes from the left and teal from the right
const INK = '#1c1917', INK2 = '#57534e', BLUE = '#2563eb', AMBER = '#b45309', RED = '#dc2626', LEFT = '#7c3aed', RIGHT = '#0f766e';
const BAND = 'rgba(37,99,235,.13)', WIN = 'rgba(217,119,6,.17)';
const PI = Math.PI;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
// numbers the way people write them: a real minus sign, p digits after the point (more for very small numbers)
function fmt(v, p = 4) {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a < 1e-12) return '0';
  const d = a >= 1 ? p : Math.min(10, p + Math.ceil(-Math.log10(a)) - 1);
  let s = v.toFixed(d);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return +s === 0 ? '0' : s.replace('-', '−');
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).split('').map(d => SUP[+d]).join('');

// ---------- the functions ----------
const INFO = [0, 1, 2, 3, 4].map(k => { const [a, L, left, right, fa, W, ylo, yhi] = limits_info(k); return { a, L, left, right, fa, W, ylo, yhi }; });
const hasL = k => Number.isFinite(INFO[k].L);
const DEF_L = k => (hasL(k) ? INFO[k].L : k === 2 ? 1.5 : 0);
const FORMULA = ['(x·x − 1) ÷ (x − 1)', 'sin(x) ÷ x', 'the jump', 'sin(1 ÷ x)', 'x·sin(1 ÷ x)'];
const NOTE = [
  'Away from x = 1 this curve is the straight line x + 1, because x·x − 1 = (x − 1)·(x + 1). At x = 1 the division is 0 ÷ 0, so one point is missing (the open dot).',
  'x is an angle in radians. For a small angle, sin(x) is almost x itself, so the ratio is almost 1. At x = 0 it is 0 ÷ 0.',
  'Before x = 2 the height is x ÷ 2; from 2 on it is x ÷ 2 + 1. The filled dot is the value at 2. The open dot is where the left part was heading.',
  'As x nears 0, 1 ÷ x races off, and its sine swings between −1 and 1 faster and faster. Near 0 the swings are too tight to draw apart.',
  'The same wobble, times x. Since sin is never beyond −1 and 1, the curve is never further from 0 than x is.',
];
const EPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];
const memo = new Map();
// the widest window (δ) that keeps function k within eps of l; 0 when there is none
function win(k, l, eps) {
  const key = `${k}|${l}|${eps}`;
  if (!memo.has(key)) { if (memo.size > 400) memo.clear(); memo.set(key, limits_window(k, l, eps, INFO[k].W)); }
  return memo.get(key);
}

// ---------- state ----------
let kind = 0, epsI = 0, Lt = 2, u = 0.55, auto = !still, Zc = 1;
// how far the picture zooms in on (a, L): enough to keep the band easy to see. When no window works it stays at
// the zoom of the last challenge that had a reply, so the curve that escapes the band stays in view.
function zoomFor(k, e) {
  let j = e; while (j > 0 && !(win(k, Lt, EPS[j]) > 0)) j--;
  return win(k, Lt, EPS[j]) > 0 ? Math.max(1, 0.07 * (INFO[k].yhi - INFO[k].ylo) / EPS[j]) : 1;
}
const xNow = () => INFO[kind].a + u * INFO[kind].W / Zc;

// ---------- drawing helpers ----------
// a figure's 2D context, cleared; z makes writing bigger when the canvas is shown small (phones)
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
const vis = id => { const r = $(id).getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40; };
const cap = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function text(g, s, x, y, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left';
}
function tag(g, s, x, y, col, size, z, align = 'left', weight = 600) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, lx = clamp(align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, 4, g.canvas.width - w - 4);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.32);
  text(g, s, lx, y, col, size, z, weight);
}
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g, x, y, r, col = INK) => { g.fillStyle = '#fff'; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); };
function line(g, x1, y1, x2, y2, col, lw = 2, dash = null) {
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
}
// a mapping from (x, y) to the canvas, for the box [L, R] × [T, B]
function frameOf(L, R, T, B, x0, x1, y0, y1) {
  return { X: x => L + (R - L) * (x - x0) / (x1 - x0), Y: y => B - (B - T) * (y - y0) / (y1 - y0), L, R, T, B, x0, x1, y0, y1 };
}
const inFrame = (g, f, draw) => { g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip(); draw(); g.restore(); };
function niceStep(span, target) { const r = span / target, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
// a light grid with numbers on both axes, and the names of the axes
function grid(g, f, z, nx, ny, xName = 'x', yName = 'f(x)', size = 12) {
  const sx = niceStep(f.x1 - f.x0, nx), sy = niceStep(f.y1 - f.y0, ny), dec = s => Math.max(0, -Math.floor(Math.log10(s) + 1e-9));
  for (let x = Math.ceil(f.x0 / sx - 1e-9) * sx; x <= f.x1 + sx * 1e-6; x += sx) {
    line(g, f.X(x), f.T, f.X(x), f.B, Math.abs(x) < sx * 1e-6 ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,.07)', 1);
    text(g, fmt(x, dec(sx)), f.X(x), f.B + (size + 4) * z, INK2, size, z, 500, 'center');
  }
  for (let y = Math.ceil(f.y0 / sy - 1e-9) * sy; y <= f.y1 + sy * 1e-6; y += sy) {
    line(g, f.L, f.Y(y), f.R, f.Y(y), Math.abs(y) < sy * 1e-6 ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,.07)', 1);
    text(g, fmt(y, dec(sy)), f.L - 5, f.Y(y) + size * z * 0.35, INK2, size, z, 500, 'right');
  }
  if (xName) text(g, xName, f.R - 4, f.B - 6, INK2, size, z, 600, 'right');
  if (yName) text(g, yName, f.L + 6, f.T + size * z, INK2, size, z, 600);
}
// function k over the frame. The two sides of a are drawn apart, so nothing is joined across a. The wobbles are
// sampled evenly in 1 ÷ x, and where one swing is narrower than 3 pixels the region they fill is drawn solid.
function plot(g, f, k, col, lw) {
  const a = INFO[k].a, { x0, x1 } = f, ppu = (f.R - f.L) / (x1 - x0);
  inFrame(g, f, () => {
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineJoin = 'round';
    if (k >= 3) {
      const xc = Math.sqrt(3 / (2 * PI * ppu)), e = Math.min(xc, Math.max(-x0, x1));
      g.beginPath();
      if (k === 3) g.rect(f.X(-e), f.Y(1), f.X(e) - f.X(-e), f.Y(-1) - f.Y(1));
      else for (const s of [-1, 1]) { g.moveTo(f.X(0), f.Y(0)); g.lineTo(f.X(s * e), f.Y(e)); g.lineTo(f.X(s * e), f.Y(-e)); g.closePath(); }
      g.fill();
      for (const s of [-1, 1]) {
        const far = s < 0 ? -x0 : x1; if (!(far > xc)) continue;
        const t0 = 1 / far, t1 = 1 / xc, m = Math.min(6000, Math.ceil((t1 - t0) / 0.1) + 2);
        g.beginPath();
        for (let i = 0; i <= m; i++) { const x = s / (t0 + (t1 - t0) * i / m), y = limits_f(k, x); i ? g.lineTo(f.X(x), f.Y(y)) : g.moveTo(f.X(x), f.Y(y)); }
        g.stroke();
      }
      return;
    }
    for (const [s0, s1] of [[x0, Math.min(x1, a)], [Math.max(x0, a), x1]]) {
      if (!(s1 > s0)) continue;
      const m = Math.max(8, Math.round((f.X(s1) - f.X(s0)) / 2)), tiny = (s1 - s0) * 1e-9;
      g.beginPath();
      for (let i = 0; i <= m; i++) {
        let x = s0 + (s1 - s0) * i / m; if (x === a) x += s0 === a ? tiny : -tiny;
        const y = limits_f(k, x); i ? g.lineTo(f.X(x), f.Y(y)) : g.moveTo(f.X(x), f.Y(y));
      }
      g.stroke();
    }
  });
}
// the same curve in red, only where it is between xa and xb and outside the band l ± eps
function plotOut(g, f, k, l, eps, xa, xb, lw) {
  const L = Math.max(f.L, f.X(xa)), R = Math.min(f.R, f.X(xb));
  if (!(R > L)) return;
  for (const [t, b] of [[f.T, f.Y(l + eps)], [f.Y(l - eps), f.B]]) {
    if (!(b > t)) continue;
    g.save(); g.beginPath(); g.rect(L, t, R - L, b - t); g.clip(); plot(g, f, k, RED, lw); g.restore();
  }
}
// the gap in the curve (an open dot) and, for the jump, the value at a (a filled dot)
function marks(g, f, k, z, r = 4.5) {
  const i = INFO[k], ok = y => y > f.y0 && y < f.y1;
  if (k === 2) { if (ok(i.left)) ring(g, f.X(i.a), f.Y(i.left), r * z); if (ok(i.fa)) dot(g, f.X(i.a), f.Y(i.fa), r * z, INK); }
  else if (hasL(k) && ok(i.L)) ring(g, f.X(i.a), f.Y(i.L), r * z);
}
function band(g, f, l, eps, strong = true) {
  inFrame(g, f, () => {
    const t = f.Y(l + eps), b = f.Y(l - eps);
    if (strong) { g.fillStyle = BAND; g.fillRect(f.L, t, f.R - f.L, b - t); }
    line(g, f.L, t, f.R, t, strong ? BLUE : 'rgba(37,99,235,.4)', strong ? 1.5 : 1); line(g, f.L, b, f.R, b, strong ? BLUE : 'rgba(37,99,235,.4)', strong ? 1.5 : 1);
    if (strong) line(g, f.L, f.Y(l), f.R, f.Y(l), BLUE, 1.5, [6, 5]);
  });
}
function windowBox(g, f, a, d, fill = true) {
  inFrame(g, f, () => {
    const l = f.X(a - d), r = f.X(a + d);
    if (fill) { g.fillStyle = WIN; g.fillRect(l, f.T, r - l, f.B - f.T); }
    line(g, l, f.T, l, f.B, AMBER, 1.5, fill ? null : [5, 4]); line(g, r, f.T, r, f.B, AMBER, 1.5, fill ? null : [5, 4]);
  });
}

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F = null;   // the stage's mapping, for dragging
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2), i = INFO[kind], eps = EPS[epsI];
  c.clearRect(0, 0, W, H);
  const hw = i.W / Zc;
  const f = F = frameOf(54 * z, W - 16, 14 * z, H - 40 * z, i.a - hw, i.a + hw, Lt + (i.ylo - Lt) / Zc, Lt + (i.yhi - Lt) / Zc);
  grid(c, f, z, z > 1.5 ? 5 : 8, 5, kind === 1 ? 'x (radians)' : 'x', '');
  const d = win(kind, Lt, eps);
  band(c, f, Lt, eps);
  if (d > 0) windowBox(c, f, i.a, d); else windowBox(c, f, i.a, hw * 0.3, false);
  plot(c, f, kind, INK, 2.6);
  if (!(d > 0)) plotOut(c, f, kind, Lt, eps, i.a - hw * 0.3, i.a + hw * 0.3, 3.4);
  marks(c, f, kind, z);
  // your x: a handle on the bottom line, the point on the curve, and guides to both axes
  const x = xNow(), y = limits_f(kind, x), col = x < i.a ? LEFT : x > i.a ? RIGHT : INK2;
  const py = Number.isFinite(y) ? clamp(f.Y(y), f.T, f.B) : f.T + (f.B - f.T) * 0.5;
  line(c, f.X(x), f.B, f.X(x), py, col, 1.5, [4, 4]);
  if (Number.isFinite(y)) { line(c, f.L, py, f.X(x), py, col, 1.5, [4, 4]); dot(c, f.X(x), py, 5.5 * z, col); }
  c.fillStyle = hot || drag ? col : '#fff'; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(f.X(x), f.B, 8 * z, 0, 7); c.fill(); c.stroke();
  // the labels: the band on the right, the window on top, the value at x by its point
  const by = f.Y(Lt + eps) - 7 * z > f.T + 30 * z ? f.Y(Lt + eps) - 7 * z : Math.min(f.B - 8 * z, f.Y(Lt - eps) + 16 * z);
  tag(c, `within ${fmt(eps)} of L = ${fmt(Lt, 2)}`, u > 0 ? f.L + 8 : f.R - 6, by, BLUE, 12.5, z, u > 0 ? 'left' : 'right', 700);   // on the side away from x
  tag(c, d > 0 ? (d >= i.W ? 'the window: the whole picture' : `the window: within ${fmt(d, 3)} of a = ${fmt(i.a)}`) : 'no window works: red is outside the band', f.X(i.a), f.T + 15 * z, d > 0 ? AMBER : RED, 12.5, z, 'center', 700);
  const lab = Number.isFinite(y) ? `f(${fmt(x, 4)}) = ${fmt(y, 4)}` : `x = a: ${kind <= 1 ? '0 ÷ 0, ' : ''}no value`;
  const inward = u > 0.45 || (u < 0 && u > -0.45);   // the label stays on x's own half of the picture
  tag(c, lab, f.X(x) + (inward ? -10 : 10) * z, clamp(py + (py < (f.T + f.B) / 2 ? 24 : -14) * z, f.T + 34 * z, f.B - 12 * z), col, 12.5, z, inward ? 'right' : 'left', 700);
  return [d, x, y];
}
function readout() {
  const [d, x, y] = drawStage(), i = INFO[kind], eps = EPS[epsI];
  $('say').innerHTML = d > 0
    ? `Within <b>${fmt(eps)}</b> of ${fmt(Lt, 2)}? Yes: every x within <b>${fmt(d, 3)}</b> of ${fmt(i.a)} does it.`
    : `Within <b>${fmt(eps)}</b> of ${fmt(Lt, 2)}? <b>No window works</b>: so the limit is not ${fmt(Lt, 2)}.`;
  $('epsVal').textContent = fmt(eps); $('tgtVal').textContent = fmt(Lt, 2);
  $('tA').textContent = `a = ${fmt(i.a)}`;
  $('tBand').textContent = `${fmt(Lt, 2)} ± ${fmt(eps)}`;
  $('tWin').textContent = d > 0 ? `${fmt(i.a)} ± ${fmt(d, 3)}` : 'none';
  $('tX').textContent = fmt(x, 5);
  $('tF').textContent = Number.isFinite(y) ? fmt(y, 5) : kind <= 1 ? '0 ÷ 0: no value' : 'no value';
  $('tOff').textContent = Number.isFinite(y) ? `${fmt(Math.abs(y - Lt), 3)}: ${Math.abs(y - Lt) < eps ? 'inside' : 'outside'}` : '–';
  const note = NOTE[kind] + (hasL(kind) ? ` Its limit at ${fmt(i.a)} is ${fmt(i.L)}.` : ` It has no limit at ${fmt(i.a)}.`);
  if ($('note').textContent !== note) $('note').textContent = note;
  const rs = hasL(kind) ? 'Put L back on the limit' : `Put L back on ${fmt(DEF_L(kind))}`;
  if ($('reset').textContent !== rs) $('reset').textContent = rs;
}

// ---------- the controls ----------
let autoT = 0;
function setEps(k) { epsI = clamp(Math.round(k), 0, EPS.length - 1); $('eps').value = epsI; }
function setL(v) { const i = INFO[kind]; Lt = clamp(Math.round(v * 20) / 20, i.ylo, i.yhi); $('target').value = Lt; }
function setAuto(on) { auto = on; $('auto').textContent = on ? '■ Stop' : '▶ Shrink the band'; if (on) { autoT = 0; setEps(0); } }
function useKind(k) {
  kind = clamp(k | 0, 0, 4); $('kind').value = String(kind);
  const i = INFO[kind], t = $('target'); t.min = i.ylo; t.max = i.yhi; setL(DEF_L(kind));
  if (kind === 2) $('noCase').value = '0'; if (kind === 3) $('noCase').value = '1';
  Zc = zoomFor(kind, epsI);
}
$('eps').addEventListener('input', () => { setAuto(false); setEps(+$('eps').value); readout(); });
$('target').addEventListener('input', () => { setAuto(false); setL(+$('target').value); readout(); });
$('auto').addEventListener('click', () => setAuto(!auto));
$('kind').addEventListener('change', () => { const k = +$('kind').value | 0; if (k !== kind) useKind(k); readout(); });
$('reset').addEventListener('click', () => { setL(DEF_L(kind)); readout(); });

// dragging x: grab the dot on the bottom line or its dashed line
let hot = false, drag = false;
function toCanvas(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; }
function near(e) { if (!F) return false; const [x] = toCanvas(e); return Math.abs(x - F.X(xNow())) < Math.max(30, 26 * cv.width / (cv.clientWidth || cv.width)); }
cv.addEventListener('pointerdown', e => { if (!near(e)) return; drag = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); });
cv.addEventListener('pointermove', e => {
  if (!drag) { const h = near(e); if (h !== hot) { hot = h; cv.classList.toggle('grab', h); } return; }
  const [x] = toCanvas(e);
  u = clamp((x - (F.L + F.R) / 2) / ((F.R - F.L) / 2), -0.97, 0.97);
  if (Math.abs(u) < 0.012) u = 0;   // let x sit exactly on a
  readout();
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = false; });

// ---------- step figures ----------
// 1: Zeno's walk: each step half of what is left; the totals close in on 1 and enter the reader's tolerance for good
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), eps = EPS[epsI], need = limits_zeno_steps(eps), N = clamp(need + 2, 6, 12), sums = Array.from(limits_zeno(N));
  const per = 0.85, cyc = N * per + 3, t = still ? cyc : sec % cyc, k = Math.min(N, Math.floor(t / per) + 1), p = k < N || t < N * per ? ease((t - (k - 1) * per) / (per * 0.6)) : 1;
  const X = v => 30 * z + (w - 60 * z) * v, ry = 92 * z, rh = 22 * z;
  // the road, the wall and the reader's tolerance next to the wall
  g.fillStyle = BAND; g.fillRect(X(Math.max(0, 1 - eps)), ry - 10 * z, X(1) - X(Math.max(0, 1 - eps)), rh + 20 * z);
  g.fillStyle = '#f5f5f4'; g.fillRect(X(0), ry, X(1) - X(0), rh);
  const pos = lerp(k > 1 ? sums[k - 2] : 0, sums[k - 1], p);
  for (let i = 0; i < k; i++) {
    const x0 = X(i ? sums[i - 1] : 0), x1 = X(i === k - 1 ? pos : sums[i]);
    g.fillStyle = i % 2 ? '#a8a29e' : '#57534e'; g.fillRect(x0, ry, x1 - x0, rh);
    const s = `1/${2 ** (i + 1)}`; g.font = `700 ${Math.round(12 * z)}px system-ui`;
    if (i < k - 1 || p > 0.9) if (g.measureText(s).width < X(sums[i]) - X(i ? sums[i - 1] : 0) - 6) text(g, s, (X(i ? sums[i - 1] : 0) + X(sums[i])) / 2, ry + rh / 2 + 4.5 * z, '#fff', 12, z, 700, 'center');
  }
  line(g, X(1), ry - 14 * z, X(1), ry + rh + 14 * z, INK, 4);
  dot(g, X(pos), ry + rh / 2, 6 * z, '#fff'); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(X(pos), ry + rh / 2, 6 * z, 0, 7); g.stroke();
  text(g, 'start', X(0), ry + rh + 16 * z, INK2, 12, z, 600);
  text(g, 'the wall', X(1), ry + rh + 30 * z, INK, 12, z, 700, 'right');
  text(g, `within ${fmt(eps)} of the wall`, X(1) - 4, ry - 16 * z, BLUE, 12, z, 700, 'right');
  // the totals, step by step, against the line at 1
  const f = frameOf(44 * z, w - 20 * z, ry + rh + 50 * z, h - 40 * z, 0.4, N + 0.6, 0.4, 1.06);
  inFrame(g, f, () => { g.fillStyle = BAND; g.fillRect(f.L, f.Y(1 + eps), f.R - f.L, f.Y(1 - eps) - f.Y(1 + eps)); });
  line(g, f.L, f.Y(1), f.R, f.Y(1), BLUE, 1.5, [6, 5]);
  line(g, f.L, f.B, f.R, f.B, 'rgba(0,0,0,.3)', 1); line(g, f.L, f.T, f.L, f.B, 'rgba(0,0,0,.3)', 1);
  text(g, '1', f.L - 5, f.Y(1) + 4 * z, BLUE, 12, z, 700, 'right'); text(g, '½', f.L - 5, f.Y(0.5) + 4 * z, INK2, 12, z, 600, 'right');
  for (let i = 1; i <= N; i++) text(g, String(i), f.X(i), f.B + 15 * z, INK2, 11.5, z, 600, 'center');
  text(g, 'steps taken →', f.R, f.B + 31 * z, INK2, 11, z, 500, 'right');
  text(g, 'total walked so far', f.R - 4, f.B - 8 * z, INK2, 11, z, 600, 'right');
  for (let i = 0; i < k - (p > 0.9 ? 0 : 1); i++) {
    line(g, f.X(i + 1), f.Y(sums[i]), f.X(i + 1), f.Y(1), 'rgba(28,25,23,.25)', 1.5);
    dot(g, f.X(i + 1), f.Y(sums[i]), 4.2 * z, INK);
  }
  if (need <= N && k >= need) { line(g, f.X(need), f.T + 10 * z, f.X(need), f.B, BLUE, 1.2, [3, 3]); }
  const terms = k <= 4 ? Array.from({ length: k }, (_, i) => `1/${2 ** (i + 1)}`).join(' + ') : `1/2 + 1/4 + … + 1/${2 ** k}`;
  tag(g, `after ${k} step${k > 1 ? 's' : ''}: ${terms} = ${fmt(sums[k - 1], 6)}`, 12 * z, 20 * z, INK, 13.5, z);
  tag(g, `still to go: 1 ÷ 2${sup(k)} = ${fmt(1 - sums[k - 1], 3)}${k >= need ? `, less than ${fmt(eps)} from here on` : `, not yet less than ${fmt(eps)}`}`, 12 * z, 40 * z, k >= need ? BLUE : INK2, 13, z);
  cap('cap1', `Your ε above is ${fmt(eps)}. The gap to the wall halves at every step: from step ${need} on it is smaller than ${fmt(eps)} and it never grows back. Pick a smaller ε above and it only takes more steps.`);
}

// 2: x closes in on a from the left and from the right, ten times closer each row, with the division worked out
const DIST = [1, 0.5, 0.1, 0.01, 0.001];
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), i = INFO[kind], R = DIST.length, per = 1.5, cyc = R * per + 3.5, t = still ? cyc : sec % cyc, k = Math.min(R, Math.floor(t / per) + 1), done = t >= R * per;
  const rowH = 21 * z, tabH = (R + 1) * rowH + 8 * z, T = 76 * z, B = h - tabH - 42 * z;
  // the curve near a, with the dots so far
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= 80; j++) { const y = limits_f(kind, i.a - 1.25 + 2.5 * j / 80 + 1e-7); if (Number.isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  const pad = (hi - lo) * 0.18 || 0.5, f = frameOf(46 * z, w - 14 * z, T, B, i.a - 1.25, i.a + 1.25, lo - pad, hi + pad);
  grid(g, f, z, 5, 3, 'x', '', 11);
  plot(g, f, kind, INK, 2.2); marks(g, f, kind, z, 4);
  const val = (s, r) => limits_f(kind, i.a + s * DIST[r]);
  for (let r = 0; r < k; r++) for (const s of [-1, 1]) dot(g, f.X(i.a + s * DIST[r]), f.Y(val(s, r)), (r === k - 1 && !done ? 6 : 4) * z, s < 0 ? LEFT : RIGHT);
  // the table: left side and right side
  const ty = B + 46 * z, cx = [w * 0.03, w * 0.52];
  [['from the left', LEFT], ['from the right', RIGHT]].forEach(([name, col], s) => {
    text(g, name, cx[s], ty, col, 12.5, z, 700);
    text(g, 'x', cx[s] + w * 0.25, ty, INK2, 12, z, 600, 'right'); text(g, 'f(x)', cx[s] + w * 0.45, ty, INK2, 12, z, 600, 'right');
    for (let r = 0; r < k; r++) {
      const sg = s ? 1 : -1, y = ty + (r + 1) * rowH, cur = r === k - 1 && !done;
      if (cur) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(cx[s] - 4, y - rowH * 0.72, w * 0.46 + 8, rowH); }
      text(g, fmt(i.a + sg * DIST[r], 4), cx[s] + w * 0.25, y, col, 13, z, 600, 'right');
      text(g, fmt(val(sg, r), 7), cx[s] + w * 0.45, y, col, 13, z, 700, 'right');
    }
  });
  // the working for the newest row, on the right-hand side
  const x = i.a + DIST[k - 1], [top, bot] = Array.from(limits_parts(kind, x)), xs = fmt(x, 4);
  const work = kind === 0 ? `x = ${xs}:  (${xs}·${xs} − 1) ÷ (${xs} − 1)` : kind === 1 ? `x = ${xs}:  sin(${xs}) ÷ ${xs}` : `x = ${xs}, which is ${fmt(DIST[k - 1])} to the right of a = ${fmt(i.a)}`;
  tag(g, work, 12 * z, 20 * z, RIGHT, 13, z);
  tag(g, kind <= 1 ? `= ${fmt(top, 5)} ÷ ${fmt(bot, 4)} = ${fmt(top / bot, 7)}` : `f(x) = ${fmt(limits_f(kind, x), 7)}`, 12 * z, 40 * z, RIGHT, 13, z, 'left', 700);
  const end = hasL(kind) ? `both sides settle on ${fmt(i.L)}: the limit` : kind === 2 ? `left settles on ${fmt(i.left)}, right on ${fmt(i.right)}: no limit` : 'the values keep swinging: no limit';
  tag(g, done ? end : kind <= 1 ? 'top and bottom both shrink towards 0; watch their ratio' : 'will the values settle on one number?', 12 * z, 60 * z, done ? (hasL(kind) ? BLUE : RED) : INK2, 12.5, z, 'left', done ? 700 : 600);
  cap('cap2', `Your curve, ${FORMULA[kind]}, near a = ${fmt(i.a)}. Each row puts x closer to a: 1, 0.5, 0.1, 0.01 and 0.001 away. Purple comes from the left, teal from the right. x never is a.`);
}

// 3: put any value at a: the dots sliding in along the curve still arrive at the same height
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), k = hasL(kind) ? kind : 0, i = INFO[k];
  const v = lerp(i.ylo, i.yhi, 0.06 + 0.88 * clamp(+$('fa').value / 100));
  $('faVal').textContent = fmt(v, 2);
  const f = frameOf(44 * z, w - 14 * z, 66 * z, h - 30 * z, i.a - i.W, i.a + i.W, i.ylo, i.yhi);
  grid(g, f, z, 6, 4, 'x', '', 11);
  line(g, f.L, f.Y(i.L), f.R, f.Y(i.L), BLUE, 1.5, [6, 5]);
  plot(g, f, k, INK, 2.2); marks(g, f, k, z, 5);
  const cyc = 7, t = still ? cyc : sec % cyc, d = i.W * 0.85 * (1 - ease(t / 4.2)) + i.W * 0.004;
  const xl = i.a - d, xr = i.a + d, yl = limits_f(k, xl), yr = limits_f(k, xr);
  dot(g, f.X(xl), f.Y(yl), 6 * z, LEFT); dot(g, f.X(xr), f.Y(yr), 6 * z, RIGHT);
  // the reader's value at a
  line(g, f.X(i.a), f.Y(i.L), f.X(i.a), f.Y(v), 'rgba(28,25,23,.3)', 1.2, [3, 3]);
  dot(g, f.X(i.a), f.Y(v), 6.5 * z, INK);
  const on = Math.abs(v - i.L) < (i.yhi - i.ylo) * 0.012;
  tag(g, `value at a: ${fmt(v, 2)}`, f.X(i.a) + 10 * z, f.Y(v) + (v > i.L ? -8 : 18) * z, INK, 12.5, z, 'left', 700);
  text(g, `L = ${fmt(i.L)}`, f.R - 6, f.Y(i.L) - 6 * z, BLUE, 12.5, z, 700, 'right');
  tag(g, `f(${fmt(xl, 3)}) = ${fmt(yl, 4)}`, 12 * z, 20 * z, LEFT, 13, z);
  tag(g, `f(${fmt(xr, 3)}) = ${fmt(yr, 4)}`, w / 2 + 6 * z, 20 * z, RIGHT, 13, z);
  tag(g, t > 4.2 ? `both arrive at ${fmt(i.L)}: the limit. The value at a is ${fmt(v, 2)}${on ? ' too' : ''}.` : `closing in on a = ${fmt(i.a)} from both sides…`, 12 * z, 42 * z, t > 4.2 ? BLUE : INK2, 13, z, 'left', 700);
  cap('cap3', `${k !== kind ? `Your curve has no limit at a, so this figure uses ${FORMULA[0]}. ` : ''}The curve ${FORMULA[k]} with the value at a = ${fmt(i.a)} set by you (the filled dot). The limit stays ${fmt(i.L)} wherever you put it.${on ? ' You have filled the gap exactly: value and limit agree, and the curve is unbroken there.' : ''}`);
}

// 4: the challenge and the reply, three times: the window narrows until no red is left inside it
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), i = INFO[kind], e0 = EPS[epsI], es = [e0, e0 / 2, e0 / 4], ds = es.map(e => win(kind, Lt, e));
  const fail = ds.findIndex(d => !(d > 0)), rounds = fail < 0 ? 3 : fail + 1;
  // a view that shows the first band and the curve around it
  const xw = ds[0] > 0 ? Math.min(i.W, 2.5 * ds[0]) : i.W * 0.5;
  let D = 0; for (let j = 1; j <= 120; j++) for (const s of [-1, 1]) { const y = limits_f(kind, i.a + s * xw * j / 120); if (Number.isFinite(y)) D = Math.max(D, Math.abs(y - Lt)); }
  const yh = Math.max(1.7 * e0, 1.12 * D), f = frameOf(50 * z, w - 14 * z, 84 * z, h - 30 * z, i.a - xw, i.a + xw, Lt - yh, Lt + yh);
  const per = 3.6, cyc = rounds * per + 2.4, t = still ? cyc - 0.01 : sec % cyc, r = Math.min(rounds - 1, Math.floor(t / per)), tr = t - r * per;
  const eps = es[r], d = ds[r], p = ease((tr - 0.5) / 1.8), now = lerp(xw, Math.max(d, 0), p), settled = p >= 1;
  grid(g, f, z, 4, 4, 'x', '', 11);
  for (let j = 0; j < r; j++) band(g, f, Lt, es[j], false);
  band(g, f, Lt, eps);
  if (now > xw * 0.004) windowBox(g, f, i.a, now);
  plot(g, f, kind, INK, 2.4);
  plotOut(g, f, kind, Lt, eps, i.a - Math.max(now, xw * 0.02), i.a + Math.max(now, xw * 0.02), 3.6);
  marks(g, f, kind, z, 4.5);
  text(g, `L = ${fmt(Lt, 2)}`, f.R - 6, f.Y(Lt) - 5 * z, BLUE, 12, z, 700, 'right');
  for (let j = 0; j <= r; j++) {
    const cur = j === r, ok = ds[j] > 0;
    const reply = cur && !settled ? `window ±${fmt(now, 3)}: ${ok || now > xw * 0.02 ? 'narrowing…' : ''}` : ok ? `reply: within ${fmt(ds[j], 3)} of a works` : 'no window works';
    tag(g, `challenge: within ${fmt(es[j], 3)} of L  →  ${reply}`, 12 * z, (20 + 20 * j) * z, cur && !settled ? INK2 : ok ? AMBER : RED, 12.5, z, 'left', cur ? 700 : 600);
  }
  cap('cap4', `Your curve, your target L = ${fmt(Lt, 2)}, and three challenges starting from your ε = ${fmt(e0)}, each half the one before. Blue: the band. Amber: the window. Red: curve inside the window but outside the band. ${fail < 0 ? 'Each time a window is found.' : `At ε = ${fmt(es[fail], 3)} the window shrinks to nothing and red is still there, so ${fmt(Lt, 2)} is not the limit.`}`);
}

// 5: no limit: a jump (every target leaves one side red) or a wobble (every window still holds a top and a bottom)
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), wob = $('noCase').value === '1';
  if (!wob) {
    const i = INFO[2], eps = 0.3, d = 0.6, f = frameOf(44 * z, w - 14 * z, 66 * z, h - 30 * z, i.a - 1.5, i.a + 1.5, -0.3, 3);
    const cyc = 12, t = still ? 3 : sec % cyc, tri = t < cyc / 2 ? t / (cyc / 2) : 2 - t / (cyc / 2), l = lerp(0.6, 2.4, ease(tri));
    grid(g, f, z, 6, 3, 'x', '', 11);
    band(g, f, l, eps); windowBox(g, f, i.a, d);
    plot(g, f, 2, INK, 2.4); plotOut(g, f, 2, l, eps, i.a - d, i.a + d, 3.6); marks(g, f, 2, z, 5);
    text(g, `→ ${fmt(i.left)}`, f.X(i.a) - 12 * z, f.Y(i.left) - 9 * z, LEFT, 13, z, 700, 'right');
    text(g, `${fmt(i.right)} ←`, f.X(i.a) + 12 * z, f.Y(i.right) + 19 * z, RIGHT, 13, z, 700);
    const inL = Math.abs(i.left - l) < eps, inR = Math.abs(i.right - l) < eps;
    tag(g, `target L = ${fmt(l, 2)}, band ±${fmt(eps)}`, 12 * z, 20 * z, BLUE, 13, z, 'left', 700);
    tag(g, `left side heads for ${fmt(i.left)}: ${inL ? 'in' : 'out'}`, 12 * z, 42 * z, inL ? LEFT : RED, 13, z);
    tag(g, `right side heads for ${fmt(i.right)}: ${inR ? 'in' : 'out'}`, w / 2 + 6 * z, 42 * z, inR ? RIGHT : RED, 13, z);
    cap('cap5', 'The jump from above. The target L slides from 0.6 up to 2.4 and back with a band of ±0.3. The two sides head for heights 1 apart, so a band 0.6 tall never holds both: some of the curve next to a is always red.');
    return;
  }
  // the wobble: three windows, each much narrower, and in each a top and a bottom
  const WS = [1, 0.2, 0.04], per = 3.2, cyc = WS.length * per + 0.8, t = still ? per * 1.5 : sec % cyc, r = Math.min(WS.length - 1, Math.floor(t / per)), tr = t - r * per;
  const from = r ? WS[r - 1] : WS[0], d = Math.exp(lerp(Math.log(from), Math.log(WS[r]), ease(tr / 1.2)));
  const f = frameOf(44 * z, w - 14 * z, 66 * z, h - 30 * z, -d, d, -1.5, 1.5);
  grid(g, f, z, 4, 3, 'x', '', 11);
  band(g, f, 0, 0.5);
  plot(g, f, 3, INK, 1.8); plotOut(g, f, 3, 0, 0.5, -d, d, 2.2);
  const xp = limits_wobble_peak(d * 0.9, 1), xt = limits_wobble_peak(d * 0.9, -1);
  dot(g, f.X(xp), f.Y(1), 5.5 * z, RED); dot(g, f.X(xt), f.Y(-1), 5.5 * z, RED);
  tag(g, `1 at x = ${fmt(xp, 3)}`, f.X(xp), f.Y(1) - 9 * z, RED, 12, z, 'center', 700);
  tag(g, `−1 at x = ${fmt(xt, 3)}`, f.X(xt), f.Y(-1) + 19 * z, RED, 12, z, 'center', 700);
  tag(g, `window: within ${fmt(d, 2)} of 0`, 12 * z, 20 * z, AMBER, 13, z, 'left', 700);
  tag(g, 'it still holds a top at 1 and a bottom at −1, 2 apart', 12 * z, 42 * z, RED, 13, z);
  cap('cap5', 'sin(1 ÷ x) near 0, in windows of 1, 0.2 and 0.04 to each side. Every window contains points where the curve is exactly 1 and exactly −1 (two are marked), so no band thinner than that fits, whatever target L you try. The blue band here is ±0.5 around 0.');
}

// 6: a line through two points of a curve; the second slides onto the first and the slope settles
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), b = kind === 1 ? 1 : 0, i = INFO[b], m = limits_tangent(b);
  const [x0, y0] = Array.from(limits_secant(b, i.a + 1));
  const f = b ? frameOf(40 * z, w * 0.6, 92 * z, h - 30 * z, -1.9, 1.9, -1.35, 1.35) : frameOf(40 * z, w * 0.6, 92 * z, h - 30 * z, -0.45, 2.4, -0.5, 5.3);
  const far = b ? [1.6, -1.6] : [1.25, -0.8], per = 6, cyc = 2 * per, t = still ? per - 0.01 : sec % cyc, side = t < per ? 0 : 1, tr = t - side * per;
  const d = far[side] * (1 - 0.985 * ease(tr / 3.8)), x = x0 + d, [, , y, rise, run, slope] = Array.from(limits_secant(b, x)), col = side ? LEFT : RIGHT, held = tr > 3.8;
  grid(g, f, z, 4, 4, 'x', '', 11);
  // the curve, the line the others settle on (blue), the line through the two points and its rise and run
  g.strokeStyle = INK; g.lineWidth = 2.4; inFrame(g, f, () => { g.beginPath(); for (let j = 0; j <= 160; j++) { const xx = lerp(f.x0, f.x1, j / 160), yy = limits_base(b, xx); j ? g.lineTo(f.X(xx), f.Y(yy)) : g.moveTo(f.X(xx), f.Y(yy)); } g.stroke(); });
  inFrame(g, f, () => {
    if (held) line(g, f.X(f.x0), f.Y(y0 + m * (f.x0 - x0)), f.X(f.x1), f.Y(y0 + m * (f.x1 - x0)), BLUE, 2, [7, 5]);
    line(g, f.X(f.x0), f.Y(y0 + slope * (f.x0 - x0)), f.X(f.x1), f.Y(y0 + slope * (f.x1 - x0)), col, 2);
    line(g, f.X(x0), f.Y(y0), f.X(x), f.Y(y0), INK2, 1.5, [4, 3]); line(g, f.X(x), f.Y(y0), f.X(x), f.Y(y), INK2, 1.5, [4, 3]);
  });
  if (Math.abs(d) > 0.45) {
    text(g, `run ${fmt(run, 2)}`, (f.X(x0) + f.X(x)) / 2, f.Y(y0) + (rise > 0 ? 15 : -8) * z, INK2, 11.5, z, 700, 'center');
    tag(g, `rise ${fmt(rise, 2)}`, f.X(x) + 7 * z, (f.Y(y0) + f.Y(y)) / 2 + 4 * z, INK2, 11.5, z, 'left', 700);
  }
  dot(g, f.X(x0), f.Y(y0), 5.5 * z, INK); dot(g, f.X(x), f.Y(y), 5.5 * z, col);
  text(g, b ? 'y = sin x' : 'y = x·x', f.L + 6, f.T + 13 * z, INK, 12, z, 700);
  // on the right: the slope for every x, which is the page's own curve with its gap
  const q = frameOf(w * 0.7, w - 12 * z, 150 * z, h - 56 * z, i.a - (b ? 1.9 : 1.3), i.a + (b ? 1.9 : 1.3), b ? 0.4 : 0.5, b ? 1.15 : 3.5);
  line(g, q.L, q.B, q.R, q.B, 'rgba(0,0,0,.3)', 1); line(g, q.L, q.T, q.L, q.B, 'rgba(0,0,0,.3)', 1);
  line(g, q.L, q.Y(m), q.R, q.Y(m), BLUE, 1.5, [6, 5]);
  plot(g, q, b, INK, 2); ring(g, q.X(i.a), q.Y(m), 4.5 * z);
  dot(g, q.X(x), q.Y(slope), 5 * z, col);
  text(g, 'the slope, for each x', (q.L + q.R) / 2, q.T - 22 * z, INK2, 11.5, z, 700, 'center');
  text(g, fmt(m), q.L - 5, q.Y(m) + 4 * z, BLUE, 12, z, 700, 'right');
  text(g, `x = ${fmt(i.a)}`, q.X(i.a), q.B + 15 * z, INK2, 11.5, z, 600, 'center');
  text(g, `gap: 0 ÷ 0`, q.X(i.a), q.B + 30 * z, INK2, 11.5, z, 600, 'center');
  tag(g, `second point at x = ${fmt(x, 3)}`, 12 * z, 20 * z, col, 13, z, 'left', 700);
  tag(g, `slope = rise ÷ run = ${fmt(rise, 4)} ÷ ${fmt(run, 3)} = ${fmt(slope, 4)}`, 12 * z, 41 * z, col, 13, z);
  tag(g, held ? `the slopes settle on ${fmt(m)}: the slope at x = ${fmt(x0)} (blue)` : 'rise and run both shrink towards 0…', 12 * z, 62 * z, held ? BLUE : INK2, 13, z, 'left', held ? 700 : 600);
  cap('cap6', `${kind >= 2 ? 'Your curve is not a slope, so this figure uses the first one. ' : ''}Left: ${b ? 'y = sin x with a line through (0, 0)' : 'y = x·x with a line through (1, 1)'} and a second point that slides in, from the right (teal) and then from the left (purple). Right: that slope for every x. It is the curve ${FORMULA[b]} from the top of the page, gap and all, and its limit ${fmt(m)} is the slope of the curve at the point.`);
}
$('fa').addEventListener('input', () => ex3(performance.now() / 1000));
$('noCase').addEventListener('change', () => ex5(performance.now() / 1000));

// ---------- the animation ----------
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (auto) {
    autoT += dt;
    if (autoT > (epsI === EPS.length - 1 ? 3 : 1.5)) { autoT = 0; setEps((epsI + 1) % EPS.length); }
  }
  const zt = zoomFor(kind, epsI);
  Zc = still || Math.abs(Math.log(zt / Zc)) < 0.004 ? zt : Math.exp(lerp(Math.log(Zc), Math.log(zt), 1 - Math.exp(-dt * 5)));
  readout();
  const sec = now / 1000;
  if (vis('ex1')) ex1(sec); if (vis('ex2')) ex2(sec); if (vis('ex3')) ex3(sec);
  if (vis('ex4')) ex4(sec); if (vis('ex5')) ex5(sec); if (vis('ex6')) ex6(sec);
}

// ---------- Try this ----------
function setup(k, e, l, play = false, x = 0.55) {
  useKind(k); if (l != null) setL(l);
  setAuto(play); if (!play) setEps(e);
  u = x; readout();
}
const TRY = [
  () => setup(0, 0, null, true),
  () => setup(0, 2, 2.5),
  () => setup(1, 3, null, false, 0.3),
  () => setup(2, 2, 1.5),
  () => setup(4, 3, null),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });

useKind(0); setAuto(auto); if (!auto) setEps(3);
Zc = zoomFor(kind, epsI);
readout();
for (const k of ['ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6']) ({ ex1, ex2, ex3, ex4, ex5, ex6 })[k](0);
requestAnimationFrame(frame);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
{
  const GUESS = [
    { prompt: 'The limit of this curve at 1 is 2. You demand ε = 1, then 0.5, then 0.2, all the way down to 0.001. Will the page find a window every time?', options: [
      { label: 'Yes, every time', right: true, why: 'That is what "the limit is 2" means: however thin the band, some window keeps the curve inside it.' },
      { label: 'Only down to about 0.2', why: 'No ε is too small. The curve keeps closing in on 2, so a narrower window always fits.' },
      { label: 'No, the gap at x = 1 stops it', why: 'The limit never asks about x = 1 itself, only about the x near it.' }] },
    { prompt: 'Aim at L = 2.5 instead of 2. With ε = 1 a window still fits. Tighten to ε = 0.2. Will a window fit now?', options: [
      { label: 'Yes, a narrower one', why: 'Near x = 1 the curve is near 2, which is 0.5 away from 2.5. No window, however narrow, brings it within 0.2.' },
      { label: 'No, none fits', right: true, why: 'Near x = 1 the curve is near 2, more than 0.2 away from 2.5.' },
      { label: 'Yes, the same one', why: 'The band is now only 0.2 each way around 2.5, and the curve near x = 1 sits near 2, outside it.' }] },
    { prompt: 'At x = 0, sin(x) ÷ x is 0 ÷ 0. As you drag x towards 0, the values will close in on…', options: [
      { label: '0', why: 'The top does shrink to 0, but so does the bottom, at the same pace. Their ratio settles on 1.' },
      { label: '1', right: true, why: 'Near 0, sin(x) is almost the same size as x, so the ratio settles on 1.' },
      { label: 'Nothing: they grow without end', why: 'Dividing by a tiny number can give huge values, but here the top is just as tiny.' }] },
    { prompt: 'Just left of 2 the values are near 1. Just right of 2 they are near 2. Can a band with ε = 0.2 hold both sides if you pick L well?', options: [
      { label: 'Yes, with L = 1.5, halfway', why: 'A band around 1.5 reaches from 1.3 to 1.7. It misses both sides.' },
      { label: 'Yes, with L = 2', why: 'That holds the right side, but the values just left of 2 are near 1, a whole 1 away.' },
      { label: 'No, wherever L is', right: true, why: 'The two sides are 1 apart and the band is only 0.4 tall.' }] },
    { prompt: 'sin(1 ÷ x) swings between −1 and 1 ever faster near 0, so it has no limit there. Multiply it by x. Near 0, x·sin(1 ÷ x) will…', options: [
      { label: 'still have no limit', why: 'It still wobbles, but its swings can be no bigger than x itself, and x is shrinking to 0.' },
      { label: 'close in on 0', right: true, why: 'The swings are pinned between −x and x, and both of those go to 0.' },
      { label: 'close in on 1', why: 'That was sin(x) ÷ x. Here the swings are pinned between −x and x, which both go to 0.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. The numbers come from limits.rs.
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const gap = limits_info(0), sinc = limits_info(1), jump = limits_info(2);   // [a, L, from the left, from the right, …]
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The limit of (x·x − 1) ÷ (x − 1) at x = 1', steps: [
      { text: 'At x = 1 it is 0 ÷ 0, so try nearby. x = 0.9: (0.81 − 1) ÷ (0.9 − 1) =', answer: r4(limits_f(0, 0.9)), explain: '−0.19 ÷ −0.1. Both are small, and their ratio is not.' },
      { text: 'Ten times closer, x = 0.99: (0.9801 − 1) ÷ (0.99 − 1) =', answer: r4(limits_f(0, 0.99)), explain: 'From the left the values climb: 1.9, 1.99, …' },
      { text: 'Now from the other side, x = 1.01: (1.0201 − 1) ÷ (1.01 − 1) =', answer: r4(limits_f(0, 1.01)), explain: 'From the right they come down: 2.1, 2.01, …' },
      { text: 'Both sides settle on the same number. The limit is', answer: gap[1], explain: 'Read from the neighbours of 1. The curve never has a value at 1 itself.' }] },
    { kind: 'completion', title: 'The limit of sin(x) ÷ x at x = 0', intro: 'The first two values are done. You work out one from the other side, then say what they settle on. Use a calculator in radians.', steps: [
      { text: 'x = 0.5: sin(0.5) ÷ 0.5 =', answer: r4(limits_f(1, 0.5)), given: true },
      { text: 'Closer, x = 0.1: sin(0.1) ÷ 0.1 =', answer: r4(limits_f(1, 0.1)), given: true },
      { text: 'From the left, x = −0.1: sin(−0.1) ÷ (−0.1) =', answer: r4(limits_f(1, -0.1)), tol: 0.002, hint: 'sin(−0.1) = −0.0998. A minus divided by a minus is a plus.', explain: 'The same value as at x = 0.1: this curve is the same on both sides of 0.' },
      { text: 'Both sides settle on the same number. The limit is', answer: sinc[1], tol: 0.0005, hint: 'The values go 0.9589, 0.9983, and at x = 0.01 it is 0.99998. Which whole number are they closing in on?', explain: 'No x gives exactly 1, and x = 0 gives nothing at all. The limit is still exactly 1.' }] },
    { kind: 'independent', title: 'f(x) = x ÷ 2 before x = 2, and x ÷ 2 + 1 from x = 2 on. Is there a limit at 2?', intro: 'The same moves, on a curve that jumps. All four numbers are yours.', steps: [
      { text: 'From the left, x = 1.99: 1.99 ÷ 2 =', answer: r4(limits_f(2, 1.99)), tol: 0.0005, hint: 'Left of 2 the rule is x ÷ 2.', explain: 'At x = 1.9 it was 0.95. The values are climbing.' },
      { text: 'The values from the left settle on', answer: jump[2], tol: 0.001, hint: '0.95, 0.995, 0.9995, … Which number are they closing in on?', explain: 'This is the limit from the left.' },
      { text: 'From the right, x = 2.01: 2.01 ÷ 2 + 1 =', answer: r4(limits_f(2, 2.01)), tol: 0.0005, hint: 'From 2 on the rule is x ÷ 2 + 1.', explain: 'At x = 2.1 it was 2.05. The values are coming down.' },
      { text: 'The values from the right settle on', answer: jump[3], tol: 0.001, hint: '2.05, 2.005, 2.0005, … Which number are they closing in on?', explain: 'This is the limit from the right.' },
      { text: 'The two sides settle on different numbers, 1 and 2. No single number is close to both, so this function has no limit at 2.', explain: 'Its value at 2 is 2 ÷ 2 + 1 = 2, but the value at the point never decides a limit. Pick "A jump" in the picture above to see it.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the curve, ε and the target are controls; where x sits and whether the band is
// shrinking by itself live here
share(() => ({ u, auto }), s => {
  if (typeof s?.u !== 'number' || !(s.u >= -1 && s.u <= 1)) return;
  u = s.u;
  if (typeof s.auto === 'boolean' && s.auto !== auto) setAuto(s.auto);
  readout();
});
