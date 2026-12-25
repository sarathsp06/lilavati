// Sampling and the margin of error: a field of voters, polls that ask n of them at random, and the results piling up
// into a bell whose width is the margin of error. Maths: pkg/lilavati.js (sampling.rs; the bell curve from galton.rs).
// The step figures follow the reader's polls: five polls wobbling around the truth, the standard error built from one
// person's 0-or-1 answer (staged, Back/Next), four times the people for half the wobble, the population size barely
// mattering, the 95 % interval as 1.96 standard errors, and a biased sample that stays wrong however big it gets.
import init, { sampling_pick, sampling_counts, sampling_person_sd, sampling_se, sampling_fpc, sampling_within, sampling_z, sampling_cover, galton_bell } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const BLUE = '#2563eb', NO = '#cfcac4', TRUTH = '#16a34a', SAMP = '#a21caf', MISS = '#dc2626', CURVE = '#ea580c';
const INK = '#1c1917', INK2 = '#57534e', LINE = '#d6d3d1', PHONE = '#78716c';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const arr = a => Array.from(a);
const big = v => Math.round(v).toLocaleString('en');
const pc = (v, d = 1) => Number.isFinite(v) ? `${(v * 100).toFixed(d)} %` : '–';
const pts = (v, d = 1) => Number.isFinite(v) ? `${(v * 100).toFixed(d)}` : '–';
const Z = sampling_z(0.95);   // 1.96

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
function line(g, x1, y1, x2, y2, col, lw = 2, dash = null) {
  g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
}
// a bell curve: average m, spread s, drawn from lo to hi with height scale k (density × k); returns nothing
function bell(g, m, s, lo, hi, X, Y, col, lw = 3, fill = null) {
  if (!(s > 0)) return;
  const b = arr(galton_bell(m, s, lo, hi, 240));
  g.beginPath();
  for (let i = 0; i < b.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(b[i]), Y(b[i + 1]));
  if (fill) { g.lineTo(X(hi), Y(0)); g.lineTo(X(lo), Y(0)); g.closePath(); g.fillStyle = fill; g.fill(); }
  else { g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
}
// tick marks every `every` (a share, 0.1 = 10 points) on a share axis from lo to hi
function shareAxis(g, lo, hi, X, y, z, every = null) {
  const span = hi - lo, st = every ?? (span > 0.45 ? 0.1 : span > 0.2 ? 0.05 : span > 0.08 ? 0.02 : span > 0.04 ? 0.01 : 0.005);
  line(g, X(lo), y, X(hi), y, LINE, 1.5);
  const dec = st < 0.01 ? 1 : 0;
  let last = -1e9;
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) {
    const x = X(v), s = `${(v * 100).toFixed(dec)} %`, wd = textW(g, s, 12, z);
    line(g, x, y, x, y + 5, INK2, 1.2);
    if (x - wd / 2 > last + 12) { text(g, s, x, y + 6 + 12 * z, INK2, 12, z, 600, 'center'); last = x + wd / 2; }
  }
}

// ---------- the population: 2000 dots, each standing for N ÷ 2000 voters ----------
const NS = [10, 25, 50, 100, 250, 500, 1000, 2000, 4000];
const COLS = 50, ROWS = 40, D = COLS * ROWS, PH_ROWS = 16, PH = PH_ROWS * COLS;   // the top 16 rows own a phone: 40 %
const LEAN = 0.12;   // phone owners are 12 points less Blue than everyone
let n, p, N, phone, dots, inFrame, frameBlue, seed = 20261204;
function rng(s) { let x = (s ^ 0x9e3779b9) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function layout(pp) {
  const B = Math.round(D * pp), Bp = Math.round(PH * (pp - LEAN));
  const r = rng(Math.round(pp * 100) * 7919);
  const top = shuffle(Array.from({ length: PH }, (_, i) => i < Bp ? 1 : 0), r);
  const rest = shuffle(Array.from({ length: D - PH }, (_, i) => i < B - Bp ? 1 : 0), r);
  return Uint8Array.from([...top, ...rest]);
}
const phoneShare = pp => Math.round(PH * (pp - LEAN)) / PH;
function read() {
  n = NS[clamp(Math.round(+$('n').value), 0, NS.length - 1)];
  p = clamp(Math.round(+$('p').value), 15, 85) / 100;
  N = [10000, 1000000, 330000000].includes(+$('pop').value) ? +$('pop').value : 1000000;
  phone = $('phone').checked;
  dots = layout(p);
  inFrame = phone ? Array.from({ length: PH }, (_, i) => i) : Array.from({ length: D }, (_, i) => i);
  frameBlue = inFrame.reduce((a, i) => a + dots[i], 0);
}
// the people a poll can reach (all, or the phone owners) and how many of them vote Blue
const reach = () => N * inFrame.length / D;
const reachBlue = () => frameBlue * N / D;
const margin = ph => Z * Math.sqrt(ph * (1 - ph) / n);
const hits = ph => Math.abs(ph - p) <= margin(ph);

// ---------- the polls ----------
let shares = [];          // every poll's p̂ with these settings
let cur = null;           // the poll being asked now: { lit: dot numbers in the order asked, blue: running counts, t0 }
function runAtOnce(k) {
  const c = arr(sampling_counts(reach(), reachBlue(), n, k, seed++));
  for (const v of c) shares.push(v / n);
  if (shares.length > 100000) shares = shares.slice(-100000);
  cur = null;
}
function startPoll(t0) {
  const who = sampling_pick(reach(), n, seed++), lit = new Int32Array(who.length), run = new Int32Array(who.length);
  let b = 0;
  for (let i = 0; i < who.length; i++) { lit[i] = inFrame[who[i] % inFrame.length]; b += dots[lit[i]]; run[i] = b; }
  cur = { lit, run, t0 };
}
const ASK_T = 0.55, POLL_T = 1.25;
let lastT = 0;
function tick(sec) {
  if (still) return;
  if (sec - lastT > 0.5 && cur) cur.t0 = sec;   // back from a hidden tab
  lastT = sec;
  if (!cur) { startPoll(sec); return; }
  if (sec - cur.t0 >= ASK_T && !cur.done) { cur.done = true; shares.push(cur.run[cur.run.length - 1] / n); }
  if (sec - cur.t0 >= POLL_T) startPoll(sec);
}

// ---------- Play: the field, the ladder of margins, the pile ----------
function view() {
  // wide enough for the pile at this n (and the phone owners' share), narrow enough to read the margins
  const half = clamp(6 * sampling_se(0.5, n, 0), phone ? 0.17 : 0.06, 0.3);
  const lo = Math.max(0, p - half), hi = Math.min(1, p + half);
  return { lo, hi };
}
function binWidth() { return Math.ceil(0.005 * n) / n; }
function drawStage(sec = performance.now() / 1000) {
  const [g, w, h, z] = fig('stage');
  text(g, `${big(N)} voters, ${Math.round(p * 100)} % would vote Blue`, 24, 34, INK, 18, z, 700);
  // the field
  const FX = 24, FY = 58, S = 7.2, R = 2.6;
  const u = cur ? (sec - cur.t0) / ASK_T : 1, shown = cur ? Math.ceil(clamp(u) * cur.lit.length) : 0;
  const lit = new Uint8Array(D);
  if (cur) for (let i = 0; i < shown; i++) lit[cur.lit[i]] = 1;
  if (phone) {
    g.fillStyle = 'rgba(120,113,108,.10)'; g.fillRect(FX - 4, FY - 4, COLS * S + 8, PH_ROWS * S + 8);
    g.strokeStyle = PHONE; g.lineWidth = 1.5; g.strokeRect(FX - 4, FY - 4, COLS * S + 8, PH_ROWS * S + 8);
  }
  for (let i = 0; i < D; i++) {
    const x = FX + (i % COLS) * S + S / 2, y = FY + Math.floor(i / COLS) * S + S / 2;
    if (cur && !lit[i]) { g.globalAlpha = 0.28; dot(g, x, y, R, dots[i] ? BLUE : NO); g.globalAlpha = 1; }
    else if (cur) { dot(g, x, y, R + 0.9, dots[i] ? BLUE : '#a8a29e'); }
    else dot(g, x, y, R, dots[i] ? BLUE : NO);
  }
  if (phone) tag(g, 'owns a phone: 40 %', FX + 2, FY + PH_ROWS * S - 6, PHONE, 13, z);
  const each = N / D;
  text(g, z > 1.4 ? `1 dot = ${big(each)} voter${each === 1 ? '' : 's'}` : `each dot: ${big(each)} voter${each === 1 ? '' : 's'}; bright: asked`, FX, FY + ROWS * S + 10 + 13 * z, INK2, 13, z, 600);
  // this poll
  const RY = FY + ROWS * S + 18 + 13 * z + 28 * z;
  if (cur && shown) {
    const b = cur.run[shown - 1], ph = b / shown, done = u >= 1;
    text(g, done ? `Poll ${shares.length}: ${big(n)} asked` : `Asking… ${big(shown)} of ${big(n)}`, FX, RY, INK2, 15, z, 600);
    text(g, `p̂ = ${pc(ph)}`, FX, RY + 30 * z, SAMP, 22, z, 800);
    if (done) { const ok = hits(ph); text(g, `± ${pts(margin(ph))} points, ${ok ? 'caught it' : 'missed'}`, FX, RY + 56 * z, ok ? INK : MISS, 15, z, 700); }
  } else if (shares.length) {
    const ph = shares[shares.length - 1];
    text(g, `Poll ${shares.length}: ${big(n)} asked`, FX, RY, INK2, 15, z, 600);
    text(g, `p̂ = ${pc(ph)}`, FX, RY + 30 * z, SAMP, 22, z, 800);
    text(g, `± ${pts(margin(ph))} points, ${hits(ph) ? 'caught it' : 'missed'}`, FX, RY + 56 * z, hits(ph) ? INK : MISS, 15, z, 700);
  }
  // the right-hand column: a share axis shared by the ladder and the pile
  const { lo, hi } = view(), L = 440, Rr = 850, X = v => L + (v - lo) / (hi - lo) * (Rr - L);
  const base = h - 26 - 30 * z, HT = 318 + 10 * z;
  // the ladder: the last polls, newest on top
  const K = Math.max(6, Math.floor(12 / Math.max(1, z * 0.75))), rowH = (HT - 34 - 40 - 32 * z) / K;
  const recent = shares.slice(-K).reverse();
  text(g, 'the latest polls: p̂ ± margin', L, 34 + 24 * z, INK2, 14, z, 600);
  recent.forEach((ph, i) => {
    const y = 48 + 32 * z + i * rowH + rowH / 2, m = margin(ph), ok = hits(ph), col = ok ? SAMP : MISS;
    g.globalAlpha = i === 0 ? 1 : 0.75;
    line(g, X(clamp(ph - m, lo, hi)), y, X(clamp(ph + m, lo, hi)), y, col, 3);
    line(g, X(clamp(ph - m, lo, hi)), y - 4, X(clamp(ph - m, lo, hi)), y + 4, col, 2);
    line(g, X(clamp(ph + m, lo, hi)), y - 4, X(clamp(ph + m, lo, hi)), y + 4, col, 2);
    dot(g, X(ph), y, 4.5, col);
    g.globalAlpha = 1;
  });
  // the pile of all polls so far
  const bw = binWidth(), counts = new Map();
  for (const v of shares) { const k = Math.round(v / bw); counts.set(k, (counts.get(k) || 0) + 1); }
  const total = shares.length, mf = frameBlue / inFrame.length, se = sampling_se(mf, n, reach());
  const peakBell = se > 0 ? total * bw / (se * Math.sqrt(2 * Math.PI)) : 0;
  const peak = Math.max(1, ...counts.values(), Math.min(peakBell, total)), Hh = base - HT - 22 * z;
  const Y = c => base - c / peak * Hh;
  g.fillStyle = 'rgba(162,28,175,.55)';
  const px = Math.max(1.5, X(bw) - X(0) - 1.5);
  for (const [k, c] of counts) { const x = X(k * bw); if (x < L - 2 || x > Rr + 2) continue; g.fillRect(x - px / 2, Y(c), px, base - Y(c)); }
  if (total >= 5 && se > 0) bell(g, mf, se, lo, hi, X, v => Math.max(Y(v * total * bw), HT - 10), CURVE, 2.5);
  // the truth
  line(g, X(p), 40 + 30 * z, X(p), base, TRUTH, 2.5);
  tag(g, `true share ${Math.round(p * 100)} %`, X(p) + (p > 0.6 ? -6 : 6), HT - 2, TRUTH, 13, z, p > 0.6 ? 'right' : 'left', 700);
  tag(g, `all ${big(total)} poll${total === 1 ? '' : 's'}`, Rr, HT + 18 * z, SAMP, 13, z, 'right');
  shareAxis(g, lo, hi, X, base, z);
  text(g, 'Blue share in the poll', (L + Rr) / 2, h - 8, INK2, 13, z, 600, 'center');
}
function panel() {
  $('nVal').textContent = big(n); $('pVal').textContent = `${Math.round(p * 100)} %`;
  const k = shares.length, m = k ? shares.reduce((a, v) => a + v, 0) / k : NaN;
  const sd = k > 1 ? Math.sqrt(shares.reduce((a, v) => a + (v - m) ** 2, 0) / (k - 1)) : NaN;
  const se = sampling_se(p, n, N), f = sampling_fpc(n, N);
  $('nPolls').textContent = big(k);
  $('avg').textContent = pc(m);
  $('sd').textContent = k > 1 ? `${pts(sd, 2)} points` : '–';
  $('seX').textContent = `${pts(se, 2)} points`;
  $('seF').textContent = `SE = √(p·(1 − p) ÷ n) = √(${p.toFixed(2)} × ${(1 - p).toFixed(2)} ÷ ${big(n)})${f < 0.995 ? ` × ${f.toFixed(3)} for a small population` : ''}: how much one poll's result wobbles.`;
  $('moe').textContent = `± ${pts(Z * se)} points`;
  $('thumb').textContent = `± ${pts(1 / Math.sqrt(n))} points`;
  const c = k ? shares.filter(hits).length : 0;
  $('cover').textContent = k ? `${big(c)} of ${big(k)} (${Math.round(100 * c / k)} %)` : '–';
  $('say').innerHTML = phone
    ? `Only phone owners are asked: <b>${pc(frameBlue / inFrame.length, 0)}</b> of them vote Blue, against <b>${Math.round(p * 100)} %</b> of everyone.`
    : `Each poll asks <b>${big(n)}</b> people picked at random from ${big(N)}. Its margin of error is about <b>± ${pts(Z * se)}</b> points.`;
  // In symbols, with the reader's numbers
  const last = k ? shares[k - 1] : p, b = Math.round(last * n);
  $('f1').textContent = `p̂ = Blue answers ÷ n = ${big(b)} ÷ ${big(n)} = ${pc(last)}`;
  $('f2').textContent = `SE = √(p·(1 − p) ÷ n) = √(${p.toFixed(2)} × ${(1 - p).toFixed(2)} ÷ ${big(n)}) = ${sampling_se(p, n, 0).toFixed(4)}, or ${pts(sampling_se(p, n, 0), 2)} points`;
  $('f3').textContent = `SE in a population of N = SE × √((N − n) ÷ (N − 1)) = SE × √(${big(N - n)} ÷ ${big(N - 1)}) = SE × ${f.toFixed(4)}`;
  $('f4').textContent = `margin = 1.96 × SE = 1.96 × ${pts(se, 2)} = ± ${pts(Z * se)} points ≈ 1 ÷ √${big(n)} = ${pts(1 / Math.sqrt(n))} points`;
}

// ---------- step 1: five polls, five answers ----------
const EX1_T = 1.9;
let ex1Polls = null;
function ex1Make() {
  ex1Polls = [];
  for (let k = 0; k < 5; k++) {
    const who = sampling_pick(N, n, 9000 + k * 31 + n), lit = new Set(); let b = 0;
    for (const x of who) { const d = x % D; lit.add(d); b += dots[d]; }
    ex1Polls.push({ lit, ph: b / n, b });
  }
}
function ex1(sec) {
  const [g, w, h, z] = fig('ex1');
  if (!ex1Polls) ex1Make();
  const dur = 5 * EX1_T + 2.5, tt = still ? dur : sec % dur, cur1 = Math.min(4, Math.floor(tt / EX1_T)), inP = tt / EX1_T - cur1;
  const done = k => k < cur1 || (k === cur1 && inP > 0.55) || tt >= 5 * EX1_T;
  // the field, small
  const FX = 16, FY = 60, S = 5.6, Rr = 2;
  const active = tt < 5 * EX1_T ? ex1Polls[cur1] : null;
  text(g, active ? `Poll ${cur1 + 1}: ${big(n)} people picked` : 'Five polls, five answers', FX, 32, INK, 16, z, 700);
  for (let i = 0; i < D; i++) {
    const x = FX + (i % COLS) * S + S / 2, y = FY + Math.floor(i / COLS) * S + S / 2, on = active && active.lit.has(i) && inP > 0.08;
    g.globalAlpha = active && !on ? 0.25 : 1; dot(g, x, y, on ? Rr + 0.7 : Rr, dots[i] ? BLUE : on ? '#a8a29e' : NO); g.globalAlpha = 1;
  }
  if (active && inP > 0.3) tag(g, `${big(active.b)} Blue of ${big(n)}`, FX + 4, FY + ROWS * S + 10 + 14 * z, BLUE, 14, z, 'left', 700);
  // the answers on a share axis
  const se = sampling_se(p, n, N), half = Math.max(0.03, 3.2 * se, ...ex1Polls.map(q => Math.abs(q.ph - p) + 0.01));
  const lo = Math.max(0, p - half), hi = Math.min(1, p + half), L = 330, R = 520, X = v => L + (v - lo) / (hi - lo) * (R - L);
  const top = 70, rowH = 46, base = top + 5 * rowH + 6;
  line(g, X(p), top - 10, X(p), base, TRUTH, 2.5);
  for (let k = 0; k < 5; k++) {
    const y = top + k * rowH + rowH / 2, q = ex1Polls[k];
    text(g, `poll ${k + 1}`, 626, y - 6 * z + 6, INK2, 13, z, 600, 'right');
    if (!done(k)) continue;
    const drop = k === cur1 && tt < 5 * EX1_T ? ease((inP - 0.55) / 0.3) : 1;
    dot(g, X(q.ph), lerp(top - 20, y, drop), 6, SAMP);
    if (drop >= 1) text(g, pc(q.ph), 626, y + 10 * z + 4, SAMP, 14, z, 700, 'right');
  }
  shareAxis(g, lo, hi, X, base, z);
  tag(g, `true p = ${Math.round(p * 100)} %`, X(p), top - 18, TRUTH, 13, z, 'center', 700);
  text(g, 'p̂, the Blue share in each poll', (L + R) / 2, base + 22 + 24 * z, INK2, 13, z, 600, 'center');
  const ph = ex1Polls.map(q => q.ph), lo5 = Math.min(...ph), hi5 = Math.max(...ph);
  $('cap1').textContent = `Five polls of ${big(n)} people each from your ${big(N)} voters: their results run from ${pc(lo5)} to ${pc(hi5)}, scattered around the true ${Math.round(p * 100)} %. ${n <= 100 ? 'With so few people asked, the scatter is wide.' : 'Each lit dot holds someone who was asked.'}`;
}

// ---------- step 2: from one person's answer to the standard error (staged) ----------
let st2 = 0, st2At = 0;
const ST2 = 3;
function ex2(sec) {
  const [g, w, h, z] = fig('ex2');
  const u = still ? 1 : ease((sec - st2At) / 1.2);
  const sig = sampling_person_sd(p), se = sig / Math.sqrt(n);
  $('s2').textContent = `${st2 + 1} of ${ST2}`;
  $('b2').disabled = st2 === 0; $('n2').disabled = st2 === ST2 - 1;
  const L = 60, R = 600, base = 300;
  if (st2 === 0) {
    text(g, 'One person\'s answer: 1 for Blue, 0 for not', 20, 32, INK, 16, z, 700);
    const X = v => lerp(L + 90, R - 90, v), Y = v => base - v * 200 * u;
    g.fillStyle = NO; g.fillRect(X(0) - 40, Y(1 - p), 80, base - Y(1 - p));
    g.fillStyle = BLUE; g.fillRect(X(1) - 40, Y(p), 80, base - Y(p));
    line(g, L, base, R, base, LINE, 1.5);
    text(g, '0', X(0), base + 8 + 14 * z, INK, 15, z, 700, 'center'); text(g, '1', X(1), base + 8 + 14 * z, INK, 15, z, 700, 'center');
    text(g, `${Math.round((1 - p) * 100)} % say 0`, X(0), Y(1 - p) - 8, INK2, 14, z, 700, 'center');
    text(g, `${Math.round(p * 100)} % say 1`, X(1), Y(p) - 8, BLUE, 14, z, 700, 'center');
    if (u > 0.6) {
      const a = ease((u - 0.6) / 0.4), ya = base + 30 + 26 * z;
      g.globalAlpha = a;
      line(g, X(p), base - 230, X(p), base, TRUTH, 2, [5, 4]);
      tag(g, `average p = ${p.toFixed(2)}`, X(p), base - 236, TRUTH, 14, z, 'center', 700);
      line(g, X(p - sig), ya, X(p + sig), ya, INK, 2);
      for (const s of [-1, 1]) line(g, X(p + s * sig), ya - 6, X(p + s * sig), ya + 6, INK, 2);
      tag(g, `spread σ = √(p·(1 − p)) = √(${p.toFixed(2)} × ${(1 - p).toFixed(2)}) = ${sig.toFixed(3)}`, X(p), ya + 8 + 16 * z, INK, 14, z, 'center', 700);
      g.globalAlpha = 1;
    }
    $('cap2').textContent = `One voter's answer is 0 or 1. Averaged over everyone it is p = ${p.toFixed(2)}, and its spread, the standard deviation, is σ = √(${p.toFixed(2)} × ${(1 - p).toFixed(2)}) = ${sig.toFixed(3)}.`;
    return;
  }
  // stages 1 and 2: the same bell, first counted in people, then as a share
  const mC = n * p, sC = Math.sqrt(n) * sig, loC = mC - 4 * sC, hiC = mC + 4 * sC;
  const X = v => L + (v - loC) / (hiC - loC) * (R - L), top = st2 === 2 ? 52 + 66 * z : 110, peak = 1 / (sC * Math.sqrt(2 * Math.PI)), Y = d => base - d / peak * (base - top) * (st2 === 1 ? u : 1);
  bell(g, mC, sC, loC, hiC, X, Y, null, 0, 'rgba(162,28,175,.18)');
  bell(g, mC, sC, loC, hiC, X, Y, SAMP, 3);
  line(g, X(mC), top - 10, X(mC), base, TRUTH, 2, [5, 4]);
  const yb = base - (base - top) * Math.exp(-0.5) * (st2 === 1 ? u : 1);
  line(g, X(mC), yb, X(mC + sC), yb, INK, 2);
  line(g, X(mC + sC), yb - 6, X(mC + sC), yb + 6, INK, 2);
  line(g, L, base, R, base, LINE, 1.5);
  const fmtC = v => big(v);
  if (st2 === 1) {
    text(g, `Add up ${big(n)} answers: the number who say Blue`, 20, 32, INK, 16, z, 700);
    for (const s of [-2, 0, 2]) text(g, fmtC(mC + s * sC), X(mC + s * sC), base + 8 + 14 * z, INK2, 13, z, 600, 'center');
    text(g, 'people saying Blue, out of n', (L + R) / 2, base + 14 + 32 * z, INK2, 13, z, 600, 'center');
    tag(g, `average n·p = ${big(n)} × ${p.toFixed(2)} = ${(mC).toFixed(0)}`, X(mC) + 8, top + 6, TRUTH, 14, z, 'left', 700);
    tag(g, `spread √n · σ = √${big(n)} × ${sig.toFixed(3)} = ${sC.toFixed(1)}`, X(mC) + 8, yb - 12, INK, 14, z, 'left', 700);
    text(g, 'the bell curve page: n nudges add to a bell, spread √n times one nudge', 20, 58, INK2, 13, z, 600);
    $('cap2').textContent = `${big(n)} answers added up land on a bell (part 3): average ${mC.toFixed(0)} Blue, spread √${big(n)} × ${sig.toFixed(3)} = ${sC.toFixed(1)} people.`;
  } else {
    text(g, `Divide by n = ${big(n)}: the share who say Blue, p̂`, 20, 32, INK, 16, z, 700);
    // the counts fade out above the axis, the shares come in below it
    for (const s of [-2, 0, 2]) {
      const v = mC + s * sC;
      g.globalAlpha = 1 - u; text(g, fmtC(v), X(v), base + 8 + 14 * z, INK2, 13, z, 600, 'center');
      g.globalAlpha = u; text(g, pc(v / n), X(v), base + 8 + 14 * z, SAMP, 13, z, 700, 'center'); g.globalAlpha = 1;
    }
    text(g, 'Blue share in the poll, p̂', (L + R) / 2, base + 14 + 32 * z, INK2, 13, z, 600, 'center');
    // the reader's own polls over it, if there are any
    if (shares.length >= 20 && !phone) {
      const bw = binWidth(), counts = new Map();
      for (const v of shares) { const k = Math.round(v / bw); counts.set(k, (counts.get(k) || 0) + 1); }
      const dens = c => c / (shares.length * bw * n);   // per person-count, to sit on the count bell
      g.fillStyle = 'rgba(162,28,175,.3)';
      const pw = Math.max(1.5, X(bw * n) - X(0) - 1);
      for (const [k, c] of counts) { const x = X(k * bw * n); if (x < L || x > R) continue; g.fillRect(x - pw / 2, Y(dens(c)), pw, base - Y(dens(c))); }
      bell(g, mC, sC, loC, hiC, X, Y, SAMP, 3);
      tag(g, `bars: your ${big(shares.length)} polls`, 20, 32 + 44 * z, SAMP, 13, z, 'left');
    }
    tag(g, `spread ${sC.toFixed(1)} ÷ ${big(n)} = ${se.toFixed(4)}`, R, 32 + 44 * z, INK, 14, z, 'right', 700);
    tag(g, `SE = √(p·(1 − p) ÷ n) = ${pts(se, 2)} points`, R, 32 + 66 * z, SAMP, 14, z, 'right', 800);
    tag(g, 'SE', X(mC + sC) + 6, yb + 5, INK, 13, z, 'left', 800);
    tag(g, `average p = ${Math.round(p * 100)} %`, X(mC) - 8, top + 6, TRUTH, 14, z, 'right', 700);
    $('cap2').textContent = `Dividing every count by ${big(n)} changes only the labels: the share has spread ${sC.toFixed(1)} ÷ ${big(n)} = ${se.toFixed(4)}, that is √(p·(1 − p) ÷ n), the standard error: ${pts(se, 2)} points.${shares.length >= 20 && !phone ? ' The bars are your polls from above.' : ''}`;
  }
}

// ---------- step 3: four times the people, half the wobble ----------
const EX3_T = 7;
function ex3(sec) {
  const [g, w, h, z] = fig('ex3');
  const tt = still ? EX3_T : sec % EX3_T, rowsN = [n, 4 * n, 16 * n];
  const se0 = sampling_se(p, n, 0), half = 3.6 * se0, lo = p - half, hi = p + half;
  const L = 250, R = 624, X = v => L + (v - lo) / (hi - lo) * (R - L), rowH = 104, top = 66;
  text(g, 'people asked', 16, 36, INK, 15, z, 700); text(g, 'the spread of p̂', L, 36, INK, 15, z, 700);
  const maxBar = 210;
  rowsN.forEach((m, k) => {
    const a = ease((tt - k * 1.5) / 1); if (a <= 0) return;
    const base = top + (k + 1) * rowH - 18, se = sampling_se(p, m, 0), pk = 1 / (se * Math.sqrt(2 * Math.PI)), pk0 = 4 / (se0 * Math.sqrt(2 * Math.PI));
    g.globalAlpha = a;
    // the people: a bar as long as n
    const bl = Math.max(4, maxBar * m / (16 * n));
    g.fillStyle = BLUE; g.fillRect(16, base - 26, bl * a, 22);
    text(g, `${big(m)}${k ? ` (${k === 1 ? '4' : '16'} ×)` : ''}`, 16, base - 34, INK, 14, z, 700);
    // the bell, all on the same scale
    const Y = d => base - d / pk0 * (rowH - 30) * 1.0;
    bell(g, p, se, lo, hi, X, d => Y(Math.min(d, pk0 * 1.05)), null, 0, 'rgba(162,28,175,.18)');
    bell(g, p, se, lo, hi, X, d => Y(Math.min(d, pk0 * 1.05)), SAMP, 2.5);
    line(g, L, base, R, base, LINE, 1.2);
    const yb = base - 10;
    line(g, X(p - se), yb, X(p + se), yb, INK, 2);
    for (const s of [-1, 1]) line(g, X(p + s * se), yb - 5, X(p + s * se), yb + 5, INK, 2);
    const lab = `SE ${pts(se, 2)}${k ? (k === 1 ? ' = half' : ' = a quarter') : ''}`;
    tag(g, lab, L, base - rowH + 30 + 13 * z, INK, 13, z, 'left', 700);
    g.globalAlpha = 1;
  });
  line(g, X(p), top - 6, X(p), top + 3 * rowH - 18, TRUTH, 1.5, [5, 4]);
  $('cap3').textContent = `${big(n)} people: SE ${pts(se0, 2)} points. ${big(4 * n)} people: ${pts(se0 / 2, 2)}, half. ${big(16 * n)} people: ${pts(se0 / 4, 2)}, a quarter. The blue bars are the people you'd need to ask.`;
}

// ---------- step 4: a town or a country ----------
let ex4Cache = null;
function ex4() {
  const [g, w, h, z] = fig('ex4');
  const list = [2000, 10000, 100000, 1000000, 330000000].filter(v => v >= n);
  const key = `${n}|${p}`;
  if (!ex4Cache || ex4Cache.key !== key) {
    // 1000 real polls in each population, to measure the spread as well as work it out
    const meas = list.map((M, i) => {
      const c = arr(sampling_counts(M, Math.round(M * p), n, 1000, 777 + i)).map(v => v / n), m = c.reduce((a, v) => a + v, 0) / c.length;
      return Math.sqrt(c.reduce((a, v) => a + (v - m) ** 2, 0) / (c.length - 1));
    });
    ex4Cache = { key, meas };
  }
  const se0 = sampling_se(p, n, 0), L = 240, R = 450, top = 64 + 30 * z, rowH = (340 - top) / list.length;
  const X = v => L + v / (se0 * 1.15) * (R - L);
  text(g, `The spread of p̂ when ${big(n)} people are asked`, 16, 32, INK, 16, z, 700);
  text(g, 'worked out (bar) and measured in 1,000 polls (dot)', 16, 32 + 22 * z, INK2, 13, z, 600);
  const names = { 2000: 'a village: 2,000', 10000: 'a town: 10,000', 100000: 'a city: 100,000', 1000000: 'a city: 1 million', 330000000: 'a country: 330 million' };
  list.forEach((M, i) => {
    const y = top + i * rowH + rowH / 2, f = sampling_fpc(n, M), se = se0 * f, mine = M === N;
    text(g, names[M], 16, y + 5, mine ? INK : INK2, 14, z, mine ? 800 : 600);
    g.fillStyle = mine ? SAMP : 'rgba(162,28,175,.45)'; g.fillRect(L, y - 9, X(se) - L, 18);
    dot(g, X(ex4Cache.meas[i]), y, 5, INK);
    text(g, `× ${f.toFixed(3)} = ${pts(se, 2)}`, 624, y + 5, INK, 13, z, 700, 'right');
  });
  line(g, X(se0), top - 14, X(se0), top + list.length * rowH, INK2, 1.5, [5, 4]);
  tag(g, `no correction: ${pts(se0, 2)} points`, X(se0), top - 18, INK2, 13, z, 'center', 600);
  line(g, L, top + list.length * rowH + 4, R, top + list.length * rowH + 4, LINE, 1.2);
  text(g, '0', L, top + list.length * rowH + 8 + 13 * z, INK2, 12, z, 600, 'center');
  text(g, 'spread in points', R, top + list.length * rowH + 8 + 13 * z, INK2, 12, z, 600, 'right');
  const town = sampling_fpc(n, 10000), land = sampling_fpc(n, 330e6);
  $('cap4').textContent = n <= 10000
    ? `With ${big(n)} asked, the correction √((N − n) ÷ (N − 1)) is ${town.toFixed(3)} for a town of 10,000 and ${land.toFixed(6)} for 330 million: ${n <= 1000 ? 'nearly the same' : 'still close'}. Black dots: the spread measured in 1,000 real polls of each.`
    : '';
}

// ---------- step 5: 1.96 standard errors, and 20 intervals ----------
const EX5_T = 14;
let ex5Polls = null;
function ex5Make() {
  // a run of 20 polls that, like most runs, has one or two misses
  for (let s = 1; s < 200; s++) {
    const c = arr(sampling_counts(1e7, Math.round(1e7 * p), n, 20, 4242 + s)).map(v => v / n);
    const miss = c.filter(v => !hits(v)).length;
    if (miss === 1 || (s > 100 && miss === 2) || s === 199) { ex5Polls = c; return; }
  }
}
function ex5(sec) {
  const [g, w, h, z] = fig('ex5');
  if (!ex5Polls) ex5Make();
  const tt = still ? EX5_T : sec % EX5_T, se = sampling_se(p, n, 0), half = Math.max(4.2 * se, 0.01);
  const lo = Math.max(0, p - half), hi = Math.min(1, p + half), L = 40, R = 600, X = v => L + (v - lo) / (hi - lo) * (R - L);
  // the bell of p̂ with its middle 95 %
  const top = 46, base = 150, pk = 1 / (se * Math.sqrt(2 * Math.PI)), Y = d => base - d / pk * (base - top);
  const a = Math.max(p - Z * se, lo), b = Math.min(p + Z * se, hi);
  bell(g, p, se, lo, hi, X, Y, null, 0, 'rgba(120,113,108,.10)');
  bell(g, p, se, a, b, X, Y, null, 0, 'rgba(22,163,74,.22)');
  bell(g, p, se, lo, hi, X, Y, CURVE, 2.5);
  line(g, L, base, R, base, LINE, 1.2);
  tag(g, `95 % of polls land within 1.96 × SE = ${pts(Z * se)} points of p`, (L + R) / 2, top - 14, TRUTH, 13, z, 'center', 700);
  tag(g, `${(sampling_within(Z) * 100).toFixed(1)} %`, X(p), base - 12, TRUTH, 14, z, 'center', 800);
  // guides down from the band's edges
  const rowsTop = base + 34 + 10 * z, rowH = (h - 24 - 16 * z - rowsTop) / 20;
  for (const v of [a, b]) line(g, X(v), base - 4, X(v), rowsTop + 20 * rowH, TRUTH, 1.2, [4, 4]);
  line(g, X(p), top, X(p), rowsTop + 20 * rowH, TRUTH, 2.5);
  tag(g, 'p − 1.96 SE', X(a) - 6, base - 34, TRUTH, 12, z, 'right', 700);
  tag(g, 'p + 1.96 SE', X(b) + 6, base - 34, TRUTH, 12, z, 'left', 700);
  // twenty polls, one by one: p̂ and p̂ ± 1.96 × its own SE
  const shown = Math.min(20, Math.floor(tt / 0.5));
  let caught = 0;
  for (let i = 0; i < shown; i++) {
    const ph = ex5Polls[i], m = margin(ph), ok = hits(ph), y = rowsTop + i * rowH + rowH / 2, col = ok ? SAMP : MISS;
    caught += ok;
    line(g, X(clamp(ph - m, lo, hi)), y, X(clamp(ph + m, lo, hi)), y, col, 2.5);
    dot(g, X(ph), y, 3.5, col);
  }
  const msg = `${caught} of ${shown} margins catch p`;
  tag(g, shown ? msg : 'twenty polls, each p̂ ± 1.96 × SE', R, h - 10, INK, 13, z, 'right', 700);
  shareAxis(g, lo, hi, X, base, z);
  $('cap5').textContent = `Top: the bell of p̂ for polls of ${big(n)}, its middle 95 % shaded, out to ${pts(Z * se)} points either side. Below: 20 polls with their margins. A margin misses p (red) exactly when its p̂ fell outside the shaded middle.`;
}

// ---------- step 6: a biased sample ----------
let ex6Cache = null;
function ex6() {
  const [g, w, h, z] = fig('ex6');
  const ns = [100, 1000, 10000, 100000, 2380000], pb = phoneShare(p);
  if (!ex6Cache || ex6Cache.p !== p) {
    ex6Cache = { p, rows: ns.map((m, i) => [arr(sampling_counts(330e6, Math.round(330e6 * p), m, 1, 61 + i))[0] / m, arr(sampling_counts(132e6, Math.round(132e6 * pb), m, 1, 91 + i))[0] / m]) };
  }
  const lo = Math.max(0, Math.min(p, pb) - 0.13), hi = Math.min(1, Math.max(p, pb) + 0.13), L = 150, R = 620, X = v => L + (v - lo) / (hi - lo) * (R - L);
  const top = 32 + 26 * z + 26, base = h - 40 - 32 * z, rowH = (base - top) / ns.length;
  text(g, 'People asked', 16, 32, INK, 15, z, 700);
  const wr = textW(g, 'phones only', 14, z, 800);
  text(g, 'phones only', R, 32, MISS, 14, z, 800, 'right');
  text(g, 'random,', R - wr - 8, 32, SAMP, 14, z, 800, 'right');
  line(g, X(p), top - 12, X(p), base, TRUTH, 2.5);
  line(g, X(pb), top - 12, X(pb), base, PHONE, 2, [5, 4]);
  tag(g, `everyone: ${Math.round(p * 100)} %`, X(p) + 5, 32 + 26 * z, TRUTH, 13, z, 'left', 700);
  tag(g, `phone owners: ${Math.round(pb * 100)} %`, X(pb) - 5, 32 + 26 * z, PHONE, 13, z, 'right', 700);
  ns.forEach((m, i) => {
    const y = top + i * rowH + rowH / 2, [ra, ph] = ex6Cache.rows[i], mg = v => Z * Math.sqrt(v * (1 - v) / m);
    text(g, m === 2380000 ? '2.38 million' : big(m), 16, y + 5, INK, 14, z, 700);
    for (const [v, col, dy] of [[ra, SAMP, -9], [ph, MISS, 9]]) {
      const e = mg(v);
      line(g, X(clamp(v - e, lo, hi)), y + dy, X(clamp(v + e, lo, hi)), y + dy, col, 3);
      for (const s of [-1, 1]) line(g, X(clamp(v + s * e, lo, hi)), y + dy - 4, X(clamp(v + s * e, lo, hi)), y + dy + 4, col, 2);
      dot(g, X(v), y + dy, 4, col);
    }
  });
  line(g, L, base + 2, R, base + 2, LINE, 1.2);
  shareAxis(g, lo, hi, X, base + 2, z);
  // the gap that doesn't shrink
  tag(g, `${Math.round((p - pb) * 100)} points off, however many asked`, (X(p) + X(pb)) / 2, h - 10, MISS, 13, z, 'center', 700);
  $('cap6').textContent = `Each row asks more people (from a country of 330 million). Random polls (purple) close in on ${Math.round(p * 100)} %; phone-only polls (red) close in just as fast on ${Math.round(pb * 100)} %, the phone owners' share. 2.38 million is the size of the Literary Digest's 1936 count.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
const MOVING = new Set(['ex1', 'ex2', 'ex3', 'ex5']);
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0, lastPanel = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage')) { tick(sec); drawStage(sec); }
  if (now - lastPanel > 300) { lastPanel = now; panel(); }
  if (still) return;
  for (const id of MOVING) if (onScreen.has(id)) FIGS[id](sec);
}

function changed(k = 40) { read(); shares = []; cur = null; ex1Polls = null; ex5Polls = null; runAtOnce(k); panel(); drawAll(); }
for (const id of ['n', 'p']) $(id).addEventListener('input', () => changed());
for (const id of ['pop', 'phone']) $(id).addEventListener('change', () => changed());
$('burst').addEventListener('click', () => { runAtOnce(100); panel(); drawAll(); });
$('clear').addEventListener('click', () => { shares = []; cur = null; panel(); drawAll(); });
$('b2').addEventListener('click', () => { st2 = Math.max(0, st2 - 1); st2At = performance.now() / 1000; ex2(st2At); });
$('n2').addEventListener('click', () => { st2 = Math.min(ST2 - 1, st2 + 1); st2At = performance.now() / 1000; ex2(st2At); });
function set(ni, pp, pop, ph, k) {
  $('n').value = NS.indexOf(ni); $('p').value = pp; $('pop').value = String(pop); $('phone').checked = ph; changed(k);
}

// ---------- Try this ----------
const TRY = [
  () => { set(1000, Math.round(p * 100), N, false, 0); runAtOnce(100); panel(); drawAll(); },
  () => set(25, 52, 1000000, false, 200),
  () => { set(4000, 52, 1000000, false, 200); },
  () => set(1000, 52, 10000, false, 200),
  () => set(4000, 52, 1000000, true, 100),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); runAtOnce(40); panel(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe($('stage'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Run 100 polls of 1,000 people each. About how many of the 100 margins of error will catch the true share?', options: [
    { label: 'All 100', why: 'The margin is chosen to catch the truth in 95 polls out of 100, not in every one.' },
    { label: 'About 95', right: true, why: 'That is how the margin is chosen: wide enough for 95 polls in 100. About 5 miss by bad luck alone.' },
    { label: 'About 50', why: 'A margin that missed half the time would be of little use. It is made wide enough for 95 in 100.' }] },
  { prompt: 'The true share of Blue voters is 52 %. Could a poll of only 25 people say that Blue is losing?', options: [
    { label: 'Easily', right: true, why: 'With 25 people the results wobble by about 10 points either way, so plenty of polls land below 50 %.' },
    { label: 'Hardly ever', why: 'That is true of 1,000 people. With 25 the results wobble by about 10 points either way.' },
    { label: 'Never, if the people are picked at random', why: 'Random picking is what makes the wobble. With 25 people it is about 10 points either way.' }] },
  { prompt: 'A poll of 1,000 people has a margin of about 3.1 points. Ask 4,000 people instead and the margin is about…', options: [
    { label: '0.8 points, a quarter', why: 'That would need 16 times the people. The margin shrinks like 1 ÷ √n, and √4 = 2.' },
    { label: '1.5 points, half', right: true, why: 'n sits under a square root: 4 times the people, √4 = 2, half the margin.' },
    { label: '3.1 points, no change', why: 'More people do help, only slowly: 4 times the people halves the margin.' }] },
  { prompt: 'Ask 1,000 people in a town of 10,000, and 1,000 people in a country of 330 million. Which pile of results is narrower?', options: [
    { label: 'The town’s, by a lot', why: 'Only by about 5 %, because 1,000 is a tenth of the town. You can hardly see it.' },
    { label: 'They look the same', right: true, why: 'The wobble is set by how many you ask. Each person picked is a fresh draw from the same mix, big place or small.' },
    { label: 'The country’s', why: 'A bigger population does not steady a poll. What counts is the number of people asked.' }] },
  { prompt: 'The polls now reach only people with a phone, who lean away from Blue, 4,000 at a time. The pile of results will be…', options: [
    { label: 'narrow, around the true 52 %', why: 'Narrow, yes: 4,000 is a lot. But it is a fair sample of phone owners, who vote differently.' },
    { label: 'narrow, but in the wrong place', right: true, why: 'Many people make the wobble small. They do nothing about who was left out.' },
    { label: 'wide', why: 'With 4,000 people the wobble is small. The trouble is where the pile sits.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from sampling.rs.
{
  const r = (v, d) => Math.round(v * 10 ** d) / 10 ** d;
  const z = r(sampling_z(0.95), 2);
  const poll = (p, n) => { const se = sampling_se(p, n, 0); return { one: r(sampling_person_sd(p), 4), root: Math.sqrt(n), se: r(se, 5), moe: r(z * se * 100, 2), lo: r((p - z * se) * 100, 2), hi: r((p + z * se) * 100, 2) }; };
  const A = poll(0.5, 400), B = poll(0.5, 1600), C = poll(0.2, 100);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'A poll asks 400 people and 50 % say yes. What is its margin of error?', steps: [
      { text: 'The spread of one person’s answer, √(p̂·(1 − p̂)) = √(0.5 × 0.5) =', answer: A.one, explain: 'The pollster puts the poll’s own share p̂ in for p. Near 50 % one answer’s spread is as big as it can be.' },
      { text: 'Divide by √n = √400 = 20. The standard error is 0.5 ÷ 20 =', answer: A.se, explain: 'The spread of the poll’s result from poll to poll: 2.5 points.' },
      { text: `95 polls in 100 land within ${z} spreads. The margin of error is ${z} × 2.5 points =`, answer: A.moe, unit: 'points', explain: `So the poll reports 50 % ± ${A.moe} points: from ${A.lo} % to ${A.hi} %.` }] },
    { kind: 'completion', title: 'The same poll with 1,600 people, 50 % yes', intro: 'The first step is done. You find the standard error and the margin. A calculator is fine.', steps: [
      { text: 'The spread of one person’s answer, √(0.5 × 0.5) =', answer: B.one, given: true },
      { text: 'The standard error, as a number from 0 to 1:', answer: B.se, tol: 0.0006, hint: 'Divide 0.5 by √n. √1600 = 40.', explain: '0.5 ÷ 40: a spread of 1.25 points.' },
      { text: 'The margin of error:', answer: B.moe, unit: 'points', tol: 0.06, hint: `${z} × the standard error, written in points (0.01 is 1 point).`, explain: `${z} × 1.25 points. Four times the 400 people of the first poll, and half its margin of ${A.moe} points.` }] },
    { kind: 'independent', title: 'A poll asks 100 people and 20 % say yes', intro: 'All four answers are yours. Write 20 % as 0.2.', steps: [
      { text: 'The spread of one person’s answer:', answer: C.one, tol: 0.005, hint: '√(p̂·(1 − p̂)) with p̂ = 0.2.', explain: '√(0.2 × 0.8) = √0.16. Away from 50 % one answer spreads a little less than 0.5.' },
      { text: 'The standard error, as a number from 0 to 1:', answer: C.se, tol: 0.001, hint: 'Divide one answer’s spread by √n = √100.', explain: '0.4 ÷ 10: a spread of 4 points.' },
      { text: 'The margin of error:', answer: C.moe, unit: 'points', tol: 0.2, hint: `${z} × the standard error, written in points.`, explain: `${z} × 4 points. A poll of 100 is a rough one.` },
      { text: 'The lowest share the interval reaches:', answer: C.lo, unit: '%', tol: 0.25, hint: 'The poll’s 20 % minus the margin.', explain: `The poll says 20 % ± ${C.moe} points: from ${C.lo} % to ${C.hi} %.` }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the sliders, the population, the phone box and the buttons are shared as controls;
// the polls run so far are handed over too, so everyone sees the same pile. Step 2's Back and Next are buttons, so
// they are shared too; the poll being asked right now is each person's own.
share(() => ({ shares: shares.slice(-3000) }), s => {
  const v = nums(s?.shares, 3000);
  if (!v || v.some(x => x < 0 || x > 1)) return;
  shares = v.map(x => Math.round(x * n) / n); cur = null; panel(); drawAll();
});
