// The Fourier series page: a canvas you draw on, the Rust/WebAssembly series (pkg/circles.js), the spinning circles
// that redraw the shape, and the equations with copy buttons. No framework; Pico CSS for the look.
import init, { Fourier } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, lowStakesCheck, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

const canvas = document.getElementById('canvas'), ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const MAX_TERMS = 100;
let stroke = [];          // what is being drawn: [x0, y0, x1, y1, ...] in canvas pixels
let drawing = false;
let fourier = null;       // the fitted series (Rust)
let t = 0, last = 0;      // animation time (radians) and the last frame's clock
let trail = [];           // the pen's path so far this lap
let scanHold = 0;         // seconds the finished scan in step 3 stays on screen

await init();

// ---------- drawing ----------
const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); drawing = true; fourier = null; trail = []; stroke = pos(e); $('hint').classList.add('hidden'); });
canvas.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); const n = stroke.length; if (n && Math.hypot(x - stroke[n - 2], y - stroke[n - 1]) < 1.5) return; stroke.push(x, y); });
const endStroke = () => { if (!drawing) return; drawing = false; if (stroke.length >= 6) fit(); else { stroke = []; $('hint').classList.remove('hidden'); } };
canvas.addEventListener('pointerup', endStroke); canvas.addEventListener('pointercancel', endStroke);

// ---------- the series ----------
function fit() {
  fourier = Fourier.fit(new Float64Array(stroke), MAX_TERMS, 0);   // 0: the crate picks the sample count
  t = 0; trail = [];
  $('terms').max = MAX_TERMS;
  for (const id of ['copyText', 'copyLatex', 'copyJson']) $(id).disabled = false;
  showEquations();
  explain();
}
const terms = () => +$('terms').value;
function showEquations() {
  $('termsVal').textContent = terms();
  if (!fourier) return;
  $('equations').textContent = fourier.equations(terms(), +$('digits').value);
  $('error').textContent = `Fit error with ${terms()} term${terms() > 1 ? 's' : ''}: ${fourier.error(terms()).toFixed(2)} px (root mean square)`;
}
$('terms').addEventListener('input', () => { trail = []; showEquations(); });
$('digits').addEventListener('change', showEquations);
$('clear').addEventListener('click', () => { stroke = []; fourier = null; trail = []; explain(); $('equations').textContent = 'Draw something first.'; $('error').textContent = ''; $('hint').classList.remove('hidden'); for (const id of ['copyText', 'copyLatex', 'copyJson']) $(id).disabled = true; });
const copy = (id, text) => $(id).addEventListener('click', async () => { if (!fourier) return; await navigator.clipboard.writeText(text()); const b = $(id), was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 1200); });
copy('copyText', () => fourier.equations(terms(), +$('digits').value));
copy('copyLatex', () => fourier.latex(terms(), +$('digits').value));
copy('copyJson', () => fourier.json(terms()));

// ---------- presets: shapes made of points, as if drawn ----------
const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
const PRESETS = {
  heart: n => Array.from({ length: n }, (_, i) => { const u = 2 * Math.PI * i / n; return [cx + 14 * Math.pow(Math.sin(u), 3) * 14, cy - (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 14 + 20]; }).flat(),
  star: () => Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 100 : 240, u = -Math.PI / 2 + Math.PI * i / 5; return [cx + r * Math.cos(u), cy + r * Math.sin(u)]; }).flat(),
  square: () => [cx - 200, cy - 200, cx + 200, cy - 200, cx + 200, cy + 200, cx - 200, cy + 200],
  // a simple bird in profile: body, tail, head and beak, as a hand might trace it
  bird: () => [[-300, 20], [-240, 60], [-120, 90], [0, 95], [120, 80], [200, 40], [250, 0], [300, -30], [330, -36], [300, -46], [262, -52], [230, -90], [180, -120], [100, -140], [0, -135], [-80, -115], [-160, -80], [-240, -40], [-330, -30], [-370, -10], [-360, 10], [-330, 10]].map(([x, y]) => [cx + x, cy + y]).flat(),
};
for (const a of document.querySelectorAll('[data-preset]')) a.addEventListener('click', e => { e.preventDefault(); stroke = PRESETS[a.dataset.preset](400); $('hint').classList.add('hidden'); fit(); });

// ---------- animation ----------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  scan.u = Math.min(1, scan.u + dt / 4); if (scan.u >= 1 && (scanHold += dt) > 2.5) { scan.u = 0; scanHold = 0; }
  scanStep(); rebuildStep(dt); penSteps(dt);
  ctx.clearRect(0, 0, W, H);
  if (!fourier) {   // the stroke as it is being drawn
    if (stroke.length >= 4) { ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2.5; path(stroke, drawing ? false : true); ctx.stroke(); }
    return;
  }
  const n = terms();
  if ($('showOriginal').checked) { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; path(stroke, true); ctx.stroke(); }
  // the approximation with n terms, faint, as a guide
  ctx.strokeStyle = 'rgba(29,78,216,.25)'; ctx.lineWidth = 1.5; path(fourier.trace(n, 600), true); ctx.stroke();
  t += dt * +$('speed').value;
  if (t >= 2 * Math.PI) { t -= 2 * Math.PI; trail = []; }
  const arms = fourier.arms(n, t);
  let tipX = fourier.coefficient(0, 0), tipY = fourier.coefficient(2, 0);
  if ($('showCircles').checked) {
    for (let i = 0; i < arms.length; i += 4) {
      const [x, y, r, a] = [arms[i], arms[i + 1], arms[i + 2], arms[i + 3]];
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = 'rgba(220,38,38,.8)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); ctx.stroke();
    }
  }
  if (arms.length) { const l = arms.length - 4; tipX = arms[l] + arms[l + 2] * Math.cos(arms[l + 3]); tipY = arms[l + 1] + arms[l + 2] * Math.sin(arms[l + 3]); }
  trail.push(tipX, tipY);
  if ($('showTrail').checked && trail.length >= 4) { ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 3; path(trail, false); ctx.stroke(); }
  ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(tipX, tipY, 4, 0, 2 * Math.PI); ctx.fill();
}
function path(p, close) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); if (close) ctx.closePath(); }
requestAnimationFrame(frame);

// ---------- the step-by-step pictures below, made from the current shape ----------
const COL = { ink: '#1d4ed8', hot: '#dc2626', yy: '#c026d3', grey: 'rgba(0,0,0,.2)', ok: '#16a34a' };   // yy: y(t), kept apart from red = negative
const SUB = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
// fit points [x0, y0, ...] into a w×h box with a margin: returns a mapping function
function fitBox(pts, w, h, pad = 24) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
  const s = Math.min((w - 2 * pad) / (x1 - x0 || 1), (h - 2 * pad) / (y1 - y0 || 1));
  const ox = (w - s * (x1 - x0)) / 2 - s * x0, oy = (h - s * (y1 - y0)) / 2 - s * y0;
  return { s, map: (x, y) => [ox + s * x, oy + s * y] };
}
function line(c, pts, f, close, color, width) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  for (let i = 0; i < pts.length; i += 2) { const [x, y] = f(pts[i], pts[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  if (close) c.closePath(); c.stroke();
}
function blank(id, msg) {
  const cv = $(id), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  if (msg) { c.fillStyle = '#999'; c.font = '16px system-ui'; c.textAlign = 'center'; c.fillText(msg, cv.width / 2, cv.height / 2); c.textAlign = 'start'; }
  return [c, cv.width, cv.height];
}
function explain() {
  if (!fourier) { for (const id of ['step1', 'step2', 'step3', 'step5', 'step6', 'step7']) blank(id, 'Draw a shape above to fill this in'); return; }
  const out = fourier.outline(), m = out.length / 2;
  // 1, 2 and 7 move with the pen: drawn every frame by penSteps()
  // 3 and 6 move too: drawn every frame by scanStep() and rebuildStep()
  // 4: two waves that cancel, and a wave with itself (fixed)
  orthogonality();
  // 5: the spectrum, with the scanned k outlined
  { const [c, w, h] = blank('step5'), K = 40, pad = 30;
    const size = Array.from({ length: K }, (_, i) => { const k = i + 1; return Math.hypot(fourier.coefficient(0, k), fourier.coefficient(1, k), fourier.coefficient(2, k), fourier.coefficient(3, k)); });
    const L5 = 58, top = Math.max(...size) || 1, bw = (w - L5 - pad) / K, T5 = 40, B5 = h - pad, Y5 = v => B5 - (B5 - T5) * v / top;
    // a size scale in pixels of your drawing
    c.font = '12px system-ui'; c.textAlign = 'right';
    for (const v of [0, top / 2, top]) { c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L5, Y5(v)); c.lineTo(w - pad, Y5(v)); c.stroke(); c.fillStyle = '#888'; c.fillText(`${Math.round(v)}`, L5 - 6, Y5(v) + 4); }
    c.textAlign = 'start';
    c.save(); c.translate(16, (T5 + B5) / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; c.fillStyle = '#666'; c.font = '13px system-ui'; c.fillText('size (px)', 0, 0); c.restore();
    size.forEach((v, i) => { const bh = B5 - Y5(v); c.fillStyle = i < terms() ? COL.ink : '#b8c4e8'; c.fillRect(L5 + i * bw + 1, B5 - bh, bw - 2, bh);
      if (i + 1 === scan.k) { c.strokeStyle = '#111'; c.lineWidth = 2; c.setLineDash([3, 2]); c.strokeRect(L5 + i * bw - 1, B5 - bh - 3, bw + 2, bh + 4); c.setLineDash([]); } });
    c.fillStyle = '#888'; c.font = '13px system-ui'; c.fillText('k = 1', L5, h - 10); c.textAlign = 'right'; c.fillText('40', w - pad, h - 10); c.fillText(`dark: the ${terms()} terms in use above`, w - pad, 22); c.textAlign = 'start'; }
  // 6 (bottom half): small multiples of the shape
  { const cv = $('step6'), c = cv.getContext('2d'), w = cv.width, top = 250, N = [1, 2, 3, 5, 10, 40], cw = w / 6;
    c.clearRect(0, top, w, cv.height - top);
    N.forEach((n, i) => {
      c.save(); c.translate(i * cw, top);
      const { map } = fitBox(out, cw, cv.height - top, 22);
      line(c, out, map, true, COL.grey, 1.2); line(c, fourier.trace(n, 300), map, true, COL.ink, 1.8);
      let hy = Infinity; for (let j = 1; j < out.length; j += 2) hy = Math.min(hy, map(out[j - 1], out[j])[1]);
      c.fillStyle = '#444'; c.font = '600 13px system-ui'; c.textAlign = 'center'; c.fillText(`${n} term${n > 1 ? 's' : ''}`, cw / 2, hy - 8); c.textAlign = 'start'; c.restore();
    }); }
}
$('terms').addEventListener('change', explain);

// ---------- step 3: scanning x(t) with a test wave, and step 6: rebuilding x(t) ----------
const scan = { k: 1, fn: 'sin', xy: 'x', u: 0 };   // u: how far the scan has got, 0..1
function pickK(k) { scan.k = k; scan.u = 0; for (const b of document.querySelectorAll('[data-k]')) b.classList.toggle('on', +b.dataset.k === k); explain(); }
for (const b of document.querySelectorAll('[data-k]')) b.addEventListener('click', () => pickK(+b.dataset.k));
$('kfn').addEventListener('change', e => { scan.fn = e.target.value; scan.u = 0; });
$('kxy').addEventListener('change', e => { scan.xy = e.target.value; scan.u = 0; });
function signal(which) { const out = fourier.outline(), m = out.length / 2, o = which === 'x' ? 0 : 1, v = Array.from({ length: m }, (_, j) => out[2 * j + o]), mean = v.reduce((p, q) => p + q, 0) / m; return v.map(q => q - mean); }
function rowAxes(c, x0, x1, y, label) { c.strokeStyle = '#ddd'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.fillStyle = '#666'; c.font = '13px system-ui'; c.fillText(label, x0, y - 52); }
function scanStep() {
  const cv = $('step3'), c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  if (!fourier) return;
  const x = signal(scan.xy), m = x.length, k = scan.k, wave = j => (scan.fn === 'cos' ? Math.cos : Math.sin)(2 * Math.PI * k * j / m);
  const amp = Math.max(...x.map(Math.abs)) || 1, L = 40, R = W - 16, X = j => L + (R - L) * j / m, upto = Math.floor(scan.u * m);
  const prod = x.map((v, j) => v * wave(j)), pmax = Math.max(...prod.map(Math.abs)) || 1;
  // row 1: the signal and the test wave
  const y1 = 80, s1 = 55 / amp; rowAxes(c, L, R, y1, `${scan.xy}(t), your shape`);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); for (let j = 0; j <= m; j++) { const yy = y1 - 55 * wave(j % m); j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); } c.stroke(); c.setLineDash([]);
  c.strokeStyle = scan.xy === 'x' ? COL.ink : COL.yy; c.lineWidth = 2.5; c.beginPath(); x.forEach((v, j) => { const yy = y1 - v * s1; j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); }); c.stroke();
  c.fillStyle = '#555'; c.font = '13px system-ui'; c.textAlign = 'right'; c.fillText(`dashed: test wave ${scan.fn}(${k === 1 ? 't' : `${k}·t`})`, R, y1 - 52); c.textAlign = 'start';
  // row 2: the product, green above and red below, filled as far as the scan has got
  const y2 = 225, s2 = 55 / pmax; rowAxes(c, L, R, y2, 'their product, moment by moment');
  for (let j = 0; j < m; j++) { const v = prod[j]; c.fillStyle = v >= 0 ? (j < upto ? 'rgba(22,163,74,.75)' : 'rgba(22,163,74,.15)') : (j < upto ? 'rgba(220,38,38,.75)' : 'rgba(220,38,38,.15)'); c.fillRect(X(j), Math.min(y2, y2 - v * s2), Math.max(1, X(1) - X(0)), Math.abs(v * s2)); }
  // row 3: the running total, which ends at a_k
  const run = []; let acc = 0; for (let j = 0; j < m; j++) { acc += prod[j]; run.push(2 * acc / (j + 1)); }   // 2 × the average of the product so far
  const final = run[m - 1], rmax = Math.max(...run.slice(Math.floor(m / 20)).map(Math.abs), 1e-9), y3 = 380, s3 = 60 / rmax;
  rowAxes(c, L, R, y3, '2 × average so far');
  c.strokeStyle = 'rgba(124,58,237,.5)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(L, y3 - final * s3); c.lineTo(R, y3 - final * s3); c.stroke(); c.setLineDash([]);
  c.save(); c.beginPath(); c.rect(0, y3 - 75, W, 150); c.clip(); c.strokeStyle = '#7c3aed'; c.lineWidth = 2.5; c.beginPath(); for (let j = 0; j < Math.max(1, upto); j++) { const yy = y3 - run[j] * s3; j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); } c.stroke(); c.restore();
  // the scan line
  const sx = X(upto); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx, 20); c.lineTo(sx, H - 30); c.stroke();
  const name = { x: { cos: 'a', sin: 'b' }, y: { cos: 'c', sin: 'd' } }[scan.xy][scan.fn], now = run[Math.max(0, upto - 1)];
  c.fillStyle = '#111'; c.font = '600 16px system-ui';
  c.fillText(scan.u >= 1 ? `${name}${SUB(k)} = ${final.toFixed(2)}` : `so far: ${now.toFixed(2)}`, L, H - 8);
  const kind = { x: 0, y: 2 }[scan.xy] + (scan.fn === 'sin' ? 1 : 0);
  $('cap3').textContent = `Scanning ${scan.xy}(t) with ${scan.fn}(${k}·t). The total ends at ${name}${SUB(k)} = ${final.toFixed(2)}, the same number as in the equation above (${fourier.coefficient(kind, k).toFixed(2)}). ${Math.abs(final) < 0.05 * amp ? 'Almost nothing: green and red cancel, so this wave is hardly in your shape.' : 'Big: the shape keeps agreeing with this wave.'}`;
}
// step 4: cos(3·t)·cos(2·t) cancels; cos(3·t)·cos(3·t) averages ½
function orthogonality() {
  const cv = $('step4'), c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
  const n = 300, panels = [[3, 2, 'cos(3·t) × cos(2·t)'], [3, 3, 'cos(3·t) × cos(3·t)']];
  panels.forEach(([p, q, title], i) => {
    const L = i * W / 2 + 14, R = (i + 1) * W / 2 - 14, X = j => L + (R - L) * j / n, f = j => Math.cos(2 * Math.PI * p * j / n), g = j => Math.cos(2 * Math.PI * q * j / n);
    c.fillStyle = '#333'; c.font = '600 15px system-ui'; c.fillText(title, L, 22);
    const y1 = 95; for (const [fn, col] of [[f, COL.ink], [g, '#ea580c']]) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let j = 0; j <= n; j++) { const yy = y1 - 50 * fn(j); j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); } c.stroke(); }
    const y2 = 270; c.strokeStyle = '#ccc'; c.beginPath(); c.moveTo(L, y2); c.lineTo(R, y2); c.stroke();
    let sum = 0; for (let j = 0; j < n; j++) { const v = f(j) * g(j); sum += v; c.fillStyle = v >= 0 ? 'rgba(22,163,74,.7)' : 'rgba(220,38,38,.7)'; c.fillRect(X(j), Math.min(y2, y2 - 80 * v), Math.max(1, X(1) - X(0)), Math.abs(80 * v)); }
    const avg = sum / n; c.strokeStyle = '#7c3aed'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(L, y2 - 80 * avg); c.lineTo(R, y2 - 80 * avg); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#111'; c.font = '600 16px system-ui'; c.fillText(`average = ${Math.abs(avg) < 1e-9 ? '0' : avg.toFixed(2)}`, L, H - 30);
    c.font = '13px system-ui'; c.fillStyle = '#555'; c.fillText(i ? 'never below zero' : 'green and red areas are equal', L, H - 10);
  });
}
// step 6 (top half): x(t) rebuilt one wave at a time
let rebuildN = 1, rebuildT = 0;
function rebuildStep(dt) {
  const cv = $('step6'), c = cv.getContext('2d'), W = cv.width; c.clearRect(0, 0, W, 245);
  if (!fourier) return;
  rebuildT += dt; if (rebuildT > 0.9) { rebuildT = 0; rebuildN = rebuildN >= 12 ? 1 : rebuildN + 1; }
  const x = signal('x'), m = x.length, amp = Math.max(...x.map(Math.abs)) || 1, L = 40, R = W - 16, X = j => L + (R - L) * j / m, y0 = 120, s = 80 / amp;
  const a0 = fourier.coefficient(0, 0), part = n => j => { const t = 2 * Math.PI * j / m; let v = 0; for (let k = 1; k <= n; k++) v += fourier.coefficient(0, k) * Math.cos(k * t) + fourier.coefficient(1, k) * Math.sin(k * t); return v; };
  c.strokeStyle = '#ddd'; c.beginPath(); c.moveTo(L, y0); c.lineTo(R, y0); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.beginPath(); x.forEach((v, j) => { j ? c.lineTo(X(j), y0 - v * s) : c.moveTo(X(j), y0 - v * s); }); c.stroke();
  const last = j => fourier.coefficient(0, rebuildN) * Math.cos(rebuildN * 2 * Math.PI * j / m) + fourier.coefficient(1, rebuildN) * Math.sin(rebuildN * 2 * Math.PI * j / m);
  c.strokeStyle = 'rgba(234,88,12,.7)'; c.lineWidth = 1.5; c.beginPath(); for (let j = 0; j <= m; j++) { const yy = y0 - last(j % m) * s; j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); } c.stroke();
  const sum = part(rebuildN); c.strokeStyle = COL.ink; c.lineWidth = 2.5; c.beginPath(); for (let j = 0; j <= m; j++) { const yy = y0 - sum(j % m) * s; j ? c.lineTo(X(j), yy) : c.moveTo(X(j), yy); } c.stroke();
  c.fillStyle = '#333'; c.font = '600 15px system-ui'; c.fillText(`x(t) from ${rebuildN} wave${rebuildN > 1 ? 's' : ''}`, L, 22);
  c.font = '13px system-ui'; c.fillStyle = '#ea580c'; c.fillText(`orange: the wave just added, k = ${rebuildN}`, L + 170, 22); c.fillStyle = '#888'; c.fillText('grey: what you drew', R - 130, 22);
}

// steps 1, 2 and 7: a pen going round the outline at an even pace; t runs 0 .. 2π, then holds a moment
let penT = 0;
const tOf = () => Math.min(2 * Math.PI, penT);
function penSteps(dt) {
  if (!fourier) return;
  penT += dt * 0.9; if (penT > 2 * Math.PI + 1.2) penT = 0;
  const out = fourier.outline(), m = out.length / 2, t = tOf(), j = Math.min(m - 1, Math.floor(t / (2 * Math.PI) * m));
  const tLabel = `t = ${t.toFixed(1)} of 2π (6.28)`;
  // 1: the points as drawn, and re-spaced evenly, with the pen walking round
  { const [c, w, h] = blank('step1'), half = w / 2, { map } = fitBox(out, half, h - 70, 22), raw = stroke, n = raw.length / 2;
    const show = (pts, cnt, x0, col) => { c.save(); c.translate(x0, 44); line(c, out, map, true, COL.grey, 1.5); const every = Math.max(1, Math.round(cnt / 48)); for (let i = 0; i < cnt; i += every) { const [x, y] = map(pts[2 * i], pts[2 * i + 1]); c.fillStyle = col; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } c.restore(); return every; };
    const e1 = show(raw, n, 0, '#94a3b8'), e2 = show(out, m, half, COL.ink);
    c.fillStyle = '#333'; c.font = '600 14px system-ui'; c.textAlign = 'center';
    c.fillText('as you drew it', half / 2, 20); c.fillText('re-spaced evenly', half * 1.5, 20);
    c.font = '12px system-ui'; c.fillStyle = '#666';
    c.fillText(e1 > 1 ? `every ${e1}th of ${n} points` : `${n} points`, half / 2, 38); c.fillText(`every ${e2}th of ${m} points`, half * 1.5, 38);
    c.textAlign = 'start';
    c.strokeStyle = '#e5e1d8'; c.beginPath(); c.moveTo(half, 30); c.lineTo(half, h - 30); c.stroke();
    c.save(); c.translate(half, 44);
    const [sx, sy] = map(out[0], out[1]); c.fillStyle = COL.ok; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill();
    const [px, py] = map(out[2 * j], out[2 * j + 1]); c.fillStyle = COL.hot; c.beginPath(); c.arc(px, py, 6.5, 0, 7); c.fill();
    c.restore();
    c.fillStyle = '#111'; c.font = '600 14px system-ui'; c.textAlign = 'center'; c.fillText(`pen: ${tLabel}`, half * 1.5, h - 12); c.textAlign = 'start'; }
  // 2: x(t) and y(t) against t, the pen's place on the outline linked to both
  { const [c, w, h] = blank('step2'), box = 190, { map } = fitBox(out, box, box, 14), L2 = 236, R2 = w - 16, T2 = 40, B2 = h - 40;
    // the outline, small, with the pen and its two positions
    c.save(); c.translate(10, (h - box) / 2);
    c.strokeStyle = '#e5e1d8'; c.strokeRect(0, 0, box, box);
    line(c, out, map, true, COL.grey, 1.5);
    const [px, py] = map(out[2 * j], out[2 * j + 1]);
    c.setLineDash([3, 3]); c.lineWidth = 1.2; c.strokeStyle = COL.ink; c.beginPath(); c.moveTo(px, py); c.lineTo(px, box); c.stroke();
    c.strokeStyle = COL.yy; c.beginPath(); c.moveTo(px, py); c.lineTo(0, py); c.stroke(); c.setLineDash([]);
    c.fillStyle = COL.hot; c.beginPath(); c.arc(px, py, 5.5, 0, 7); c.fill();
    c.fillStyle = COL.ink; c.font = '600 13px system-ui'; c.fillText('x', px + 4, box - 4); c.fillStyle = COL.yy; c.fillText('y', 4, py - 5);
    c.restore();
    // x is left-right; y is drawn with up as up, the same way as on your shape
    const xs = [], ys = []; for (let i = 0; i < m; i++) { xs.push(out[2 * i]); ys.push(-out[2 * i + 1]); }
    const nrm = v => { const lo = Math.min(...v), hi = Math.max(...v); return u => (u - lo) / (hi - lo || 1); };
    const nx = nrm(xs), ny = nrm(ys), X = i => L2 + (R2 - L2) * i / m, Y = (f, v, row) => row ? B2 - (B2 - T2) / 2 * 0.9 * f(v) : T2 + (B2 - T2) / 2 * (1 - 0.9 * f(v));
    c.strokeStyle = '#ddd'; c.lineWidth = 1; c.strokeRect(L2, T2, R2 - L2, B2 - T2); c.beginPath(); c.moveTo(L2, (T2 + B2) / 2); c.lineTo(R2, (T2 + B2) / 2); c.stroke();
    for (const [vs, f, col, row] of [[xs, nx, COL.ink, 0], [ys, ny, COL.yy, 1]]) {
      c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); vs.forEach((v, i) => { const yy = Y(f, v, row); i ? c.lineTo(X(i), yy) : c.moveTo(X(i), yy); }); c.stroke();
      c.fillStyle = col; c.beginPath(); c.arc(X(j), Y(f, vs[j], row), 5, 0, 7); c.fill();
    }
    c.strokeStyle = 'rgba(220,38,38,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X(j), T2); c.lineTo(X(j), B2); c.stroke();
    c.font = '600 13px system-ui'; c.fillStyle = COL.ink; c.fillText('x(t): left–right', L2 + 4, T2 - 8); c.fillStyle = COL.yy; c.textAlign = 'right'; c.fillText('y(t): up–down', R2, T2 - 8);
    c.fillStyle = '#888'; c.font = '13px system-ui'; c.textAlign = 'start'; c.fillText('0', L2, h - 22); c.textAlign = 'right'; c.fillText('2π', R2, h - 22);
    c.fillStyle = '#111'; c.font = '600 13px system-ui'; c.textAlign = 'center'; c.fillText(tLabel, (L2 + R2) / 2, h - 12); c.textAlign = 'start'; }
  // 7: the chain of circles turning, each arm labelled with how many times it turns per lap; an inset magnifies the small ones
  { const [c, w, h] = blank('step7'), N = 8, ib = 196, { map, s } = fitBox(out, w - ib - 16, h - 40, 26), arms = fourier.arms(N, t), next = fourier.arms(N, t + 1e-3);
    const na = arms.length / 4, ks = []; for (let q = 0; q < na; q++) ks.push(Math.round((next[4 * q + 3] - arms[4 * q + 3]) / 1e-3));
    const tr = fourier.trace(N, 400);
    // arms `from`.. drawn through the mapping f (scale sc); an arm drawn longer than minR px gets its number,
    // unless that would land on a number already written
    // `only`, if given: the arms that get a circle and a number; the others are drawn as a bare arm
    // `key`, if given: the shown arms' numbers are not written beside them but their middles collected here, [x, y, k]
    const chain = (f, sc, from, lw, minR, only = null, key = null) => {
      let tip = null; const put = [];
      for (let q = from; q < na; q++) {
        const [x, y] = f(arms[4 * q], arms[4 * q + 1]), r = arms[4 * q + 2] * sc, a = arms[4 * q + 3], shown = !only || only.has(q);
        if (shown) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
        tip = [x + r * Math.cos(a), y + r * Math.sin(a)];
        c.strokeStyle = COL.hot; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); c.lineTo(...tip); c.stroke();
        // beside the middle of the arm, on the other side if the first side is taken
        const spot = [1, -1].map(sd => [x + r * 0.5 * Math.cos(a) - sd * 10 * Math.sin(a), y + r * 0.5 * Math.sin(a) + sd * 10 * Math.cos(a) + 4])
          .find(([lx, ly]) => put.every(([px, py]) => Math.hypot(px - lx, py - ly) > 22));
        if (shown && key) key.push([x + r * 0.5 * Math.cos(a), y + r * 0.5 * Math.sin(a), ks[q]]);
        else if (shown && r > minR && spot) { const [lx, ly] = spot; put.push(spot); c.fillStyle = '#7f1d1d'; c.font = '600 12px system-ui'; c.textAlign = 'center'; c.fillText(`${ks[q]}`, lx, ly); c.textAlign = 'start'; }
      }
      return tip;
    };
    c.save(); c.translate(0, 40);
    line(c, tr, map, true, 'rgba(29,78,216,.3)', 2);
    const tip = chain(map, s, 0, 1.8, 40);
    c.fillStyle = COL.hot; c.beginPath(); c.arc(tip[0], tip[1], 5, 0, 7); c.fill();
    // the inset: every arm after the first, alone, magnified to fill the box (only the biggest with circles, below)
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let q = 1; q < na; q++) { const [x, y, r] = arms.slice(4 * q, 4 * q + 3); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    const ix = w - ib - 8, iy = (h - 40 - ib) / 2, zs = (ib - 16) / Math.max(x1 - x0, y1 - y0, 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const zmap = (x, y) => [ix + ib / 2 + (x - mx) * zs, iy + ib / 2 + (y - my) * zs];
    if (na > 1) {
      const [bx0, by0] = map(x0, y0), [bx1, by1] = map(x1, y1);
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; c.strokeRect(bx0 - 3, by0 - 3, bx1 - bx0 + 6, by1 - by0 + 6);
      c.setLineDash([3, 3]); c.beginPath(); c.moveTo(bx1 + 3, by0 - 3); c.lineTo(ix, iy); c.moveTo(bx1 + 3, by1 + 3); c.lineTo(ix, iy + ib); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#fff'; c.fillRect(ix, iy, ib, ib); c.strokeStyle = 'rgba(0,0,0,.45)'; c.strokeRect(ix, iy, ib, ib);
      c.save(); c.beginPath(); c.rect(ix, iy, ib, ib); c.clip();
      // only the 3 biggest of these get their circle and number, so the box stays readable; the rest are short arms to the pen
      const big = new Set([...Array(na - 1).keys()].map(q => q + 1).sort((p, q) => arms[4 * q + 2] - arms[4 * p + 2]).slice(0, 3));
      const key = [], zt = chain(zmap, zs, 1, 1.6, 12, big, key); c.fillStyle = COL.hot; c.beginPath(); c.arc(zt[0], zt[1], 4.5, 0, 7); c.fill();
      c.restore();
      // their numbers in three fixed places under the box, left to right in the order of the arms' middles, each joined
      // to the middle of its arm by a thin line: every one always shows, however crowded the box
      key.sort((p, q) => p[0] - q[0]).forEach(([x, y, k], i) => {
        const lx = ix + ib * (2 * i + 1) / (2 * key.length), ly = iy + ib + 18;
        c.strokeStyle = 'rgba(127,29,29,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(lx, ly - 14); c.stroke();
        c.fillStyle = '#7f1d1d'; c.font = '600 12px system-ui'; c.textAlign = 'center'; c.fillText(`${k}`, lx, ly); c.textAlign = 'start';
      });
      c.fillStyle = '#555'; c.font = '12px system-ui'; c.fillText(`the smaller arms, ${Math.round(zs / s)}× bigger`, ix, iy - 8);
    }
    c.restore();
    c.fillStyle = '#111'; c.font = '600 13px system-ui'; c.fillText(tLabel, 12, 20);
    c.fillStyle = '#555'; c.font = '12px system-ui'; c.fillText('number on an arm: turns per lap (minus: the other way round)', 12, 38); }
}

// start with a shape so the page is alive; drawing replaces it
stroke = PRESETS.heart(400); fit(); pickK(3);

// for tests: draw a shape programmatically
window.__circles = { setStroke(pts) { stroke = pts; $('hint').classList.add('hidden'); fit(); }, get fourier() { return fourier; }, terms };

// "Try this" buttons: set the toy up, then scroll back to it
const setTerms = n => { $('terms').value = n; $('terms').dispatchEvent(new Event('input')); explain(); };
const TRY = {
  terms1: () => setTerms(1),
  star10: () => { stroke = PRESETS.star(400); $('hint').classList.add('hidden'); fit(); setTerms(10); },
  square: () => { stroke = PRESETS.square(400); $('hint').classList.add('hidden'); fit(); setTerms(1); let n = 1; const id = setInterval(() => { n = Math.min(100, n + 3); setTerms(n); if (n >= 100) clearInterval(id); }, 120); },
};
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { TRY[b.dataset.try]?.(); document.getElementById('play').scrollIntoView({ behavior: 'smooth' }); });

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'With 1 term, a single circle has to draw the whole shape. Whatever you drew, it will come out as…', options: [
    { label: 'an ellipse', right: true, why: 'One cosine and one sine for x, and the same for y, can only trace an ellipse.' },
    { label: 'a small copy of the shape', why: 'One term keeps only the slowest wave. All the detail of the shape is in the faster ones.' },
    { label: 'a straight line', why: 'Only if the ellipse happens to be squashed flat. In general one term gives an ellipse.' }] },
  { prompt: 'The star and the heart, each with 10 terms. Which one will look closer to its original?', options: [
    { label: 'The heart', right: true, why: 'Its long smooth curves need only a few waves. The star’s sharp points need many fast ones.' },
    { label: 'The star', why: 'Straight edges look simple, but the sharp points between them need many fast waves.' },
    { label: 'Both the same', why: 'The same number of terms goes much further on smooth curves than on corners.' }] },
  { prompt: 'A circle drawn by hand. How much of it will be in the first term, k = 1?', options: [
    { label: 'Nearly all of it', right: true, why: 'A circle is exactly one spinning circle. The later terms only carry the wobble of your hand.' },
    { label: 'About half', why: 'A perfect circle is the k = 1 term and nothing else. Only the wobble of your hand is left for the rest.' },
    { label: 'It is spread evenly over all the terms', why: 'Smooth, round shapes sit in the slow waves. A circle sits in the slowest one alone.' }] },
  { prompt: 'The square, with the terms sliding from 1 up to 100. The fit error will…', options: [
    { label: 'drop fast at first, then slowly', right: true, why: 'The big slow waves carry most of the shape. The corners need many small fast ones.' },
    { label: 'drop by the same amount with each term', why: 'Each new wave is smaller than the ones before it, so it removes less of the error.' },
    { label: 'reach exactly zero part of the way', why: 'Smooth waves can only approximate a corner. The error keeps shrinking but is still there at 100.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Your turn: the idea used on cases the page has not shown
lowStakesCheck($('check1'), { prompt: 'A tuning fork gives a pure tone: its curve is one plain sine wave. In its Fourier recipe, how many of the amounts are not zero?', options: [
  { label: 'One', right: true, why: 'The curve already is one of the ingredients, so the recipe is that wave and nothing else.' },
  { label: 'All of them, getting smaller', why: 'That is what a curve with corners needs. A plain sine wave has no corners to build.' },
  { label: 'None', why: 'Then the sum would be a flat line. The recipe needs the one wave the fork makes.' }] });
lowStakesCheck($('check2'), { prompt: 'A curve is exactly 3·sin(5·t). You hold the test wave sin(2·t) against it, multiply, and average over one lap. What do you get?', options: [
  { label: '0', right: true, why: 'The test wave finds nothing of itself in this curve.' },
  { label: '3', why: 'That is the amount of sin(5·t) in the curve. The test wave here is sin(2·t), a different wave.' },
  { label: '1.5', why: 'That is what the test wave sin(5·t) would give. This test wave repeats 2 times per lap, not 5.' }],
  justify: { prompt: 'And why?', options: [
    { label: 'The two waves agree exactly as often as they disagree, so the green and the red cancel', right: true, why: 'Two different waves that each repeat a whole number of times per lap always cancel when multiplied (step 4).' },
    { label: 'The test wave is too slow to reach the curve', why: 'Speed is not the point: any two different whole-number waves cancel, faster or slower.' },
    { label: 'The curve is too small to measure', why: 'Its size is 3. A test with sin(5·t) would find it at once.' }] } });
lowStakesCheck($('check3'), { prompt: 'Same curve, 3·sin(5·t). Now the test wave is sin(5·t). What is the average of the product over one lap?', options: [
  { label: '1.5', right: true, why: 'A wave times itself averages ½, so the product averages 3 × ½. Twice that, 3, is the amount in the recipe.' },
  { label: '3', why: 'That is the amount itself, which is twice the average. The average is half of it.' },
  { label: '0', why: 'Only different waves cancel. A wave times itself is never below zero.' }] });
exitTicket($('ticket'), BANK);

// Together (together/share.js): the drawing is shared; it is fitted again only when it changed
const same = (p, q) => p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 1e-3);
share(() => ({ stroke, drawing }), s => {
  const pts = nums(s?.stroke, 40000); if (!pts || pts.length % 2) return;
  // the same points can arrive twice: while drawing, then finished; only skip when nothing would change
  if (same(pts, stroke) && (s.drawing || fourier)) return;
  stroke = [...pts]; $('hint').classList.toggle('hidden', stroke.length > 0);
  if (!s.drawing && stroke.length >= 6) fit(); else { fourier = null; trail = []; }
});
