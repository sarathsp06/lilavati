// Hypothesis tests and p-values: is this coin cheating? Flip a coin that may be biased, then see where your count of
// heads lands among everything a fair coin could do; the share at least as lopsided as yours is the p-value.
// Maths: pkg/lilavati.js (hypothesis.rs). The step figures follow the reader's flips: fair runs dropped next to
// theirs, every sequence of 10 flips sorted and counted (Back/Next), the tails added up into the p-value, the line
// grown in from the edges, a bag of coins sorted by the test (the p-value is not the chance of fairness), power
// curves swept out, and 20 jelly-bean tests with their false alarm.
import init, { hyp_ways, hyp_shares as sharesW, hyp_flips, hyp_p_value, hyp_cutoffs as cutoffsW, hyp_power as powerW, hyp_power_curve as curveW, hyp_many_tests as testsW, hyp_any_alarm } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
// the figures redraw many times a second with the same few inputs, so remember the answers
function memo(f, max = 400) { const m = new Map(); return (...a) => { const key = a.join('|'); let v = m.get(key); if (v === undefined) { if (m.size > max) m.clear(); v = f(...a); m.set(key, v); } return v; }; }
const hyp_shares = memo((nn, q) => sharesW(nn, q)), hyp_cutoffs = memo((nn, l) => cutoffsW(nn, l)), hyp_power = memo((nn, q, l) => powerW(nn, q, l));
const hyp_power_curve = memo((nn, l, a, b, m) => curveW(nn, l, a, b, m), 40), hyp_many_tests = memo((m, nn, q, sd) => testsW(m, nn, q, sd), 40);
const $ = id => document.getElementById(id);
const GOLD = '#a16207', RED = '#dc2626', REDF = 'rgba(220,38,38,.78)', BLUE = '#2563eb', INK = '#1c1917', INK2 = '#57534e', CALC = '#cbd5e1', LINE = '#d6d3d1';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const arr = a => Array.from(a);
const pct = v => !Number.isFinite(v) ? '–' : v <= 0 ? '0 %' : v >= 0.9995 ? '100 %' : v < 0.0001 ? '< 0.01 %' : v < 0.001 ? `${+(v * 100).toFixed(2)} %` : v < 0.1 ? `${+(v * 100).toFixed(1)} %` : `${Math.round(v * 100)} %`;
const pct1 = v => v > 0 && v < 0.999 ? `${+(v * 100).toPrecision(3)} %` : pct(v);
const fmt = v => v.toLocaleString('en');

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
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.32);
  text(g, s, x, y, col, size, z, weight, align);
}
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function dashed(g, x0, y0, x1, y1, col, w = 1.5) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }

// ---------- the reader's coin and flips ----------
const NS = [10, 20, 30, 50, 100, 200, 500, 1000];
const POOL = [0.5, 0.5, 0.5, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7];
let n = 100, seed = 1 + Math.floor(Math.random() * 1e9), mq = POOL[Math.floor(Math.random() * POOL.length)], revealed = false;
let flips = [], k = 0, fair = [], pv = 1, flipT0 = 0;
const mode = () => $('coin').value;
const coinQ = () => mode() === 'mystery' ? mq : clamp(+mode(), 0, 1);
const known = () => mode() !== 'mystery' || revealed;
const far = (j, kk = k, nn = n) => Math.abs(2 * j - nn) >= Math.abs(2 * kk - nn);   // at least as far from half as kk
function read() { n = NS[clamp(Math.round(+$('nIdx').value), 0, NS.length - 1)]; fair = arr(hyp_shares(n, 0.5)); }
function doFlips() {
  flips = arr(hyp_flips(n, coinQ(), seed));
  k = flips.reduce((a, v) => a + v, 0);
  pv = hyp_p_value(n, k);
  flipT0 = performance.now() / 1000;
}
// the stretch of heads counts worth drawing: the fair pile, and the reader's count with some room
function zoom(nn = n, kk = k) {
  const sd = Math.sqrt(nn) / 2, R = Math.min(nn / 2, Math.max(4.2 * sd, Math.abs(kk - nn / 2) + 1.5 * sd, 5));
  return [Math.max(0, Math.floor(nn / 2 - R)), Math.min(nn, Math.ceil(nn / 2 + R))];
}
// tick labels for heads counts lo..hi drawn over px pixels: a nice step, minus any that crowd the must-show ones
function ticks(lo, hi, X, z, must = []) {
  const per = (X(hi) - X(lo)) / Math.max(hi - lo, 1);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find(s => s * per >= 34 * z) || 1000;
  const out = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) if (must.every(m => Math.abs(X(t) - X(m)) > 30 * z)) out.push(t);
  return out;
}
// a pile of shares over heads lo..hi as bars; colour(j) picks each bar's fill
function bars(g, shares, lo, hi, X, Y, B, colour, outline = null) {
  const bw = X(lo + 1) - X(lo), gap = bw > 6 ? Math.min(2, bw * 0.12) : 0;
  for (let j = lo; j <= hi; j++) {
    const v = shares[j]; if (!(v > 0)) continue;
    const x = X(j) - bw / 2 + gap / 2, y = Y(v), c = colour(j);
    if (c) { g.fillStyle = c; g.fillRect(x, y, Math.max(bw - gap, 0.8), B - y); }
    if (outline) { g.strokeStyle = outline; g.lineWidth = 1.5; g.strokeRect(x, y, Math.max(bw - gap, 0.8), B - y); }
  }
}

// ---------- Play ----------
const FLIP_T = () => Math.min(1.8, 0.05 * n + 0.3);
function drawStage(sec = performance.now() / 1000) {
  const [g, w, , z] = fig('stage');
  const tt = still ? 99 : sec - flipT0, shown = Math.min(n, Math.floor(n * clamp(tt / FLIP_T()))), done = shown >= n;
  const heads = flips.slice(0, shown).reduce((a, v) => a + v, 0);
  // the flips
  text(g, done ? `Your coin: ${k} heads in ${n} flips` : `Flipping… ${heads} heads so far`, 24, 36, INK, 20, z, 800);
  const AW = 852, AH = 136, AT = 54;
  let s = 64; while (s > 5 && Math.ceil(n / Math.floor(AW / s)) * s > AH) s -= 1;
  const cols = Math.floor(AW / s), ox = 24 + (AW - Math.min(n, cols) * s) / 2;
  for (let i = 0; i < shown; i++) {
    const x = ox + (i % cols + 0.5) * s, y = AT + (Math.floor(i / cols) + 0.5) * s, r = s * 0.42;
    if (flips[i]) dot(g, x, y, r, GOLD);
    else { g.strokeStyle = '#a8a29e'; g.lineWidth = Math.max(1, s * 0.07); g.beginPath(); g.arc(x, y, r - 1, 0, 7); g.stroke(); }
    if (s >= 24) { g.textBaseline = 'middle'; text(g, flips[i] ? 'H' : 'T', x, y + 1, flips[i] ? '#fff' : INK2, Math.round(s * 0.4), 1, 700, 'center'); g.textBaseline = 'alphabetic'; }
  }
  // the fair pile
  const [lo, hi] = zoom(), L = 60, R = 870, T = 336, B = 604;
  const X = j => L + (j - lo + 0.5) * (R - L) / (hi - lo + 1);
  const showK = done, red = done ? ease((tt - FLIP_T()) / 0.6) : 0;
  const real = known() && Math.abs(coinQ() - 0.5) > 1e-9 ? arr(hyp_shares(n, coinQ())) : null;
  const top = Math.max(...fair.slice(lo, hi + 1), ...(real ? real.slice(lo, hi + 1) : [0])) * 1.12, Y = v => B - (B - T) * v / top;
  const dist = Math.abs(k - n / 2);
  bars(g, fair, lo, hi, X, Y, B, j => showK && far(j) && Math.abs(j - n / 2) >= dist + (1 - red) * (n / 2 - dist + 1) - 1e-9 ? REDF : CALC);
  if (real) {
    g.strokeStyle = BLUE; g.lineWidth = 2.5; g.beginPath();
    for (let j = lo; j <= hi; j++) g[j === lo ? 'moveTo' : 'lineTo'](X(j), Y(real[j]));
    g.stroke();
  }
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L - 10, B); g.lineTo(R + 10, B); g.stroke();
  const mirror = n - k, must = showK ? (mirror !== k ? [k, mirror] : [k]) : [];
  for (const t of ticks(lo, hi, X, z, must)) text(g, String(t), X(t), B + 22, INK2, 14, z, 600, 'center');
  text(g, `heads in ${n} flips of a fair coin`, (L + R) / 2, B + 64, INK, 15, z, 600, 'center');
  if (showK) {
    if (mirror !== k) text(g, String(mirror), X(mirror), B + 22, RED, 14, z, 800, 'center');
    text(g, String(k), X(k), B + 22, GOLD, 15, z, 800, 'center');
    g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(X(k), B); g.lineTo(X(k), T - 6); g.stroke();
    const right = X(k) > (L + R) / 2;
    const yw = textW(g, `you: ${k}`, 16, z, 800), out = right ? X(k) + 8 + yw < w - 6 : X(k) - 8 - yw > 6, toR = right === out;
    tag(g, `you: ${k}`, X(k) + (toR ? 8 : -8), T + 12, GOLD, 16, z, toR ? 'left' : 'right', 800);
    if (mirror !== k) dashed(g, X(mirror), B, X(mirror), T + 40, RED, 1.5);
  }
  // the p-value
  if (showK && red > 0.6) {
    const big = `p-value = ${pct(pv)}`, side = X(k) > (L + R) / 2 ? 'left' : 'right', px = side === 'left' ? L : R;
    tag(g, big, px, 236, RED, 22, z, side, 800);
    tag(g, 2 * k === n ? 'every result is at least this far from half' : `a fair coin is this lopsided ${pct(pv)} of the time`, px, 270, RED, 14, z, side);
    if (real) tag(g, `blue line: this coin's real pile (heads ${Math.round(coinQ() * 100)} %)`, px, 300, BLUE, 14, z, side);
  }
}
function panel() {
  $('nVal').textContent = fmt(n);
  $('tHeads').textContent = `${fmt(k)} of ${fmt(n)}`;
  const off = Math.abs(k - n / 2);
  $('tOff').textContent = `${fmt(off)} (half is ${fmt(n / 2)})`;
  $('tP').textContent = pct(pv);
  $('tVerdict').textContent = pv <= 0.05 ? 'suspicious' : 'fits a fair coin';
  $('tVerdict').style.color = pv <= 0.05 ? RED : '';
  const q = coinQ(), m = mode() === 'mystery';
  $('coinSay').textContent = m && !revealed ? 'Its chance of heads is hidden. Flip it, decide, then reveal.'
    : `This coin lands heads ${Math.round(q * 100)} % of the time: ${Math.abs(q - 0.5) < 1e-9 ? 'a fair coin, so a red verdict would be a false alarm' : `biased${pv <= 0.05 ? ', and the test caught it' : ', but these flips didn’t show it'}`}.`;
  $('reveal').disabled = !m || revealed;
  $('newCoin').disabled = !m;
  $('f2').textContent = `P(K = ${k}) = (${n} choose ${k}) ÷ 2^${n} = ${pct(fair[k])}`;
  $('f3').textContent = `p = P(|K − ${fmt(n / 2)}| ≥ ${fmt(off)}) = ${pct(pv)}`;
}

// ---------- step 1: fair runs dropped next to yours ----------
const RUNS = 60, RUN_T = 0.12;
function ex1(sec) {
  const [g, w, , z] = fig('ex1');
  const dur = RUNS * RUN_T + 3, loop = still ? 0 : Math.floor(sec / dur), tt = still ? dur : sec % dur;
  const runs = arr(hyp_many_tests(RUNS, n, 0.5, 977 + loop * 31 + n));
  const [lo, hi] = zoom(), L = 40, R = 610, B = 330;
  const X = j => L + (j - lo + 0.5) * (R - L) / (hi - lo + 1);
  const bin = Math.max(1, Math.round((hi - lo + 1) / 46)), tall = new Map();
  for (let i = 0; i < RUNS; i++) { const b = Math.floor(runs[2 * i] / bin); tall.set(b, (tall.get(b) || 0) + 1); }
  // dots small enough that the tallest stack stays under the labels
  const r = Math.min(7, (R - L) / ((hi - lo + 1) / bin) * 0.42, (B - 130) / (2 * Math.max(...tall.values()) + 1) - 0.5);
  const stack = new Map(), shown = clamp(Math.floor(tt / RUN_T), 0, RUNS);
  let farCount = 0;
  for (let i = 0; i < shown; i++) {
    const h = runs[2 * i], b = Math.floor(h / bin), c = stack.get(b) || 0; stack.set(b, c + 1);
    const isFar = far(h); if (isFar) farCount++;
    const y = B - r - 1 - c * (2 * r + 1);
    const fresh = i === shown - 1 && !still ? ease((tt - i * RUN_T) / RUN_T) : 1;
    dot(g, X(b * bin + (bin - 1) / 2), lerp(70, y, fresh), r, isFar ? RED : '#94a3b8');
  }
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L - 6, B); g.lineTo(R + 6, B); g.stroke();
  const mirror = n - k;
  for (const t of ticks(lo, hi, X, z, mirror !== k ? [k, mirror] : [k])) text(g, String(t), X(t), B + 22, INK2, 14, z, 600, 'center');
  text(g, String(k), X(k), B + 22, GOLD, 15, z, 800, 'center');
  if (mirror !== k) text(g, String(mirror), X(mirror), B + 22, RED, 14, z, 800, 'center');
  text(g, `heads in ${n} flips`, (L + R) / 2, B + 50, INK, 14, z, 600, 'center');
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(X(k), B); g.lineTo(X(k), 96); g.stroke();
  const right = X(k) > (L + R) / 2;
  tag(g, `your coin: ${k}`, X(k) + (right ? -8 : 8), 112, GOLD, 15, z, right ? 'right' : 'left', 800);
  text(g, `A fair coin, ${n} flips at a time, again and again`, 16, 30, INK, 16, z, 700);
  tag(g, `fair runs so far: ${shown}   at least as far from ${fmt(n / 2)} as yours: ${farCount}`, 16, 56, shown ? RED : INK2, 14, z);
  $('cap1').textContent = `Grey dots: runs of ${n} fair flips. ${2 * k === n ? `Your ${k} is exactly half, so every run is at least as far off and all of them are red.` : `Red: the runs at least ${fmt(Math.abs(k - n / 2))} away from ${fmt(n / 2)}, as far as your ${k} (on either side).`} ${shown === RUNS ? `${farCount} of ${RUNS} here, about ${pct(farCount / RUNS)}; the exact share, step 3, is ${pct(pv)}.` : ''}`;
}

// ---------- step 2: every sequence of 10 flips, sorted and counted ----------
const S2 = 4, N2 = 10, POP = Array.from({ length: 1 << N2 }, (_, i) => { let c = 0, x = i; while (x) { c += x & 1; x >>= 1; } return c; });
let s2 = 0, s2At = 0;
const k2 = () => n === N2 ? k : Math.round(k / n * N2);
function ex2(sec = performance.now() / 1000) {
  const [g, w, , z] = fig('ex2');
  const kk = k2(), ways = arr(hyp_ways(N2)), since = still ? 9 : sec - s2At;
  const cell = 9, GX = 40, GY = 76, CW = 6, cs = 6, colW = CW * cs, gapC = 10, CX = (w - (N2 + 1) * (colW + gapC) + gapC) / 2, base = 372;
  const move = s2 === 0 ? 0 : s2 === 1 ? ease((since - 0.2) / 1.6) : 1;
  const isFar = j => far(j, kk, N2), lit = s2 >= 2 ? (s2 === 2 ? ease(since / 0.6) : 1) : 0;
  const filled = new Array(N2 + 1).fill(0);
  for (let i = 0; i < 1 << N2; i++) {
    const h = POP[i], j = filled[h]++;
    const gx = GX + (i % 32) * cell, gy = GY + Math.floor(i / 32) * cell;
    const r = Math.floor(j / CW), part = r === Math.floor(ways[h] / CW) ? (CW - ways[h] % CW) * cs / 2 : 0;
    const tx = CX + h * (colW + gapC) + (j % CW) * cs + part, ty = base - (Math.floor(j / CW) + 1) * cs;
    const u = s2 === 1 ? ease((move * 1.6 - 0.6 * i / 1024) / 1) : move;
    const x = lerp(gx, tx, u), y = lerp(gy, ty, u), sz = lerp(cell, cs, u) - 1.2;
    g.fillStyle = lit > 0 && isFar(h) ? `rgba(220,38,38,${0.25 + 0.6 * lit})` : 'rgba(87,83,78,.55)';
    if (lit > 0 && !isFar(h)) g.fillStyle = 'rgba(148,163,184,.55)';
    g.fillRect(x, y, sz, sz);
  }
  if (s2 === 0) {
    text(g, `All ${fmt(1 << N2)} ways ${N2} flips can go`, 16, 30, INK, 17, z, 700);
    text(g, 'one square each, all equally likely', 16, 54, INK2, 14, z, 600);
    const EX = 360;
    [[0b1011001010, 'H T H T T H H T H T'], [0b0000000000, 'T T T T T T T T T T'], [0b1111011111, 'H H H H H T H H H H']].forEach(([i, sq], r) => {
      const y = 112 + r * 84;
      text(g, sq, EX, y, INK, 15, z, 700);
      text(g, `${POP[i]} heads`, EX, y + 26, INK2, 14, z, 600);
    });
    text(g, 'each one: chance 1 in 1024', 360, 360, INK2, 14, z, 600);
  } else {
    text(g, s2 === 1 ? 'Sorted by number of heads' : s2 === 2 ? `At least as far from 5 as ${kk} heads` : 'Count them up', 16, 30, INK, 17, z, 700);
    for (let h = 0; h <= N2; h++) {
      const x = CX + h * (colW + gapC) + colW / 2;
      text(g, String(h), x, base + 22, h === kk ? GOLD : INK2, 14, z, h === kk ? 800 : 600, 'center');
      if (move >= 1) text(g, String(ways[h]), x, base - Math.ceil(ways[h] / CW) * cs - 8, s2 >= 2 && isFar(h) ? RED : INK, 13, z, 700, 'center');
    }
    text(g, 'heads in 10 flips', w / 2, base + 44, INK2, 13, z, 600, 'center');
    if (s2 >= 2) {
      const x = CX + kk * (colW + gapC) + colW / 2;
      g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(x, base + 4); g.lineTo(x, base + 8); g.stroke();
    }
    if (s2 === 3) {
      const parts = []; let tot = 0;
      for (let h = 0; h <= N2; h++) if (isFar(h)) { parts.push(ways[h]); tot += ways[h]; }
      const sum = parts.length > 1 ? `${parts.join(' + ')} = ` : '';
      tag(g, `${sum}${tot} of 1024`, 16, 60, RED, 15, z, 'left', 700);
      tag(g, `p-value = ${tot} ÷ 1024 = ${pct(tot / 1024)}`, 16, 86, RED, 16, z, 'left', 800);
    } else if (s2 === 2) tag(g, 'red: as lopsided as yours or more, either side', 16, 60, RED, 14, z);
  }
  $('s2No').textContent = `${s2 + 1} of ${S2}`;
  $('s2Back').disabled = s2 === 0; $('s2Next').disabled = s2 === S2 - 1;
  const ex = n === N2 ? `Your ${k} heads in 10 flips.` : `There are far too many sequences of ${n} flips to draw (2^${n}), so this uses 10 flips with about the same share of heads as yours: ${kk} of 10.`;
  const tot = ways.reduce((a, v, h) => a + (isFar(h) ? v : 0), 0);
  $('cap2').textContent = [
    `${ex} Each square is one sequence of 10 heads and tails; a fair coin makes each one equally likely, 1 in 1024.`,
    `Columns of 1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1 sequences: Pascal's triangle. 5 heads can happen in 252 ways, 0 heads in just 1.`,
    kk === 5 ? '5 heads is exactly half, so every sequence is at least as far from 5: all of them turn red.' : `${kk} heads is ${Math.abs(kk - 5)} away from 5. Red: every sequence at least that far away, on both sides.`,
    `${tot} of the 1024 equally likely sequences are at least as lopsided as ${kk} heads, so a fair coin does this ${pct(tot / 1024)} of the time. That share is the p-value.`,
  ][s2];
}
function s2Go(i) { s2 = clamp(i, 0, S2 - 1); s2At = performance.now() / 1000; ex2(); }

// ---------- step 3: the tails added up ----------
function ex3(sec) {
  const [g, w, , z] = fig('ex3');
  const dur = 7, tt = still ? dur : sec % dur, [lo, hi] = zoom(), L = 40, R = 470, T = 96, B = 330;
  const X = j => L + (j - lo + 0.5) * (R - L) / (hi - lo + 1);
  const top = Math.max(...fair.slice(lo, hi + 1)) * 1.1, Y = v => B - (B - T) * v / top;
  const dist = Math.abs(k - n / 2), maxD = Math.max(n / 2 - lo, hi - n / 2) + 1;
  // the tails fill from the outside in: distance d is lit once the sweep has come in that far
  const sweep = ease((tt - 0.6) / 3.2), reach = maxD - sweep * (maxD - dist);
  const lit = j => far(j) && Math.abs(j - n / 2) >= reach - 1e-9;
  bars(g, fair, lo, hi, X, Y, B, j => lit(j) ? REDF : CALC);
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L - 6, B); g.lineTo(R + 6, B); g.stroke();
  const mirror = n - k;
  for (const t of ticks(lo, hi, X, z, mirror !== k ? [k, mirror] : [k])) text(g, String(t), X(t), B + 22, INK2, 13, z, 600, 'center');
  text(g, String(k), X(k), B + 22, GOLD, 14, z, 800, 'center');
  if (mirror !== k) text(g, String(mirror), X(mirror), B + 22, RED, 14, z, 800, 'center');
  text(g, `heads in ${n} fair flips`, (L + R) / 2, B + 48, INK, 14, z, 600, 'center');
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(X(k), B); g.lineTo(X(k), T - 4); g.stroke();
  // running totals of each tail, and the stacked p-value column
  let left = 0, rightS = 0;
  fair.forEach((v, j) => { if (lit(j)) { if (j < n / 2) left += v; else if (j > n / 2) rightS += v; else left += v; } });
  const total = left + rightS;
  const CL = 556, CR = 600, scale = pv > 0.3 ? 1 : pv > 0.08 ? 0.4 : 0.08, CY = v => B - (B - T) * v / scale;
  g.strokeStyle = INK2; g.lineWidth = 1.2; g.strokeRect(CL, T, CR - CL, B - T);
  g.fillStyle = REDF; g.fillRect(CL, CY(total), CR - CL, B - CY(total));
  for (const v of [0, scale / 2, scale]) text(g, pct(v), CL - 6, CY(v) + 5, INK2, 12, z, 600, 'right');
  if (scale <= 0.4) { dashed(g, CL - 2, CY(0.05), CR + 2, CY(0.05), INK, 1.5); text(g, '5 %', CR + 4, CY(0.05) + 5, INK, 12, z, 700); }
  text(g, 'tails', (CL + CR) / 2, B + 22, RED, 14, z, 700, 'center');
  text(g, 'added', (CL + CR) / 2, B + 40, RED, 14, z, 700, 'center');
  text(g, `Share of fair runs with each number of heads`, 16, 28, INK, 16, z, 700);
  const sumTxt = k === mirror ? `all of it: ${pct(total)}` : `left ${pct1(left)} + right ${pct1(rightS)} = ${pct1(total)}`;
  tag(g, sumTxt, 16, 56, RED, 15, z, 'left', 700);
  if (sweep >= 1) tag(g, `p-value = ${pct(pv)}`, 16, 82, RED, 17, z, 'left', 800);
  $('cap3').textContent = k === mirror
    ? `Your ${k} heads is exactly half, so every result is at least as far off: p = 100 %. Nothing odd at all.`
    : `Red: ${k <= mirror ? `${k} or fewer heads, or ${mirror} or more` : `${mirror} or fewer heads, or ${k} or more`}. Their bars add up to ${pct(pv)}: a fair coin flipped ${n} times is at least this lopsided ${pct(pv)} of the time. The grey bars are the bell curve of a fair coin.`;
}

// ---------- step 4: growing the tails up to the line ----------
function ex4(sec) {
  const [g, w, , z] = fig('ex4');
  const line = clamp(+$('line').value || 0.05, 0.0001, 0.5);
  const dur = 7.5, tt = still ? dur : sec % dur;
  const cut = arr(hyp_cutoffs(n, line)), lo0 = cut[0], hi0 = cut[1], size = cut[2];
  const [zl, zh] = zoom(), lo = Math.max(0, Math.min(zl, lo0 >= 0 ? lo0 - 3 : zl)), hi = Math.min(n, Math.max(zh, lo0 >= 0 ? hi0 + 3 : zh));
  const L = 40, R = 480, T = 100, B = 320;
  const X = j => L + (j - lo + 0.5) * (R - L) / (hi - lo + 1);
  const top = Math.max(...fair.slice(lo, hi + 1)) * 1.1, Y = v => B - (B - T) * v / top;
  // pairs from the outside in: pair d is heads d and n − d
  const start = Math.min(lo, lo0 + 1), pairs = lo0 >= 0 ? lo0 + 1 : 0, grow = ease((tt - 0.5) / 4), inPairs = lo0 >= 0 ? Math.floor(start + grow * (pairs - start) + 1e-9) : 0;
  let run = 0; for (let d = 0; d < inPairs; d++) run += fair[d] + (n - d !== d ? fair[n - d] : 0);
  const next = inPairs < Math.ceil((n + 1) / 2) ? inPairs : -1, done = grow >= 1;
  bars(g, fair, lo, hi, X, Y, B, j => Math.min(j, n - j) < inPairs ? REDF : CALC);
  if (done && next >= 0) { g.setLineDash([4, 3]); for (const j of new Set([next, n - next])) if (j >= lo && j <= hi) bars(g, fair, j, j, X, Y, B, () => null, RED); g.setLineDash([]); }
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L - 6, B); g.lineTo(R + 6, B); g.stroke();
  const must = [];
  for (const t of ticks(lo, hi, X, z, [...must, k])) text(g, String(t), X(t), B + 22, INK2, 13, z, 600, 'center');
  if (done && lo0 >= 0) for (const [j, s, al] of [[lo0, `≤ ${lo0}`, 'right'], [hi0, `≥ ${hi0}`, 'left']]) {
    const x = j === lo0 ? X(j) + (X(j + 1) - X(j)) / 2 : X(j) - (X(j) - X(j - 1)) / 2;
    dashed(g, x, B + 2, x, T - 10, INK, 2);
    tag(g, s, x + (al === 'left' ? 6 : -6), T + 8, RED, 14, z, al, 800);
  }
  // your count
  g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(X(k), B); g.lineTo(X(k), B - 26); g.stroke();
  text(g, `you: ${k}`, X(k), B + 42, GOLD, 14, z, 800, 'center');
  text(g, `heads in ${n} fair flips`, (L + R) / 2, B + 64, INK, 13, z, 600, 'center');
  // the running total against the line
  const CL = 556, CR = 600, scale = line * 1.6, CY = v => B - (B - T) * v / scale;
  g.strokeStyle = INK2; g.lineWidth = 1.2; g.strokeRect(CL, T, CR - CL, B - T);
  g.fillStyle = REDF; g.fillRect(CL, CY(run), CR - CL, B - CY(run));
  dashed(g, CL - 4, CY(line), CR + 4, CY(line), INK, 2);
  text(g, `line ${pct(line)}`, CL - 6, CY(line) + 5, INK, 13, z, 700, 'right');
  if (run > 0) { const inside = B - CY(run) > 26 * z; text(g, pct(run), (CL + CR) / 2, inside ? CY(run) + 18 * z : CY(run) - 6, inside ? '#fff' : RED, 13, z, 800, 'center'); }
  text(g, 'tails', (CL + CR) / 2, B + 22, RED, 13, z, 700, 'center');
  text(g, `Grow the tails while they stay under ${pct(line)}`, 16, 28, INK, 16, z, 700);
  if (lo0 < 0) tag(g, `With ${n} flips no result is that rare: even ${n} heads has p = ${pct(hyp_p_value(n, n))}`, 16, 56, RED, 14, z);
  else if (done) {
    tag(g, `suspicious: ${lo0} or fewer heads, or ${hi0} or more`, 16, 56, RED, 14, z, 'left', 700);
    tag(g, `a fair coin lands there ${pct(size)} of the time: false alarms`, 16, 80, INK2, 14, z);
  }
  const verdict = pv <= line ? `Your ${k} is out there: p = ${pct(pv)} is under the line, so you would call the coin suspicious.` : `Your ${k} is inside: p = ${pct(pv)} is over the line, so the test says it fits a fair coin.`;
  $('cap4').textContent = lo0 < 0 ? `With only ${n} flips nothing is rare enough for a ${pct(line)} line. Try more flips or a looser line.`
    : `Adding the outermost bars two at a time, the total stays under ${pct(line)} up to ${lo0} and ${hi0} heads; the next pair (dashed) would cross it. Heads come in whole numbers, so a fair coin is flagged ${pct(size)} of the time, a little under ${pct(line)}. ${verdict}`;
}

// ---------- step 5: a bag of coins sorted by the test ----------
const BAG = 1000, BIASED = 100, BQ = 0.6;
// which coins in the bag are biased (100 spread through it) and a shuffled order to pick the flagged ones from
const BAG_B = Array.from({ length: BAG }, (_, i) => (i * 7919 + 11) % BAG < BIASED ? 1 : 0);
const BAG_ORDER = Array.from({ length: BAG }, (_, i) => (i * 389 + 7) % BAG);
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  const dur = 9, tt = still ? dur : sec % dur;
  const size = hyp_cutoffs(n, 0.05)[2], power = hyp_power(n, BQ, 0.05);
  const fF = Math.round((BAG - BIASED) * size), bF = Math.round(BIASED * power), flagged = fF + bF;
  const ring = ease((tt - 1.2) / 0.8), move = ease((tt - 2.6) / 1.6), bar = ease((tt - 4.6) / 0.8);
  const COLS = 40, sp = 8.4, GX = 22, GY = 84, BX = 396, BW = 224, BH = 212;
  // the flagged coins: the first fF fair ones and the first bF biased ones in the bag's shuffled order
  const flag = new Map(); let nf = 0, nb = 0;
  for (const i of BAG_ORDER) { if (BAG_B[i] ? nb++ < bF : nf++ < fF) flag.set(i, 0); }
  // in the box: fair ones first, then biased, row by row
  let slot = 0; for (const i of [...flag.keys()].sort((a, b) => BAG_B[a] - BAG_B[b] || a - b)) flag.set(i, slot++);
  const boxCols = Math.max(8, Math.ceil(Math.sqrt(flagged * BW / (BH - 40)))), bs = Math.min(16, (BW - 16) / boxCols, (BH - 40) / Math.max(1, Math.ceil(flagged / boxCols)));
  for (let i = 0; i < BAG; i++) {
    const gx = GX + (i % COLS) * sp + sp / 2, gy = GY + Math.floor(i / COLS) * sp + sp / 2;
    const j = flag.get(i), fl = j !== undefined;
    let x = gx, y = gy, r = 2.9;
    if (fl) { const tx = BX + 8 + (j % boxCols + 0.5) * bs, ty = GY + 32 + (Math.floor(j / boxCols) + 0.5) * bs; x = lerp(gx, tx, move); y = lerp(gy, ty, move); r = lerp(2.9, Math.min(5.5, bs * 0.36), move); }
    dot(g, x, y, r, BAG_B[i] ? BLUE : '#a8b3c2');
    if (fl && ring > 0) { g.strokeStyle = `rgba(220,38,38,${ring})`; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.stroke(); }
  }
  g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(BX, GY, BW, BH);
  text(g, 'flagged: p under 5 %', BX + 8, GY + 20, RED, 13, z, 700);
  text(g, `A bag of ${BAG} coins, each flipped ${n} times`, 16, 28, INK, 16, z, 700);
  text(g, `● ${BAG - BIASED} fair`, 16, 54, '#8792a2', 14, z, 700);
  text(g, `● ${BIASED} biased (heads 60 %)`, 16 + textW(g, `● ${BAG - BIASED} fair`, 14, z, 700) + 18, 54, BLUE, 14, z, 700);
  // the share of the flagged coins that are fair
  if (bar > 0 && flagged > 0) {
    const y = 330, x0 = 22, x1 = 618, fw = (x1 - x0) * fF / flagged * bar;
    g.fillStyle = '#a8b3c2'; g.fillRect(x0, y, fw, 22);
    g.fillStyle = BLUE; g.fillRect(x0 + fw, y, (x1 - x0) * bF / flagged * bar, 22);
    if (bar >= 1) {
      if (fF && fw > textW(g, `${fF} fair`, 13, z, 700) + 10) text(g, `${fF} fair`, x0 + 6, y + 16, INK, 13, z, 700);
      if (bF && (x1 - x0 - fw) > textW(g, `${bF} biased`, 13, z, 700) + 10) text(g, `${bF} biased`, x1 - 6, y + 16, '#fff', 13, z, 700, 'right');
    }
    tag(g, `${fF} of the ${flagged} flagged coins are fair: ${pct(fF / flagged)}`, 22, y + 48, INK, 15, z, 'left', 800);
  } else if (bar > 0) tag(g, 'No coin is flagged: with this few flips nothing is rare enough.', 22, 370, INK, 14, z);
  $('cap5').textContent = flagged ? `Fair coins flagged by luck: ${BAG - BIASED} × ${pct(size)} ≈ ${fF}. Biased coins caught: ${BIASED} × ${pct(power)} ≈ ${bF}. So a flagged coin is fair ${pct(fF / flagged)} of the time, nothing like "5 %" or your p-value. It depends on how many biased coins were in the bag.`
    : `With ${n} flips no result is rare enough to flag.`;
}

// ---------- step 6: power curves ----------
const PN = [20, 100, 1000];
function ex6(sec) {
  const [g, w, , z] = fig('ex6');
  const dur = 8, tt = still ? dur : sec % dur, sw = still ? 0.6 : 0.5 + 0.3 * ease((tt - 0.4) / 5.5);
  const cut = arr(hyp_cutoffs(n, 0.05)), lo0 = cut[0], hi0 = cut[1];
  // top: the fair pile and the swept coin's pile, in shares of heads
  const IL = 40, IR = 610, IT = 46, IB = 160;
  const fr0 = 0.25, fr1 = 0.95, XF = f => IL + (f - fr0) / (fr1 - fr0) * (IR - IL);
  const bias = arr(hyp_shares(n, sw)), peak = Math.max(...fair, ...bias) * 1.08, YI = v => IB - (IB - IT) * v / peak;
  const bw = Math.max(1, (IR - IL) / ((fr1 - fr0) * n));
  for (let j = 0; j <= n; j++) {
    const f = j / n; if (f < fr0 || f > fr1) continue;
    const x = XF(f) - bw / 2;
    if (fair[j] > peak * 0.004) { g.fillStyle = CALC; g.fillRect(x, YI(fair[j]), Math.max(bw - 1, 1), IB - YI(fair[j])); }
  }
  for (let j = 0; j <= n; j++) {
    const f = j / n; if (f < fr0 || f > fr1 || bias[j] < peak * 0.004) continue;
    const caught = lo0 >= 0 && (j <= lo0 || j >= hi0), x = XF(f) - bw / 2;
    g.fillStyle = caught ? 'rgba(37,99,235,.75)' : 'rgba(37,99,235,.18)'; g.fillRect(x, YI(bias[j]), Math.max(bw - 1, 1), IB - YI(bias[j]));
  }
  g.strokeStyle = INK2; g.lineWidth = 1.2; g.beginPath(); g.moveTo(IL, IB); g.lineTo(IR, IB); g.stroke();
  if (lo0 >= 0) for (const j of [lo0 + 0.5, hi0 - 0.5]) if (j / n >= fr0 && j / n <= fr1) dashed(g, XF(j / n), IB, XF(j / n), IT - 4, INK, 1.5);
  for (const f of [0.3, 0.5, 0.7]) text(g, `${Math.round(f * n)}`, XF(f), IB + 18, INK2, 12, z, 600, 'center');
  text(g, 'heads', IR, IB + 18, INK2, 12, z, 600, 'right');
  const pw = hyp_power(n, sw, 0.05);
  text(g, `${n} flips: fair pile (grey) and a coin with heads ${Math.round(sw * 100)} % (blue)`, 16, 24, INK, 14, z, 700);
  tag(g, `caught ${pct(pw)}`, IR, IT + 10, BLUE, 14, z, 'right', 800);
  // bottom: power against the coin's heads chance
  const L = 70, R = 600, T = 240, B = 360, q0 = 0.5, q1 = 0.8, XQ = q => L + (q - q0) / (q1 - q0) * (R - L), YP = v => B - (B - T) * v;
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1;
  for (const v of [0, 0.5, 1]) { g.beginPath(); g.moveTo(L, YP(v)); g.lineTo(R, YP(v)); g.stroke(); text(g, `${Math.round(v * 100)} %`, L - 6, YP(v) + 5, INK2, 12, z, 600, 'right'); }
  for (const q of [0.5, 0.6, 0.7, 0.8]) text(g, `${Math.round(q * 100)} %`, XQ(q), B + 20, INK2, 12, z, 600, q === 0.5 ? 'left' : q === 0.8 ? 'right' : 'center');
  text(g, 'the coin’s real chance of heads', (L + R) / 2, B + 42, INK, 13, z, 600, 'center');
  text(g, 'chance the test catches it', 16, T - 16, INK, 13, z, 600);
  const curves = [...new Set([...PN, n])].sort((a, b) => a - b);
  const labelled = [];
  for (const m of curves) {
    const mine = m === n, pts = arr(hyp_power_curve(m, 0.05, q0, q1, 121));
    g.strokeStyle = mine ? 'rgba(28,25,23,.3)' : 'rgba(87,83,78,.45)'; g.lineWidth = 1.6; g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](XQ(pts[i]), YP(pts[i + 1]));
    g.stroke();
    if (mine) {
      g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath();
      for (let i = 0; i < pts.length && pts[i] <= sw; i += 2) g[i ? 'lineTo' : 'moveTo'](XQ(pts[i]), YP(pts[i + 1]));
      g.lineTo(XQ(sw), YP(pw)); g.stroke();
    }
    // a label just right of where the curve passes its own height (more flips higher up), so labels don't meet
    const lev = 0.85 - 0.6 * (curves.length - 1 - curves.indexOf(m)) / Math.max(1, curves.length - 1);
    let at = -1; for (let i = 0; i < pts.length; i += 2) if (pts[i + 1] >= lev) { at = i; break; }
    const lx = at >= 0 ? XQ(pts[at]) + 8 : R, ly = at >= 0 ? YP(lev) + 16 : YP(pts[pts.length - 1]) - 8;
    if (labelled.every(([x, y]) => Math.abs(x - lx) > 70 * z || Math.abs(y - ly) > 16 * z)) { tag(g, `${m} flips${mine ? ' (yours)' : ''}`, lx, ly, mine ? INK : INK2, 12, z, at >= 0 ? 'left' : 'right', mine ? 800 : 600); labelled.push([lx, ly]); }
  }
  dot(g, XQ(sw), YP(pw), 6, BLUE);
  if (known() && Math.abs(coinQ() - 0.5) > 1e-9) {
    const q = 0.5 + Math.abs(coinQ() - 0.5);
    if (q <= q1) { dashed(g, XQ(q), B, XQ(q), T, BLUE, 1.5); text(g, mode() === 'mystery' ? 'your mystery coin' : 'your coin', XQ(q) + 4, B - 8, BLUE, 12, z, 700); }
  }
  $('cap6').textContent = `Top: a coin with heads ${Math.round(sw * 100)} %, flipped ${n} times, piles up around ${Math.round(sw * n)}; dark blue is the part beyond the cut-offs (dashed), where the test catches it: ${pct(pw)}. Bottom: that share for every coin from 50 % to 80 %. Your curve (thick) is ${n} flips. At 50 % it starts at the false-alarm rate, ${pct(cut[2])}. Coins below 50 % mirror these.`;
}

// ---------- step 7: twenty jelly beans ----------
const BEANS = [['purple', '#7e22ce'], ['brown', '#78350f'], ['pink', '#ec4899'], ['blue', '#2563eb'], ['teal', '#0d9488'], ['salmon', '#fb7185'], ['red', '#b91c1c'], ['turquoise', '#06b6d4'], ['magenta', '#c026d3'], ['yellow', '#eab308'], ['grey', '#78716c'], ['tan', '#d6a76c'], ['cyan', '#22d3ee'], ['green', '#16a34a'], ['mauve', '#a78bfa'], ['beige', '#e7d7b1'], ['lilac', '#c4b5fd'], ['black', '#1c1917'], ['peach', '#fdba74'], ['orange', '#f97316']];
let beanSeed = 1, beanAt = 0;
// the first tests shown: like the comic, one false alarm and it is green (else any single one)
function firstBeans() {
  let any = 0;
  for (let s = 1; s < 3000; s++) {
    const t = testsW(20, n, 0.5, s), hits = []; for (let i = 0; i < 20; i++) if (t[2 * i + 1] <= 0.05) hits.push(i);
    if (hits.length === 1 && hits[0] === 13 && t[27] > 0.01) return s;
    if (hits.length === 1 && !any) any = s;
  }
  return any || 1;
}
function ex7(sec) {
  const [g, w, , z] = fig('ex7');
  const tests = arr(hyp_many_tests(20, n, 0.5, beanSeed)), since = still ? 99 : sec - beanAt, shown = clamp(Math.floor(since / 0.22), 0, 20);
  const L = 70, R = 620, T = 70, B = 320, cw = (R - L) / 20;
  const PMIN = 0.001, YP = p => T + (B - T) * (Math.log10(Math.max(p, PMIN)) - Math.log10(PMIN)) / -Math.log10(PMIN);   // 0.1 % at the top, 100 % at the bottom
  // p-values: log scale, more surprising higher up
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1;
  for (const [p, s] of [[1, '100 %'], [0.1, '10 %'], [0.01, '1 %'], [0.001, '0.1 %']]) { g.beginPath(); g.moveTo(L, YP(p)); g.lineTo(R, YP(p)); g.stroke(); text(g, s, L - 6, YP(p) + 5, INK2, 12, z, 600, 'right'); }
  dashed(g, L, YP(0.05), R, YP(0.05), RED, 2);
  text(g, '5 %', L - 6, YP(0.05) + 5, RED, 12, z, 800, 'right');
  let alarms = 0; const hits = [];
  for (let i = 0; i < shown; i++) {
    const p = tests[2 * i + 1], x = L + (i + 0.5) * cw, y = YP(p), hit = p <= 0.05;
    if (hit) { alarms++; hits.push(i); }
    g.strokeStyle = hit ? RED : '#a8a29e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, B + 6); g.lineTo(x, y); g.stroke();
    dot(g, x, y, hit ? 6 : 4, hit ? RED : INK2);
    // the bean
    g.fillStyle = BEANS[i][1]; g.beginPath(); g.ellipse(x, B + 18, cw * 0.36, 8, 0, 0, 7); g.fill();
    if (BEANS[i][0] === 'beige' || BEANS[i][0] === 'lilac') { g.strokeStyle = '#a8a29e'; g.lineWidth = 1; g.stroke(); }
  }
  text(g, `20 colours of jelly bean, each one a fair coin flipped ${n} times`, 16, 26, INK, 15, z, 700);
  text(g, 'p-value (more surprising ↑)', 16, 50, INK2, 13, z, 600);
  for (const i of hits) {
    const x = L + (i + 0.5) * cw, right = x > (L + R) / 2;
    tag(g, `${BEANS[i][0]}: p = ${pct(tests[2 * i + 1])}!`, x + (right ? -10 : 10), YP(tests[2 * i + 1]) + 5, RED, 14, z, right ? 'right' : 'left', 800);
  }
  if (shown === 20) tag(g, `false alarms: ${alarms} of 20`, R, 50, alarms ? RED : INK, 14, z, 'right', 800);
  const size = hyp_cutoffs(n, 0.05)[2];
  $('cap7').textContent = `No bean does anything: every test is a fair coin. With ${n} flips a fair coin crosses the 5 % line ${pct(size)} of the time (a little under 5 %, because heads come in whole numbers), so 20 tests give ${(20 * size).toFixed(2)} false alarms on average, and at least one ${pct(hyp_any_alarm(20, size))} of the time.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6, ex7 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage') && (sec - flipT0 < FLIP_T() + 1)) drawStage(sec);
  if (still) return;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](sec);
}

function changed() { panel(); drawAll(); }
function flipAgain(newSeed = true) { if (newSeed) seed = 1 + Math.floor(Math.random() * 1e9); doFlips(); changed(); }
$('nIdx').addEventListener('input', () => { read(); flipAgain(); });
$('flip').addEventListener('click', () => flipAgain());
$('reveal').addEventListener('click', () => { revealed = true; changed(); });
$('newCoin').addEventListener('click', () => { mq = POOL[Math.floor(Math.random() * POOL.length)]; revealed = false; flipAgain(); });
$('coin').addEventListener('change', () => { revealed = false; flipAgain(); });
$('line').addEventListener('change', () => ex4(performance.now() / 1000));
$('s2Back').addEventListener('click', () => s2Go(s2 - 1));
$('s2Next').addEventListener('click', () => s2Go(s2 + 1));
$('beans').addEventListener('click', () => { beanSeed = 1 + Math.floor(Math.random() * 1e9); beanAt = performance.now() / 1000; ex7(beanAt); });

// ---------- Try this ----------
function setup(coin, ni) { $('coin').value = coin; $('nIdx').value = ni; read(); revealed = false; flipAgain(); }
const TRY = [
  () => setup('0.5', 4),
  () => setup('0.75', 0),
  () => setup('0.55', 4),
  () => setup('0.5', 1),
  () => { mq = POOL[Math.floor(Math.random() * POOL.length)]; setup('mystery', 5); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); doFlips(); beanSeed = firstBeans(); panel(); s2Go(0); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe($('stage'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Flip a fair coin 100 times. How often does it land on exactly 50 heads?', options: [
    { label: 'Nearly every time', why: 'Exactly 50 is the most likely single count, but there are many counts close to it. It comes up in about 1 run in 12.' },
    { label: 'About half the time', why: 'Counts like 47 or 53 are almost as likely as 50, and there are many of them. Exactly 50 comes up in about 1 run in 12.' },
    { label: 'Rarely: about 1 run in 12', right: true, why: 'A fair coin is nearly always a little lopsided, so results like 45 or 56 are nothing unusual.' }] },
  { prompt: 'A coin that lands heads 75 % of the time is flipped just 10 times. Will its p-value usually come out under 5 %?', options: [
    { label: 'Yes, nearly always', why: 'With 10 flips only 9 or 10 heads (or 0 or 1) get under 5 %, and even this coin does that only about 1 time in 4.' },
    { label: 'About half the time', why: 'Less: only 9 or 10 heads get under 5 %, and this coin does that about 1 time in 4.' },
    { label: 'Usually not', right: true, why: 'With so few flips a fair coin is lopsided quite often, so 7 or 8 heads out of 10 prove little.' }] },
  { prompt: 'A coin with 55 % heads is flipped 100 times and tested at the 5 % line. About how often is it caught?', options: [
    { label: '9 times in 10', why: 'That takes about 1000 flips. At 100 the fair pile and the 55 % pile overlap almost completely.' },
    { label: 'Half the time', why: 'Less: at 100 flips the fair pile and the 55 % pile overlap almost completely.' },
    { label: '1 time in 7', right: true, why: 'A 55 % coin gives about 55 heads in 100, and a fair coin does that all the time.' }] },
  { prompt: 'Flip a fair coin 20 times and test it, over and over. How often does the verdict say "suspicious"?', options: [
    { label: 'Never: the coin is fair', why: 'A fair coin lands far from half now and then, and the test cannot know it was luck.' },
    { label: 'About 1 go in 25', right: true, why: 'With 20 flips, 5 heads or fewer or 15 or more cross the 5 % line, and a fair coin does that about 4 % of the time.' },
    { label: 'About half the time', why: 'The line is set so that a fair coin crosses it at most 5 % of the time.' }] },
  { prompt: 'You flip a mystery coin 200 times and get a small p-value. Is the coin surely biased?', options: [
    { label: 'Yes, that is what a small p-value means', why: 'It means a fair coin rarely does this. Rarely is not never, and fair coins are common.' },
    { label: 'No: a fair coin does this now and then', right: true, why: 'The p-value is worked out assuming the coin is fair, so it cannot also say how likely that is.' },
    { label: 'No: a p-value tells you nothing', why: 'It tells you one thing: how often a fair coin would be at least this lopsided.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from hypothesis.rs.
{
  const r2 = v => Math.round(v * 100) / 100;
  // k heads in n flips (k above half): the table of sequences, those at least as far from half on k's side and on both, and the p-value in %
  const coin = (n, k) => { const w = Array.from(hyp_ways(n)), all = w.reduce((s, v) => s + v, 0), side = w.slice(k).reduce((s, v) => s + v, 0); return { row: w.join(', '), all, side, both: 2 * side, p: r2(hyp_p_value(n, k) * 100), top: w.slice(k).join(' + ') }; };
  const A = coin(10, 9), B = coin(10, 8), C = coin(8, 7);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: '9 heads in 10 flips. Is this coin cheating?', intro: `Sequences of 10 fair flips with 0, 1, 2, … 10 heads: ${A.row}.`, steps: [
      { text: 'All the sequences: 2 × 2 × … × 2, ten times, =', answer: A.all, explain: 'For a fair coin each one is equally likely.' },
      { text: `9 heads is 4 away from half. On the heads side, 9 or 10 heads: ${A.top} =`, answer: A.side, explain: 'Count your own result and everything further out.' },
      { text: 'The other side counts too: 0 or 1 heads is just as far from half. Both sides together:', answer: A.both, explain: 'The table is the same from both ends, so double it.' },
      { text: `The p-value: ${A.both} ÷ ${A.all} =`, answer: A.p, unit: '%', explain: 'Under 5 %: a fair coin rarely does this, so by custom the result is called significant.' }] },
    { kind: 'completion', title: '8 heads in 10 flips', intro: `The same table: ${B.row}. The first two steps are done.`, steps: [
      { text: 'All the sequences:', answer: B.all, given: true },
      { text: `On the heads side, 8, 9 or 10 heads: ${B.top} =`, answer: B.side, given: true },
      { text: 'Both sides together:', answer: B.both, hint: '0, 1 or 2 heads is as far from half as 8, 9 or 10. The table is the same from both ends.', explain: `${B.side} on each side.` },
      { text: 'The p-value:', answer: B.p, unit: '%', tol: 0.1, hint: 'Both sides together, divided by all the sequences. Write it in per cent.', explain: `${B.both} ÷ ${B.all}. Over 5 %: a fair coin does this about 1 time in 9, so 8 heads in 10 does not show a bias. It does not show the coin is fair either.` }] },
    { kind: 'independent', title: '7 heads in 8 flips', intro: `Sequences of 8 fair flips with 0, 1, 2, … 8 heads: ${C.row}. All four answers are yours.`, steps: [
      { text: 'All the sequences:', answer: C.all, hint: '2 × 2 × … × 2, eight times. Or add up the table.', explain: '2⁸.' },
      { text: 'Sequences with 7 heads or more:', answer: C.side, hint: 'Add the last two numbers of the table.', explain: `${C.top}.` },
      { text: 'Sequences at least as far from half as yours, on both sides:', answer: C.both, hint: '0 or 1 heads is as far from 4 as 7 or 8.', explain: `${C.side} on each side.` },
      { text: 'The p-value:', answer: C.p, unit: '%', tol: 0.1, hint: 'Both sides together, divided by all the sequences, in per cent.', explain: `${C.both} ÷ ${C.all}. Seven heads out of eight looks damning, yet a fair coin does something this lopsided about 1 time in 14. It is not under the 5 % line.` }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the flips slider, coin picker, line picker and buttons are shared as controls. The
// flips themselves (their seed), the hidden coin, whether it is revealed, the step 2 stage and the jelly-bean tests
// are handed over too, so everyone sees the same coin and the same counts. Animation clocks stay each person's own.
share(() => ({ seed, mq, revealed, s2, beanSeed }), st => {
  const v = nums([st?.seed, st?.mq, st?.s2, st?.beanSeed], 4);
  if (!v || typeof st.revealed !== 'boolean') return;
  const [sd, q, stage, bs] = v;
  if (!POOL.includes(q) || sd < 1 || sd > 2 ** 32 || bs < 1 || bs > 2 ** 32 || !Number.isInteger(stage)) return;
  seed = Math.floor(sd); mq = q; revealed = st.revealed; beanSeed = Math.floor(bs);
  read(); doFlips(); s2 = clamp(stage, 0, S2 - 1); panel(); drawAll();
});
