// The golden ratio: a sunflower head grown seed by seed (Vogel's model), its spiral families and how evenly it
// is packed, the real head beside it; the Fibonacci squares closing in on φ; and the step figures, each deriving
// its result on screen: the ratios walking down y = 1 + 1/x to φ, the square cut off a golden rectangle, a
// number peeled into its continued fraction, leaves placed round a stem, how far m seeds are from lining up,
// and F(n) built as φⁿ ÷ √5 rounded, with the matrix [[1, 1], [1, 0]] squared up to the 100th Fibonacci number in
// Going further. Maths: pkg/lilavati.js (golden.rs).
import init, { phi as phiOf, golden_angle, fibs, fib_ratios, fib_squares, sunflower, evenness, spiral_counts,
  continued_fraction, convergents, directions, direction_gaps, fib_text, fib_matrix_steps } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const PHI = phiOf(), GA = golden_angle();
const GOLD = '#ca8a04', INK = '#1c1917', INK2 = '#57534e', ORANGE = '#ea580c', BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', SEED = '#7c4a1e';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const fmt = (v, d = 3) => Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '–';
const big = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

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
  const w = g.measureText(s).width, lx = align === 'right' ? x0 - w : align === 'center' ? x0 - w / 2 : x0;
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y0 - size * z, w + 6, size * z * 1.32);
  text(g, s, x0, y0, col, size, z, 600, align);
}
function dot(g, px, py, r, fill, stroke) { g.fillStyle = fill; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
function line(g, x0, y0, x1, y1, col, lw = 1.5, dash) { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }
function photo(src) { const im = new Image(); im.decoding = 'async'; im.src = src; im.onload = () => readout(); return im; }

// ---------- the sunflower ----------
// the photo's seed disc, in its own pixels: centre and radius (img/sunflower.jpg, 755 × 760)
const SUN = { img: null, cx: 375, cy: 372, r: 345 };
let turn = GA, n = 600, shown = 600, growing = false, spirals = true, view = 'model', growT = 0;
const cv = $('stage'), c = cv.getContext('2d');
let head = null, headKey = '';
function seeds() {
  const key = `${n}|${turn}`;
  if (key !== headKey) { head = Array.from(sunflower(n, turn)); headKey = key; countsN = Array.from(spiral_counts(n, turn)); evenN = evenness(n, turn); measured = -1; }
  // the spirals and packing of the seeds shown: while growing, the head so far (seed positions do not depend on how
  // many follow), worked out again each time it has grown by a tenth; once grown, the whole head
  if (growing && shown < n) {
    if (shown < 30) { counts = [0, 0, 0, 0]; even = 0; measured = shown; }
    else if (measured < 0 || shown >= measured * 1.1 || shown < measured) { counts = Array.from(spiral_counts(shown, turn)); even = evenness(shown, turn); measured = shown; }
  } else { counts = countsN; even = evenN; }
  return head;
}
let counts = [0, 0, 0, 0], even = 0, countsN = counts, evenN = 0, measured = -1;
const FIB = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377]);
// the seeds k, k + m, k + 2m, … that are neighbours: draw the short links only, so a family shows where it is real
function family(g, p, m, X, Y, s, col, upto, lw) {
  if (!m) return;
  const lim = (1.75 * s) ** 2;
  g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
  for (let k = 0; k + m < upto; k++) {
    const dx = p[2 * k] - p[2 * (k + m)], dy = p[2 * k + 1] - p[2 * (k + m) + 1];
    if (dx * dx + dy * dy > lim) continue;
    g.moveTo(X(p[2 * k]), Y(p[2 * k + 1])); g.lineTo(X(p[2 * (k + m)]), Y(p[2 * (k + m) + 1]));
  }
  g.stroke();
}
// one spiral: seeds r, r + m, r + 2m, …, joined while they are neighbours
function path(g, p, m, r, X, Y, s, col, lw) {
  if (!m) return;
  const lim = (1.75 * s) ** 2;
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = lw + 2.5; g.lineCap = 'round';
  for (const pass of [0, 1]) {
    g.beginPath(); let pen = false;
    for (let k = r; k + m < n; k += m) {
      const dx = p[2 * k] - p[2 * (k + m)], dy = p[2 * k + 1] - p[2 * (k + m) + 1];
      if (dx * dx + dy * dy > lim) { pen = false; continue; }
      if (!pen) g.moveTo(X(p[2 * k]), Y(p[2 * k + 1]));
      g.lineTo(X(p[2 * (k + m)]), Y(p[2 * (k + m) + 1])); pen = true;
    }
    g.stroke(); g.strokeStyle = col; g.lineWidth = lw;
  }
  g.lineCap = 'butt';
}
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2);
  c.clearRect(0, 0, W, H);
  const p = seeds(), R = Math.min(W, H) * 0.42, cx = W / 2, cy = H / 2 + 14 * z;
  const X = v => cx + R * v, Y = v => cy - R * v;
  // the spacing a perfect honeycomb would have, in head units
  const s = Math.sqrt(2 * Math.PI / (Math.sqrt(3) * n));
  if (view === 'photo' && SUN.img?.complete && SUN.img.naturalWidth) {
    const k = R / SUN.r;
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    c.drawImage(SUN.img, cx - SUN.cx * k, cy - SUN.cy * k, SUN.img.naturalWidth * k, SUN.img.naturalHeight * k);
    c.restore();
    if (spirals) {
      // three spirals of each family from the model, to show the shape of a row to follow
      for (const [m, col] of [[counts[0], '#fb923c'], [counts[1], '#60a5fa']]) for (const r of [0, Math.round(m / 3), Math.round(2 * m / 3)]) path(c, p, m, r, X, Y, s, col, 4 * z);
    }
    tag(c, spirals ? `3 of the model's ${counts[0]} (orange) and ${counts[1]} (blue) spirals` : 'a real sunflower: follow one row of seeds', 12, 24 * z, INK, 13, z);
    if (spirals) tag(c, 'real rows wander: count them on the photo', 12, 46 * z, INK2, 12, z);
    return;
  }
  const upto = Math.min(shown, n);
  const rs = Math.max(1.6, 0.36 * s * R);
  for (let k = 0; k < upto; k++) {
    const t = k / n;
    c.fillStyle = `hsl(${30 + 18 * t}, ${55 + 20 * t}%, ${24 + 22 * t}%)`;
    c.beginPath(); c.arc(X(p[2 * k]), Y(p[2 * k + 1]), rs, 0, 7); c.fill();
  }
  if (spirals && upto > 30) {
    // each family over a pale halo, so the lines read on top of the dark seeds
    const lw = (n > 700 ? 1.8 : 2.6) * Math.min(z, 1.6);
    for (const [m, col] of [[counts[0], 'rgba(234,88,12,.95)'], [counts[1], 'rgba(37,99,235,.9)']]) {
      family(c, p, m, X, Y, s, 'rgba(255,255,255,.75)', upto, lw + 2.2 * Math.min(z, 1.6));
      family(c, p, m, X, Y, s, col, upto, lw);
    }
  }
  // growing: the newest seed, the one before, and the turn between them
  if (growing && upto >= 2 && upto < n) {
    const k = upto - 1, a0 = Math.atan2(p[2 * k - 1], p[2 * k - 2]), a1 = Math.atan2(p[2 * k + 1], p[2 * k]);
    line(c, cx, cy, X(p[2 * k - 2]), Y(p[2 * k - 1]), 'rgba(28,25,23,.35)', 1.5 * z, [4, 4]);
    line(c, cx, cy, X(p[2 * k]), Y(p[2 * k + 1]), GOLD, 2.5 * z);
    c.strokeStyle = GOLD; c.lineWidth = 3 * z; c.beginPath();
    const rr = Math.max(30 * z, 0.5 * R * Math.hypot(p[2 * k], p[2 * k + 1]));
    c.arc(cx, cy, rr, -a0, -a0 - turn * Math.PI / 180, true); c.stroke();
    dot(c, X(p[2 * k]), Y(p[2 * k + 1]), rs + 3 * z, GOLD, '#fff');
    tag(c, `seed ${upto}: turned ${fmt(turn, 2)}° from seed ${upto - 1}`, 12, 24 * z, GOLD, 14, z);
  } else {
    const notFib = counts.slice(0, 2).some(m => m && !FIB.has(m)) ? ': not both Fibonacci numbers' : '';
    const fam = counts[1] ? `spirals: ${counts[0]} one way (orange), ${counts[1]} the other (blue)${notFib}` : counts[0] ? `${counts[0]} straight arms with gaps between` : '';
    tag(c, `${upto} seeds, each turned ${fmt(turn, 2)}° from the last`, 12, 24 * z, INK, 14, z);
    if (upto > 30) tag(c, fam, 12, 46 * z, counts[1] ? ORANGE : RED, 13, z);
  }
}
function readout() {
  seeds();
  drawStage();
  $('tVal').textContent = fmt(turn, 2) + '°';
  $('nVal').textContent = n;
  $('frac').textContent = fmt(turn / 360, 5);
  const off = turn - GA;
  $('offG').textContent = Math.abs(off) < 0.005 ? 'the golden angle' : `${off > 0 ? '+' : '−'}${fmt(Math.abs(off), 2)}° from the golden angle`;
  const few = growing && shown < 30, grown = growing && shown < n ? ` (${shown} seeds so far)` : '';
  const famTxt = few ? 'too few seeds yet' : (counts[1] ? `${counts[0]} and ${counts[1]}` : `${counts[0]} straight arms`) + (counts.slice(0, 2).some(m => m && !FIB.has(m)) ? ', not Fibonacci' : '');
  $('fam').textContent = famTxt;
  $('even').textContent = few ? '–' : Math.round(100 * even) + '%' + grown;
  $('evenBar').style.width = Math.round(100 * even) + '%';
  $('evenBar').style.background = even > 0.8 ? GREEN : even > 0.5 ? GOLD : RED;
  $('say').innerHTML = grown
    ? `Turn <b>${fmt(turn, 2)}°</b> per seed · seed <b>${shown}</b> of ${n}` + (few ? '' : ` · so far: spirals <b>${famTxt}</b>, packed <b>${Math.round(100 * even)}%</b>`)
    : `Turn <b>${fmt(turn, 2)}°</b> per seed · spirals <b>${famTxt}</b> · packed <b>${Math.round(100 * even)}%</b>`;
  for (const b of document.querySelectorAll('[data-view]')) b.classList.toggle('secondary', b.dataset.view !== view);
}

// ---------- the controls ----------
function setTurn(v) { turn = clamp(Math.round(v * 1000) / 1000, 90, 180); $('turn').value = turn; }
function setN(v) { n = clamp(Math.round(v), 30, 1500); $('n').value = n; if (!growing) shown = n; }
function setGrow(on) { growing = on; growT = 0; if (on) { shown = 1; view = 'model'; } else shown = n; $('grow').textContent = on ? '■ Stop' : '▶ Grow seed by seed'; }
$('turn').addEventListener('input', () => { setTurn(+$('turn').value); readout(); });
$('n').addEventListener('input', () => { setN(+$('n').value); readout(); });
$('golden').addEventListener('click', () => { setTurn(GA); turn = GA; readout(); });
$('minus').addEventListener('click', () => { setTurn(turn - 0.1); readout(); });
$('plus').addEventListener('click', () => { setTurn(turn + 0.1); readout(); });
$('grow').addEventListener('click', () => { setGrow(!growing); readout(); });
$('spirals').addEventListener('change', () => { spirals = $('spirals').checked; readout(); });
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => {
  view = b.dataset.view === 'photo' ? 'photo' : 'model';
  if (view === 'photo') { setGrow(false); setN(600); setTurn(GA); turn = GA; if (!SUN.img) SUN.img = photo('img/sunflower.jpg'); }
  readout();
});

// ---------- the idea: squares 1, 1, 2, 3, 5, 8, … ----------
let ideaK = 6, ideaPlay = !still, ideaT = 0;
function ideaFig(sec) {
  const [g, w, h, z] = fig('ideaCanvas');
  const k = ideaK, f = Array.from(fibs(13)), sq = Array.from(fib_squares(k));
  // left: the squares, scaled to fit
  let l = 1e9, b = 1e9, r = -1e9, t = -1e9;
  for (let i = 0; i < sq.length; i += 3) { l = Math.min(l, sq[i]); b = Math.min(b, sq[i + 1]); r = Math.max(r, sq[i] + sq[i + 2]); t = Math.max(t, sq[i + 1] + sq[i + 2]); }
  const boxW = w * 0.5 - 30, boxH = h - 70 * z, sc = Math.min(boxW / (r - l), boxH / (t - b));
  const ox = 20 + (boxW - sc * (r - l)) / 2 - sc * l, oy = 46 * z + (boxH + sc * (t - b)) / 2 + sc * b;
  const X = v => ox + sc * v, Y = v => oy - sc * v;
  const grow = ideaPlay ? ease((sec % 1.4) / 0.6) : 1;
  const hue = i => `hsla(${40 + i * 23}, 85%, ${78 - i * 2}%, 1)`;
  for (let i = 0; i < k; i++) {
    const [x0, y0, s] = sq.slice(3 * i, 3 * i + 3), a = i === k - 1 ? grow : 1;
    g.globalAlpha = a; g.fillStyle = hue(i); g.fillRect(X(x0), Y(y0 + s), sc * s, sc * s);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(X(x0), Y(y0 + s), sc * s, sc * s);
    if (sc * s > 18 * z) text(g, String(s), X(x0 + s / 2), Y(y0 + s / 2) + 5 * z, INK, Math.min(22, 7 + sc * s / 6), z / Math.max(1, z * 0.9), 700, 'center');
    // a quarter circle in each square: the arcs join into the spiral
    const corner = [[0, 1], [0, 0], [1, 0], [1, 1]][i % 4], cxp = X(x0 + corner[0] * s), cyp = Y(y0 + corner[1] * s);
    const start = [0, -Math.PI / 2, Math.PI, Math.PI / 2][i % 4];
    g.strokeStyle = GOLD; g.lineWidth = 2.5 * z; g.beginPath(); g.arc(cxp, cyp, sc * s, start + Math.PI / 2 * (i % 4 === 0 ? 0 : 0), start + Math.PI / 2); g.stroke();
    g.globalAlpha = 1;
  }
  tag(g, k === 1 ? 'one square of side 1' : `${k} squares fill a ${f[k - 1]} by ${f[k]} rectangle`, 14, 22 * z, INK, 14, z);
  // right: the ratios, either side of φ
  const L = w * 0.56, R = w - 16, T = 46 * z, B = h - 34 * z, N = 12;
  const PX = i => L + (R - L) * (i - 1) / (N - 1), PY = v => B - (B - T) * (v - 0.9) / (2.1 - 0.9);
  line(g, L, PY(PHI), R, PY(PHI), GOLD, 2, [6, 4]);
  tag(g, 'φ = 1.618…', R, PY(PHI) - 8 * z, GOLD, 12, z, 'right');
  for (const v of [1, 1.5, 2]) { line(g, L, PY(v), R, PY(v), 'rgba(0,0,0,.07)', 1); text(g, String(v), L - 6, PY(v) + 4, INK2, 11, z, 500, 'right'); }
  const rr = Array.from(fib_ratios(N));
  g.strokeStyle = 'rgba(28,25,23,.45)'; g.lineWidth = 1.5 * z; g.beginPath();
  for (let i = 1; i < k; i++) { const px = PX(i), py = PY(rr[i - 1]); i > 1 ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
  for (let i = 1; i < k; i++) {
    const v = rr[i - 1], last = i === k - 1;
    dot(g, PX(i), PY(v), (last ? 7 : 4.5) * z, v > PHI ? ORANGE : BLUE, last ? '#fff' : null);
    if (i >= 2 && i <= 7) text(g, `${f[i]}/${f[i - 1]}`, PX(i), PY(v) + (v > PHI ? -10 : 18) * z, INK2, 11, z, 600, 'center');
  }
  text(g, 'next number ÷ this one', (L + R) / 2, h - 10 * z, INK2, 11, z, 500, 'center');
  const a = f[k - 1], bb = f[k - 2] ?? 0, ratio = f[k - 1] / (f[k - 2] || 1);
  $('ideaVal').textContent = k;
  $('ideaFormula').textContent = k >= 3
    ? `${f.slice(0, k).join(', ')}   ·   ${a} = ${f[k - 2]} + ${f[k - 3]}   ·   ${a} ÷ ${bb} = ${fmt(ratio, 4)}   (φ = 1.6180)`
    : `${f.slice(0, k).join(', ')}   ·   each new number is the two before it added up`;
  $('ideaCap').textContent = `Left: squares of side ${f.slice(0, k).join(', ')}, each laid against the longer side of the rectangle so far. Right: each number divided by the one before (orange above φ, blue below).`;
}
$('ideaK').addEventListener('input', () => { ideaK = clamp(+$('ideaK').value | 0, 1, 12); ideaPlay = false; $('ideaPlay').textContent = '▶ Add squares'; ideaFig(0); refigs(); });
$('ideaPlay').addEventListener('click', () => { ideaPlay = !ideaPlay; ideaT = 0; $('ideaPlay').textContent = ideaPlay ? '■ Stop' : '▶ Add squares'; });

// ---------- step 1: the next ratio is 1 + 1 ÷ this one ----------
// The walk is played one move at a time: up to the curve (work out 1 + 1/x), then across to y = x (that answer is the
// new x). Only the move being made is bright and written out; a box at the bottom right magnifies the moves near φ.
function ex1(sec) {
  const [g, w, h, z] = fig('ex1');
  const L = 44 * z, R = w - 16, T = 66 * z, B = h - 30 * z, X = v => L + (R - L) * (v - 0.9) / 1.25, Y = v => B - (B - T) * (v - 0.9) / 1.25;
  for (const v of [1, 1.5, 2]) { line(g, X(v), T, X(v), B, 'rgba(0,0,0,.07)'); line(g, L, Y(v), R, Y(v), 'rgba(0,0,0,.07)'); text(g, String(v), X(v), B + 15 * z, INK2, 11, z, 500, 'center'); text(g, String(v), L - 6, Y(v) + 4, INK2, 11, z, 500, 'right'); }
  const f = Array.from(fibs(14)), steps = Math.min(ideaK + 2, 11), per = 0.9, cyc = steps * 2 * per + 3;   // hold the end 3 s
  const moves = still ? steps * 2 : Math.min(steps * 2, Math.floor((sec % cyc) / per) + 1);
  // the moves: 2i is up from (x, x) to (x, 1 + 1/x), 2i + 1 is across to (y, y)
  const seq = []; let x = 1;
  for (let i = 0; i < steps; i++) { const y = 1 + 1 / x; seq.push([x, x, x, y, i], [x, y, y, y, i]); x = y; }
  const ratio = i => `${f[i + 2]}/${f[i + 1]}`;
  // curve, diagonal and walk, drawn by a mapping, so the magnified box can draw them again
  const scene = (X, Y, x0, x1, lw) => {
    line(g, X(x0), Y(x0), X(x1), Y(x1), 'rgba(28,25,23,.35)', lw * 1.2, [5, 4]);
    g.strokeStyle = GOLD; g.lineWidth = 2.6 * lw; g.beginPath();
    for (let i = 0; i <= 200; i++) { const u = x0 + (x1 - x0) * i / 200; i ? g.lineTo(X(u), Y(1 + 1 / u)) : g.moveTo(X(u), Y(1 + 1 / u)); }
    g.stroke();
    seq.slice(0, moves).forEach(([a, b, c, d], k) => {
      const now = k === moves - 1;
      line(g, X(a), Y(k ? b : Math.max(b, x0)), X(c), Y(d), now ? (k % 2 ? INK : ORANGE) : 'rgba(87,83,78,.45)', (now ? 3 : 1.4) * lw);
      if (k % 2 === 0) dot(g, X(c), Y(d), (now ? 4.5 : 2.5) * lw, now ? ORANGE : INK2);
    });
  };
  g.save(); g.beginPath(); g.rect(L, T - 4, R - L, B - T + 4); g.clip();
  scene(X, Y, 0.9, 2.15, z);
  g.restore();
  text(g, 'y = 1 + 1/x', X(1.05), Y(1.53), GOLD, 13, z, 700);   // under the curve, left of the walk
  text(g, 'y = x', X(1.98), Y(2.1), INK2, 12, z, 600, 'right');
  // φ: the crossing, with a plain arrow from its label
  dot(g, X(PHI), Y(PHI), 6 * z, GOLD, '#fff');
  const lx = X(1.05), ly = Y(1.08);
  tag(g, 'φ = 1.618', lx, ly, GOLD, 13, z); tag(g, 'where 1 + 1/x = x', lx, ly + 17 * z, GOLD, 12, z);
  g.font = `600 ${Math.round(13 * z)}px system-ui`;
  const ax = lx + g.measureText('φ = 1.618').width + 8 * z, ay = ly - 6 * z, bx = X(PHI) - 7 * z, by = Y(PHI) + 7 * z, an = Math.atan2(by - ay, bx - ax);
  line(g, ax, ay, bx, by, GOLD, 1.8 * z);
  g.fillStyle = GOLD; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 9 * z * Math.cos(an - 0.4), by - 9 * z * Math.sin(an - 0.4)); g.lineTo(bx - 9 * z * Math.cos(an + 0.4), by - 9 * z * Math.sin(an + 0.4)); g.fill();
  // the magnified box near φ, in the empty corner under the curve
  const bL = X(1.7), bR = R - 4, bB = B - 4, side = Math.min(bR - bL, Y(0.93) - Y(1.42)), bT = bB - side, half = 0.04;
  const zx = v => bL + (bR - bL) * (v - PHI + half) / (2 * half), zy = v => bB - side * (v - PHI + half) / (2 * half);
  g.strokeStyle = 'rgba(28,25,23,.5)'; g.lineWidth = 1; g.strokeRect(X(PHI - half), Y(PHI + half), X(PHI + half) - X(PHI - half), Y(PHI - half) - Y(PHI + half));
  g.fillStyle = '#fff'; g.fillRect(bL, bT, bR - bL, side); g.strokeRect(bL, bT, bR - bL, side);
  g.save(); g.beginPath(); g.rect(bL, bT, bR - bL, side); g.clip();
  scene(zx, zy, PHI - half * 1.2, PHI + half * 1.2, z * 0.8);
  dot(g, zx(PHI), zy(PHI), 5 * z, GOLD, '#fff');
  g.restore();
  text(g, `near φ, ×${Math.round(1.25 / (2 * half) * (R - L) / (bR - bL))}`, bL + 4, bT - 5 * z, INK2, 11, z, 600);
  // the move being made, in words, and the ratios so far
  const k = moves - 1, [, , c, d, i] = seq[k];
  const now = k % 2 === 0 ? `up to the curve: 1 + 1/${fmt(seq[k][0], 3)} = ${fmt(d, 3)}  (${ratio(i)})` : `across to y = x: ${fmt(c, 3)} is the new x`;
  tag(g, now, 10, 22 * z, k % 2 ? INK : ORANGE, 14, z);
  const rs = ['1/1', ...Array.from({ length: Math.floor(moves / 2 + 0.5) }, (_, j) => ratio(j))];
  tag(g, (rs.length > 4 ? '… → ' : '') + rs.slice(-4).join(' → ') + `   gap to φ: ${fmt(Math.abs(d - PHI), 4)}`, 10, 44 * z, INK2, 12, z);
  $('cap1').textContent = `Start at x = 1/1. Up to the gold curve works out the next ratio, 1 + 1/x; across to the dashed line y = x makes it the new x. The moves zig-zag in on the crossing point, φ; the box magnifies the last moves. Shown: ${steps} steps, to ${f[steps + 1]}/${f[steps]} = ${fmt(f[steps + 1] / f[steps], 6)}.`;
}

// ---------- step 2: cut a square off a rectangle ----------
let rectW = PHI;
function ex2(sec) {
  const [g, w, h, z] = fig('ex2');
  const W0 = rectW, rest = W0 - 1, restRatio = 1 / rest, golden = Math.abs(W0 - PHI) < 0.004;
  const sc = Math.min((w - 60) / W0, (h - 120 * z) / 1), ox = (w - sc * W0) / 2, oy = 70 * z;
  const cycle = still ? 4 : (sec % 7);
  // the rectangle, the square cut off, and the piece left
  g.fillStyle = 'rgba(202,138,4,.12)'; g.fillRect(ox, oy, sc * W0, sc);
  const cut = ease((cycle - 0.4) / 1);
  g.fillStyle = `rgba(202,138,4,${0.12 + 0.3 * cut})`; g.fillRect(ox, oy, sc, sc);
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(ox, oy, sc * W0, sc);
  line(g, ox + sc, oy, ox + sc, oy + sc * cut, RED, 2.5 * z, [6, 4]);
  text(g, '1', ox + sc / 2, oy + sc / 2 + 6 * z, INK, 18, z, 700, 'center');
  text(g, `${fmt(W0, 3)}`, ox + sc * W0 / 2, oy - 8 * z, INK, 13, z, 600, 'center');
  text(g, '1', ox - 10 * z, oy + sc / 2, INK, 13, z, 600, 'right');
  if (cycle > 1.6) {
    // the piece left over, turned on its side, and its own long ÷ short
    text(g, `${fmt(rest, 3)}`, ox + sc + sc * rest / 2, oy + sc + 16 * z, BLUE, 13, z, 600, 'center');
    g.strokeStyle = BLUE; g.lineWidth = 3 * z; g.strokeRect(ox + sc, oy, sc * rest, sc);
  }
  // keep cutting: when the shape is golden, every leftover is the same shape again
  if (cycle > 2.6) {
    let x = ox + sc, y = oy, a = sc * rest, b = sc, dir = 0;
    const cuts = Math.min(7, Math.floor((cycle - 2.6) / 0.4));
    for (let i = 0; i < cuts && a > 2 && b > 2; i++) {
      const s = Math.min(a, b);
      g.fillStyle = `hsla(${45 + 25 * i}, 80%, 70%, .55)`;
      if (b >= a) { const sy = dir % 2 ? y + b - s : y; g.fillRect(x, sy, s, s); if (!(dir % 2)) y += s; b -= s; }
      else { const sx = dir % 2 ? x : x + a - s; g.fillRect(sx, y, s, s); if (dir % 2) x += s; a -= s; }
      dir++;
    }
  }
  tag(g, `whole ÷ long side = ${fmt(W0, 3)} ÷ 1 = ${fmt(W0, 3)}`, 10, 22 * z, INK, 13, z);
  tag(g, `long side ÷ piece left = 1 ÷ ${fmt(rest, 3)} = ${fmt(restRatio, 3)}`, 10, 44 * z, golden ? GREEN : BLUE, 13, z);
  tag(g, golden ? 'the same: the piece left is the same shape, so φ = 1 ÷ (φ − 1), φ·φ = φ + 1' : `not the same: ${restRatio > W0 ? 'the piece left is longer and thinner' : 'the piece left is squatter'}`, 10, h - 12 * z, golden ? GREEN : RED, 12, z);
  $('wVal').textContent = fmt(W0, 3);
  $('cap2').textContent = golden ? 'A golden rectangle: cut off a square and the piece left is a smaller golden rectangle, turned on its side. Cut again and again; it never ends.' : `A ${fmt(W0, 3)} by 1 rectangle: the piece left after the square has long side ÷ short side ${fmt(restRatio, 3)}, a different shape. Slide back to φ.`;
}
$('wPick').addEventListener('input', () => { rectW = clamp(+$('wPick').value, 1.2, 2.2); refigs(); });
$('wGold').addEventListener('click', () => { rectW = PHI; $('wPick').value = PHI; refigs(); });

// ---------- step 3: peel a number into its continued fraction ----------
const NUMS = [['φ', PHI], ['π', Math.PI], ['√2', Math.SQRT2], ['e', Math.E]];
let cfPick = 0;
function ex3(sec) {
  const [g, w, h, z] = fig('ex3');
  const [name, x0] = cfPick === 4 ? ['your turn', turn / 360] : NUMS[cfPick];
  const cf = Array.from(continued_fraction(x0, 7)), cv2 = Array.from(convergents(cf));
  const rows = still ? 6 : Math.min(6, Math.floor((sec % 10) / 0.7) + 1);
  let y = x0;
  const L = 14, colW = (w - 28) / 2;
  tag(g, `${name} = ${fmt(x0, 6)}: take the whole part, flip what is left over, repeat`, L, 22 * z, INK, 13, z);
  for (let i = 0; i < Math.min(rows, cf.length); i++) {
    const a = Math.floor(y), rest = y - a, ry = 54 * z + i * 44 * z;
    // the number as a bar: the whole part, then the rest
    const bw = colW - 10, S = bw / Math.max(3.2, Math.ceil(y + 0.01));
    g.fillStyle = 'rgba(202,138,4,.75)'; g.fillRect(L, ry, S * a, 18 * z);
    g.fillStyle = 'rgba(37,99,235,.55)'; g.fillRect(L + S * a, ry, S * rest, 18 * z);
    for (let j = 1; j <= a; j++) line(g, L + S * j, ry, L + S * j, ry + 18 * z, '#fff', 2);
    text(g, `${fmt(y, 4)} = ${a} + ${fmt(rest, 4)}`, L, ry + 32 * z, INK, 12, z, 600);
    if (rest > 1e-9) text(g, `1 ÷ ${fmt(rest, 4)} = ${fmt(1 / rest, 4)}`, L + S * a + S * rest + 6, ry + 14 * z, BLUE, 11, z, 600);
    y = rest > 1e-9 ? 1 / rest : 0;
  }
  // the fractions this gives, and how close they are for their size
  const R0 = L + colW + 20;
  text(g, 'fraction', R0, 58 * z, INK2, 11, z, 600); text(g, 'miss × bottom²', w - 16, 58 * z, INK2, 11, z, 600, 'right');
  for (let i = 0; i < Math.min(rows, cv2.length / 2); i++) {
    const p = cv2[2 * i], q = cv2[2 * i + 1], miss = Math.abs(p / q - x0) * q * q, ry = 84 * z + i * 30 * z;
    text(g, `${p}/${q}`, R0, ry, INK, 14, z, 700);
    const bar = Math.min(1, miss / 0.5) * (w - 16 - R0 - 90 * z);
    g.fillStyle = miss > 0.3 ? 'rgba(220,38,38,.55)' : 'rgba(22,163,74,.55)'; g.fillRect(w - 16 - bar, ry - 12 * z, bar, 14 * z);
    text(g, miss < 1e-6 ? 'exact' : fmt(miss, 3), w - 20 - bar, ry, INK2, 11, z, 600, 'right');
  }
  tag(g, `whole parts: [${cf.slice(0, 7).join(', ')}${cf.length >= 7 ? ', …' : ''}]`, L, h - 12 * z, GOLD, 13, z);
  $('cap3').textContent = cfPick === 0
    ? 'φ peels to 1 every time, the smallest whole part there is, so its fractions 2/1, 3/2, 5/3, 8/5 … (ratios of Fibonacci numbers) each miss by about 0.447 ÷ bottom²: never a lucky close one.'
    : `${name}: a big whole part (like π's 15 or 292) means the fraction just before it is a lucky close one, its miss × bottom² small. φ never has one.`;
}

// ---------- step 4: leaves round a stem, from above ----------
const CASES = [['½ turn', 180], ['2/5 turn', 144], ['5/13 turn', 360 * 5 / 13], ['golden', GA], ['yours', null]];
let leafPick = 3;
function ex4(sec) {
  const [g, w, h, z] = fig('ex4');
  const [name, a0] = CASES[leafPick], ang = a0 ?? turn, N = 14;
  const cx = w * 0.36, cy = h / 2 + 12 * z, Rm = Math.min(w * 0.33, h * 0.42);
  const k = still ? N : Math.min(N, 1 + Math.floor((sec % (N * 0.55 + 2.5)) / 0.55));
  // a leaf is shaded when a newer leaf (higher up the stem) sits within 6° of its direction
  const dir = i => (i * ang) % 360;
  const near = (i, j) => { const d = Math.abs(dir(i) - dir(j)) % 360; return Math.min(d, 360 - d) < 6; };
  for (let i = 0; i < k; i++) {
    const a = dir(i) * Math.PI / 180, len = Rm * (1 - 0.045 * i), wid = 0.22 * len * (1 - 0.02 * i);
    const shaded = Array.from({ length: k - i - 1 }, (_, j) => i + 1 + j).some(j => near(i, j));
    g.save(); g.translate(cx, cy); g.rotate(-a);
    g.fillStyle = shaded ? `hsla(0, 60%, ${55 + i}%, .55)` : `hsla(${110 + i * 3}, 45%, ${35 + 2.5 * i}%, .8)`;
    g.beginPath(); g.moveTo(8 * z, 0); g.quadraticCurveTo(len * 0.5, wid, len, 0); g.quadraticCurveTo(len * 0.5, -wid, 8 * z, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.stroke();
    g.restore();
    const lx = cx + (len + 12 * z) * Math.cos(a), ly = cy - (len + 12 * z) * Math.sin(a);
    if (i >= k - 6 || shaded) text(g, String(i + 1), lx, ly + 4 * z, shaded ? RED : INK, 12, z, 700, 'center');
  }
  dot(g, cx, cy, 8 * z, '#78350f');
  if (k >= 2) {
    const a1 = dir(k - 2) * Math.PI / 180, a2 = dir(k - 1) * Math.PI / 180;
    g.strokeStyle = GOLD; g.lineWidth = 3 * z; g.beginPath(); g.arc(cx, cy, 34 * z, -a1, -a1 - ang * Math.PI / 180, true); g.stroke();
  }
  const gaps = Array.from(direction_gaps(k, ang)), shadedCount = Array.from({ length: k }, (_, i) => i).filter(i => Array.from({ length: k - i - 1 }, (_, j) => i + 1 + j).some(j => near(i, j))).length;
  const tx = w * 0.66;
  tag(g, `${name}: ${fmt(ang, 2)}° per leaf`, 10, 22 * z, INK, 14, z);
  text(g, `${k} leaves`, tx, 70 * z, INK, 14, z, 700);
  text(g, `smallest gap: ${fmt(gaps[0], 1)}°`, tx, 96 * z, gaps[0] < 6 ? RED : GREEN, 13, z, 600);
  text(g, `largest gap: ${fmt(gaps[1], 1)}°`, tx, 118 * z, INK2, 13, z, 600);
  text(g, `under another leaf: ${shadedCount}`, tx, 140 * z, shadedCount ? RED : GREEN, 13, z, 600);
  if (a0 !== 180 && leafPick !== 3) {
    const per = leafPick === 1 ? 5 : leafPick === 2 ? 13 : null;
    if (per) text(g, `leaf ${per + 1} is right over leaf 1`, tx, 170 * z, RED, 12, z, 600);
  }
  if (leafPick === 3) text(g, 'no leaf lands on another', tx, 170 * z, GREEN, 12, z, 600);
  $('cap4').textContent = `Seen from above, ${k} leaves up a stem, each ${fmt(ang, 2)}° round from the one below (the gold arc). Older, lower leaves are bigger. Red: a leaf with a newer one within 6° above it.`;
}

// ---------- step 5: m seeds on, how far from lining up ----------
function ex5(sec) {
  const [g, w, h, z] = fig('ex5');
  const M = 60, L = 46 * z, R = w - 14, T = 58 * z, B = h - 40 * z;
  const off = m => { const t = (m * turn) % 360; return Math.min(t, 360 - t); };
  const X = m => L + (R - L) * (m - 0.5) / M, Y = v => B - (B - T) * Math.min(v, 180) / 180, bw = (R - L) / M * 0.75;
  for (const v of [0, 45, 90, 135, 180]) { line(g, L, Y(v), R, Y(v), 'rgba(0,0,0,.07)'); text(g, v + '°', L - 6, Y(v) + 4, INK2, 10, z, 500, 'right'); }
  const shownM = still ? M : Math.min(M, Math.floor((sec % 9) / 0.09) + 1);
  let best = 999; const recs = [];
  for (let m = 1; m <= shownM; m++) {
    const o = off(m), rec = o < best - 1e-9;
    if (rec) { best = o; recs.push(m); }
    g.fillStyle = rec ? GOLD : 'rgba(87,83,78,.35)';
    g.fillRect(X(m) - bw / 2, Y(o), bw, B - Y(o));
    if (rec && m > 1) text(g, String(m), X(m), Y(o) - 5 * z, '#854d0e', 11, z, 700, 'center');
  }
  for (const m of [1, 10, 20, 30, 40, 50, 60]) text(g, String(m), X(m), B + 14 * z, INK2, 10, z, 500, 'center');
  text(g, 'm: how many seeds on', (L + R) / 2, B + 30 * z, INK2, 11, z, 500, 'center');
  // the best one so far, worked out
  const m = recs[recs.length - 1] ?? 1, tot = m * turn, whole = Math.round(tot / 360);
  tag(g, `how far seed k + m is from seed k's direction, for your ${fmt(turn, 2)}°`, 10, 20 * z, INK, 12, z);
  tag(g, `m = ${m}: ${m} × ${fmt(turn, 2)}° = ${fmt(tot, 1)}°, ${whole} turns = ${whole * 360}°, off by ${fmt(off(m), 2)}°`, 10, 40 * z, '#854d0e', 12, z);
  $('cap5').textContent = `Gold bars: a new record, closer to lining up than any smaller m. ${Math.abs(turn - GA) < 0.01 ? 'For the golden angle the records are 1, 2, 3, 5, 8, 13, 21, 34, 55: the Fibonacci numbers.' : `For your angle the records are ${recs.join(', ')}.`} Seeds that are a record m apart sit next to each other, and m of them side by side make m spirals.`;
}

// ---------- step 6: F(n) is φⁿ ÷ √5, rounded ----------
// A table that builds a row at a time (n, φⁿ, φⁿ ÷ √5, the nearest whole number, how far off), scrolling when it is
// taller than the picture, then jumps to the reader's n. The whole numbers are exact (BigInt); the hair is
// (−1/φ)ⁿ ÷ √5, which is exactly φⁿ ÷ √5 − F(n).
let matN = 100;
const SUP = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
function fibBig(n) { let a = 0n, b = 1n; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; }
function sci(v, d = 2) { const [m, e] = v.toExponential(d).split('e'); return `${m.replace('-', '−')}·10${(+e < 0 ? '⁻' : '') + SUP(Math.abs(+e))}`; }
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), R5 = Math.sqrt(5), last = 15, per = 0.75;
  const t = still ? 1e3 : sec % (last * per + 6), built = Math.min(last, Math.floor(t / per) + 1), jumped = t > last * per + 1;
  const num = v => (v < 1e6 ? fmt(v, v < 1000 ? 4 : 2) : sci(v));
  const off = n => { const v = (-1 / PHI) ** n / R5; return (v >= 0 ? '+' : '−') + (Math.abs(v) >= 0.001 ? Math.abs(v).toFixed(4) : sci(Math.abs(v), 1)); };
  tag(g, 'F(n) = φⁿ ÷ √5, rounded', 10, 24 * z, GOLD, 16, z);
  const lh = 21 * z, top = 100 * z, room = Math.floor((h - top - (jumped ? 3.4 : 1.6) * lh) / lh), first = Math.max(1, built - room + 1);
  const cols = [[0.07, 'n'], [0.31, 'φⁿ'], [0.55, 'φⁿ ÷ √5'], [0.76, 'F(n)'], [0.97, 'off by']];
  cols.forEach(([x, s2]) => text(g, s2, w * x, top - 14 * z, INK2, 12, z, 700, 'right'));
  line(g, 10, top - 8 * z, w - 10, top - 8 * z, 'rgba(0,0,0,.2)');
  const row = (n, y, hot) => {
    const p = PHI ** n, F = fibBig(n).toString();
    if (hot) { g.fillStyle = 'rgba(202,138,4,.12)'; g.fillRect(10, y - 15 * z, w - 20, lh); }
    const vals = [String(n), num(p), num(p / R5), F.length > 9 ? sci(+F, 3) : big(F), off(n)];
    vals.forEach((v, i) => text(g, v, w * cols[i][0], y, i === 3 ? INK : i === 4 ? BLUE : INK2, 13, z, i === 3 ? 700 : 500, 'right'));
  };
  if (first > 1) text(g, '⋮', w * 0.07, top + 2 * z, INK2, 13, z, 700, 'right');
  for (let n = first; n <= built; n++) row(n, top + (n - first + (first > 1 ? 0.7 : 0)) * lh + 6 * z, n === built && !jumped);
  let yb = top + (built - first + 1 + (first > 1 ? 0.7 : 0)) * lh + 6 * z;
  if (jumped) {
    text(g, '⋮', w * 0.07, yb, INK2, 13, z, 700, 'right');
    row(matN, yb + lh * 0.8, true);
    yb += lh * 1.8;
  }
  // the check, in words: the whole number is the two before it added up, and the hair keeps shrinking
  const n = jumped ? matN : built, F = fibBig(n);
  const say = n < 3 ? `F(${n}) = 1: the first two Fibonacci numbers are 1 and 1` : `F(${n}) = ${big(F.toString())}`;
  const say2 = n < 3 ? '' : `= F(${n - 1}) + F(${n - 2}), the two before it added up`;
  tag(g, say, 10, 48 * z, INK, 13, z);
  if (say2) { g.font = `600 ${Math.round(13 * z)}px system-ui`; const sw = g.measureText(say + '  ').width; if (10 + sw + g.measureText(say2).width < w - 10) tag(g, say2, 10 + sw, 48 * z, INK2, 13, z); }
  $('mVal').textContent = matN;
  $('cap6').textContent = `Each row: φ multiplied by itself n times, divided by √5, lands next to a whole number, F(n). The last column is how far off it lands (blue): under ½ every time and shrinking, so rounding always gives F(n). Then the jump: F(${matN}) = ${big(fibBig(matN).toString())}.`;
}

// ---------- Going further: the Fibonacci matrix ----------
function exM(sec) {   // rows are M¹, M², M⁴, …: one fewer squaring than rows
  const [g, w, h, z] = fig('exM');
  const lines = fib_matrix_steps(matN).split(';'), sqs = lines.filter(l => !l.startsWith('use') && !l.startsWith('result'));
  const used = lines.find(l => l.startsWith('use')).split('|').slice(1).map(Number), res = lines.find(l => l.startsWith('result')).split('|').slice(1);
  const rows = still ? sqs.length + 2 : Math.min(sqs.length + 2, Math.floor((sec % 11) / 0.45) + 1);
  const narrow = ($('exM').clientWidth || w) < 500;   // phones: the matrices only; the two arrows need the width
  tag(g, narrow ? `square M again and again; multiply the gold ones` : `square M = [[1, 1], [1, 0]] again and again, then multiply the ones that add up to ${matN}`, 10, 20 * z, INK, 12, z);
  const short = s => { if (s.length <= 10) return big(s); const [m, e] = (+s).toExponential(1).split('e+'); return `${m}·10${e.split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`; };
  sqs.slice(0, Math.min(rows, sqs.length)).forEach((l, i) => {
    const [p, a, b, d] = l.split('|'), y = 50 * z + i * 24 * z, on = used.includes(+p);
    text(g, `M${String(p).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`, 14, y, on ? GOLD : INK2, 13, z, 700);
    text(g, `[[${short(a)}, ${short(b)}], [${short(b)}, ${short(d)}]]`, 60 * z, y, on ? INK : INK2, 12, z, on ? 700 : 500);
  });
  if (rows > sqs.length) {
    const y = 50 * z + sqs.length * 24 * z + 8 * z;
    text(g, `${matN} = ${used.slice().reverse().join(' + ')}, so M${String(matN).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')} = ${used.slice().reverse().map(p => 'M' + String(p).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')).join(' · ')}`, 14, y, GOLD, 13, z, 700);
    if (rows > sqs.length + 1) tag(g, `F(${matN}) = ${big(res[1])}`, 14, y + 26 * z, INK, 14, z);
  }
  if (narrow) { $('capM').textContent = `${sqs.length - 1} squarings and ${used.length - 1} more multiplications give F(${matN}) = ${big(res[1])}, instead of ${matN - 1} additions.`; return; }
  // the two directions M only stretches: (φ, 1) by φ and (1, −φ) by −1/φ
  const ox = w * 0.8, oy = h * 0.5, s = 36 * z;
  line(g, ox - 2.4 * s, oy, ox + 2.8 * s, oy, 'rgba(0,0,0,.2)'); line(g, ox, oy - 2.4 * s, ox, oy + 2.4 * s, 'rgba(0,0,0,.2)');
  const arrow = (x, y, col, lw) => { const ex = ox + s * x, ey = oy - s * y, a = Math.atan2(oy - ey, ex - ox); line(g, ox, oy, ex, ey, col, lw); g.fillStyle = col; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - 9 * z * Math.cos(a - 0.4), ey + 9 * z * Math.sin(a - 0.4)); g.lineTo(ex - 9 * z * Math.cos(a + 0.4), ey + 9 * z * Math.sin(a + 0.4)); g.fill(); };
  const k = still ? 1 : ease(((sec % 4) - 1) / 1.2);
  arrow(PHI * (1 + (PHI - 1) * k), 1 + (PHI - 1) * k, 'rgba(202,138,4,.45)', 5 * z); arrow(PHI, 1, GOLD, 2.5 * z);
  const m2 = 1 + (-1 / PHI - 1) * k;
  arrow(1 * m2 * 0.9, -PHI * m2 * 0.9, 'rgba(37,99,235,.45)', 5 * z); arrow(0.9, -PHI * 0.9, BLUE, 2.5 * z);
  text(g, 'M·(φ, 1) = (φ + 1, φ) = φ·(φ, 1)', ox, oy - 2.6 * s, GOLD, 11, z, 700, 'center');
  text(g, 'M·(1, −φ) = −1/φ·(1, −φ)', ox, oy + 2.75 * s, BLUE, 11, z, 700, 'center');
    $('capM').textContent = `${sqs.length - 1} squarings and ${used.length - 1} more multiplications give F(${matN}) = ${big(res[1])}, instead of ${matN - 1} additions. Right: M stretches the gold arrow by φ and flips and shrinks the blue one by 1/φ.`;
}
$('mPick').addEventListener('input', () => { matN = clamp(+$('mPick').value | 0, 16, 180); refigs(); });

// ---------- the nautilus: a golden spiral does not fit ----------
// the shell's centre and the spiral along its outer edge, in the photo's pixels (img/nautilus.jpg, 800 × 531)
const NAUT = { img: null, cx: 292, cy: 305, a: 136, th0: Math.PI, q: 1.316 };
let nautGolden = true;
function nautilus() {
  const e = $('naut'), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  if (!NAUT.img) NAUT.img = (() => { const im = new Image(); im.src = 'img/nautilus.jpg'; im.onload = nautilus; return im; })();
  if (!NAUT.img.complete || !NAUT.img.naturalWidth) return;
  const k = w / NAUT.img.naturalWidth; g.drawImage(NAUT.img, 0, 0, w, NAUT.img.naturalHeight * k);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  // r = a · q^(θ ÷ quarter turn), turning the way the shell grows (screen angle, y down)
  const spiral = (q, col, lw, dash) => {
    g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath();
    for (let i = -900; i <= 500; i++) {
      const t = i / 200 * Math.PI / 2, r = NAUT.a * q ** (t / (Math.PI / 2)), th = NAUT.th0 - t;
      if (r < 6 || r > 900) continue;
      const x = k * (NAUT.cx + r * Math.cos(th)), y = k * (NAUT.cy + r * Math.sin(th));
      i > -900 ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke(); g.setLineDash([]);
  };
  spiral(NAUT.q, '#fde047', 3 * z);
  if (nautGolden) spiral(PHI, RED, 3 * z, [8, 5]);
  tag(g, "yellow: about 3 times wider each full turn (1.32 per quarter turn)", 10, 22 * z, '#854d0e', 13, z);
  if (nautGolden) tag(g, 'red: a golden spiral, 1.618 per quarter turn (6.85 per full turn)', 10, 44 * z, RED, 13, z);
}
$('nautG').addEventListener('change', () => { nautGolden = $('nautG').checked; nautilus(); });

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
for (const id of ['stage', 'ideaCanvas', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6', 'exM', 'naut']) io.observe($(id));
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { nautilus(); o.disconnect(); } }, { rootMargin: '200px' }).observe($('naut'));
const FIGS = { ideaCanvas: ideaFig, ex1, ex2, ex3, ex4, ex5, ex6, exM };
function refigs(sec = performance.now() / 1000) { for (const id in FIGS) if (onScreen.has(id) || still) FIGS[id](still ? 1e3 : sec); }
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  if (growing) {
    growT += dt;
    // slow for the first seeds, so the turn can be seen, then faster
    const rate = shown < 12 ? 4.4 : shown < 60 ? 24 : 240;
    if (growT > 1 / rate) { shown += Math.max(1, Math.floor(growT * rate)); growT = 0; if (shown >= n) { shown = n; setGrow(false); } if (onScreen.has('stage')) readout(); }
  }
  if (ideaPlay) {
    ideaT += dt;
    if (ideaT > 1.4) { ideaT = 0; ideaK = ideaK >= 10 ? 2 : ideaK + 1; $('ideaK').value = ideaK; }
  }
  if (now - lastFigs < 33) return;
  lastFigs = now;
  const sec = now / 1000;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](id === 'ideaCanvas' ? ideaT : sec);
}

// ---------- step figure controls ----------
function pickButtons(sel, set) {
  const bs = document.querySelectorAll(sel);
  for (const b of bs) b.addEventListener('click', () => { set(+b.dataset.v); for (const o of bs) o.classList.toggle('secondary', o !== b); refigs(); });
}
pickButtons('[data-cf]', v => { cfPick = clamp(v | 0, 0, 4); });
pickButtons('[data-leaf]', v => { leafPick = clamp(v | 0, 0, 4); });

// ---------- Try this ----------
function setup(t, nn, opts = {}) {
  view = 'model'; setGrow(false); setN(nn); setTurn(t); if (t === GA) turn = GA;
  spirals = opts.spirals ?? true; $('spirals').checked = spirals;
  if (opts.grow) setGrow(true);
  readout();
}
const TRY = [
  () => setup(GA, 600, { grow: true }),
  () => setup(144, 600),
  () => setup(137.3, 800),
  () => setup(GA, 1000),
  () => { setup(GA, 600); view = 'photo'; if (!SUN.img) SUN.img = photo('img/sunflower.jpg'); readout(); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

setTurn(GA); turn = GA; setN(600);
if (!still) setGrow(true);
readout();
for (const id in FIGS) FIGS[id](still ? 1e3 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => { readout(); refigs(); }).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Each new seed turns 137.5° from the last. The rule says nothing else. After a few hundred seeds you will see…', options: [
    { label: 'spirals, appearing on their own', right: true, why: 'Seeds a fixed number apart end up side by side, and the eye joins them into spirals.' },
    { label: 'straight arms, like the spokes of a wheel', why: 'Spokes come from a turn that is a simple fraction of a full turn. 137.5° is not one.' },
    { label: 'an even scatter with no pattern', why: 'The packing is even, but neighbours line up into clear curved rows.' }] },
  { prompt: 'Set the turn to 144°, exactly two-fifths of a full turn. The seeds will form…', options: [
    { label: '5 straight arms with empty wedges between', right: true, why: 'Five turns of 144° make exactly two full turns, so every fifth seed points the same way.' },
    { label: '2 straight arms', why: 'The 2 counts the full turns that five seeds make. The 5 counts the directions used.' },
    { label: 'the same even packing as before', why: 'A fraction of a turn repeats its directions, and most of the head is left empty.' }] },
  { prompt: 'Now 137.3°, only 0.2° away from the golden angle. The packing will…', options: [
    { label: 'get clearly worse: curved arms with gaps', right: true, why: 'Even 0.2° off, the seeds bunch into arms. Packed falls from about 89% to about 70%.' },
    { label: 'hardly change', why: 'It is surprisingly touchy: a fifth of a degree is enough to open gaps.' },
    { label: 'collapse into 5 straight arms', why: 'Straight arms need a simple fraction such as 2/5 of a turn. This close to golden, the arms are many and curved.' }] },
  { prompt: 'At the golden angle, 600 seeds show 34 and 55 spirals. With 1,000 seeds you will count…', options: [
    { label: '55 and 89', right: true, why: 'Always two neighbouring Fibonacci numbers, and bigger ones further out.' },
    { label: '34 and 55 again', why: 'Further out the seeds sit differently, and the next Fibonacci number takes over.' },
    { label: 'about 57 and 92', why: 'The counts do not grow in step with the seeds. They jump from one Fibonacci pair to the next.' }] },
  { prompt: 'On the photo of a real sunflower, will the model’s lines sit on every seed?', options: [
    { label: 'No: close, but real heads are not perfect', right: true, why: 'The plant follows the same rule only roughly, so the rows wander a little.' },
    { label: 'Yes, exactly', why: 'A real head grows with small errors. The model is the ideal version.' },
    { label: 'No: real sunflowers have no spirals', why: 'They do, and you can follow them by eye. They are just not as exact as the model.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from golden.rs (fibs, fib_ratios, phi).
{
  const r4 = v => Math.round(v * 1e4) / 1e4, F12 = Array.from(fibs(12)), RAT = Array.from(fib_ratios(11)), P = r4(phiOf()).toFixed(4);
  // after F(k) and F(k + 1): the next number, its ratio to F(k + 1), and how far that is from φ
  const of = k => ({ a: F12[k - 1], b: F12[k], c: F12[k + 1], x: r4(RAT[k]), gap: r4(Math.abs(RAT[k] - phiOf())) });
  const w = of(5), c = of(7), o = of(8);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: `After ${w.a} and ${w.b}`, steps: [
      { text: `The next Fibonacci number: ${w.a} + ${w.b} =`, answer: w.c, explain: 'Each one is the two before it added up.' },
      { text: `Its ratio to the one before: ${w.c} ÷ ${w.b} =`, answer: w.x, explain: 'A little over φ.' },
      { text: `How far that is from φ = ${P}: ${w.x} − ${P} =`, answer: w.gap, explain: 'Less than a hundredth away already.' }] },
    { kind: 'completion', title: `After ${c.a} and ${c.b}`, intro: 'The first move is done. You make the last two. A calculator is fine; keep four decimal places.', steps: [
      { text: `The next Fibonacci number: ${c.a} + ${c.b} =`, answer: c.c, given: true },
      { text: `Its ratio to the one before, ${c.c} ÷ ${c.b}:`, answer: c.x, tol: 0.0006, hint: `Divide the new number by ${c.b}, not by ${c.a}.`, explain: 'Over φ again, but much closer than 1.625 was.' },
      { text: `How far that is from φ = ${P}:`, answer: c.gap, tol: 0.00015, hint: `Take ${P} away from the ratio you just found.`, explain: 'About a thousandth: seven times closer than two steps earlier.' }] },
    { kind: 'independent', title: `After ${o.a} and ${o.b}`, intro: 'All three moves are yours.', steps: [
      { text: 'The next Fibonacci number:', answer: o.c, tol: 0.1, hint: 'Add the two numbers.', explain: 'This is the 55 of the sunflower’s 34 and 55 spirals.' },
      { text: 'Its ratio to the one before:', answer: o.x, tol: 0.0006, hint: `Divide the new number by ${o.b}.`, explain: 'This time a little under φ: the ratios step from one side of φ to the other.' },
      { text: `How far that is from φ = ${P} (a positive number):`, answer: o.gap, tol: 0.00015, hint: `The ratio is the smaller one this time, so take it away from ${P}.`, explain: 'The gaps went 0.007, then 0.001, then 0.0004: every step lands closer, on the other side of φ.' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the sliders and buttons are shared as controls; the turn (which the golden
// button sets exactly), the number of seeds, the view, the spiral lines and the growing live here
share(() => ({ tn: [turn, n], view, spirals, growing }), s => {
  const v = nums(s?.tn, 2);
  if (!v || v.length !== 2 || !(v[0] >= 90 && v[0] <= 180) || !(v[1] >= 30 && v[1] <= 1500)) return;
  turn = v[0]; $('turn').value = turn; setN(v[1]);
  if (s.view === 'model' || s.view === 'photo') { view = s.view; if (view === 'photo' && !SUN.img) SUN.img = photo('img/sunflower.jpg'); }
  if (typeof s.spirals === 'boolean') { spirals = s.spirals; $('spirals').checked = spirals; }
  if (typeof s.growing === 'boolean' && s.growing !== growing) setGrow(s.growing);
  readout();
});
