// Simpson's paradox: treatment A cures a bigger share of patients with small kidney stones and with large ones,
// yet a smaller share of all its patients, because it got most of the hard cases.
// Maths: pkg/lilavati.js (simpson.rs). Play: bars per group and for all patients, the all-patients bars built
// from the group bars shrunk by their weights; or a scatter whose group lines go uphill and whose overall line
// goes downhill. The step figures follow the reader's numbers: patients counted as squares, pooled into piles,
// tanks whose widths are the weights and whose water levels out, the two mixing lines, Berkeley's six departments,
// the scatter's lines fitted, and which answer to trust for three causal pictures. Going further takes the gap apart.
import init, { simpson_table, simpson_mix, simpson_split, simpson_pool, simpson_scatter, simpson_fit } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const INK = '#1c1917', INK2 = '#57534e', GRID = '#e7e5e4', OFF = '#e7e5e4';
const A = '#2563eb', A2 = '#93c5fd', B = '#ea580c', B2 = '#fdba74';     // full shade: large stones, pale: small stones
const EASY = '#16a34a', HARD = '#7c3aed', MEN = '#475569', WOMEN = '#c026d3';
const COL = [[A2, A], [B2, B]];                                          // [treatment][group]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const pc = (v, d = 1) => Number.isFinite(v) ? `${(v * 100).toFixed(d)} %` : '–';
const pts = v => `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)}`;
const arr = a => Array.from(a);

// when each moving picture started its loop (it starts again when it comes on screen or its numbers change)
const since = {};
const age = (id, sec) => sec - (since[id] ?? 0);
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
function tag(g, s, x, y, col, size, z, align = 'left', weight = 600) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(lx - 4, y - size * z * 1.02, w + 8, size * z * 1.36);
  text(g, s, x, y, col, size, z, weight, align);
}
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
// words wrapped to width w; returns the y under the last line
function wrap(g, s, x, y, w, col, size, z, weight = 500, lh = 1.35) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  let line = '';
  for (const word of s.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (line && g.measureText(t).width > w) { text(g, line, x, y, col, size, z, weight); y += size * z * lh; line = word; } else line = t;
  }
  if (line) { text(g, line, x, y, col, size, z, weight); y += size * z * lh; }
  return y;
}
function line(g, x1, y1, x2, y2, col, lw = 1.5, dash = null) {
  g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
}
function arrow(g, x1, y1, x2, y2, col, lw = 3, dash = null) {
  const a = Math.atan2(y2 - y1, x2 - x1), hd = 14;
  line(g, x1, y1, x2 - Math.cos(a) * hd * 0.8, y2 - Math.sin(a) * hd * 0.8, col, lw, dash);
  g.fillStyle = col; g.beginPath(); g.moveTo(x2, y2);
  g.lineTo(x2 - hd * Math.cos(a - 0.4), y2 - hd * Math.sin(a - 0.4)); g.lineTo(x2 - hd * Math.cos(a + 0.4), y2 - hd * Math.sin(a + 0.4)); g.fill();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

// ---------- the reader's numbers ----------
const CELLS = ['As', 'Al', 'Bs', 'Bl'];
let t, n, r, view = 'bars', gap = 0.7;
function read() {
  n = CELLS.map(c => clamp(Math.round(+$('n' + c).value), 0, 400));
  r = CELLS.map(c => clamp(+$('r' + c).value, 0, 100) / 100);
  t = arr(simpson_table(n, r));
  view = $('vDots').checked ? 'dots' : 'bars';
  gap = clamp(+$('gap').value, 0, 100) / 100;
}
const cured = i => t[i], rate = i => t[4 + i];
const nT = k => t[8 + k], cT = k => t[10 + k], rT = k => t[12 + k], wT = k => t[14 + k];
const NAME = ['A', 'B'];
// who is ahead: 0 for A, 1 for B, -1 for a tie or no patients
const ahead = (x, y) => !(Number.isFinite(x) && Number.isFinite(y)) || Math.abs(x - y) < 1e-12 ? -1 : x > y ? 0 : 1;
const lead = () => [ahead(rate(0), rate(2)), ahead(rate(1), rate(3)), ahead(rT(0), rT(1))];

// ---------- Play: the bars ----------
const LOOP = 10;
function drawBars(sec) {
  const [g, , , z] = fig('stage');
  const bTop = 46, bBot = bTop + 26 * z + 8, yTitle = bBot + 24 * z + 4, yWho = yTitle + 26 * z, T = yWho + 34, BASE = 456, H = BASE - T, Y = v => BASE - H * v;
  const cx = [225, 475, 760], bw = 88, off = 52;
  const tt = still ? LOOP : age('stage', sec) % LOOP, grow = ease(tt / 1.2);
  const [l0, l1, lA] = lead(), flip = t[16] === 1;
  // gridlines
  for (const v of [0, 0.25, 0.5, 0.75, 1]) { line(g, 90, Y(v), 885, Y(v), GRID, 1); text(g, `${v * 100} %`, 80, Y(v) + 6 * z, INK2, 13, z, 600, 'right'); }
  line(g, 620, T - 40, 620, BASE + 70, '#d6d3d1', 1.5, [6, 6]);
  text(g, 'Share of patients cured', 20, 36, INK, 20, z, 800);
  const msg = flip ? `${NAME[l0]} is ahead in both groups, but ${NAME[lA]} is ahead overall`
    : l0 >= 0 && l0 === l1 && lA === l0 ? `${NAME[l0]} is ahead in both groups and overall: no flip`
    : 'No treatment is ahead in both groups';
  if (flip && tt > 3.6) {
    g.font = `800 ${Math.round(17 * z)}px system-ui`; const w = g.measureText(msg).width;
    g.fillStyle = '#fef3c7'; rrect(g, 14, bTop, w + 24, bBot - bTop, 8); g.fill();
    text(g, msg, 26, bBot - 9 * z, '#92400e', 17, z, 800);
  } else if (!flip) text(g, msg, 20, bBot - 9 * z, INK2, 16, z, 600);
  // titles and who is ahead
  const titles = ['Small stones', 'Large stones', 'All patients'];
  [l0, l1, lA].forEach((w, j) => {
    text(g, titles[j], cx[j], yTitle, INK, 18, z, 800, 'center');
    if (j < 2 || tt > 3.6) text(g, w < 0 ? 'tie' : `${NAME[w]} ahead`, cx[j], yWho, w < 0 ? INK2 : [A, B][w], 16, z, 700, 'center');
  });
  // the group bars
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) {
    const i = 2 * k + j, x = cx[j] + (k ? off : -off) - bw / 2, v = rate(i);
    if (!Number.isFinite(v)) { text(g, 'none', x + bw / 2, BASE - 10, INK2, 13, z, 600, 'center'); continue; }
    g.fillStyle = COL[k][j]; g.fillRect(x, Y(v * grow), bw, H * v * grow);
    if (grow >= 1) text(g, pc(v), x + bw / 2, Y(v) - 8, INK, 16, z, 700, 'center');
  }
  // the all-patients bars: each group's bar flies over, shrunk to its share of the treatment's patients
  for (let k = 0; k < 2; k++) {
    const X = cx[2] + (k ? off : -off) - bw / 2, N = nT(k);
    let stack = 0;
    for (let j = 0; j < 2; j++) {
      const i = 2 * k + j, v = rate(i);
      if (!Number.isFinite(v) || !N) continue;
      const share = n[i] / N, u = ease((tt - 1.4 - j * 1.1) / 1.0);
      if (u <= 0) continue;
      const sx = cx[j] + (k ? off : -off) - bw / 2;
      const x = lerp(sx, X, u), h0 = H * v, h1 = H * v * share, hh = lerp(h0, h1, u), yb = lerp(BASE, BASE - H * stack, u);
      g.fillStyle = COL[k][j]; g.globalAlpha = u < 1 ? 0.85 : 1; g.fillRect(x, yb - hh, bw, hh); g.globalAlpha = 1;
      if (u > 0.05 && u < 1) tag(g, `× ${n[i]}/${N}`, x + bw / 2, yb - hh - 10, [A, B][k], 14, z, 'center', 700);
      stack += v * share;
    }
    if (tt > 3.6 && Number.isFinite(rT(k))) text(g, pc(rT(k)), X + bw / 2, Y(rT(k)) - 8, INK, 16, z, 800, 'center');
    if (!N) text(g, 'none', X + bw / 2, BASE - 10, INK2, 13, z, 600, 'center');
  }
  // under the bars: the letters and the patients
  line(g, 90, BASE, 885, BASE, INK2, 1.5);
  for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
    const x = cx[j] + (k ? off : -off);
    text(g, NAME[k], x, BASE + 26, [A, B][k], 18, z, 800, 'center');
    text(g, String(j < 2 ? n[2 * k + j] : nT(k)), x, BASE + 54, INK2, 15, z, 600, 'center');
  }
  text(g, 'patients', 80, BASE + 54, INK2, 14, z, 600, 'right');
  // the key: pale for small stones, full for large; in the all-patients bars each part is that group's cured patients
  let kx = 96; const ky = BASE + 98;
  for (const [cols, lab] of [[[A2, B2], 'small stones'], [[A, B], 'large stones']]) {
    g.fillStyle = cols[0]; g.fillRect(kx, ky - 14, 14, 16); g.fillStyle = cols[1]; g.fillRect(kx + 15, ky - 14, 14, 16);
    text(g, lab, kx + 36, ky, INK2, 14, z, 600); kx += 36 + textW(g, lab, 14, z) + 28;
  }
  if (z < 1.3) text(g, 'All patients: each group\u2019s bar × its share of the patients, stacked', 96, ky + 30 * z, INK2, 14, z, 600);
}

// ---------- Play and step 6: the scatter ----------
let pointsCache = null;
function scatterData() {
  if (pointsCache && pointsCache.gap === gap) return pointsCache;
  const p = arr(simpson_scatter(gap, 40, 20261204)), xs = [[], []], ys = [[], []];
  for (let i = 0; i < p.length; i += 3) { xs[p[i + 2]].push(p[i]); ys[p[i + 2]].push(p[i + 1]); }
  const fits = [arr(simpson_fit(xs[0], ys[0])), arr(simpson_fit(xs[1], ys[1])), arr(simpson_fit([...xs[0], ...xs[1]], [...ys[0], ...ys[1]]))];
  pointsCache = { gap, xs, ys, fits };
  return pointsCache;
}
const slope = v => Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}` : '–';
function drawScatter(id, sec, big) {
  const [g, w, h, z] = fig(id), D = scatterData();
  const L = big ? 100 : 70, R = w - 24, T = big ? 150 : 112, Bt = h - 46 * z - 10;
  const X = x => L + (R - L) * x / 16, Y = y => Bt - (Bt - T) * y / 100;
  const LOOPS = 12, tt = still ? LOOPS : age(id, sec) % LOOPS;
  // axes
  for (const v of [0, 25, 50, 75, 100]) { line(g, L, Y(v), R, Y(v), GRID, 1); text(g, String(v), L - 8, Y(v) + 5 * z, INK2, 13, z, 600, 'right'); }
  for (const v of [0, 4, 8, 12, 16]) text(g, String(v), X(v), Bt + 20 * z, INK2, 13, z, 600, 'center');
  line(g, L, Bt, R, Bt, INK2, 1.5); line(g, L, T - 10, L, Bt, INK2, 1.5);
  text(g, 'hours of practice a week', (L + R) / 2, Bt + 42 * z, INK2, 14, z, 600, 'center');
  g.save(); g.translate(big ? 26 : 20, (T + Bt) / 2); g.rotate(-Math.PI / 2); text(g, 'test score', 0, 0, INK2, 14, z, 600, 'center'); g.restore();
  // points appear, then each course's line, then the line through everyone
  const show = ease(tt / 0.8);
  for (let k = 0; k < 2; k++) {
    g.fillStyle = [EASY, HARD][k]; g.globalAlpha = 0.75 * show;
    D.xs[k].forEach((x, i) => { g.beginPath(); g.arc(X(x), Y(clamp(D.ys[k][i], 0, 100)), big ? 5.5 : 4.5, 0, 7); g.fill(); });
  }
  g.globalAlpha = 1;
  const fitLine = (f, x0, x1, u, col, lw, dash) => {
    if (u <= 0 || !Number.isFinite(f[0])) return;
    const xe = lerp(x0, x1, u), y = x => clamp(f[1] + f[0] * x, -5, 105);
    g.save(); g.beginPath(); g.rect(L, T - 12, R - L, Bt - T + 12); g.clip();
    line(g, X(x0), Y(y(x0)), X(xe), Y(y(xe)), col, lw, dash); g.restore();
  };
  const range = a => [Math.min(...a), Math.max(...a)];
  const uE = ease((tt - 1.2) / 1), uH = ease((tt - 2.4) / 1), uA = ease((tt - 3.8) / 1.4);
  fitLine(D.fits[0], ...range(D.xs[0]), uE, EASY, 4);
  fitLine(D.fits[1], ...range(D.xs[1]), uH, HARD, 4);
  fitLine(D.fits[2], ...range([...D.xs[0], ...D.xs[1]]), uA, INK, 4, [12, 8]);
  // the slopes, as a key above the plot
  const keys = [[EASY, 'easy course', D.fits[0][0], uE], [HARD, 'hard course', D.fits[1][0], uH], [INK, 'everyone together', D.fits[2][0], uA]];
  const ky = big ? 30 : 22, kh = big ? 38 : 30;
  keys.forEach(([col, name, s, u], i) => {
    const y = ky + i * kh * (z > 1.3 ? 0.95 : 1);
    if (i === 2) line(g, 16, y - 6 * z, 46, y - 6 * z, col, 4, [8, 5]); else line(g, 16, y - 6 * z, 46, y - 6 * z, col, 4);
    const say = u >= 1 ? `${name}: ${slope(s)} points per hour ${s >= 0 ? '(uphill)' : '(downhill)'}` : name;
    text(g, say, 56, y, u >= 1 ? col : INK2, big ? 16 : 14, z, 700);
  });
}

// ---------- the panel ----------
function panel() {
  for (const [i, c] of CELLS.entries()) { $(`n${c}V`).textContent = n[i]; $(`r${c}V`).textContent = `${r[i] * 100 % 1 ? (r[i] * 100).toFixed(1) : r[i] * 100} %`; }
  $('gapV').textContent = `${Math.round(gap * 100)} %`;
  const cell = i => n[i] ? `${cured(i)}/${n[i]} = ${pc(rate(i))}` : 'none';
  const [l0, l1, lA] = lead();
  for (const [i, c] of CELLS.entries()) { const td = $('t' + c); td.textContent = cell(i); td.classList.toggle('win', [l0, l1][i % 2] === (i < 2 ? 0 : 1)); }
  for (const k of [0, 1]) { const td = $('t' + NAME[k]); td.textContent = nT(k) ? `${cT(k)}/${nT(k)} = ${pc(rT(k))}` : 'none'; td.classList.toggle('win', lA === k); }
  const flip = t[16] === 1;
  $('say').innerHTML = view === 'dots'
    ? (() => { const D = scatterData(); return `Inside each course the line goes <b>${D.fits[0][0] >= 0 ? 'up' : 'down'}</b>; through everyone it goes <b>${D.fits[2][0] >= 0 ? 'up' : 'down'}</b>.`; })()
    : flip ? `<b>${NAME[l0]}</b> wins with small stones and with large stones, yet <b>${NAME[lA]}</b> wins overall.`
    : 'No flip with these numbers: the overall winner is also ahead in the groups, or nobody is ahead in both.';
  const D = scatterData();
  $('sE').textContent = slope(D.fits[0][0]); $('sH').textContent = slope(D.fits[1][0]); $('sAll').textContent = slope(D.fits[2][0]);
  $('counts').hidden = view === 'dots'; $('gapRow').hidden = view !== 'dots';
  $('barsPanel').hidden = view === 'dots'; $('dotsPanel').hidden = view !== 'dots';
  $('stage').setAttribute('aria-label', view === 'dots'
    ? 'A scatter of hours of practice against test score for an easy and a hard course; each course’s line goes uphill, the line through everyone goes downhill'
    : 'Bars for treatments A and B: the share cured with small stones, with large stones, and with all patients');
  // In symbols, with the reader's numbers
  $('fm1').textContent = `rate = c ÷ n:   A, small stones: ${cured(0)} ÷ ${n[0]} = ${pc(rate(0))}`;
  $('fm2').innerHTML = `r<sub>A</sub> = (c<sub>small</sub> + c<sub>large</sub>) ÷ (n<sub>small</sub> + n<sub>large</sub>) = (${cured(0)} + ${cured(1)}) ÷ (${n[0]} + ${n[1]}) = ${pc(rT(0))}`;
  $('fm3').innerHTML = `r<sub>A</sub> = (1 − w)·r<sub>small</sub> + w·r<sub>large</sub> = ${(1 - wT(0)).toFixed(3)} × ${pc(rate(0))} + ${wT(0).toFixed(3)} × ${pc(rate(1))} = ${pc(rT(0))}`;
}

// ---------- step 1: patients as squares ----------
// the largest square side (from 18 down) for which every count fits a box w × h, filled in rows
function squareSize(counts, w, h, max = 18) {
  for (let s = max; s > 2; s -= 0.5) { const cols = Math.floor(w / s); if (counts.every(c => Math.ceil(c / cols) * s <= h)) return s; }
  return 2;
}
function ex1(sec) {
  const [g, , , z] = fig('ex1');
  const W = 292, Hb = 112, s = squareSize(n, W, Hb), cols = Math.floor(W / s);
  const tt = still ? 9 : age('ex1', sec) % 9, fill = ease(tt / 2.2);
  const [l0, l1] = lead();
  ['Small stones', 'Large stones'].forEach((title, j) => {
    const top = j ? 210 : 14;
    text(g, title, 16, top + 18 * z, INK, 17, z, 800);
    const w = [l0, l1][j];
    text(g, w < 0 ? 'tie' : `${NAME[w]} ahead`, 624, top + 18 * z, w < 0 ? INK2 : [A, B][w], 16, z, 800, 'right');
    for (let k = 0; k < 2; k++) {
      const i = 2 * k + j, x0 = k ? 332 : 16, yb = top + 36 * z + 8 + Hb;
      const label = n[i] ? `${NAME[k]}: ${cured(i)} of ${n[i]} = ${pc(rate(i))}` : `${NAME[k]}: no patients`;
      text(g, label, x0, top + 42 * z, [A, B][k], 15, z, 700);
      const shown = Math.round(cured(i) * fill);
      for (let q = 0; q < n[i]; q++) {
        const row = Math.floor(q / cols), col = q % cols;
        g.fillStyle = q < shown ? COL[k][j] : OFF;
        g.fillRect(x0 + col * s, yb - (row + 1) * s, Math.max(s - 1.2, 1), Math.max(s - 1.2, 1));
      }
    }
  });
  const f = (i, k) => `${NAME[k]} ${pc(rate(i))}`;
  $('cap1').textContent = `One square per patient; filled squares were cured. Small stones: ${f(0, 0)} against ${f(2, 1)}. Large stones: ${f(1, 0)} against ${f(3, 1)}. The squares are the same size everywhere, so you can also see who got more patients.`;
}

// ---------- step 2: pour each treatment's patients into one pile ----------
function ex2(sec) {
  const [g, , , z] = fig('ex2');
  const W = 280, Hp = 200, pileB = 268;
  // one square size for the split and the merged piles of both treatments
  let s = 16, C;
  const fits = s => {
    const c = Math.floor(W / s);
    for (let k = 0; k < 2; k++) {
      if (Math.ceil(nT(k) / c) * s > Hp) return false;
      const N = nT(k); if (!N) continue;
      const cs = n[2 * k] ? clamp(Math.round(c * n[2 * k] / N), 1, c - (n[2 * k + 1] ? 2 : 0)) : 0;
      if (n[2 * k] && Math.ceil(n[2 * k] / cs) * s > Hp) return false;
      if (n[2 * k + 1] && Math.ceil(n[2 * k + 1] / (c - cs - 1)) * s > Hp) return false;
    }
    return true;
  };
  while (s > 2.5 && !fits(s)) s -= 0.5;
  C = Math.floor(W / s);
  const tt = still ? 9 : age('ex2', sec) % 9, u = ease((tt - 1.6) / 1.6);
  for (let k = 0; k < 2; k++) {
    const x0 = k ? 336 : 20, N = nT(k), col = [A, B][k];
    text(g, `Treatment ${NAME[k]}`, x0, 26, col, 17, z, 800);
    if (!N) { text(g, 'no patients', x0, 120, INK2, 14, z); continue; }
    const cs = n[2 * k] ? clamp(Math.round(C * n[2 * k] / N), 1, C - (n[2 * k + 1] ? 2 : 0)) : 0;
    // merged order: cured small, cured large, then the rest
    const order = [];
    for (const [j, ok] of [[0, 1], [1, 1], [0, 0], [1, 0]]) {
      const i = 2 * k + j, c = cured(i), m = ok ? c : n[i] - c;
      for (let q = 0; q < m; q++) order.push({ j, ok, q: ok ? q : c + q });
    }
    order.forEach((p, idx) => {
      // split position: inside its own group's pile, cured first
      const gc = p.j ? C - cs - 1 : cs, gx = p.j ? x0 + (cs + 1) * s : x0;
      const sx = gx + (p.q % gc) * s, sy = pileB - (Math.floor(p.q / gc) + 1) * s;
      const mx = x0 + (idx % C) * s, my = pileB - (Math.floor(idx / C) + 1) * s;
      g.fillStyle = p.ok ? COL[k][p.j] : OFF;
      g.fillRect(lerp(sx, mx, u), lerp(sy, my, u), Math.max(s - 1.2, 1), Math.max(s - 1.2, 1));
    });
    if (u < 0.3) {
      g.globalAlpha = 1 - u / 0.3;
      if (n[2 * k]) text(g, 'small', x0 + cs * s / 2, pileB + 20 * z, INK2, 13, z, 600, 'center');
      if (n[2 * k + 1]) text(g, 'large', x0 + (cs + 1 + (C - cs - 1) / 2) * s, pileB + 20 * z, INK2, 13, z, 600, 'center');
      g.globalAlpha = 1;
    }
    if (u >= 1) {
      const lvl = pileB - Math.ceil(N / C) * s * rT(k) * (N / (Math.ceil(N / C) * C));
      line(g, x0 - 6, lvl, x0 + C * s + 6, lvl, INK, 2, [6, 4]);
      tag(g, pc(rT(k)), x0 + C * s / 2, lvl - 8, INK, 15, z, 'center', 800);
    }
    const y = pileB + 44 * z;
    text(g, `${cured(2 * k)} + ${cured(2 * k + 1)} = ${cT(k)} cured`, x0, y, INK, 14, z, 600);
    text(g, `${n[2 * k]} + ${n[2 * k + 1]} = ${N} patients`, x0, y + 22 * z, INK, 14, z, 600);
    text(g, `${cT(k)} ÷ ${N} = ${pc(rT(k))}`, x0, y + 44 * z, col, 15, z, 800);
  }
  const lA = lead()[2];
  $('cap2').textContent = `Each pile holds all of one treatment's patients, cured ones at the bottom; the dashed line marks the overall cure rate. ${lA < 0 ? 'It is a tie overall.' : `Overall ${NAME[lA]} is ahead: ${pc(rT(lA))} against ${pc(rT(1 - lA))}.`}`;
}

// ---------- step 3: tanks, staged ----------
const ST3 = [
  'Each tank is one treatment. Its width is its number of patients, split into small stones (pale) and large stones (full).',
  'Fill each part to its own cure rate. A is higher than B in the small part and in the large part.',
  'Lift the wall: the water levels out. The level is the overall cure rate, and it lands near the wider part’s level.',
  'Compare the levels. The treatment that got more large stones ends lower, although it was higher in each part.',
];
let st3 = 0, st3At = -10;
function ex3(sec) {
  const [g, w, , z] = fig('ex3');
  const L = 70, Wmax = w - L - 30, Hk = 120, maxN = Math.max(nT(0), nT(1), 1);
  const u = still ? 1 : ease((sec - st3At) / 1.4);
  for (let k = 0; k < 2; k++) {
    const top = k ? 226 : 46, base = top + Hk, N = nT(k), Wt = Wmax * N / maxN, col = [A, B][k];
    text(g, NAME[k], 30, top + Hk / 2 + 10 * z, col, 28, z, 800, 'center');
    if (!N) { text(g, 'no patients', L, top + 60, INK2, 14, z); continue; }
    const ws = Wt * n[2 * k] / N, parts = [[L, ws, 0], [L + ws, Wt - ws, 1]];
    // water
    if (st3 >= 1) {
      for (const [x, pw, j] of parts) {
        const v = rate(2 * k + j); if (!Number.isFinite(v) || pw <= 0) continue;
        let lvl = v;
        if (st3 === 1) lvl = v * u;
        if (st3 >= 2) lvl = st3 === 2 ? lerp(v, rT(k), u) : rT(k);
        g.fillStyle = COL[k][j]; g.fillRect(x, base - Hk * lvl, pw, Hk * lvl);
      }
    }
    // the tank and the wall
    g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(L, top, Wt, Hk);
    const wallUp = st3 >= 2 ? (st3 === 2 ? u : 1) : 0;
    if (n[2 * k] && n[2 * k + 1] && wallUp < 1) { g.globalAlpha = 1 - wallUp; line(g, L + ws, top - wallUp * 30, L + ws, base - wallUp * 30, INK, 3); g.globalAlpha = 1; }
    // labels
    const big = ws > 70 * z, bigL = Wt - ws > 70 * z;
    if (st3 === 0 || st3 === 1) {
      if (n[2 * k]) text(g, st3 ? pc(rate(2 * k), 1) : String(n[2 * k]), L + ws / 2, base + 22 * z, INK, 14, z, 700, big ? 'center' : 'left');
      if (n[2 * k + 1]) text(g, st3 ? pc(rate(2 * k + 1), 1) : String(n[2 * k + 1]), L + ws + (Wt - ws) / 2, base + 22 * z, INK, 14, z, 700, bigL ? 'center' : 'left');
    }
    if (st3 === 0) text(g, `${pc(wT(k), 0)} of ${NAME[k]}'s patients have large stones`, L, top - 10, col, 15, z, 700);
    if (st3 === 1) text(g, 'small | large: each part filled to its own rate', L, top - 10, INK2, 14, z, 600);
    if (st3 >= 2 && u >= 0.99) {
      const y = base - Hk * rT(k);
      line(g, L - 8, y, L + Wt + 8, y, INK, 2, [6, 4]);
      const o = 1 - k;
      if (st3 === 3 && Number.isFinite(rT(o))) {
        const yo = base - Hk * rT(o);
        line(g, L, yo, L + Wt, yo, [A, B][o], 3, [10, 6]);
        tag(g, `${NAME[o]}'s level, ${pc(rT(o))}`, L + Wt - 8, yo + (rT(o) > rT(k) ? -8 : 22 * z), [A, B][o], 13, z, 'right', 800);
      }
      text(g, `${NAME[k]} overall: ${pc(rT(k))}`, L, top - 10, col, 15, z, 800);
    } else if (st3 >= 2) text(g, `${NAME[k]}: levelling out…`, L, top - 10, col, 15, z, 700);
  }
  if (st3 === 3) {
    const lA = lead()[2];
    const msg = lA < 0 ? 'The levels are equal.' : `${NAME[lA]}'s level is higher: ${pc(rT(lA))} against ${pc(rT(1 - lA))}`;
    tag(g, msg, w / 2, 392, INK, 15, z, 'center', 800);
  }
  $('say3').textContent = ST3[st3]; $('n3').textContent = `${st3 + 1} of ${ST3.length}`;
  $('b3').disabled = st3 === 0; $('f3').disabled = st3 === ST3.length - 1;
  $('cap3').textContent = `Widths: A ${n[0]} small + ${n[1]} large, B ${n[2]} small + ${n[3]} large. Levelled out, the water stands at the weighted average: A ${pc(rT(0))}, B ${pc(rT(1))}.`;
}
function go3(d) { st3 = clamp(st3 + d, 0, ST3.length - 1); st3At = performance.now() / 1000; ex3(st3At); }

// ---------- step 4: the two mixing lines ----------
function ex4() {
  const [g, w, h, z] = fig('ex4');
  const L = 78, R = w - 30, T = 84, Bt = h - 78, mixW = clamp(+$('mix').value, 0, 100) / 100;
  $('mixV').textContent = `${Math.round(mixW * 100)} %`;
  const vals = [rate(0), rate(1), rate(2), rate(3)].filter(Number.isFinite);
  if (vals.length < 4) { text(g, 'Give every group at least one patient to draw the lines.', 20, 60, INK2, 15, z); $('cap4').textContent = ''; return; }
  let lo = Math.floor(Math.min(...vals) * 10 - 0.5) / 10, hi = Math.ceil(Math.max(...vals) * 10 + 0.5) / 10;
  lo = clamp(lo, 0, 1); hi = clamp(hi, lo + 0.1, 1);
  const X = v => L + (R - L) * v, Y = v => Bt - (Bt - T) * (v - lo) / (hi - lo);
  for (let v = lo; v <= hi + 1e-9; v += (hi - lo > 0.45 ? 0.2 : 0.1)) { line(g, L, Y(v), R, Y(v), GRID, 1); text(g, `${Math.round(v * 100)} %`, L - 8, Y(v) + 5 * z, INK2, 13, z, 600, 'right'); }
  for (const v of [0, 0.5, 1]) text(g, `${v * 100} %`, X(v), Bt + 20 * z, INK2, 13, z, 600, 'center');
  line(g, L, Bt, R, Bt, INK2, 1.5);
  text(g, 'share of patients with large stones', (L + R) / 2, Bt + 42 * z, INK2, 14, z, 600, 'center');
  // the same mix for both
  line(g, X(mixW), T - 6, X(mixW), Bt, '#a8a29e', 3);
  // the lines, and each treatment at its own mix
  for (let k = 0; k < 2; k++) {
    const col = [A, B][k], a = rate(2 * k), b = rate(2 * k + 1);
    line(g, X(0), Y(a), X(1), Y(b), col, 3);
    const m = simpson_mix(a, b, mixW);
    g.fillStyle = '#fff'; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(X(mixW), Y(m), 7, 0, 7); g.fill(); g.stroke();
    const other = simpson_mix(rate(2 - 2 * k), rate(3 - 2 * k), mixW), up = m >= other;
    tag(g, pc(m), X(mixW) + (mixW > 0.75 ? -12 : 12), Y(m) + (up ? -10 : 22 * z), col, 13, z, mixW > 0.75 ? 'right' : 'left', 800);
    const own = wT(k);
    g.fillStyle = col; g.beginPath(); g.arc(X(own), Y(rT(k)), 10, 0, 7); g.fill();
    text(g, NAME[k], X(own), Y(rT(k)) + 5 * z, '#fff', 13, z, 800, 'center');
  }
  // the key: each at its own mix, both at the grey mix
  text(g, `● A at its own mix (${pc(wT(0), 0)} large): ${pc(rT(0))}`, 16, 24, A, 15, z, 700);
  text(g, `● B at its own mix (${pc(wT(1), 0)} large): ${pc(rT(1))}`, 16, 24 + 22 * z, B, 15, z, 700);
  const mA = simpson_mix(rate(0), rate(1), mixW), mB = simpson_mix(rate(2), rate(3), mixW);
  $('cap4').textContent = `Big dots: each treatment at its own mix, where ${rT(0) > rT(1) ? 'A' : 'B'} comes out higher. Grey line, small circles: both at ${Math.round(mixW * 100)} % large stones, A ${pc(mA)} against B ${pc(mB)}. For A: (1 − ${mixW.toFixed(2)}) × ${pc(rate(0))} + ${mixW.toFixed(2)} × ${pc(rate(1))} = ${pc(mA)}.`;
}

// ---------- step 5: Berkeley's six departments ----------
const DEPT = 'ABCDEF';
const MEN_N = [825, 560, 325, 417, 191, 373], MEN_A = [512, 353, 120, 138, 53, 22];
const WOM_N = [108, 25, 593, 375, 393, 341], WOM_A = [89, 17, 202, 131, 94, 24];
function ex5() {
  const [g, w, , z] = fig('ex5');
  const men = arr(simpson_pool(MEN_N, MEN_A)), wom = arr(simpson_pool(WOM_N, WOM_A));
  const T = 64, Bt = 210, Y = v => Bt - (Bt - T) * v, L = 58, R = w - 14, gw = (R - L) / 7.4, bw = Math.min(30, gw * 0.4);
  text(g, 'Share admitted, department by department', 14, 22, INK, 16, z, 800);
  g.fillStyle = MEN; g.fillRect(14, 34, 12, 12); text(g, 'men', 30, 45, MEN, 14, z, 700);
  const mw = textW(g, 'men', 14, z, 700) + 46;
  g.fillStyle = WOMEN; g.fillRect(mw, 34, 12, 12); text(g, 'women', mw + 16, 45, WOMEN, 14, z, 700);
  for (const v of [0, 0.5, 1]) { line(g, L, Y(v), R, Y(v), GRID, 1); text(g, `${v * 100} %`, L - 6, Y(v) + 5 * z, INK2, 12, z, 600, 'right'); }
  const groups = [...DEPT].map((d, i) => [d, MEN_A[i] / MEN_N[i], WOM_A[i] / WOM_N[i]]);
  groups.push(['all six', men[2], wom[2]]);
  groups.forEach(([d, m, f], i) => {
    const cx = L + gw * (i + 0.5) + (i === 6 ? gw * 0.4 : 0);
    g.fillStyle = MEN; g.fillRect(cx - bw - 1, Y(m), bw, Bt - Y(m));
    g.fillStyle = WOMEN; g.fillRect(cx + 1, Y(f), bw, Bt - Y(f));
    text(g, d, cx, Bt + 18 * z, i === 6 ? INK : INK2, 14, z, 800, 'center');
    if (i === 6) { const ym = Y(m) + 5 * z, yf = Math.max(Y(f) + 5 * z, ym + 17 * z); tag(g, pc(m, 0), cx - bw - 6, ym, MEN, 13, z, 'right', 800); tag(g, pc(f, 0), cx - bw - 6, yf, WOMEN, 13, z, 'right', 800); }
    else if (f > m) text(g, '▲', cx + 1 + bw / 2, Y(f) - 5, WOMEN, 11, z, 700, 'center');
  });
  line(g, L + gw * 6 + gw * 0.2, T - 10, L + gw * 6 + gw * 0.2, Bt + 4, '#d6d3d1', 1.5, [5, 5]);
  line(g, L, Bt, R, Bt, INK2, 1.5);
  // where they applied
  const y0 = 284 + 14 * (z - 1);
  text(g, 'Where they applied', 14, y0 - 16 * z + 2, INK, 16, z, 800);
  text(g, 'darker = harder to get into', w - 14, y0 - 16 * z + 2, INK2, 13, z, 600, 'right');
  const rateAll = [...DEPT].map((_, i) => (MEN_A[i] + WOM_A[i]) / (MEN_N[i] + WOM_N[i]));
  const shade = v => { const c = Math.round(lerp(40, 225, clamp(v / 0.7))); return `rgb(${c},${c},${Math.min(255, c + 12)})`; };
  [['men', MEN_N, men[0], MEN], ['women', WOM_N, wom[0], WOMEN]].forEach(([who, N, tot, col], k) => {
    const y = y0 + 6 + k * 56, bx = 92, bwid = w - bx - 14;
    text(g, who, bx - 8, y + 26, col, 15, z, 800, 'right');
    let x = bx;
    N.forEach((c, i) => {
      const sw = bwid * c / tot;
      g.fillStyle = shade(rateAll[i]); g.fillRect(x, y, sw - 1, 34);
      if (sw > 16 * z) text(g, DEPT[i], x + sw / 2, y + 23, rateAll[i] < 0.4 ? '#fff' : INK, 14, z, 800, 'center');
      x += sw;
    });
  });
  $('cap5').textContent = `Fall 1973, the six largest departments. Women's admission rate is higher in A, B, D and F (marked ▲). Together: men ${men[1]} of ${men[0]} = ${pc(men[2])}, women ${wom[1]} of ${wom[0]} = ${pc(wom[2])}. Data: Bickel, Hammel and O'Connell (1975).`;
}

// ---------- step 7: what causes what ----------
const CASES = [
  { nodes: ['Stone size', 'Treatment', 'Cured?'], arrows: [[0, 1, ['doctors chose', 'by size']], [0, 2], [1, 2]], hot: 0,
    say: 'The stone size was there first, and it steered the choice: doctors gave open surgery mostly to large stones. So compare within each size.',
    trust: 'Trust the groups: open surgery (A) did better for small and for large stones.' },
  { nodes: ['Department applied to', 'Sex', 'Admitted?'], arrows: [[1, 0, ['people chose', 'where to apply']], [0, 2], [1, 2, 'bias?']], hot: 0, dashed: 2,
    say: 'The question is whether each committee treated men and women alike. Applicants picked their departments before any committee decided, so compare within each department.',
    trust: 'Trust the departments: no sign of bias against women. The overall gap came from where people applied.' },
  { nodes: ['Blood pressure afterwards', 'Pill', 'Heart attack?'], arrows: [[1, 0, ['the pill', 'lowers it']], [0, 2], [1, 2]], hot: 0,
    say: 'Here the group is measured after the pill and the pill moves people into the low-pressure group: that is how it works. Splitting by it hides that effect.',
    trust: 'Trust the total: compare everyone who took the pill with everyone who did not.' },
];
function ex7() {
  const [g, w, , z] = fig('ex7');
  const c = CASES[clamp(+$('cause').value, 0, 2)];
  const P = [[w / 2, 62], [120, 196], [w - 120, 196]];
  const box = i => { const bw = Math.max(textW(g, c.nodes[i], 15, z, 800) + 26, 120); return [P[i][0] - bw / 2, P[i][1] - 22 * Math.max(1, z * 0.8), bw, 44 * Math.max(1, z * 0.8)]; };
  // arrows first, from box edge to box edge
  c.arrows.forEach(([a, b, lab], k) => {
    const [ax, ay] = P[a], [bx, by] = P[b], [x0, y0, bw0, bh0] = box(a), [x1, y1, bw1, bh1] = box(b);
    const cut = (cx, cy, bw, bh, dx, dy) => { const s = Math.min(Math.abs((bw / 2 + 6) / (dx || 1e-9)), Math.abs((bh / 2 + 6) / (dy || 1e-9))); return [cx + dx * s, cy + dy * s]; };
    const dx = bx - ax, dy = by - ay;
    const [sx, sy] = cut(ax, ay, bw0, bh0, dx, dy), [ex, ey] = cut(bx, by, bw1, bh1, -dx, -dy);
    const hot = (a === c.hot || b === c.hot) && lab && k === 0;
    arrow(g, sx, sy, ex, ey, hot ? '#b91c1c' : INK2, hot ? 4 : 3, c.dashed === k ? [8, 6] : null);
    if (lab) {
      const mx = (sx + ex) / 2, my = (sy + ey) / 2;
      // two-line labels sit at the left, clear of the slanting arrow; one-line labels under a level arrow
      if (Array.isArray(lab)) lab.forEach((l, q) => text(g, l, 16, 104 + q * 17 * z, hot ? '#b91c1c' : INK2, 13, z, 700));
      else tag(g, lab, mx, my + 26 * z, hot ? '#b91c1c' : INK2, 13, z, 'center', 700);
    }
  });
  c.nodes.forEach((s, i) => {
    const [x, y, bw, bh] = box(i);
    g.fillStyle = i === 0 ? '#fef3c7' : '#f5f5f4'; g.strokeStyle = i === 0 ? '#b45309' : INK2; g.lineWidth = 2;
    rrect(g, x, y, bw, bh, 10); g.fill(); g.stroke();
    text(g, s, P[i][0], P[i][1] + 6 * z, INK, 15, z, 800, 'center');
  });
  text(g, 'the groups', P[0][0], box(0)[1] - 8, '#b45309', 13, z, 700, 'center');
  const y = wrap(g, c.say, 16, 270 + 10 * (z - 1), w - 32, INK, 14, z, 500);
  wrap(g, c.trust, 16, y + 6, w - 32, '#047857', 15, z, 800);
  $('cap7').textContent = 'Arrows point from a cause to what it affects. The yellow box is what the numbers were split by.';
}

// ---------- going further: the gap taken apart ----------
function ex8() {
  const [g, w, h, z] = fig('ex8');
  const s = arr(simpson_split(t));
  if (!s.every(Number.isFinite)) { text(g, 'Give every group at least one patient to take the gap apart.', 20, 60, INK2, 15, z); $('cap8').textContent = ''; return; }
  const parts = [[s[0], "A's lead,", 'small stones'], [s[1], "A's lead,", 'large stones'], [s[2], "A's harder", 'mix'], [s[3], 'overall:', 'A − B']];
  let run = 0; const spans = parts.map(([v], i) => { if (i === 3) return [0, v]; const a = run; run += v; return [a, run]; });
  const lo = Math.min(0, ...spans.flat()), hi = Math.max(0, ...spans.flat()), pad = (hi - lo) * 0.18 || 0.01;
  const T = 40, Bt = h - 86, Y = v => T + (Bt - T) * (hi + pad - v) / (hi - lo + 2 * pad), L = 40, gw = (w - L - 20) / 4;
  line(g, L - 10, Y(0), w - 14, Y(0), INK2, 1.5);
  text(g, 'percentage points', 14, 22, INK2, 13, z, 600);
  parts.forEach(([v, l1, l2], i) => {
    const [a, b] = spans[i], x = L + gw * i + gw * 0.2, bw = gw * 0.6;
    g.fillStyle = i === 3 ? INK : v >= 0 ? '#047857' : '#b91c1c';
    g.fillRect(x, Y(Math.max(a, b)), bw, Math.max(2, Math.abs(Y(a) - Y(b))));
    if (i < 3) line(g, x + bw, Y(b), x + gw, Y(b), '#a8a29e', 1.2, [4, 3]);
    tag(g, pts(v), x + bw / 2, v >= 0 ? Y(Math.max(a, b)) - 8 : Y(Math.min(a, b)) + 20 * z, INK, 14, z, 'center', 800);
    text(g, l1, x + bw / 2, h - 52, INK2, 13, z, 700, 'center');
    text(g, l2, x + bw / 2, h - 52 + 18 * z, INK2, 13, z, 700, 'center');
  });
  $('cap8').textContent = `${pts(s[0])} ${pts(s[1]).replace(/^([+−])/, '$1 ')} ${pts(s[2]).replace(/^([+−])/, '$1 ')} = ${pts(s[3])} points (A ${pc(rT(0))} − B ${pc(rT(1))}). Green helps A, red counts against it.`;
}

// ---------- drawing on screen only ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => {
  for (const e of es) {
    if (e.isIntersecting) { if (!onScreen.has(e.target.id)) since[e.target.id] = performance.now() / 1000; onScreen.add(e.target.id); }
    else onScreen.delete(e.target.id);
  }
}, { rootMargin: '80px' });
const STAGE = sec => view === 'dots' ? drawScatter('stage', sec, true) : drawBars(sec);
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6: sec => drawScatter('ex6', sec, false), ex7, ex8 };
const MOVING = new Set(['ex1', 'ex2', 'ex3', 'ex6']);
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { STAGE(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33 || still) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage')) STAGE(sec);
  for (const id of MOVING) if (onScreen.has(id)) FIGS[id](sec);
}
function changed() { const now = performance.now() / 1000; for (const id of ['stage', 'ex1', 'ex2', 'ex6']) since[id] = now; read(); panel(); drawAll(); }
for (const el of document.querySelectorAll('#play input')) el.addEventListener('input', changed);
for (const id of ['mix']) $(id).addEventListener('input', () => ex4());
$('cause').addEventListener('change', () => ex7());
$('b3').addEventListener('click', () => go3(-1));
$('f3').addEventListener('click', () => go3(1));
document.querySelector('details.deeper').addEventListener('toggle', () => ex8());

const KIDNEY = { n: [87, 263, 270, 80], r: [93.1, 73, 86.7, 68.8] };
function set({ n: nn, r: rr, view: v, gap: gp } = {}) {
  if (nn) CELLS.forEach((c, i) => { $('n' + c).value = nn[i]; });
  if (rr) CELLS.forEach((c, i) => { $('r' + c).value = rr[i]; });
  if (v) { $('vBars').checked = v === 'bars'; $('vDots').checked = v === 'dots'; }
  if (gp !== undefined) $('gap').value = gp;
  changed();
}
$('pKidney').addEventListener('click', () => set(KIDNEY));
$('pSame').addEventListener('click', () => { const h = Math.round((nT(0) + nT(1)) / 4); set({ n: [h, h, h, h] }); });

// ---------- Try this ----------
const TRY = [
  () => set({ ...KIDNEY, view: 'bars' }),
  () => set({ n: [175, 175, 175, 175], r: KIDNEY.r, view: 'bars' }),
  () => set({ n: [270, 80, 87, 263], r: KIDNEY.r, view: 'bars' }),
  () => set({ n: KIDNEY.n, r: [93.1, 91, 86.7, 85], view: 'bars' }),
  () => set({ view: 'dots', gap: 80 }),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); panel(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe($('stage'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Treatment A cures a bigger share than B with small stones, and a bigger share with large stones. For all patients together, A’s share is…', options: [
    { label: 'bigger too', why: 'It would be if both treated the same mix of patients. A got mostly large stones, where any treatment does worse.' },
    { label: 'smaller than B’s', right: true, why: 'A’s total is mostly hard cases and B’s mostly easy ones, so their overall rates are averages with very different weights.' },
    { label: 'the same as B’s', why: 'The totals differ, and the other way round from the groups: B comes out ahead.' }] },
  { prompt: 'Give both treatments the same mix: 175 small stones and 175 large ones each. Who wins overall?', options: [
    { label: 'A', right: true, why: 'At the same mix nothing is left to hide A’s lead in both groups.' },
    { label: 'B, as before', why: 'B only won through its easier mix of patients. With equal mixes that is gone.' },
    { label: 'It is a tie', why: 'A is ahead in both groups, so with equal mixes it is ahead overall.' }] },
  { prompt: 'Swap the patients, so that A now gets mostly small stones and B mostly large ones. A’s lead overall will be…', options: [
    { label: 'about what it is inside each group, 4 to 6 points', why: 'That is what an equal mix gives. Now the mix helps A on top of that.' },
    { label: 'far bigger than in either group', right: true, why: 'A is better in each group and also has the easier patients: both push the same way.' },
    { label: 'gone: B wins', why: 'B won before because it had the easy cases. Now A has them.' }] },
  { prompt: 'Keep the 1986 patients, but make large stones almost as easy to cure as small ones. Does B still win overall?', options: [
    { label: 'Yes', why: 'B won because A’s many large stones went much worse. If they go nearly as well as small ones, that costs A almost nothing.' },
    { label: 'No, A wins', right: true, why: 'When the two groups have nearly the same cure rate, who got which patients hardly matters.' },
    { label: 'It is a tie', why: 'A stays ahead in both groups, and the mix now hardly counts, so A is ahead overall.' }] },
  { prompt: 'Inside each course, students who practise more score higher. Pull the two courses far apart and fit one line through everyone. It will…', options: [
    { label: 'go uphill, like both courses', why: 'The hard course sits low and to the right, and the single line is pulled from one cloud to the other.' },
    { label: 'tip downhill', right: true, why: 'The hard course needs more practice and gets lower scores, so the line runs from the high-left cloud down to the low-right one.' },
    { label: 'lie flat', why: 'Only at one particular gap. Past it the line tips downhill.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from simpson.rs.
{
  const pct = v => Math.round(v * 1e4) / 100;
  const rate = (n, s) => pct(simpson_pool(new Float64Array(n), new Float64Array(s))[2]);
  const mix = (small, large, w) => pct(simpson_mix(small, large, w));
  // two delivery firms: [parcels in town, parcels in the hills], [on time in town, on time in the hills]
  const A = { a: [rate([100], [90]), rate([400], [300]), rate([100, 400], [90, 300])], b: [rate([400], [340]), rate([100], [70]), rate([400, 100], [340, 70])] };
  // two schools: pass rates with and without tutoring, and the share of pupils without
  const B = { a: mix(0.8, 0.5, 0.8), b: mix(0.7, 0.4, 0.2), b2: mix(0.7, 0.4, 0.8) };
  // two players: shots from close and from far
  const C = { a: [rate([20], [18]), rate([80], [40]), rate([20, 80], [18, 40])], b: [rate([80], [64]), rate([20], [8]), rate([80, 20], [64, 8])] };
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Two delivery firms. Which is on time more often?', intro: 'Firm A: 90 of its 100 town parcels were on time, and 300 of its 400 hill parcels. Firm B: 340 of its 400 town parcels, and 70 of its 100 hill parcels.', steps: [
      { text: 'In town, A’s share on time is 90 ÷ 100 =', answer: A.a[0], unit: '%', explain: `B’s is 340 ÷ 400 = ${A.b[0]} %. A is ahead in town.` },
      { text: 'In the hills, A’s share is 300 ÷ 400 =', answer: A.a[1], unit: '%', explain: `B’s is 70 ÷ 100 = ${A.b[1]} %. A is ahead in the hills too.` },
      { text: 'All of A’s parcels together: (90 + 300) ÷ (100 + 400) =', answer: A.a[2], unit: '%', explain: 'Close to its hill rate, because 400 of its 500 parcels went to the hills.' },
      { text: 'All of B’s parcels together: (340 + 70) ÷ (400 + 100) =', answer: A.b[2], unit: '%', explain: 'Close to its town rate, because 400 of its 500 parcels stayed in town. B is ahead overall, though A is ahead in both places.' }] },
    { kind: 'completion', title: 'Two schools and one exam', intro: 'At school A 80 % of the pupils who had tutoring pass and 50 % of those who had none. At school B it is 70 % and 40 %, so A is ahead in both groups. But 8 in 10 of A’s pupils had no tutoring, and only 2 in 10 of B’s.', steps: [
      { text: 'A’s overall pass rate is its two rates mixed by its own pupils: 0.2 × 80 + 0.8 × 50 =', answer: B.a, unit: '%', given: true },
      { text: 'B’s overall pass rate:', answer: B.b, unit: '%', hint: 'B’s weights are the other way round: 0.8 for the tutored pupils (70 %) and 0.2 for the rest (40 %).', explain: '0.8 × 70 + 0.2 × 40 = 56 + 8. B is ahead overall, with the lower rate in both groups.' },
      { text: 'Now give B the same mix as A, 8 in 10 without tutoring. B’s overall pass rate would be:', answer: B.b2, unit: '%', hint: '0.2 × 70 + 0.8 × 40.', explain: `14 + 32. At the same mix A wins, ${B.a} % against ${B.b2} %, by the same 10 points as in each group.` }] },
    { kind: 'independent', title: 'Two basketball players. Who is the better shot?', intro: 'Player A scored 18 of 20 shots from close and 40 of 80 from far. Player B scored 64 of 80 from close and 8 of 20 from far. All five answers are yours, in per cent.', steps: [
      { text: 'A’s share from close:', answer: C.a[0], unit: '%', hint: 'Shots scored ÷ shots taken, from close only.', explain: `18 ÷ 20. B’s is 64 ÷ 80 = ${C.b[0]} %, so A is ahead from close.` },
      { text: 'A’s share from far:', answer: C.a[1], unit: '%', hint: '40 of 80.', explain: '40 ÷ 80.' },
      { text: 'B’s share from far:', answer: C.b[1], unit: '%', hint: '8 of 20.', explain: '8 ÷ 20. A is ahead from far as well.' },
      { text: 'A’s share of all shots:', answer: C.a[2], unit: '%', hint: 'Add the shots scored, add the shots taken, then divide.', explain: '(18 + 40) ÷ (20 + 80).' },
      { text: 'B’s share of all shots:', answer: C.b[2], unit: '%', hint: 'Add the shots scored, add the shots taken, then divide.', explain: '(64 + 8) ÷ (80 + 20). B is ahead overall, because A took 80 of 100 shots from far, where everyone scores less. From any one spot, A is the better shot.' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the sliders, the view, the mix, the case and the buttons are shared as controls.
// The tank step (step 3) is handed over too, so everyone sees the same stage of it.
share(() => ({ st3 }), s => {
  const v = nums([s?.st3], 1);
  if (!v || !Number.isInteger(v[0]) || v[0] < 0 || v[0] >= ST3.length || v[0] === st3) return;
  st3 = v[0]; st3At = performance.now() / 1000; ex3(st3At);
});
