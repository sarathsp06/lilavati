// The derivatives and integrals page, shown with motion: one motion as three linked graphs (position, velocity, acceleration) over 10 s.
// You draw on one; Rust (pkg/lilavati.js, motion module) works out the other two by slopes and areas.
import init, { Motion, smooth, square_secant_slope } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const T = 10, N = 501, DT = T / (N - 1);
const KEYS = ['s', 'v', 'a'];
const INFO = { s: { name: 'position', unit: 'm', col: '#1d4ed8' }, v: { name: 'velocity', unit: 'm/s', col: '#16a34a' }, a: { name: 'acceleration', unit: 'm/s²', col: '#dc2626' } };
let src = 's';                       // which graph is drawn on
let data = new Float64Array(N);      // its samples
let v0 = 0;                          // starting velocity when drawing acceleration
let motion = null, cur = { s: [], v: [], a: [] };
const range = { s: [0, 1], v: [0, 1], a: [0, 1] };
let fixed = null;                    // the drawn graph keeps its scale while you draw
let t = 0, playing = true, last = 0;

// ---------- maths ----------
function compute() {
  const sigma = +$('sigma').value;
  motion = src === 's' ? Motion.from_distance(data, DT, sigma) : src === 'v' ? Motion.from_velocity(data, DT, 0, sigma) : Motion.from_acceleration(data, DT, v0, 0);
  cur = { s: motion.distance(), v: motion.velocity(), a: motion.acceleration() };
  for (const k of KEYS) if (k !== fixed) range[k] = nice(cur[k]);
  drawAll(); explainAll();
}
// a y-range with some room that always includes 0
function nice(v) {
  let lo = Math.min(0, ...v), hi = Math.max(0, ...v);
  if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.12; return [lo - (lo < 0 ? pad : 0), hi + (hi > 0 ? pad : 0)];
}
const valAt = (arr, time) => { const f = Math.min(N - 1, Math.max(0, time / DT)), i = Math.floor(f), j = Math.min(N - 1, i + 1); return arr[i] + (arr[j] - arr[i]) * (f - i); };

// ---------- presets ----------
const PRESETS = [
  ['Steady walk', 'v', () => 1.4, 0],
  ['Car speeding up', 'a', t => (t < 5 ? 4 : 0), 0],
  ['Braking to a stop', 'v', t => Math.max(0, 20 - 4 * t), 0],
  ['Ball thrown up', 'a', () => -9.81, 49.05],
  ['Bouncing spring', 's', t => 2 * Math.sin(2 * Math.PI * t / 2.5), 0],
  ['Stop-and-go traffic', 'v', t => 4 * (1 - Math.cos(2 * Math.PI * t / 5)), 0],
];
// a dropdown right above the graphs; drawing on a graph switches it to "your own drawing"
function usePreset(i) {
  const [, k, f, vv] = PRESETS[i];
  $('presets').value = i;
  setSource(k, false); data = Float64Array.from({ length: N }, (_, j) => f(j * DT)); v0 = vv; syncV0(); fixed = null; compute(); t = 0; playing = true; $('playBtn').textContent = 'Pause';
}
PRESETS.forEach(([name], i) => $('presets').append(new Option(name, i)));
$('presets').append(Object.assign(new Option('Your own drawing', 'own'), { disabled: true }));
$('presets').addEventListener('change', e => { if (e.target.value !== 'own') usePreset(+e.target.value); });

// ---------- controls ----------
function setSource(k, keep = true) {
  if (keep && motion) { data = Float64Array.from(cur[k]); if (k === 'a') { v0 = cur.v[0]; syncV0(); } }
  src = k; $('source').value = k;
  $('v0wrap').style.display = k === 'a' ? '' : 'none';
  for (const g of KEYS) $('g-' + g).classList.toggle('draw', g === k);
}
function syncV0() { $('v0').value = v0; $('v0val').textContent = (+v0).toFixed(1); }
$('source').addEventListener('change', e => { setSource(e.target.value); compute(); });
$('v0').addEventListener('input', e => { v0 = +e.target.value; $('v0val').textContent = v0.toFixed(1); compute(); });
$('sigma').addEventListener('input', e => { $('sigval').textContent = e.target.value; compute(); });
$('extras').addEventListener('change', drawAll);
$('flat').addEventListener('click', () => { $('presets').value = 'own'; data = new Float64Array(N); v0 = 0; syncV0(); fixed = null; compute(); });
$('playBtn').addEventListener('click', () => { playing = !playing; $('playBtn').textContent = playing ? 'Pause' : 'Play'; });
$('time').addEventListener('input', e => { t = +e.target.value; playing = false; $('playBtn').textContent = 'Play'; drawAll(); });

// ---------- drawing on a graph ----------
const PAD = { l: 56, r: 14, t: 14, b: 26 };
function toData(cv, e) {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * cv.width / r.width, y = (e.clientY - r.top) * cv.height / r.height;
  const [lo, hi] = range[src];
  const i = Math.round((x - PAD.l) / (cv.width - PAD.l - PAD.r) * (N - 1));
  return [Math.max(0, Math.min(N - 1, i)), lo + (hi - lo) * (cv.height - PAD.b - y) / (cv.height - PAD.t - PAD.b)];
}
let lastPt = null;
for (const k of KEYS) {
  const cv = $('g-' + k);
  cv.addEventListener('pointerdown', e => { if (k !== src) { setSource(k); } e.preventDefault(); cv.setPointerCapture(e.pointerId); fixed = k; $('presets').value = 'own'; lastPt = toData(cv, e); data[lastPt[0]] = lastPt[1]; compute(); });
  cv.addEventListener('pointermove', e => {
    if (!lastPt || k !== src) return;
    const p = toData(cv, e), [i0, y0] = lastPt, [i1, y1] = p;
    const step = i1 >= i0 ? 1 : -1;
    for (let i = i0; i !== i1 + step; i += step) data[i] = i1 === i0 ? y1 : y0 + (y1 - y0) * (i - i0) / (i1 - i0);
    lastPt = p; compute();
  });
  const end = () => { if (!lastPt) return; lastPt = null; fixed = null; compute(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}

// ---------- rendering ----------
function ticks(lo, hi, n = 4) {
  const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw) || raw;
  const out = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) out.push(+v.toFixed(10)); return { out, st };
}
function graph(k) {
  const cv = $('g-' + k), c = cv.getContext('2d'), w = cv.width, h = cv.height, [lo, hi] = range[k], info = INFO[k];
  const X = time => PAD.l + (w - PAD.l - PAD.r) * time / T, Y = v => h - PAD.b - (h - PAD.t - PAD.b) * (v - lo) / (hi - lo);
  c.clearRect(0, 0, w, h);
  if (k === src) { c.fillStyle = 'rgba(29,78,216,.04)'; c.fillRect(0, 0, w, h); }
  c.font = '12px system-ui'; c.fillStyle = '#888'; c.strokeStyle = '#eee'; c.lineWidth = 1;
  const { out, st } = ticks(lo, hi);
  // on a phone the writing is enlarged: label every other second, and lift the bottom number off the seconds row
  const narrow = cv.clientWidth < 560;
  for (const v of out) { c.beginPath(); c.moveTo(PAD.l, Y(v)); c.lineTo(w - PAD.r, Y(v)); c.stroke(); c.fillText((st < 1 ? v.toFixed(1) : v.toFixed(0)), 6, Y(v) + (Y(v) > h - PAD.b - 6 ? -2 : 4)); }
  for (let s = 0; s <= T; s += narrow ? 2 : 1) { c.fillText(s + ' s', X(s) - (s ? 8 : 0), h - 8); }
  c.strokeStyle = '#999'; c.beginPath(); c.moveTo(PAD.l, Y(0)); c.lineTo(w - PAD.r, Y(0)); c.stroke();
  const arr = cur[k];
  // the area so far (under velocity or acceleration)
  if ($('extras').checked && k !== 's') {
    const n = Math.round(t / DT);
    for (let i = 0; i < n; i++) { c.fillStyle = arr[i] >= 0 ? 'rgba(29,78,216,.18)' : 'rgba(220,38,38,.18)'; c.fillRect(X(i * DT), Math.min(Y(0), Y(arr[i])), X(DT) - X(0) + .5, Math.abs(Y(arr[i]) - Y(0))); }
  }
  c.strokeStyle = info.col; c.lineWidth = 2.5; c.beginPath();
  arr.forEach((v, i) => { const x = X(i * DT), y = Y(v); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
  // the tangent (slope) on distance and velocity
  if ($('extras').checked && k !== 'a') {
    const slope = valAt(k === 's' ? cur.v : cur.a, t), v = valAt(arr, t), d = 1.6;
    c.save(); c.beginPath(); c.rect(PAD.l, PAD.t, w - PAD.l - PAD.r, h - PAD.t - PAD.b); c.clip();
    // a white edge under a thick dark orange line, so the tangent stands out where it lies on the curve
    for (const [col, lw] of [['#fff', 7], ['#ea580c', 3.5]]) { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(t - d), Y(v - slope * d)); c.lineTo(X(t + d), Y(v + slope * d)); c.stroke(); }
    c.restore();
  }
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(t), PAD.t); c.lineTo(X(t), h - PAD.b); c.stroke();
  c.fillStyle = info.col; c.beginPath(); c.arc(X(t), Y(valAt(arr, t)), 5, 0, 7); c.fill();
  c.font = 'bold 13px system-ui'; c.fillText(`${info.name} (${info.unit})${k === src ? '  ✎ draw here' : ''}`, PAD.l + 6, PAD.t + 12);
  // what orange and shading mean: top right on a wide screen; on a phone it would run into the name, so it goes in
  // the legend under the graphs instead
  if ($('extras').checked && !narrow) {
    c.font = '12px system-ui'; c.fillStyle = '#c2410c';
    const note = k === 's' ? 'orange: slope = velocity' : k === 'v' ? 'orange: slope = acceleration · shaded: area = distance gone' : 'shaded: area = change in velocity';
    c.fillText(note, w - PAD.r - c.measureText(note).width - 4, PAD.t + 12);
  }
}
function track() {
  const s = valAt(cur.s, t), v = valAt(cur.v, t), a = valAt(cur.a, t);
  $('readout').textContent = `t = ${t.toFixed(2)} s   position = ${s.toFixed(2)} m   velocity = ${v.toFixed(2)} m/s   acceleration = ${a.toFixed(2)} m/s²`;
}
function drawAll() { if (!motion) return; for (const k of KEYS) graph(k); track(); $('time').value = t; $('gNotes').hidden = !$('extras').checked || $('g-s').clientWidth >= 560; }

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing && !lastPt) { t += dt; if (t > T) t = 0; drawAll(); }
  explainAnim(now / 1000);
}

// ---------- the walk-through figures ----------
const ORANGE = '#ea580c', INK = '#1c1917', INK2 = '#57534e';
// z: how much to enlarge writing so it stays readable when the canvas is shrunk on a phone
function fig(id) { const cv = $(id), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); return [c, cv.width, cv.height, Math.min(1.9, Math.max(1, 0.75 * cv.width / (cv.clientWidth || cv.width)))]; }
function label(c, text, x, y, col, z, size = 12.5, align = 'left', weight = 600) {
  c.font = `${weight} ${Math.round(size * z)}px system-ui`; c.textAlign = align;
  const w = c.measureText(text).width, lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.3);
  c.fillStyle = col; c.fillText(text, x, y); c.textAlign = 'left';
}
// a graph of one quantity over the 10 s in the box (top … bottom): numbered axes in seconds and in its unit,
// its name on the left (inside at the top, or on the line nameY, e.g. above the box), the curve in its colour
function axes(c, w, h, z, arr, k, top = 54, bottom = h, upTo = T, nameY = top + 13 * z) {
  const [lo, hi] = nice(arr), L = 44 * z, R = w - 12, Tp = top, B = bottom - 24 * z;
  const X = time => L + (R - L) * time / T, Y = v => B - (B - Tp) * (v - lo) / (hi - lo);
  c.font = `${Math.round(11 * z)}px system-ui`; c.lineWidth = 1;
  const { out, st } = ticks(lo, hi, 4);
  for (const v of out) { c.strokeStyle = '#eee'; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(R, Y(v)); c.stroke(); c.fillStyle = INK2; c.textAlign = 'right'; c.fillText(st < 1 ? v.toFixed(1) : v.toFixed(0), L - 5, Y(v) + (Y(v) > B - 6 * z ? 0 : 4 * z)); }   // the bottom number sits up, off the seconds row
  for (let s = 0; s <= T; s += 2) { c.textAlign = s ? 'center' : 'left'; c.fillText(s + ' s', X(s) + (s ? 0 : 2), B + 16 * z); }   // 0 s clear of the 0 beside it
  c.textAlign = 'left';
  c.strokeStyle = '#bbb'; c.beginPath(); c.moveTo(L, Y(Math.max(lo, Math.min(hi, 0)))); c.lineTo(R, Y(Math.max(lo, Math.min(hi, 0)))); c.moveTo(L, Tp); c.lineTo(L, B); c.stroke();
  c.strokeStyle = INFO[k].col; c.lineWidth = 2.5; c.beginPath();
  for (let i = 0; i * DT <= upTo + 1e-9 && i < N; i++) { const v = arr[i]; i ? c.lineTo(X(i * DT), Y(v)) : c.moveTo(X(i * DT), Y(v)); }
  c.stroke();
  label(c, `${INFO[k].name} (${INFO[k].unit})`, L + 6, nameY, INFO[k].col, z, 12, 'left', 700);
  return { X, Y, L, R, T: Tp, B };
}
let ex4Rects = 4;
function explainAll() {
  // 1: position with one-second dots, and the jump up from each dot to the next
  { const [c, w, h, z] = fig('ex1'), { X, Y } = axes(c, w, h, z, cur.s, 's', 30 * z);
    const pts = Array.from({ length: T + 1 }, (_, s) => valAt(cur.s, s)), big = Math.max(...pts.slice(1).map((v, i) => Math.abs(v - pts[i])));
    for (let s = 0; s < T; s++) {
      const d = pts[s + 1] - pts[s];
      c.strokeStyle = ORANGE; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(s + 1), Y(pts[s])); c.lineTo(X(s + 1), Y(pts[s + 1])); c.stroke();
      c.strokeStyle = 'rgba(234,88,12,.45)'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(s), Y(pts[s])); c.lineTo(X(s + 1), Y(pts[s])); c.stroke(); c.setLineDash([]);
      // the jump in metres just right of its line, halfway up; on a phone only every other one, so they don't touch
      if (Math.abs(d) > big * 0.02 && (c.canvas.clientWidth > 480 || s % 2 === 1)) label(c, `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)} m`, X(s + 1) + (s < T - 1 ? 5 : -5) * z, (Y(pts[s]) + Y(pts[s + 1])) / 2 + 5 * z, ORANGE, z, 10.5, s < T - 1 ? 'left' : 'right');   // the last one left of its line
    }
    c.fillStyle = INFO.s.col; for (let s = 0; s <= T; s++) { c.beginPath(); c.arc(X(s), Y(pts[s]), 4 * z, 0, 7); c.fill(); }
    label(c, 'orange: metres gained in each second', w - 12, 18 * z, ORANGE, z, 12, 'right'); }
  // 5: wobble demo (fixed, does not depend on the motion): each row on its own scale, with the size of its wobble printed
  { const [c, w, h, z] = fig('ex5'), n = 200, d = 0.05, line = Float64Array.from({ length: n }, (_, i) => 0.5 * i * d + 0.04 * Math.sin(i * 2.7));
    const v = Motion.from_distance(line, d, 0), cut = a => Array.from(a).slice(3, -3);   // the ends are cut: slopes there use one side only
    const rows = [['s', cut(line), 'm'], ['v', cut(v.velocity()), 'm/s'], ['a', cut(v.acceleration()), 'm/s²']];
    const avg = a => a.reduce((p, q) => p + q, 0) / a.length;
    rows.forEach(([k, arr], r) => {
      const top = r * h / 3, lo = Math.min(...arr), hi = Math.max(...arr), L = 16, R = w - 16, y0 = top + 30 * z, y1 = top + h / 3 - 8;
      // wobble: how far it strays either side of its trend (the straight line for position, the average for the slopes)
      const trend = k === 's' ? arr.map((_, i) => 0.5 * (i + 3) * d) : arr.map(() => avg(arr)), wob = Math.max(...arr.map((y, i) => Math.abs(y - trend[i])));
      if (r) { c.strokeStyle = '#e7e5e4'; c.beginPath(); c.moveTo(0, top); c.lineTo(w, top); c.stroke(); }
      c.strokeStyle = INFO[k].col; c.lineWidth = 1.8; c.beginPath();
      arr.forEach((y, i) => { const X = L + (R - L) * i / (arr.length - 1), Y = y1 - (y1 - y0) * (y - lo) / (hi - lo || 1); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
      const sz = wob < 0.1 ? wob.toFixed(2) : wob < 10 ? wob.toFixed(1) : wob.toFixed(0);
      label(c, `${INFO[k].name}: wobbles by ± ${sz} ${rows[r][2]}`, L, top + 17 * z, INFO[k].col, z, 12.5, 'left', 700);
    }); }
}
// figures 2, 3 and 4 move: a shrinking gap, a sliding tangent, thinning rectangles
function explainAnim(sec) {
  if (!motion) return;
  // 2: rise over run between s(t) and s(t + h), h shrinking from 4 s to 0.1 s, then a pause on the tangent
  { const [c, w, h, z] = fig('ex2'), { X, Y, L } = axes(c, w, h, z, cur.s, 's', 60 * z);
    const t0 = 3, ph = (sec % 7) / 5.5, gap = 4 * Math.pow(0.025, Math.min(1, ph)), s0 = valAt(cur.s, t0), s1 = valAt(cur.s, t0 + gap), m = (s1 - s0) / gap, vt = valAt(cur.v, t0);
    c.save(); c.beginPath(); c.rect(X(0), 0, X(T) - X(0), h); c.clip();
    if (ph >= 1) { c.strokeStyle = '#16a34a'; c.setLineDash([6, 5]); c.lineWidth = 2; c.beginPath(); c.moveTo(X(t0 - 3), Y(s0 - 3 * vt)); c.lineTo(X(t0 + 3), Y(s0 + 3 * vt)); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = '#dc2626'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(t0 - 2), Y(s0 - 2 * m)); c.lineTo(X(t0 + gap + 2), Y(s1 + 2 * m)); c.stroke(); c.restore();
    // the run h along, the rise up
    c.strokeStyle = ORANGE; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(t0), Y(s0)); c.lineTo(X(t0 + gap), Y(s0)); c.lineTo(X(t0 + gap), Y(s1)); c.stroke();
    const roomy = X(t0 + gap) - X(t0) > 46 * z;
    if (roomy) {
      label(c, `h = ${gap.toFixed(2)} s`, (X(t0) + X(t0 + gap)) / 2, Y(s0) + 16 * z, ORANGE, z, 12, 'center');
      label(c, `rise ${(s1 - s0).toFixed(1)} m`, X(t0 + gap) + 6 * z, (Y(s0) + Y(s1)) / 2 + 4 * z, ORANGE, z, 12);
    }
    // s(t) filled, s(t + h) a ring, so both show even when they almost meet
    c.fillStyle = '#dc2626'; c.beginPath(); c.arc(X(t0), Y(s0), 5 * z, 0, 7); c.fill();
    c.strokeStyle = '#dc2626'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(t0 + gap), Y(s1), 7 * z, 0, 7); c.stroke();
    if (roomy) {
      label(c, `s(t) = ${s0.toFixed(1)} m`, X(t0) - 8 * z, Y(s0) - 8 * z, '#dc2626', z, 12, 'right');
      label(c, `s(t + h) = ${s1.toFixed(1)} m`, X(t0 + gap) - 10 * z, Y(s1) - 12 * z, '#dc2626', z, 12, 'right');
    } else {   // the dots almost meet: both values stacked left of them, short enough to stay clear of the axis numbers
      const top = `s(t + h) = ${s1.toFixed(1)} m`; c.font = `600 ${Math.round(11.5 * z)}px system-ui`;
      const rx = Math.max(X(t0) - 10 * z, L + 8 * z + c.measureText(top).width);   // never back over the axis numbers
      label(c, top, rx, Y(s1) - 26 * z, '#dc2626', z, 11.5, 'right');
      label(c, `s(t) = ${s0.toFixed(1)} m`, rx, Y(s1) - 11 * z, '#dc2626', z, 11.5, 'right');
    }
    label(c, `t = 3 s, h = ${gap.toFixed(3)} s: average speed = rise ÷ h = ${m.toFixed(2)} m/s`, 10, 18 * z, '#dc2626', z, 12.5);
    label(c, ph >= 1 ? `h → 0: the velocity at t = 3 s is ${vt.toFixed(2)} m/s (green, dashed)` : `the velocity at t = 3 s is ${vt.toFixed(2)} m/s`, 10, 38 * z, '#16a34a', z, 12.5);
    $('ex2cap').textContent = `Your motion. The gap h shrinks from 4 s towards 0; the red line's slope, rise ÷ h, settles on the velocity at t = 3 s.`; }
  // 3: the tangent sliding along velocity (top); its slope, the acceleration, plotted below as it goes.
  // Each graph's name sits on a line above its box, so the curves and moving dots are never under it
  { const [c, w, h, z] = fig('ex3'), split = h * 0.56, tt = (sec * 1.2) % (T + 1.5), tc = Math.min(tt, T);
    const top = axes(c, w, h, z, cur.v, 'v', 30 * z, split, T, 18 * z), v = valAt(cur.v, tc), m = valAt(cur.a, tc);
    c.save(); c.beginPath(); c.rect(top.L, top.T, top.R - top.L, top.B - top.T); c.clip();
    c.strokeStyle = ORANGE; c.lineWidth = 3; c.beginPath(); c.moveTo(top.X(tc - 1.5), top.Y(v - 1.5 * m)); c.lineTo(top.X(tc + 1.5), top.Y(v + 1.5 * m)); c.stroke(); c.restore();
    c.fillStyle = INFO.v.col; c.beginPath(); c.arc(top.X(tc), top.Y(v), 5 * z, 0, 7); c.fill();
    label(c, `slope at t = ${tc.toFixed(1)} s: ${m.toFixed(2)} m/s²`, top.R, 18 * z, ORANGE, z, 12, 'right');
    const bot = axes(c, w, h, z, cur.a, 'a', split + 24 * z, h, tc, split + 18 * z);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(top.X(tc), top.Y(v)); c.lineTo(bot.X(tc), bot.Y(m)); c.stroke(); c.setLineDash([]);
    c.fillStyle = INFO.a.col; c.beginPath(); c.arc(bot.X(tc), bot.Y(m), 5 * z, 0, 7); c.fill(); }
  { const [c, w, h, z] = fig('ex4'), { X, Y } = axes(c, w, h, z, cur.v, 'v', 50 * z);
    const n = [4, 8, 16, 32, 64, 128][Math.floor(sec / 1.5) % 6], bw = T / n; let sum = 0;
    for (let i = 0; i < n; i++) { const v = valAt(cur.v, i * bw); sum += v * bw;   // height at the left edge, as in the idea figure
      c.fillStyle = v >= 0 ? 'rgba(29,78,216,.22)' : 'rgba(220,38,38,.22)'; c.strokeStyle = 'rgba(29,78,216,.5)'; c.lineWidth = 1;
      c.fillRect(X(i * bw), Math.min(Y(0), Y(v)), X(bw) - X(0), Math.abs(Y(v) - Y(0))); c.strokeRect(X(i * bw), Math.min(Y(0), Y(v)), X(bw) - X(0), Math.abs(Y(v) - Y(0))); }
    label(c, `${n} rectangles: total area = ${sum.toFixed(2)} m`, 10, 18 * z, INK, z, 12.5);
    label(c, `exact distance gone: ${(cur.s[N - 1] - cur.s[0]).toFixed(2)} m`, 10, 38 * z, INK2, z, 12.5); }
}

setSource('s', false);
usePreset(1);   // start with the car speeding up
requestAnimationFrame(frame);
new ResizeObserver(() => motion && explainAll()).observe($('ex1'));
// "Try this" buttons: set the toy up, then scroll back to it
const pause = at => { t = at; playing = false; $('playBtn').textContent = 'Play'; drawAll(); };
const TRY = {
  car: () => usePreset(1),
  ball: () => { usePreset(3); pause(5); },
  drawv: () => { setSource('v'); compute(); },
  nosmooth: () => { $('sigma').value = 0; $('sigval').textContent = '0'; setSource('s'); compute(); },
};
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { TRY[b.dataset.try]?.(); document.getElementById('play').scrollIntoView({ behavior: 'smooth' }); });
window.__motion = { get cur() { return cur; }, setSource, compute };

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
{
  const GUESS = [
    { prompt: 'For its first 5 seconds the car’s acceleration is a flat line: 4 m/s², the same at every moment. Over those seconds its speed graph will be…', options: [
      { label: 'a flat line too', why: 'A flat speed graph would mean no acceleration at all. Here the speed gains 4 m/s every second.' },
      { label: 'a straight line sloping up', right: true, why: 'The speed gains the same 4 m/s every second, and a steady gain is a straight slope.' },
      { label: 'a curve bending upwards', why: 'That is the position graph: its slope, the speed, keeps growing.' }] },
    { prompt: 'At the very top of its throw the ball’s speed is zero. Its acceleration at that moment is…', options: [
      { label: 'zero as well', why: 'If it were, the ball would hang there. Its speed is passing through zero, still changing by 9.81 m/s every second.' },
      { label: '−9.81 m/s², as in the rest of the flight', right: true, why: 'Gravity pulls just as hard at the top. The speed graph is a straight line that crosses zero without flattening.' },
      { label: 'switching from + to −', why: 'The speed switches sign there. The acceleration, the slope of the speed graph, is −9.81 all the way.' }] },
    { prompt: 'A bump on the speed graph means going faster for a while. Where the bump is, the position graph will…', options: [
      { label: 'have a bump too, up and back down', why: 'Position only comes back down if you go backwards. Extra speed adds distance, and that distance stays.' },
      { label: 'get steeper', right: true, why: 'Speed is the slope of position, so more speed is a steeper position graph.' },
      { label: 'not change', why: 'Position is the area under the speed graph, so a bump in speed adds to it.' }] },
    { prompt: 'A hand-drawn position line has tiny wobbles. With smoothing off, which graph shows them biggest?', options: [
      { label: 'Position', why: 'On the position graph they are as tiny as you drew them. Taking slopes is what blows them up.' },
      { label: 'Velocity', why: 'Bigger than in position, yes. But acceleration takes the slope once more and magnifies them again.' },
      { label: 'Acceleration', right: true, why: 'Each slope magnifies a wobble, and acceleration is two slopes away from position.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. The numbers come from motion.rs (the curve y = x·x of "The idea").
  const r4 = v => Math.round(v * 1e4) / 1e4, sl = (x, h) => r4(square_secant_slope(x, h));
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The slope of y = x·x at x = 2', steps: [
      { text: 'Take a step h = 1 to the right. The curve rises from 2·2 = 4 to 3·3 = 9. Rise ÷ run = (9 − 4) ÷ 1 =', answer: sl(2, 1), explain: 'This is the slope of the straight line through the two points: an average over the step.' },
      { text: 'A shorter step, h = 0.5: (2.5·2.5 − 4) ÷ 0.5 = (6.25 − 4) ÷ 0.5 =', answer: sl(2, 0.5), explain: 'Half the step, and the slope moved from 5 to 4.5.' },
      { text: 'Shorter still, h = 0.1: (2.1·2.1 − 4) ÷ 0.1 = (4.41 − 4) ÷ 0.1 =', answer: sl(2, 0.1), explain: 'Each slope is 4 plus the step: 5, 4.5, 4.1.' },
      { text: 'As h shrinks the slopes settle on', answer: sl(2, 0), explain: 'That is the derivative of x·x at x = 2. If y were a position and x the time, it would be the speed at that instant.' }] },
    { kind: 'completion', title: 'The slope of y = x·x at x = 3', intro: 'The first two steps are done. You take the shortest one and say what the slopes settle on.', steps: [
      { text: 'h = 1: (4·4 − 3·3) ÷ 1 = (16 − 9) ÷ 1 =', answer: sl(3, 1), given: true },
      { text: 'h = 0.5: (3.5·3.5 − 9) ÷ 0.5 = (12.25 − 9) ÷ 0.5 =', answer: sl(3, 0.5), given: true },
      { text: 'h = 0.1: (3.1·3.1 − 9) ÷ 0.1 =', answer: sl(3, 0.1), tol: 0.02, hint: '3.1·3.1 = 9.61. Take away 9, then divide by 0.1.', explain: '0.61 ÷ 0.1. The slopes so far: 7, 6.5, 6.1.' },
      { text: 'As h shrinks the slopes settle on', answer: sl(3, 0), tol: 0.05, hint: '7, 6.5, 6.1: each is a whole number plus the step h. What is left when h is gone?', explain: 'Twice the x you stand at: the curve is steeper here than at x = 2.' }] },
    { kind: 'independent', title: 'The slope of y = x·x at x = −1', intro: 'Left of 0 the curve runs downhill, so expect minus signs. All four numbers are yours.', steps: [
      { text: 'h = 1: the curve goes from (−1)·(−1) = 1 to 0·0 = 0. Rise ÷ run =', answer: sl(-1, 1), hint: 'The rise is 0 − 1 = −1 and the run is 1.', explain: 'A fall counts as a negative rise.' },
      { text: 'h = 0.5: the curve goes from 1 to (−0.5)·(−0.5). Rise ÷ run =', answer: sl(-1, 0.5), hint: '(−0.5)·(−0.5) = 0.25, so the rise is 0.25 − 1 = −0.75. Divide by 0.5.', explain: 'Steeper downhill than over the longer step.' },
      { text: 'h = 0.1: the curve goes from 1 to (−0.9)·(−0.9). Rise ÷ run =', answer: sl(-1, 0.1), tol: 0.02, hint: '(−0.9)·(−0.9) = 0.81, so the rise is −0.19. Divide by 0.1.', explain: 'The slopes so far: −1, −1.5, −1.9.' },
      { text: 'As h shrinks the slopes settle on', answer: sl(-1, 0), tol: 0.05, hint: 'Each slope is the same whole number plus the step h.', explain: 'Twice x again: 2·(−1). A negative slope means the curve is going down there.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): which graph is drawn on and what is drawn there
share(() => ({ src, data: Array.from(data), v0 }), s => {
  const d = nums(s?.data, N); if (!d || d.length !== N || !KEYS.includes(s.src)) return;
  setSource(s.src, false); data = Float64Array.from(d); v0 = Number.isFinite(s.v0) ? s.v0 : 0; syncV0(); fixed = null; compute();
});
