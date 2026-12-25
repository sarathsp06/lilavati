// Attention: six words as points on a map of meaning; the chosen word scores every word with a dot product,
// turns the scores into weights with softmax and moves to the weighted average. Maths: pkg/lilavati.js
// (attention.rs). The idea figure does it with one query and three keys; the step figures derive each part on
// screen from the reader's word, turn and sharpness: the dot product as a shadow, e^(s·score), dividing by the
// total, the weighted average tip to tail, the sharpness sweep, Q·Kᵀ cell by cell, and why scores are divided by √d.
import init, { att_softmax, att_queries, att_scores, att_weights, att_outputs, att_random_dots, att_exp, dot as vdot } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const ACC = '#e11d48', INK = '#1c1917', INK2 = '#57534e', BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
function fmt(v, d = 2) {
  if (!Number.isFinite(v)) return '–';
  if (Math.abs(v) >= 1e4) return v.toExponential(1).replace('-', '−');
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d);
  return v.toFixed(d).replace('-', '−');
}
const pct = w => w >= 0.995 ? '100 %' : w < 0.005 ? '0 %' : `${Math.round(w * 100)} %`;
const pairs = a => { const v = Array.from(a), out = []; for (let i = 0; i < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };

// ---------- the words ----------
const WORDS = ['cat', 'dog', 'sat', 'slept', 'mat', 'sofa'];
const HOME = [[2.1, 0.2], [1.6, 1.3], [-0.6, 1.9], [-1.1, 1.7], [-0.9, -1.9], [-0.2, -2.1]];
const COL = ['#ea580c', '#d97706', '#2563eb', '#0891b2', '#16a34a', '#65a30d'];
const N = WORDS.length, LIM = 3;
const q = w => `“${w}”`;

let P = HOME.map(p => p.slice()), ask = 2, theta = -90, sharp = 1;
let A = null;   // everything worked out from the current words, turn and sharpness
function calc() {
  const flat = P.flat();
  A = { Q: pairs(att_queries(flat, theta)), S: Array.from(att_scores(flat, theta)), W: Array.from(att_weights(flat, theta, sharp)), O: pairs(att_outputs(flat, theta, sharp)) };
}
const row = (M, i) => M.slice(i * N, i * N + N);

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
  g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.3);
  text(g, s, x, y, col, size, z, 600, align);
}
function arrow(g, x1, y1, x2, y2, col, lw, z, head = 9) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), hd = Math.min(head * z, L * 0.6);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * hd * 0.6, y2 - Math.sin(a) * hd * 0.6); g.stroke();
  if (L < 1) return;
  g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42)); g.lineTo(x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42)); g.closePath(); g.fill();
}
function dot(g, x, y, z, fill, stroke = '#fff', r = 5) {
  g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 1.5 * z; g.beginPath(); g.arc(x, y, r * z, 0, 7); g.fill(); g.stroke();
}
function diamond(g, x, y, r, fill, stroke, lw) {
  g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = lw;
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke();
}
// a square-scaled window of the plane around (cx, cy), halfW wide each way, fitted into a rectangle
function win(L, T, W, Hh, cx, cy, halfW) {
  const s = W / (2 * halfW), halfH = Hh / (2 * s);
  return { s, L, T, W, H: Hh, X: x => L + (x - (cx - halfW)) * s, Y: y => T + ((cy + halfH) - y) * s, x: px => cx - halfW + (px - L) / s, y: py => cy + halfH - (py - T) / s };
}
function grid(g, f, step = 1) {
  g.fillStyle = '#fcfbf9'; g.fillRect(f.L, f.T, f.W, f.H);
  g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1;
  const x0 = Math.ceil(f.x(f.L) / step) * step, y0 = Math.ceil(f.y(f.T + f.H) / step) * step;
  for (let x = x0; x <= f.x(f.L + f.W); x += step) { g.beginPath(); g.moveTo(f.X(x), f.T); g.lineTo(f.X(x), f.T + f.H); g.stroke(); }
  for (let y = y0; y <= f.y(f.T); y += step) { g.beginPath(); g.moveTo(f.L, f.Y(y)); g.lineTo(f.L + f.W, f.Y(y)); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.beginPath(); g.moveTo(f.X(0), f.T); g.lineTo(f.X(0), f.T + f.H); g.moveTo(f.L, f.Y(0)); g.lineTo(f.L + f.W, f.Y(0)); g.stroke();
}
// the text size that lets the widest of these lines fit in avail pixels (never bigger than z)
function fitz(g, lines, size, avail, z, weight = 700) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  const mw = Math.max(...lines.map(s => g.measureText(s).width));
  return mw > avail ? z * avail / mw : z;
}
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

// ---------- the idea: one query, three keys ----------
const KEYS = [[2, 0], [0, 2], [-1.6, -1.2]], KN = ['A', 'B', 'C'], KC = ['#2563eb', '#0891b2', '#7c3aed'];
let phi = 20;
function ideaFig() {
  const [g, w, h, z] = fig('ideaCanvas');
  const a = phi * Math.PI / 180, qv = [1.4 * Math.cos(a), 1.4 * Math.sin(a)];
  const sc = KEYS.map(k => qv[0] * k[0] + qv[1] * k[1]), ex = sc.map(Math.exp), wt = Array.from(att_softmax(sc, 1));
  const out = [0, 1].map(d => KEYS.reduce((s, k, j) => s + wt[j] * k[d], 0));
  // left: the plane
  const f = win(12 * z, 12 * z, h - 24 * z, h - 24 * z, 0, 0, 2.6);
  grid(g, f);
  KEYS.forEach((k, j) => {
    g.strokeStyle = rgba(ACC, 0.12 + 0.6 * wt[j]); g.lineWidth = (1 + 14 * wt[j]) * z;
    g.beginPath(); g.moveTo(f.X(k[0]), f.Y(k[1])); g.lineTo(f.X(out[0]), f.Y(out[1])); g.stroke();
    arrow(g, f.X(0), f.Y(0), f.X(k[0]), f.Y(k[1]), KC[j], 2.5, z);
    tag(g, KN[j], f.X(k[0] * 1.12) + 4 * z, f.Y(k[1] * 1.12) + 5 * z, KC[j], 16, z);
  });
  arrow(g, f.X(0), f.Y(0), f.X(qv[0]), f.Y(qv[1]), ACC, 3.5, z);
  tag(g, 'q', f.X(qv[0] * 0.5 - qv[1] * 0.18), f.Y(qv[1] * 0.5 + qv[0] * 0.18) + 6 * z, ACC, 16, z, 'center');
  diamond(g, f.X(out[0]), f.Y(out[1]), 9 * z, '#fff', INK, 2.5 * z);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(f.L, f.T, f.W, f.H);
  // right: three columns of bars
  const L = f.L + f.W + 30 * z, cw = (w - L - 14 * z) / 3, top = 50 * z, rh = (h - top - 30 * z) / 3;
  const cols = [['score q·k', sc, Math.max(...sc.map(Math.abs)), true], ['e^score', ex, Math.max(...ex), false], ['weight', wt, 1, false]];
  cols.forEach(([title, v, mx, signed], c) => {
    const x0 = L + c * cw, bw = cw - 22 * z;
    text(g, title, x0, top - 18 * z, INK2, 13, z, 700);
    if (c > 0) text(g, '→', x0 - 18 * z, top + 1.5 * rh, INK2, 18, z, 600);
    KEYS.forEach((_, j) => {
      const y = top + j * rh + rh * 0.2, bh = rh * 0.42, base = signed ? x0 + bw / 2 : x0, len = (signed ? bw / 2 : bw) * v[j] / (mx || 1);
      g.fillStyle = '#f5f5f4'; g.fillRect(x0, y, bw, bh);
      g.fillStyle = signed && v[j] < 0 ? RED : KC[j]; g.fillRect(Math.min(base, base + len), y, Math.abs(len), bh);
      if (signed) { g.strokeStyle = INK2; g.lineWidth = 1; g.beginPath(); g.moveTo(base, y - 3 * z); g.lineTo(base, y + bh + 3 * z); g.stroke(); }
      text(g, `${KN[j]}: ${c === 2 ? fmt(v[j]) : fmt(v[j], v[j] > 99 ? 0 : 2)}`, x0, y + bh + 17 * z, INK, 13, z, 600);
    });
  });
  const e = s => `e^${fmt(s)}`;
  $('ideaCap').innerHTML = `scores: ${KN.map((n, j) => `q·${n} = ${fmt(qv[0])}×${fmt(KEYS[j][0], 1)} + ${fmt(qv[1])}×${fmt(KEYS[j][1], 1)} = <b>${fmt(sc[j])}</b>`).join(' · ')}<br>` +
    `weights: ${KN.map((n, j) => `${n}: ${e(sc[j])} ÷ (${sc.map(e).join(' + ')}) = <b>${fmt(wt[j])}</b>`).join(' · ')}<br>` +
    `answer: ${KN.map((n, j) => `${fmt(wt[j])}·${n}`).join(' + ')} = <b>(${fmt(out[0])}, ${fmt(out[1])})</b>, the diamond`;
}
$('phi').addEventListener('input', () => { phi = clamp(+$('phi').value, -180, 180); $('phiVal').textContent = `${phi}°`.replace('-', '−'); ideaFig(); });

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
let F = null;
function drawStage(sec = performance.now() / 1000) {
  const W = cv.width, Hh = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.4);
  c.clearRect(0, 0, W, Hh);
  const m = 10, f = F = win(m, m, W - 2 * m, Hh - 2 * m, 0, 0, LIM);
  grid(c, f);
  const w = row(A.W, ask), sc = row(A.S, ask), qa = A.Q[ask], out = A.O[ask], me = P[ask];
  c.save(); c.beginPath(); c.rect(f.L, f.T, f.W, f.H); c.clip();
  // the line the question points along
  const qn = Math.hypot(...qa) || 1, ux = qa[0] / qn, uy = qa[1] / qn;
  c.strokeStyle = rgba(ACC, 0.25); c.lineWidth = 1.5 * z; c.setLineDash([6 * z, 6 * z]);
  c.beginPath(); c.moveTo(f.X(-5 * ux), f.Y(-5 * uy)); c.lineTo(f.X(5 * ux), f.Y(5 * uy)); c.stroke(); c.setLineDash([]);
  // lines from every word to the asker, thick where the weight is big, with meaning flowing along them
  for (let j = 0; j < N; j++) {
    if (j === ask) continue;
    c.strokeStyle = rgba(ACC, 0.1 + 0.55 * w[j]); c.lineWidth = (1 + 18 * w[j]) * z; c.lineCap = 'round';
    c.beginPath(); c.moveTo(f.X(P[j][0]), f.Y(P[j][1])); c.lineTo(f.X(me[0]), f.Y(me[1])); c.stroke();
    const k = Math.round(w[j] * 14);
    for (let m2 = 0; m2 < k; m2++) {
      const t = still ? (m2 + 0.5) / k : (sec * 0.45 + m2 / k) % 1;
      dot(c, f.X(lerp(P[j][0], me[0], t)), f.Y(lerp(P[j][1], me[1], t)), z, COL[j], '#fff', 3.2);
    }
  }
  // the question q, from the middle of the map
  arrow(c, f.X(0), f.Y(0), f.X(qa[0]), f.Y(qa[1]), ACC, 4, z, 13);
  // the new point
  c.strokeStyle = INK; c.lineWidth = 2 * z; c.setLineDash([5 * z, 5 * z]);
  c.beginPath(); c.moveTo(f.X(me[0]), f.Y(me[1])); c.lineTo(f.X(out[0]), f.Y(out[1])); c.stroke(); c.setLineDash([]);
  c.restore();
  // the words: each label block (name over percentage) beside its dot; two words close together get their blocks
  // pushed apart up and down, a few small steps, so the names don't overlap
  const lab = P.map((p, j) => {
    const x = f.X(p[0]), y = f.Y(p[1]), right = x < f.L + f.W - 110 * z;
    c.font = `600 ${Math.round(19 * z)}px system-ui`; const wd = Math.max(c.measureText(WORDS[j]).width, 60 * z);
    return { x, y, right, dy: 0, x0: right ? x + 13 * z : x - 19 * z - wd, x1: right ? x + 19 * z + wd : x - 13 * z };
  });
  for (let it = 0; it < 8; it++) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const a = lab[i], b = lab[j], need = 46 * z, gap = (b.y + b.dy) - (a.y + a.dy);
    if (a.x1 < b.x0 || b.x1 < a.x0 || Math.abs(gap) >= need) continue;
    const push = (need - Math.abs(gap)) / 2 * (gap >= 0 ? 1 : -1); a.dy -= push; b.dy += push;
  }
  // and a block that lands on another word's dot moves off it, up or down, whichever is nearer
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    const a = lab[i], d = lab[k], r = 18 * z, t = a.y + a.dy - 27 * z, b = a.y + a.dy + 22 * z;
    if (k === i || d.x < a.x0 - r || d.x > a.x1 + r || d.y < t - r || d.y > b + r) continue;
    a.dy += d.y - (t + b) / 2 > 0 ? d.y - r - b : d.y + r - t;
  }
  // the name of q goes beside its arrow, at the first spot along it (middle first, close on either side, then further
  // out) that is clear of every word's label block and dot and of the new point's label; drawn after the words so
  // nothing covers it
  const qs = `q of ${q(WORDS[ask])}`; c.font = `600 ${Math.round(15 * z)}px system-ui`; const qw = c.measureText(qs).width;
  const nx = f.X(out[0]), ny = f.Y(out[1]), gap = 4 * z;
  const busy = [...lab.map(a => [a.x0, a.y + a.dy - 27 * z, a.x1, a.y + a.dy + 22 * z]), ...lab.map(a => [a.x - 11 * z, a.y - 11 * z, a.x + 11 * z, a.y + 11 * z]),
    [nx - 12 * z, ny - 16 * z, nx + 20 * z + c.measureText(`new ${q(WORDS[ask])}`).width, ny + 12 * z]];
  let qt = null;
  for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) for (const off of [0.22, 0.45]) for (const sd of [1, -1]) for (const flip of [false, true]) {
    if (qt) break;
    const qm = [qa[0] * t - sd * uy * off, qa[1] * t + sd * ux * off], x = f.X(qm[0]), y = f.Y(qm[1]), al = (qm[0] < 0) !== flip ? 'right' : 'left';
    const bx = [al === 'right' ? x - qw - 3 - gap : x - 3 - gap, y - 15 * z - gap, al === 'right' ? x + 3 + gap : x + qw + 3 + gap, y + 5 * z + gap];
    if (bx[0] < f.L || bx[2] > f.L + f.W || bx[1] < f.T || bx[3] > f.T + f.H) continue;
    if (busy.every(b => bx[2] < b[0] || b[2] < bx[0] || bx[3] < b[1] || b[3] < bx[1])) qt = [x, y, al];
  }
  if (!qt) { const qm = [qa[0] * 0.5 - uy * 0.22, qa[1] * 0.5 + ux * 0.22]; qt = [f.X(qm[0]), f.Y(qm[1]), qm[0] < 0 ? 'right' : 'left']; }
  for (let j = 0; j < N; j++) {
    const { x, y, right, dy } = lab[j];
    if (j === ask) { c.strokeStyle = ACC; c.lineWidth = 3 * z; c.beginPath(); c.arc(x, y, 17 * z, 0, 7); c.stroke(); }
    dot(c, x, y, z, COL[j], '#fff', 10);
    tag(c, WORDS[j], x + (right ? 16 : -16) * z, y + dy - 8 * z, COL[j], 19, z, right ? 'left' : 'right');
    tag(c, j === ask ? `itself ${pct(w[j])}` : pct(w[j]), x + (right ? 16 : -16) * z, y + dy + 18 * z, INK2, 14, z, right ? 'left' : 'right');
  }
  diamond(c, f.X(out[0]), f.Y(out[1]), 11 * z, '#fff', INK, 3 * z);
  tag(c, `new ${q(WORDS[ask])}`, f.X(out[0]) + 14 * z, f.Y(out[1]) + 6 * z, INK, 15, z);
  tag(c, qs, qt[0], qt[1], ACC, 15, z, qt[2]);
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.strokeRect(f.L, f.T, f.W, f.H);
  // the words under the picture, the table and the matrix
  const order = [...w.keys()].filter(j => j !== ask).sort((a, b) => w[b] - w[a]);
  const say = `${q(WORDS[ask])} pays most attention to <b>${WORDS[order[0]]}</b> (${pct(w[order[0]])}) and <b>${WORDS[order[1]]}</b> (${pct(w[order[1]])}).`;
  if ($('say').innerHTML !== say) $('say').innerHTML = say;
  const tally = WORDS.map((wd, j) => `<tr${j === ask ? ' class="me"' : ''}><td style="color:${COL[j]}">${wd}</td><td>${fmt(sc[j])}</td><td><span class="bar" style="width:${(w[j] * 4).toFixed(2)}em"></span>${pct(w[j])}</td></tr>`).join('');
  if ($('tally').innerHTML !== tally) $('tally').innerHTML = tally;
  $('askTitle').textContent = `What ${q(WORDS[ask])} pays attention to`;
}
function drawGrid() {
  const e = $('grid'), g = e.getContext('2d'), w = e.width, z = w / 300;
  g.clearRect(0, 0, w, e.height);
  const L = 56 * z, T = 56 * z, cs = (w - L - 6 * z) / N;
  for (let i = 0; i < N; i++) {
    text(g, WORDS[i], L - 6 * z, T + (i + 0.62) * cs, COL[i], 12, z, i === ask ? 800 : 600, 'right');
    g.save(); g.translate(L + (i + 0.62) * cs, T - 6 * z); g.rotate(-Math.PI / 4); text(g, WORDS[i], 0, 0, COL[i], 12, z, 600); g.restore();
    for (let j = 0; j < N; j++) {
      const v = A.W[i * N + j];
      g.fillStyle = rgba(ACC, 0.04 + 0.92 * v); g.fillRect(L + j * cs + 1, T + i * cs + 1, cs - 2, cs - 2);
      text(g, v < 0.005 ? '0' : Math.round(v * 100), L + (j + 0.5) * cs, T + (i + 0.62) * cs, v > 0.45 ? '#fff' : INK, 11, z, 600, 'center');
    }
  }
  g.strokeStyle = INK; g.lineWidth = 2.5 * z; g.strokeRect(L, T + ask * cs, N * cs, cs);
  return { L, T, cs };
}
let G = null;
$('grid').addEventListener('click', e => {
  const el = $('grid'), r = el.getBoundingClientRect(), y = (e.clientY - r.top) * el.height / r.height, i = Math.floor((y - G.T) / G.cs);
  if (i >= 0 && i < N) setAsk(i);
});

// tap a word to ask from it; drag it to move it
let drag = -1, moved = false, downAt = null;
function pick(e) {
  const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * cv.width / r.width, py = (e.clientY - r.top) * cv.height / r.height;
  let best = -1, bd = 34 * cv.width / r.width;
  P.forEach((p, j) => { const d = Math.hypot(F.X(p[0]) - px, F.Y(p[1]) - py); if (d < bd) { bd = d; best = j; } });
  return { j: best, x: F.x(px), y: F.y(py) };
}
cv.addEventListener('pointerdown', e => {
  if (!F) return;
  const h = pick(e);
  if (h.j < 0) return;
  drag = h.j; moved = false; downAt = [e.clientX, e.clientY];
  cv.setPointerCapture(e.pointerId); cv.classList.add('grab');
});
cv.addEventListener('pointermove', e => {
  if (drag < 0) return;
  if (!moved && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) return;
  moved = true;
  const h = pick(e);
  P[drag] = [clamp(Math.round(h.x * 20) / 20, -LIM + 0.2, LIM - 0.2), clamp(Math.round(h.y * 20) / 20, -LIM + 0.2, LIM - 0.2)];
  changed();
});
const up = () => { if (drag >= 0 && !moved) setAsk(drag); drag = -1; cv.classList.remove('grab'); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- the controls ----------
$('words').innerHTML = WORDS.map((wd, j) => `<button data-w="${j}">${wd}</button>`).join('');
function marks() {
  for (const b of document.querySelectorAll('[data-w]')) b.classList.toggle('secondary', +b.dataset.w !== ask);
  $('thVal').textContent = `${theta}°`.replace('-', '−'); $('theta').value = theta;
  $('sVal').textContent = sharp.toFixed(1); $('sharp').value = sharp;
}
function changed() { calc(); marks(); drawStage(); G = drawGrid(); fixKey1(); refigs(); }
function setAsk(i) { ask = i; changed(); }
for (const b of document.querySelectorAll('[data-w]')) b.addEventListener('click', () => setAsk(+b.dataset.w));
$('theta').addEventListener('input', () => { theta = Math.round(clamp(+$('theta').value, -180, 180)); changed(); });
$('sharp').addEventListener('input', () => { sharp = Math.round(clamp(+$('sharp').value, 0, 3) * 10) / 10; changed(); });
$('reset').addEventListener('click', () => { P = HOME.map(p => p.slice()); changed(); });

// ---------- step figures (from the word picked above) ----------
// 1: the score as a dot product, and as |q| times the shadow of k on q's line
let key1 = 0, key1Auto = true;
function fixKey1() {
  if (!key1Auto) return;
  const w = row(A.W, ask); key1 = [...w.keys()].filter(j => j !== ask).sort((a, b) => w[b] - w[a])[0];
  ctl1();
}
function ctl1() {
  for (const b of document.querySelectorAll('[data-k1]')) b.classList.toggle('secondary', +b.dataset.k1 !== key1);
}
$('ctl1').insertAdjacentHTML('beforeend', WORDS.map((wd, j) => `<button data-k1="${j}" class="outline">${wd}</button>`).join(''));
for (const b of document.querySelectorAll('[data-k1]')) b.addEventListener('click', () => { key1 = +b.dataset.k1; key1Auto = false; ctl1(); t1 = performance.now() / 1000; ex1(0); });
let t1 = 0;
function ex1(sec) {
  const [g, w, h, z] = fig('ex1');
  const qv = A.Q[ask], kv = P[key1], s = qv[0] * kv[0] + qv[1] * kv[1], qn = Math.hypot(...qv) || 1e-9, u = [qv[0] / qn, qv[1] / qn];
  const sh = kv[0] * u[0] + kv[1] * u[1], foot = [sh * u[0], sh * u[1]];
  const cyc = 7, t = still ? cyc : sec % cyc;
  const f = win(10 * z, 10 * z, h - 20 * z, h - 20 * z, 0, 0, 3);
  grid(g, f);
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.W, f.H); g.clip();
  g.strokeStyle = rgba(ACC, 0.3); g.lineWidth = 1.5 * z; g.setLineDash([5 * z, 5 * z]);
  g.beginPath(); g.moveTo(f.X(-5 * u[0]), f.Y(-5 * u[1])); g.lineTo(f.X(5 * u[0]), f.Y(5 * u[1])); g.stroke(); g.setLineDash([]);
  // the rectangle |q| by shadow: its area is the score
  const pa = ease((t - 3.2) / 1.2);
  if (pa > 0) {
    const n = [-u[1], u[0]], hgt = sh * pa;
    g.fillStyle = rgba(s >= 0 ? GREEN : RED, 0.18); g.strokeStyle = rgba(s >= 0 ? GREEN : RED, 0.6); g.lineWidth = 1.5 * z;
    g.beginPath(); g.moveTo(f.X(0), f.Y(0)); g.lineTo(f.X(qv[0]), f.Y(qv[1]));
    g.lineTo(f.X(qv[0] - n[0] * hgt), f.Y(qv[1] - n[1] * hgt)); g.lineTo(f.X(-n[0] * hgt), f.Y(-n[1] * hgt)); g.closePath(); g.fill(); g.stroke();
  }
  // the shadow drops from k's tip onto q's line
  const dp = ease((t - 1) / 1.4), tip = [lerp(kv[0], foot[0], dp), lerp(kv[1], foot[1], dp)];
  if (t > 1) {
    g.strokeStyle = INK2; g.lineWidth = 1.5 * z; g.setLineDash([4 * z, 4 * z]);
    g.beginPath(); g.moveTo(f.X(kv[0]), f.Y(kv[1])); g.lineTo(f.X(tip[0]), f.Y(tip[1])); g.stroke(); g.setLineDash([]);
  }
  if (t > 2.4) { g.strokeStyle = s >= 0 ? GREEN : RED; g.lineWidth = 6 * z; g.lineCap = 'butt'; g.beginPath(); g.moveTo(f.X(0), f.Y(0)); g.lineTo(f.X(foot[0]), f.Y(foot[1])); g.stroke(); }
  arrow(g, f.X(0), f.Y(0), f.X(kv[0]), f.Y(kv[1]), COL[key1], 3, z);
  arrow(g, f.X(0), f.Y(0), f.X(qv[0]), f.Y(qv[1]), ACC, 3.5, z);
  g.restore();
  // the arrow turned further anticlockwise gets its label above, the other below
  const kUp = qv[0] * kv[1] - qv[1] * kv[0] > 0;
  tag(g, `k of ${q(WORDS[key1])}`, f.X(kv[0]) + 6 * z, f.Y(kv[1]) + (kUp ? -8 : 18) * z, COL[key1], 13, z);
  tag(g, `q of ${q(WORDS[ask])}`, f.X(qv[0]) + 6 * z, f.Y(qv[1]) + (kUp ? 18 : -8) * z, ACC, 13, z);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(f.L, f.T, f.W, f.H);
  // the working, line by line
  const L = f.L + f.W + 18 * z, lines = [
    [0, `q = (${fmt(qv[0])}, ${fmt(qv[1])})`, ACC], [0, `k = (${fmt(kv[0])}, ${fmt(kv[1])})`, COL[key1]],
    [0.6, 'multiply matching numbers, add:', INK2],
    [0.6, `q·k = ${fmt(qv[0])}×${fmt(kv[0])} + ${fmt(qv[1])}×${fmt(kv[1])}`, INK], [0.6, `    = ${fmt(qv[0] * kv[0])} + ${fmt(qv[1] * kv[1])} = ${fmt(s)}`, INK],
    [2.4, 'as arrows:', INK2], [2.4, `shadow of k on q's line = ${fmt(sh)}`, s >= 0 ? GREEN : RED],
    [3.6, `length of q = ${fmt(qn)}`, ACC], [4.4, `${fmt(qn)} × ${fmt(sh)} = ${fmt(qn * sh)}: the same`, INK],
    [4.4, 'score, the shaded area', INK],
  ];
  const zt = fitz(g, lines.map(l => l[1]), 13, w - L - 6 * z, z, 800);
  lines.forEach(([at, s2, col], i) => { if (t >= at) text(g, s2, L, 30 * z + i * 30 * z, col, 13, zt, i === 4 || i === 8 ? 800 : 600); });
  $('cap1').textContent = `${q(WORDS[ask])} asking ${q(WORDS[key1])}: score ${fmt(s)}. ${s > 0.05 ? 'The key leans the way the question points, so the score is positive.' : s < -0.05 ? 'The key points away from the question, so the score is negative.' : 'The key is nearly at right angles to the question: a score near 0.'} Pick another word's key with the buttons.`;
}

// 2: e^(s·score) for the six words
function ex2(sec) {
  const [g, w, h, z] = fig('ex2');
  const sc = row(A.S, ask), ss = sc.map(v => sharp * v), ex = ss.map(Math.exp), mx = Math.max(...ex), ms = Math.max(...ss.map(Math.abs)) || 1;
  const cyc = 6, t = still ? cyc : sec % cyc, gr = ease((t - 0.6) / 1.8);
  const top = 46 * z, rh = (h - top - 14 * z) / N, lw = 56 * z, c1 = lw + 8 * z, cw = (w - c1 - 40 * z) / 2, c2 = c1 + cw + 34 * z;
  text(g, `sharpness × score = ${fmt(sharp, 1)} × q·k`, c1, top - 16 * z, INK2, 12, z, 700);
  text(g, `e^(${fmt(sharp, 1)} × q·k)`, c2, top - 16 * z, INK2, 12, z, 700);
  for (let j = 0; j < N; j++) {
    const y = top + j * rh + rh * 0.18, bh = rh * 0.5;
    text(g, WORDS[j], lw, y + bh * 0.85, COL[j], 13, z, 700, 'right');
    // the score, either side of 0
    const mid = c1 + cw / 2, len = cw / 2 * ss[j] / ms;
    g.fillStyle = '#f5f5f4'; g.fillRect(c1, y, cw, bh);
    g.fillStyle = ss[j] < 0 ? RED : COL[j]; g.fillRect(Math.min(mid, mid + len), y, Math.abs(len), bh);
    g.strokeStyle = INK2; g.lineWidth = 1; g.beginPath(); g.moveTo(mid, y - 2 * z); g.lineTo(mid, y + bh + 2 * z); g.stroke();
    text(g, fmt(ss[j]), ss[j] < 0 ? mid + 4 * z : mid - 4 * z, y + bh * 0.8, INK, 11, z, 700, ss[j] < 0 ? 'left' : 'right');
    // e to that: always positive
    g.fillStyle = '#f5f5f4'; g.fillRect(c2, y, cw, bh);
    g.fillStyle = COL[j]; g.fillRect(c2, y, cw * ex[j] / mx * gr, bh);
    if (gr > 0.9) text(g, ex[j] >= 100 ? fmt(ex[j], 0) : fmt(ex[j]), c2 + Math.max(cw * ex[j] / mx, 0) + 4 * z, y + bh * 0.8, INK, 11, z, 700, cw * ex[j] / mx > cw - 40 * z ? 'right' : 'left');
  }
  arrow(g, c1 + cw + 6 * z, top + rh * 3, c2 - 8 * z, top + rh * 3, INK2, 2, z);
  const sorted = [...ss].sort((a, b) => b - a), d = sorted[0] - sorted[1];
  $('cap2').textContent = `Every bar on the right is positive. The top two scores differ by ${fmt(d)}, so their e-numbers differ by e^${fmt(d)} = ${fmt(Math.exp(d))} times.${sharp === 0 ? ' At sharpness 0 every score is 0 and every e-number is 1.' : ''}`;
}

// 3: lay them end to end and divide by the total
function ex3(sec) {
  const [g, w, h, z] = fig('ex3');
  const ex = row(A.S, ask).map(v => Math.exp(sharp * v)), tot = ex.reduce((a, b) => a + b, 0), mx = Math.max(...ex), wt = row(A.W, ask);
  const cyc = 7, t = still ? cyc : sec % cyc, m = ease((t - 0.8) / 2);
  const L = 70 * z, W = w - L - 20 * z, top = 40 * z, sy = h - 84 * z, sh = 44 * z;
  const rh = Math.min(30 * z, (sy - 44 * z - top) / N);   // the six rows fill the room above the stacked bar, never run into it
  text(g, 'e-numbers', 14 * z, top - 14 * z, INK2, 12, z, 700);
  text(g, `end to end, total = ${tot >= 100 ? fmt(tot, 0) : fmt(tot)}; each ÷ total`, L, sy - 32 * z, INK2, 12, z, 700);
  let cum = 0;
  for (let j = 0; j < N; j++) {
    const y0 = top + j * rh, w0 = (W * 0.6) * ex[j] / mx, x1 = L + W * cum / tot, w1 = W * ex[j] / tot;
    cum += ex[j];
    text(g, WORDS[j], L - 8 * z, y0 + rh * 0.62, COL[j], 12, z, 700, 'right');
    // each word's own bar stays behind, lighter, with its e-number, so the stack below can be read against it
    g.fillStyle = rgba(COL[j], 0.3); g.fillRect(L, y0 + rh * 0.15, w0, rh * 0.6);
    text(g, fmt(ex[j], ex[j] >= 100 ? 0 : 2), L + w0 + 6 * z, y0 + rh * 0.62, rgba(INK2, m), 11, z, 600);
    g.fillStyle = COL[j]; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
    const x = lerp(L, x1, m), y = lerp(y0 + rh * 0.15, sy, m), ww = lerp(w0, w1, m), hh = lerp(rh * 0.6, sh, m);
    g.fillRect(x, y, ww, hh); g.strokeRect(x, y, ww, hh);
    if (m > 0.98 && w1 > 34 * z) text(g, pct(wt[j]), x1 + w1 / 2, sy + sh / 2 + 5 * z, '#fff', 12, z, 800, 'center');
    if (m > 0.98 && w1 > 26 * z) text(g, WORDS[j], x1 + w1 / 2, sy + sh + 16 * z, COL[j], 11, z, 700, 'center');
  }
  if (m > 0.98) {
    g.strokeStyle = INK; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L, sy - 8 * z); g.lineTo(L, sy - 2 * z); g.moveTo(L + W, sy - 8 * z); g.lineTo(L + W, sy - 2 * z); g.moveTo(L, sy - 5 * z); g.lineTo(L + W, sy - 5 * z); g.stroke();
    text(g, '0', L, sy - 12 * z, INK2, 11, z, 600, 'center'); text(g, '1 (100 %)', L + W, sy - 12 * z, INK2, 11, z, 600, 'right');
  }
  const top1 = [...wt.keys()].sort((a, b) => wt[b] - wt[a])[0];
  $('cap3').textContent = `${q(WORDS[top1])}: ${fmt(ex[top1], ex[top1] >= 100 ? 0 : 2)} ÷ ${fmt(tot, tot >= 100 ? 0 : 2)} = ${fmt(wt[top1], 3)}, the biggest share. The six shares add up to ${fmt(wt.reduce((a, b) => a + b, 0), 3)}.`;
}

// 4: the weighted average, tip to tail
function ex4(sec) {
  const [g, w, h, z] = fig('ex4');
  const wt = row(A.W, ask), out = A.O[ask], order = [...wt.keys()].sort((a, b) => wt[b] - wt[a]);
  const cyc = 8, t = still ? cyc : sec % cyc, f = win(10 * z, 30 * z, w * 0.62, h - 40 * z, 0, 0, 3.1);
  grid(g, f);
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.W, f.H); g.clip();
  for (let j = 0; j < N; j++) arrow(g, f.X(0), f.Y(0), f.X(P[j][0]), f.Y(P[j][1]), rgba(COL[j], 0.3), 1.5, z, 7);
  let at = [0, 0];
  order.forEach((j, i) => {
    const p = clamp(t / 0.8 - i - 0.3);
    if (p <= 0) return;
    const nx = [at[0] + wt[j] * P[j][0] * ease(p), at[1] + wt[j] * P[j][1] * ease(p)];
    arrow(g, f.X(at[0]), f.Y(at[1]), f.X(nx[0]), f.Y(nx[1]), COL[j], 3.5, z, 8);
    at = [at[0] + wt[j] * P[j][0], at[1] + wt[j] * P[j][1]];
  });
  g.restore();
  for (let j = 0; j < N; j++) { dot(g, f.X(P[j][0]), f.Y(P[j][1]), z, COL[j], '#fff', j === ask ? 7 : 5); text(g, WORDS[j], f.X(P[j][0]) + 8 * z, f.Y(P[j][1]) - 6 * z, COL[j], 12, z, 700); }
  if (t > N * 0.8 + 0.3) { diamond(g, f.X(out[0]), f.Y(out[1]), 8 * z, '#fff', INK, 2.5 * z); tag(g, `new ${q(WORDS[ask])}`, f.X(out[0]) - 12 * z, f.Y(out[1]) - 10 * z, INK, 12, z, 'right'); }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(f.L, f.T, f.W, f.H);
  // the sum written out, a term appearing with each arrow
  const L = f.L + f.W + 16 * z, zt = fitz(g, [`= (${fmt(out[0])}, ${fmt(out[1])})`, 'its weight, tip to tail', `new ${q(WORDS[ask])} =`, '+ 0.00 × slept'], 13, w - L - 6 * z, z, 800);
  text(g, `new ${q(WORDS[ask])} =`, L, 50 * z, INK, 13, zt, 800);
  order.forEach((j, i) => { if (t / 0.8 - i - 0.3 > 0) text(g, `${i ? '+ ' : '  '}${fmt(wt[j])} × ${WORDS[j]}`, L, 76 * z + i * 24 * z, COL[j], 13, zt, 700); });
  if (t > N * 0.8 + 0.3) text(g, `= (${fmt(out[0])}, ${fmt(out[1])})`, L, 76 * z + N * 24 * z + 6 * z, INK, 13, zt, 800);
  text(g, 'each value shrunk by', L, h - 40 * z, INK2, 11, zt, 500); text(g, 'its weight, tip to tail', L, h - 24 * z, INK2, 11, zt, 500);
  $('cap4').textContent = `The arrows are added biggest weight first. ${q(WORDS[ask])} moves from (${fmt(P[ask][0])}, ${fmt(P[ask][1])}) to (${fmt(out[0])}, ${fmt(out[1])}), towards ${WORDS[order[0] === ask ? order[1] : order[0]]}.`;
}

// 5: the weights as the sharpness goes from 0 to 5
function ex5(sec) {
  const [g, w, h, z] = fig('ex5');
  const sc = row(A.S, ask), SMAX = 5, L = 50 * z, T = 30 * z, W = w - L - 90 * z, Hh = h - T - 50 * z;
  const X = s => L + W * s / SMAX, Y = v => T + Hh - Hh * v, K = 120;
  const ws = []; for (let i = 0; i <= K; i++) ws.push(Array.from(att_softmax(sc, SMAX * i / K)));
  for (let j = N - 1; j >= 0; j--) {
    g.fillStyle = COL[j]; g.beginPath();
    for (let i = 0; i <= K; i++) { const cum = ws[i].slice(0, j + 1).reduce((a, b) => a + b, 0); i ? g.lineTo(X(SMAX * i / K), Y(cum)) : g.moveTo(X(0), Y(cum)); }
    g.lineTo(X(SMAX), Y(0)); g.lineTo(X(0), Y(0)); g.closePath(); g.fill();
  }
  // labels on the right, at the middle of each band at s = 5
  let cum = 0;
  ws[K].forEach((v, j) => { if (v > 0.05) text(g, `${WORDS[j]} ${pct(v)}`, L + W + 6 * z, Y(cum + v / 2) + 4 * z, COL[j], 12, z, 700); cum += v; });
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.strokeRect(L, T, W, Hh);
  for (let s = 0; s <= SMAX; s++) text(g, String(s), X(s), T + Hh + 16 * z, INK2, 11, z, 600, 'center');
  text(g, 'sharpness s →', L + W, T + Hh + 34 * z, INK2, 11, z, 600, 'right');
  text(g, '1', L - 6 * z, T + 8 * z, INK2, 11, z, 600, 'right'); text(g, '0', L - 6 * z, T + Hh, INK2, 11, z, 600, 'right');
  text(g, `at s = 0 every word gets 1 ÷ ${N}`, L + 6 * z, T - 10 * z, INK2, 12, z, 600);
  // your sharpness, and a sweeping reading
  g.strokeStyle = INK; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(X(sharp), T); g.lineTo(X(sharp), T + Hh); g.stroke();
  tag(g, `yours: ${fmt(sharp, 1)}`, X(sharp) + 4 * z, T + Hh - 8 * z, INK, 12, z);
  const sw = still ? SMAX : (sec % 7) / 6 * SMAX;
  if (sw <= SMAX) {
    const v = Array.from(att_softmax(sc, sw)), top = [...v.keys()].sort((a, b) => v[b] - v[a])[0];
    g.strokeStyle = '#fff'; g.lineWidth = 1.5 * z; g.setLineDash([4 * z, 3 * z]); g.beginPath(); g.moveTo(X(sw), T); g.lineTo(X(sw), T + Hh); g.stroke(); g.setLineDash([]);
    tag(g, `s = ${fmt(sw, 1)}: ${WORDS[top]} ${pct(v[top])}`, Math.min(X(sw) + 4 * z, L + W - 130 * z), T + 18 * z, COL[top], 12, z);
  }
  const s2 = [...sc].sort((a, b) => b - a), d = s2[0] - s2[1];
  $('cap5').textContent = `The top two scores differ by ${fmt(d)}: at sharpness s the top word gets e^(s × ${fmt(d)}) times the weight of the runner-up, ${fmt(Math.exp(sharp * d))} times at your ${fmt(sharp, 1)}, ${fmt(Math.exp(5 * d), 1)} times at 5.`;
}

// 6: Q times K-transposed, one cell at a time, then softmax along each row
function ex6(sec) {
  const [g, w, h, z] = fig('ex6');
  const top = 96 * z, cs = Math.min(36 * z, (w - 200 * z) / 8.4, (h - top - 8 * z) / N), qx = 66 * z, sx = qx + 2 * cs + 30 * z, kx = sx, ky = top - 2 * cs - 14 * z;
  const cyc = 13, t = still ? cyc : sec % cyc, fill = t / 0.18, soft = ease((t - 7.4) / 1.6);
  const cur = still ? -1 : Math.floor(fill), ci = Math.floor(cur / N), cj = cur % N;
  const S = A.S, mS = Math.max(...S.map(Math.abs)) || 1;
  text(g, 'Q', qx + cs - 4 * z, ky + 10 * z, ACC, 15, z, 800, 'center');
  text(g, 'Kᵀ', kx - 14 * z, ky + cs + 4 * z, BLUE, 15, z, 800, 'right');
  for (let i = 0; i < N; i++) {
    text(g, WORDS[i], qx - 6 * z, top + (i + 0.64) * cs, COL[i], 11, z, i === ask ? 800 : 600, 'right');
    for (let d = 0; d < 2; d++) {
      const on = cur >= 0 && cur < N * N && i === ci;
      g.fillStyle = on ? rgba(ACC, 0.25) : '#f5f5f4'; g.fillRect(qx + d * cs + 1, top + i * cs + 1, cs - 2, cs - 2);
      text(g, fmt(A.Q[i][d], 1), qx + (d + 0.5) * cs, top + (i + 0.62) * cs, INK, 10, z, 600, 'center');
      const onk = cur >= 0 && cur < N * N && i === cj;
      g.fillStyle = onk ? rgba(BLUE, 0.25) : '#f5f5f4'; g.fillRect(kx + i * cs + 1, ky + d * cs + 1, cs - 2, cs - 2);
      text(g, fmt(P[i][d], 1), kx + (i + 0.5) * cs, ky + (d + 0.62) * cs, INK, 10, z, 600, 'center');
    }
    for (let j = 0; j < N; j++) {
      const k = i * N + j;
      if (k > fill && !still) continue;
      const v = S[k], wv = A.W[k];
      const sc = v >= 0 ? rgba(GREEN, 0.1 + 0.6 * v / mS) : rgba(RED, 0.1 + 0.6 * -v / mS), wc = rgba(ACC, 0.04 + 0.92 * wv);
      g.fillStyle = soft > 0.5 ? wc : sc; g.globalAlpha = 1; g.fillRect(sx + j * cs + 1, top + i * cs + 1, cs - 2, cs - 2);
      text(g, soft > 0.5 ? (wv < 0.005 ? '0' : fmt(wv)) : fmt(v, 1), sx + (j + 0.5) * cs, top + (i + 0.62) * cs, soft > 0.5 && wv > 0.45 ? '#fff' : INK, 10, z, 600, 'center');
    }
  }
  g.strokeStyle = INK; g.lineWidth = 2 * z; g.strokeRect(sx, top + ask * cs, N * cs, cs);
  const R = sx + N * cs + 14 * z, zt = fitz(g, ['softmax each row:', 'row slept · column slept', '+ −0.00×−0.00'], 13, w - R - 6 * z, z, 800);
  if (cur >= 0 && cur < N * N) {
    g.strokeStyle = ACC; g.lineWidth = 2.5 * z; g.strokeRect(sx + cj * cs, top + ci * cs, cs, cs);
    const a = A.Q[ci], b = P[cj];
    text(g, `row ${WORDS[ci]} · column ${WORDS[cj]}`, R, top + 12 * z, INK2, 12, zt, 600);
    text(g, `${fmt(a[0])}×${fmt(b[0])}`, R, top + 36 * z, INK, 12, zt, 600);
    text(g, `+ ${fmt(a[1])}×${fmt(b[1])}`, R, top + 54 * z, INK, 12, zt, 600);
    text(g, `= ${fmt(S[ci * N + cj])}`, R, top + 74 * z, INK, 13, zt, 800);
  } else if (soft <= 0.5) text(g, 'Q·Kᵀ: every score', R, top + 12 * z, INK, 13, zt, 800);
  else { text(g, 'softmax each row:', R, top + 12 * z, INK, 13, zt, 800); text(g, 'every row adds', R, top + 32 * z, INK2, 12, zt, 600); text(g, 'up to 1', R, top + 50 * z, INK2, 12, zt, 600); text(g, '× V: every new', R, top + 82 * z, INK2, 12, zt, 600); text(g, 'point at once', R, top + 100 * z, INK2, 12, zt, 600); }
  $('cap6').textContent = `${N} queries times ${N} keys: ${N * N} dot products in one matrix product, the row of ${q(WORDS[ask])} outlined. Green scores are positive, red negative; then each row goes through softmax.`;
}

// 7: dot products of random vectors spread out like √d; dividing by √d brings them back
const DS = [2, 16, 128], RND = DS.map((d, i) => Array.from(att_random_dots(d, 4000, 11 + i)));
const SPREAD = RND.map(v => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); });
const TOPW = RND.map((v, i) => [1, 1 / Math.sqrt(DS[i])].map(k => { let s = 0, n = 0; for (let a = 0; a + 6 <= v.length; a += 6) { s += Math.max(...att_softmax(v.slice(a, a + 6), k)); n++; } return s / n; }));
function ex7(sec) {
  const [g, w, h, z] = fig('ex7');
  const cyc = 9, t = still ? 5 : sec % cyc, m = t < 2 ? 0 : t < 4 ? ease((t - 2) / 2) : t < 7.5 ? 1 : 1 - ease((t - 7.5) / 1.5);
  const L = 70 * z, R = w - 160 * z, rh = (h - 50 * z) / 3, XR = 40, B = 160, X = v => L + (R - L) * (v + XR) / (2 * XR);
  DS.forEach((d, i) => {
    const k = lerp(1, 1 / Math.sqrt(d), m), bins = new Array(B).fill(0);
    for (const v of RND[i]) { const b = Math.floor((v * k + XR) / (2 * XR) * B); if (b >= 0 && b < B) bins[b]++; }
    const mx = Math.max(...bins), T = 14 * z + i * rh, Hh = rh - 26 * z;
    g.fillStyle = '#fafaf9'; g.fillRect(L, T, R - L, Hh);
    g.fillStyle = rgba(ACC, 0.7);
    bins.forEach((n, b) => { const bh = Hh * n / mx; g.fillRect(L + (R - L) * b / B, T + Hh - bh, (R - L) / B + 0.5, bh); });
    g.strokeStyle = INK2; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), T); g.lineTo(X(0), T + Hh); g.stroke();
    text(g, `d = ${d}`, L - 8 * z, T + Hh / 2 + 5 * z, INK, 13, z, 800, 'right');
    const zt = fitz(g, ['top weight of 6: 0.00'], 11, w - R - 14 * z, z);
    text(g, `spread ${fmt(SPREAD[i] * k, 1)}`, R + 10 * z, T + 14 * z, INK, 12, zt, 700);
    text(g, `(√${d} = ${fmt(Math.sqrt(d), 1)})`, R + 10 * z, T + 30 * z, INK2, 11, zt, 600);
    text(g, `top weight of 6: ${fmt(lerp(TOPW[i][0], TOPW[i][1], m))}`, R + 10 * z, T + 48 * z, ACC, 11, zt, 700);
  });
  const Tb = 14 * z + 3 * rh - 22 * z;
  for (const v of [-40, -20, 0, 20, 40]) text(g, String(v).replace('-', '−'), X(v), Tb + 12 * z, INK2, 10, z, 600, 'center');
  tag(g, m < 0.02 ? 'q·k as it is' : m > 0.98 ? 'q·k ÷ √d' : 'dividing by √d…', L + 6 * z, 30 * z, INK, 13, z);
  $('cap7').textContent = `4,000 dot products for each d. Before dividing, with 6 words at d = 128 the top word takes ${pct(TOPW[2][0])} of the weight on average; after dividing by √128 ≈ 11.3, ${pct(TOPW[2][1])}, the same for every d.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
for (const id of ['stage', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6', 'ex7']) io.observe($(id));
const FIGS = { ex1: s => ex1(s - t1), ex2, ex3, ex4, ex5, ex6, ex7 };
function refigs(sec = performance.now() / 1000) { for (const id in FIGS) if (onScreen.has(id) || still) FIGS[id](still ? 1e3 : sec); }
let lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || still) return;
  if (onScreen.has('stage')) drawStage(now / 1000);
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

// ---------- Try this ----------
function setup(a, th, s, pts = HOME) { P = pts.map(p => p.slice()); ask = a; theta = th; sharp = s; key1Auto = true; changed(); }
const TRY = [
  () => setup(2, -90, 1),
  () => setup(0, 0, 1),
  () => setup(ask, theta, 0, P),
  () => setup(4, -90, 3),
  () => setup(2, -90, 1, HOME.map((p, j) => j === 1 ? [-1.6, 1.3] : p)),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

calc(); marks(); fixKey1(); drawStage(); G = drawGrid(); ideaFig();
for (const id in FIGS) FIGS[id](still ? 1e3 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => { drawStage(); ideaFig(); refigs(); }).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'The word "sat" turns its question so that it points towards the animals on the map. Most of its weight will go to…', options: [
      { label: '"cat" and "dog"', right: true, why: 'Their keys point the way the question does, so their dot products are the biggest.' },
      { label: '"sat" itself', why: 'The question has been turned a quarter turn away from the word’s own point, so its score with itself is 0. "cat" and "dog" score highest.' },
      { label: 'every word equally', why: 'That needs all the scores to be equal. Here the animals’ keys line up with the question and score far higher.' }] },
    { prompt: 'With no turn, each word’s question is its own point. "cat" will pay most attention to…', options: [
      { label: '"cat" itself, then "dog"', right: true, why: 'A point lines up perfectly with itself, and "dog" lies close by on the map.' },
      { label: '"sat" and "slept"', why: 'The actions lie in another direction on the map, so their scores are low. "cat" scores highest with itself, then with "dog".' },
      { label: 'every word equally', why: 'The scores differ a lot: highest for "cat" itself, then "dog", and low for the rest.' }] },
    { prompt: 'Every score is multiplied by 0 before softmax. With six words, each weight becomes…', options: [
      { label: '1 ÷ 6', right: true, why: 'Every score becomes 0, e⁰ = 1 for every word, and six equal shares of 1 are 1 ÷ 6 each.' },
      { label: '0', why: 'The weights must add up to 1. With every score at 0 they are equal: 1 ÷ 6 each.' },
      { label: 'everything for the top word, nothing for the rest', why: 'That is what a very high sharpness does. At 0 all scores become equal, so each word gets 1 ÷ 6.' }] },
    { prompt: 'For the question "mat" asks, "slept" scores a little higher than "sat". At a high sharpness, "slept" gets…', options: [
      { label: 'a little more weight than "sat"', why: 'The sharpness multiplies the gap before it goes into the exponent, so a small lead becomes almost all of the weight.' },
      { label: 'almost all of the weight', right: true, why: 'The gap in score is multiplied by the sharpness and then put in the exponent, so a small lead grows into a very large one.' },
      { label: 'the same weight as "sat"', why: 'The higher score always gets more, and at a high sharpness far more: almost all of the weight.' }] },
    { prompt: '"sat" still asks for animals, but "dog" has been moved over to the actions. The weight "sat" gives to "dog" will…', options: [
      { label: 'stay as it was: it is still the word "dog"', why: 'The weights come from where the points are now, not from the word’s name. "dog" no longer lines up with the question, so its weight drops.' },
      { label: 'drop, and "cat" takes nearly all of it', right: true, why: '"dog" no longer points the way the question does, so its score falls below zero. The weights are worked out afresh.' },
      { label: 'rise', why: '"dog" has moved away from where the question points, so its score falls, and its weight with it.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from attention.rs (and the dot product from linalg.rs).
  const r4 = v => Math.round(v * 1e4) / 1e4, n = v => String(r4(v)).replace('-', '−'), NF = v => new Float64Array(v);
  const of = (scores, s) => { const e = scores.map(v => att_exp(v, s)); return { scores, e, total: e.reduce((p, q) => p + q, 0), w: Array.from(att_softmax(NF(scores), s)) }; };
  const QV = [1, 1], KS = [[2, 0], [0, 2], [-1.6, -1.2]];
  const w1 = of([2, 1, 0], 1), w2 = of(KS.map(k => vdot(NF(QV), NF(k))), 1), w3 = of([1, 0, -1], 2), soft = of([1, 0, -1], 1);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Three scores, 2, 1 and 0, turned into weights', intro: 'The sharpness is 1. A calculator with an eˣ key helps; e = 2.718….', steps: [
      { text: 'e to the power of the first score: e² ≈', answer: r4(w1.e[0]), explain: 'That is e × e.' },
      { text: 'e to the power of the second score: e¹ ≈', answer: r4(w1.e[1]), explain: 'That is e itself.' },
      { text: 'e to the power of the third score: e⁰ =', answer: r4(w1.e[2]), explain: 'Anything to the power 0 is 1.' },
      { text: `The total: ${n(w1.e[0])} + ${n(w1.e[1])} + ${n(w1.e[2])} ≈`, answer: r4(w1.total), explain: 'This is what every number gets divided by.' },
      { text: `The first weight: ${n(w1.e[0])} ÷ ${n(w1.total)} ≈`, answer: r4(w1.w[0]), explain: `The other two are ${n(w1.w[1])} and ${n(w1.w[2])}, and the three add up to 1. One more point of score is about 2.7 times the weight.` }] },
    { kind: 'completion', title: 'From a query and three keys to weights', intro: `The query is q = (1, 1), and the keys are A = (2, 0), B = (0, 2) and C = (−1.6, −1.2), the three from the first picture on this page. The scores are dot products: q·A = 1×2 + 1×0 = ${n(w2.scores[0])}, q·B = 1×0 + 1×2 = ${n(w2.scores[1])} and q·C = 1×(−1.6) + 1×(−1.2) = ${n(w2.scores[2])}.`, steps: [
      { text: 'For A and for B alike, e² ≈', answer: r4(w2.e[0]), given: true },
      { text: 'For C, e to the power −2.8:', answer: r4(w2.e[2]), tol: 0.002, hint: 'Type −2.8 and press eˣ. A negative score gives a small positive number.', explain: 'Small, but not 0 and not negative.' },
      { text: 'The total of the three:', answer: r4(w2.total), tol: 0.02, hint: `A and B give ${n(w2.e[0])} each. Add your number for C.`, explain: `${n(w2.e[0])} + ${n(w2.e[1])} + ${n(w2.e[2])}.` },
      { text: 'The weight of A:', answer: r4(w2.w[0]), tol: 0.003, hint: `${n(w2.e[0])} divided by the total.`, explain: `B has the same score, so it gets the same weight. C is left with ${n(w2.w[2])}.` }] },
    { kind: 'independent', title: 'Scores 1, 0 and −1 at sharpness 2', intro: 'Each score is multiplied by the sharpness before it goes into the exponent. All five moves are yours.', steps: [
      { text: 'For the first word, e^(2×1):', answer: r4(w3.e[0]), tol: 0.02, hint: 'That is e².', explain: 'The same number as in the first example.' },
      { text: 'For the second word, e^(2×0):', answer: r4(w3.e[1]), hint: 'The exponent is 0.', explain: 'A score of 0 gives 1 at any sharpness.' },
      { text: 'For the third word, e^(2×(−1)):', answer: r4(w3.e[2]), tol: 0.002, hint: 'e to the power −2.', explain: 'That is 1 ÷ e².' },
      { text: 'The total:', answer: r4(w3.total), tol: 0.02, hint: 'Add your three numbers.', explain: `${n(w3.e[0])} + ${n(w3.e[1])} + ${n(w3.e[2])}.` },
      { text: 'The weight of the first word:', answer: r4(w3.w[0]), tol: 0.003, hint: `Its number, ${n(w3.e[0])}, divided by the total.`, explain: `At sharpness 1 the same three scores give it ${n(soft.w[0])}. The lead in score is the same; a higher sharpness turns it into more of the weight.` }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the sliders and buttons are shared as controls; the words' places, the asking
// word and the key shown in step 1 live here
share(() => ({ P: P.flat(), ask, theta, sharp, key1 }), s => {
  const p = nums(s?.P, 2 * N);
  if (!p || p.length !== 2 * N || p.some(v => Math.abs(v) > LIM)) return;
  if (!Number.isInteger(s.ask) || s.ask < 0 || s.ask >= N) return;
  if (typeof s.theta !== 'number' || !(s.theta >= -180 && s.theta <= 180) || typeof s.sharp !== 'number' || !(s.sharp >= 0 && s.sharp <= 3)) return;
  P = []; for (let j = 0; j < N; j++) P.push([p[2 * j], p[2 * j + 1]]);
  ask = s.ask; theta = s.theta; sharp = s.sharp;
  if (Number.isInteger(s.key1) && s.key1 >= 0 && s.key1 < N) { key1 = s.key1; key1Auto = false; }
  changed(); ctl1();
});
