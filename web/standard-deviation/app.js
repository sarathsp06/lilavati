// Standard deviation: two archers' arrows on a line, each distance to the mean squared into a real square, the
// average square (the variance) and its side (the standard deviation).
// Maths: pkg/lilavati.js (spread.rs; the bell curve's points from galton.rs). The step figures follow the arrows
// of the archer picked above them: the signed distances laid end to end and cancelling, the squares against the
// plain distances, the squares melting into equal ones (the variance), that square's side laid on the line (the
// SD), the 68–95–99.7 bands on real data, and (Going further) every sample of two divided by n and by n − 1.
import init, { spread_stats, spread_devs, spread_shoot, spread_within, spread_samples, galton_bell } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const COL = ['#0f766e', '#c2410c'], FILL = ['rgba(15,118,110,', 'rgba(194,65,12,'], NAME = ['Asha', 'Bo'];
const SDC = '#7e22ce', SDF = 'rgba(126,34,206,', INK = '#1c1917', INK2 = '#57534e', LINE = '#d6d3d1';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const arr = a => Array.from(a);
const num = (v, d = 2) => Number.isFinite(v) ? String(+v.toFixed(d)).replace('-', '−') : '–';
const sgn = (v, d = 2) => (v > 1e-9 ? '+' : '') + num(Math.abs(v) < 1e-9 ? 0 : v, d);
const N = 6, LIM = 10;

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
const fontPx = g => +(/(\d+(?:\.\d+)?)px/.exec(g.font) || [0, 14])[1];
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
// text on a white box, kept inside the canvas
function tag(g, s, x, y, col, size, z, align = 'left', weight = 700) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, f = fontPx(g);
  let lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  lx = clamp(lx, 4, g.canvas.width - w - 4);
  g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(lx - 4, y - f * 0.95, w + 8, f * 1.3);
  text(g, s, lx, y, col, size, z, weight, 'left');
  return w;
}
const dot = (g, x, y, r, col, ring = '#fff') => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (ring) { g.strokeStyle = ring; g.lineWidth = 2; g.stroke(); } };
function dashed(g, x0, y0, x1, y1, col = INK, wd = 1.5) { g.strokeStyle = col; g.lineWidth = wd; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }
function arrowLine(g, x0, y, x1, col, wd = 3) {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
  if (Math.abs(x1 - x0) < 4) return;
  const d = Math.sign(x1 - x0), hl = Math.min(10, Math.abs(x1 - x0) * 0.6);
  g.beginPath(); g.moveTo(x1 + d * 2, y); g.lineTo(x1 - d * hl, y - 6); g.lineTo(x1 - d * hl, y + 6); g.closePath(); g.fill();
}

// ---------- the arrows ----------
const START = [[-3, -1.5, -0.5, 1, 1.5, 2.5], [-8, -4.5, -1, 2, 4.5, 7]];
let arrows = START.map(a => [...a]);
let stats = [], devs = [];
function compute() {
  stats = arrows.map(a => arr(spread_stats(a)));     // [n, mean, Σd, mean |d|, variance, SD, sample var, sample SD]
  devs = arrows.map(a => arr(spread_devs(a)));
}
const who = () => (+$('who').value === 0 ? 0 : 1);

// ---------- Play: the two archers ----------
// one shared line in centimetres; Asha's squares rise above her line, Bo's hang below his
const X0 = 320, S = 27, YA = 312, YB = 432, PX = 630;
const X = v => X0 + v * S;
const intro = { t0: -99 };
let hot = null, drag = null, cycleT0 = 0;
function introAt(sec) { return still ? 99 : sec - intro.t0; }
function drawStage(sec = performance.now() / 1000) {
  const [g, w, h, z] = fig('stage');
  const ti = introAt(sec), showSq = $('sq').checked;
  // the band between the lines: centimetres from the bullseye
  const tick = z > 1.4 ? 5 : 2;
  g.fillStyle = '#faf8f4'; g.fillRect(0, YA, 600, YB - YA);
  for (let v = -LIM; v <= LIM; v += tick) {
    const lab = v === 0 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v);
    g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(X(v), YA); g.lineTo(X(v), YA + 6); g.moveTo(X(v), YB); g.lineTo(X(v), YB - 6); g.stroke();
    text(g, lab, X(v), (YA + YB) / 2 - 4 * z, v === 0 ? INK : INK2, 14, z, v === 0 ? 800 : 600, 'center');
  }
  text(g, 'bullseye · cm left (−) or right (+)', X(0), (YA + YB) / 2 + 22 * z, INK2, 11, z, 600, 'center');
  // which arrow is lit: the dragged or hovered one, else one after another
  let lit = drag || hot;
  if (!lit && ti > 3.6 && !still) { const k = Math.floor((sec - cycleT0) / 1.8) % (2 * N); lit = { a: k < N ? 0 : 1, i: k % N }; }
  for (const a of [0, 1]) {
    const up = a === 0, base = up ? YA : YB, dir = up ? -1 : 1, [, mean, , , vr, sd] = stats[a];
    // the line itself
    g.strokeStyle = INK2; g.lineWidth = 2; g.beginPath(); g.moveTo(X(-LIM) - 10, base); g.lineTo(X(LIM) + 10, base); g.stroke();
    text(g, NAME[a], 8, up ? base - 10 : base + 22 * z, COL[a], 16, z, 800);
    const grow = ease((ti - 1.7) / 0.9), mShow = ease((ti - 1.3) / 0.4);
    // the squares, one per arrow, side = its distance to the mean
    if (showSq && grow > 0) {
      devs[a].forEach((d, i) => {
        const side = Math.abs(d) * S * grow, x0 = Math.min(X(mean), X(mean + d));
        const on = lit && lit.a === a && lit.i === i;
        g.fillStyle = FILL[a] + (on ? '.28)' : '.08)'); g.fillRect(x0, up ? base - side : base, side, side);
        g.strokeStyle = FILL[a] + (on ? '1)' : '.5)'); g.lineWidth = on ? 2.5 : 1.2; g.strokeRect(x0, up ? base - side : base, side, side);
      });
    }
    // mean ± SD band on the line, and the mean
    if (mShow > 0) {
      g.globalAlpha = mShow;
      if (grow >= 1 && sd > 0) { g.fillStyle = SDF + '.35)'; g.fillRect(X(mean - sd), base - 5, 2 * sd * S, 10); }
      dashed(g, X(mean), up ? 40 : YB - 8, X(mean), up ? YA + 8 : h - 34, INK, 1.6);
      tag(g, `mean ${num(mean, 1)}`, X(mean), up ? 34 : h - 12, INK, 13, z, 'center');
      g.globalAlpha = 1;
    }
    // the arrows
    arrows[a].forEach((v, i) => {
      const land = ease((ti - 0.12 * (2 * i + a)) / 0.45);
      if (land <= 0) return;
      const y = lerp(up ? 30 : h - 30, base, land), on = lit && lit.a === a && lit.i === i;
      g.globalAlpha = clamp(land * 2);
      dot(g, X(v), y, on ? 11 : 8.5, COL[a]);
      g.globalAlpha = 1;
    });
    // the lit arrow's sum
    if (lit && lit.a === a && grow >= 1) {
      const d = devs[a][lit.i], side = Math.abs(d) * S, cx = X(mean + d / 2);
      const s = `${sgn(d, 2)} cm → ${num(d * d, 2)} cm²`;
      const y = up ? clamp(base - side - 10, 62 * 1, base - 30) : clamp(base + side + 22 * z, base + 40, h - 44);
      if (showSq) tag(g, s, cx, y, COL[a], 14, z, 'center');
      else tag(g, `${sgn(d, 2)} cm`, X(arrows[a][lit.i]), up ? base - 18 : base + 28 * z, COL[a], 14, z, 'center');
    }
    // the average square and its side, on the right
    const ag = ease((ti - 2.6) / 0.6);
    if (ag > 0) {
      const side = sd * S * ag;
      g.fillStyle = SDF + '.18)'; g.fillRect(PX, up ? base - side : base, side, side);
      g.strokeStyle = SDC; g.lineWidth = 2; g.strokeRect(PX, up ? base - side : base, side, side);
      g.lineWidth = 5; g.beginPath(); g.moveTo(PX, base); g.lineTo(PX + side, base); g.stroke();
      text(g, 'average square', PX, up ? 34 : h - 12, SDC, 14, z, 800);
      const area = `${num(vr, 1)} cm²`, aw = textW(g, area, 14, z, 700);
      if (side > aw + 12 && side > 30 * z) text(g, area, PX + side / 2, (up ? base - side / 2 : base + side / 2) + 5 * z, SDC, 14, z, 700, 'center');
      else text(g, area, PX + side + 8, (up ? base - side / 2 : base + side / 2) + 5 * z, SDC, 14, z, 700);
      text(g, `side = SD = ${num(sd, 2)} cm`, PX, up ? base + 20 * z : base - 10, SDC, 14, z, 800);
    }
  }
}
function panel() {
  for (const a of [0, 1]) {
    const k = 'AB'[a], [, mean, sd0, mad, vr, sd] = stats[a];
    $('m' + k).textContent = num(mean); $('d' + k).textContent = num(Math.abs(sd0) < 1e-9 ? 0 : sd0 / N);
    $('a' + k).textContent = num(mad); $('v' + k).textContent = num(vr); $('s' + k).textContent = num(sd);
  }
  const [mA, mB] = [stats[0][1], stats[1][1]], [sA, sB] = [stats[0][5], stats[1][5]];
  const same = Math.abs(mA - mB) < 0.05;
  $('say').innerHTML = (same ? `Both archers average out at <b>${num(mA, 1)}</b> cm. ` : `Asha averages <b>${num(mA, 1)}</b> cm, Bo <b>${num(mB, 1)}</b> cm. `)
    + `A typical miss from the mean: Asha <b>${num(sA, 1)}</b> cm, Bo <b>${num(sB, 1)}</b> cm.`;
  symbols();
}

// ---------- step 1: the signed distances cancel ----------
function ex1(sec) {
  const [g, w, , z] = fig('ex1');
  const a = who(), d = devs[a], mean = stats[a][1], n = d.length;
  const cum = [0]; d.forEach(v => cum.push(cum[cum.length - 1] + v));
  const span = Math.max(...d.map(Math.abs), ...cum.map(Math.abs), 1);
  const s = Math.min(26, 270 / span), cx = 320, Xd = v => cx + v * s;
  const STEP = 0.8, dur = 1.4 + n * STEP + 3.2, tt = still ? dur : sec % dur;
  // the arrows on their line, the mean, each distance on its own row
  const ly = 58, RY = 84, RS = 22;
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Xd(-span) - 6, ly); g.lineTo(Xd(span) + 6, ly); g.stroke();
  dashed(g, cx, 32, cx, RY + (n - 1) * RS + 8);
  tag(g, `mean ${num(mean, 2)} cm`, cx, 24, INK, 13, z, 'center');
  text(g, `${NAME[a]}'s arrows`, 6, ly - 12, COL[a], 13, z, 800);
  d.forEach(v => dot(g, Xd(v), ly, 7, COL[a]));
  d.forEach((v, i) => {
    const y = RY + i * RS;
    arrowLine(g, cx, y, Xd(v), COL[a], 3);
    text(g, `${sgn(v, 2)}`, Xd(v) + (v >= 0 ? 8 : -8), y + 5 * Math.min(z, 1.3), COL[a], 13, z, 700, v >= 0 ? 'left' : 'right');
  });
  // laid end to end along a second line
  const by = 318, k = clamp(Math.floor((tt - 1.4) / STEP), -1, n), part = clamp((tt - 1.4 - Math.max(k, 0) * STEP) / (STEP * 0.7));
  text(g, 'the same distances, end to end', 6, 232, INK2, 12, z, 700);
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Xd(-span) - 6, by); g.lineTo(Xd(span) + 6, by); g.stroke();
  g.beginPath(); g.moveTo(cx, by - 6); g.lineTo(cx, by + 6); g.stroke();
  text(g, '0', cx, by + 20 * Math.min(z, 1.3), INK, 13, z, 700, 'center');
  let tip = 0;
  for (let i = 0; i < n; i++) {
    if (i > k) break;
    const f = i < k ? 1 : ease(part), y = by - 64 + i * 9;
    const x1 = lerp(cum[i], cum[i + 1], f);
    arrowLine(g, Xd(cum[i]), y, Xd(x1), COL[a], 3);
    tip = x1;
  }
  if (k >= 0) {
    dot(g, Xd(tip), by, 6, INK, null);
    const done = k >= n;
    const s1 = done ? `total 0 cm, so the average distance is 0 ÷ ${n} = 0` : `running total: ${sgn(Math.round(tip * 10) / 10, 1)} cm`;
    tag(g, s1, done ? cx : Xd(tip), 378, done ? INK : INK2, 14, z, 'center');
  }
  const parts = d.map(v => sgn(v, 2)).join(' ');
  $('cap1').textContent = `${NAME[a]}'s mean is ${num(mean, 2)} cm. Distances: ${parts}. Laid end to end they come back to 0, whatever the arrows: the mean is where they balance.`;
}

// ---------- step 2: plain distances against squares ----------
function ex2(sec) {
  const [g, w, , z] = fig('ex2');
  const a = who(), d = devs[a], n = d.length, ab = d.map(Math.abs), sq = d.map(v => v * v);
  const sumA = ab.reduce((p, v) => p + v, 0), sumS = sq.reduce((p, v) => p + v, 0), big = ab.indexOf(Math.max(...ab));
  const tt = still ? 9 : sec % 9, rise = ease((tt - 1) / 1.2), bars = ease((tt - 2.6) / 0.9);
  const GAP = 10, base = 214;
  if (sumA < 1e-9) { text(g, 'All the arrows are on one spot: every distance is 0.', 20, 200, INK2, 15, z); $('cap2').textContent = 'No distances, no squares.'; return; }
  const s = Math.min((600 - GAP * (n - 1)) / sumA, 168 / Math.max(...ab));
  let x = 20 + (600 - GAP * (n - 1) - sumA * s) / 2;
  text(g, 'each distance (signs dropped) and its square', 6, 22, INK2, 13, z, 700);
  g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(14, base); g.lineTo(626, base); g.stroke();
  ab.forEach((v, i) => {
    const side = v * s, hgt = Math.max(side * rise, 3), on = i === big;
    g.fillStyle = FILL[a] + (on ? '.30)' : '.12)'); g.fillRect(x, base - hgt, side, hgt);
    g.strokeStyle = COL[a]; g.lineWidth = on ? 2.5 : 1.3; g.strokeRect(x, base - hgt, side, hgt);
    const l1 = num(v, 2), l2 = num(sq[i], 2);
    if (textW(g, l1, 13, z) < side + GAP - 2) text(g, l1, x + side / 2, base + 18 * Math.min(z, 1.3), INK2, 13, z, 600, 'center');
    if (rise > 0.9 && textW(g, l2, 13, z, 700) < side + GAP - 2) text(g, l2, x + side / 2, base - side - 6, COL[a], 13, z, 700, 'center');
    x += side + GAP;
  });
  text(g, 'cm', 626, base + 18 * Math.min(z, 1.3), INK2, 12, z, 600, 'right');
  // shares of the two totals
  const bar = (y, vals, tot, label) => {
    const W = 600, p = `${Math.round(100 * vals[big] / tot)} %`, pw = W * vals[big] / tot, fits = textW(g, p, 13, z, 800) < pw - 6;
    text(g, bars >= 1 && !fits ? `${label}: biggest miss ${p}` : label, 20, y - 8, INK, 13, z, 700);
    let bx = 20;
    vals.forEach((v, i) => {
      const bw = W * v / tot * bars;
      g.fillStyle = i === big ? COL[a] : (i % 2 ? '#e7e5e4' : '#d6d3d1'); g.fillRect(bx, y, bw, 24);
      bx += bw;
    });
    const x0 = 20 + W * vals.slice(0, big).reduce((q, v) => q + v, 0) / tot;
    if (bars >= 1 && fits) text(g, p, x0 + pw / 2, y + 18, '#fff', 13, z, 800, 'center');
  };
  bar(272, ab, sumA, `share of the distances (total ${num(sumA, 2)} cm)`);
  bar(334, sq, sumS, `share of the squares (total ${num(sumS, 2)} cm²)`);
  if (bars >= 1) text(g, 'twice as far: 2 × the distance, but 4 × the square', 20, 386, INK2, 13, z, 700);
  const pA = Math.round(100 * ab[big] / sumA), pS = Math.round(100 * sq[big] / sumS);
  $('cap2').textContent = `${NAME[a]}'s biggest miss, ${num(ab[big], 1)} cm, is ${pA} % of the plain distances but ${pS} % of the squares (${num(sq[big], 2)} of ${num(sumS, 2)} cm²). Mean absolute deviation: ${num(sumA, 2)} ÷ ${n} = ${num(sumA / n, 2)} cm.`;
}

// ---------- step 3: the squares melt into equal ones ----------
function ex3(sec) {
  const [g, w, , z] = fig('ex3');
  const a = who(), d = devs[a], n = d.length, ab = d.map(Math.abs), sq = d.map(v => v * v), [, , , , vr, sd] = stats[a];
  const sumA = ab.reduce((p, v) => p + v, 0), sumS = sq.reduce((p, v) => p + v, 0);
  if (sumS < 1e-9) { text(g, 'No spread: every square has area 0, so the variance is 0.', 20, 200, INK2, 15, z); $('cap3').textContent = 'Variance 0.'; return; }
  const tt = still ? 9 : sec % 9, melt = ease((tt - 2) / 2), end = tt > 4.3 || still;
  const GAP = 10, base = 316;
  const s = Math.min((600 - GAP * (n - 1)) / sumA, (600 - GAP * (n - 1)) / (n * sd), 200 / Math.max(...ab));
  let x0 = 20 + (600 - GAP * (n - 1) - sumA * s) / 2;
  const x1 = 20 + (600 - GAP * (n - 1) - n * sd * s) / 2, eq = sd * s;
  ab.forEach((v, i) => {
    const sideA = v * s, side = lerp(sideA, eq, melt), x = lerp(x0, x1 + i * (eq + GAP), melt);
    const hero = end && i === 0;
    g.fillStyle = hero ? SDF + '.30)' : melt > 0.5 ? SDF + '.10)' : FILL[a] + '.14)'; g.fillRect(x, base - side, side, side);
    g.strokeStyle = hero || melt > 0.5 ? SDC : COL[a]; g.lineWidth = hero ? 3 : 1.4; g.strokeRect(x, base - side, side, side);
    if (melt === 0) { const l = num(sq[i], 2); if (textW(g, l, 13, z, 700) < sideA + GAP - 2) text(g, l, x + sideA / 2, base - sideA - 6, COL[a], 13, z, 700, 'center'); }
    x0 += sideA + GAP;
  });
  g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(14, base); g.lineTo(626, base); g.stroke();
  const terms = sq.map(v => num(v, 2)).join(' + ');
  tag(g, `total area: ${terms} = ${num(sumS, 2)} cm²`, 8, 26, INK, 14, z, 'left');
  if (tt > 1.5 || still) tag(g, `shared by ${n} arrows: ${num(sumS, 2)} ÷ ${n} = ${num(vr, 2)} cm² each`, 8, 54, SDC, 14, z, 'left');
  if (end) {
    tag(g, 'variance', x1 + eq / 2, base - eq - 32 * Math.min(z, 1.3), SDC, 14, z, 'center', 800);
    tag(g, `${num(vr, 2)} cm²`, x1 + eq / 2, base - eq - 10, SDC, 14, z, 'center', 800);
  }
  $('cap3').textContent = `${NAME[a]}'s ${n} squares have a total area of ${num(sumS, 2)} cm². Shared out equally, each arrow gets ${num(vr, 2)} cm²: that average square is the variance.`;
}

// ---------- step 4: the side of the average square, laid on the line ----------
function ex4(sec) {
  const [g, w, , z] = fig('ex4');
  const a = who(), xs = arrows[a], [, mean, , , vr, sd] = stats[a];
  const span = Math.max(...devs[a].map(Math.abs), sd, 0.5) * 1.12, s = Math.min(280 / span, 196 / Math.max(sd, 0.01)), cx = 320, Xd = v => cx + (v - mean) * s;
  const tt = still ? 10 : sec % 10, lift = ease((tt - 1.4) / 1.4), flip = ease((tt - 3) / 0.8), band = ease((tt - 4) / 0.6);
  const side = sd * s, SX = 40, SY = 30, ly = 284;
  // the average square, drawn to the same scale as the line
  g.fillStyle = SDF + '.15)'; g.fillRect(SX, SY, side, side); g.strokeStyle = SDC; g.lineWidth = 2; g.strokeRect(SX, SY, side, side);
  const area = `${num(vr, 2)} cm²`;
  if (side > textW(g, area, 14, z, 700) + 10) text(g, area, SX + side / 2, SY + side / 2 + 5, SDC, 14, z, 700, 'center');
  tag(g, `average square: ${area}`, SX + side + 14, SY + 18, SDC, 14, z, 'left');
  tag(g, `side = √${num(vr, 2)} = ${num(sd, 2)} cm`, SX + side + 14, SY + 18 + 28 * Math.min(z, 1.4), SDC, 14, z, 'left');
  // the line with the arrows
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Xd(mean - span), ly); g.lineTo(Xd(mean + span), ly); g.stroke();
  dashed(g, cx, ly - 46, cx, ly + 10);
  // the band
  if (band > 0) { g.fillStyle = SDF + (0.16 * band).toFixed(3) + ')'; g.fillRect(Xd(mean - sd), ly - 40, 2 * side, 50); }
  // the side slides down onto the line, then a copy flips to the left
  const sx = lerp(SX, cx, lift), sy = lerp(SY + side, ly - 10, lift);
  g.strokeStyle = SDC; g.lineWidth = 5; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + side, sy); g.stroke();
  if (flip > 0) { g.beginPath(); g.moveTo(cx, ly - 10); g.lineTo(cx - side * flip, ly - 10); g.stroke(); }
  let inside = 0;
  xs.forEach(v => {
    const ok = Math.abs(v - mean) <= sd + 1e-9; if (ok) inside++;
    if (band > 0 && !ok) dot(g, Xd(v), ly, 7, '#fff', COL[a]); else dot(g, Xd(v), ly, 7, COL[a]);
    if (band > 0 && !ok) { g.strokeStyle = COL[a]; g.lineWidth = 2.5; g.beginPath(); g.arc(Xd(v), ly, 7, 0, 7); g.stroke(); }
  });
  tag(g, `mean ${num(mean, 2)}`, cx, ly - 52, INK, 13, z, 'center');
  if (flip >= 1 && side > 2) {
    const zz = Math.min(z, 1.35);
    text(g, `${num(mean - sd, 2)}`, Xd(mean - sd), ly + 30 * zz, SDC, 13, z, 700, 'center');
    text(g, `${num(mean + sd, 2)}`, Xd(mean + sd), ly + 30 * zz, SDC, 13, z, 700, 'center');
    text(g, 'mean − SD', Xd(mean - sd), ly + 52 * zz, SDC, 12, z, 600, 'center');
    text(g, 'mean + SD', Xd(mean + sd), ly + 52 * zz, SDC, 12, z, 600, 'center');
  }
  if (band >= 1) tag(g, `${inside} of ${xs.length} arrows within one SD of the mean`, cx, 390, INK, 14, z, 'center');
  const o = 1 - a;
  $('cap4').textContent = `${NAME[a]}: the side of the ${num(vr, 2)} cm² square is √${num(vr, 2)} = ${num(sd, 2)} cm. Laid either side of the mean it covers ${inside} of the ${xs.length} arrows; filled dots are inside, rings outside. (${NAME[o]}'s standard deviation: ${num(stats[o][5], 2)} cm.)`;
}

// ---------- step 5: the 68–95–99.7 rule on real data ----------
// Our World in Data, from Jelenkovic et al. (2016), people born 1980–1994; IQ tests are scaled to 100 and 15
const BELL = {
  men: { mu: 178.4, sd: 7.59, unit: 'cm', d: 1, name: "men's heights" },
  women: { mu: 164.7, sd: 7.07, unit: 'cm', d: 1, name: "women's heights" },
  iq: { mu: 100, sd: 15, unit: '', d: 0, name: 'IQ scores' },
};
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  const B = BELL[$('bellData').value] || BELL.men, { mu, sd, unit } = B;
  const L = 30, R = 610, T = 56, BY = 200, lo = mu - 3.6 * sd, hi = mu + 3.6 * sd, Xb = x => L + (x - lo) / (hi - lo) * (R - L);
  const pts = arr(galton_bell(mu, sd, lo, hi, 300)), peak = 1 / (sd * Math.sqrt(2 * Math.PI)), Yb = v => BY - (BY - T) * v / peak;
  const tt = still ? 9 : sec % 9, show = [1, 2, 3].map(k => ease((tt - 0.4 - (k - 1) * 1.4) / 0.7));
  const shade = (k, alpha) => {
    g.fillStyle = SDF + alpha + ')'; g.beginPath(); g.moveTo(Xb(mu - k * sd), BY);
    for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i] - mu) <= k * sd) g.lineTo(Xb(pts[i]), Yb(pts[i + 1]));
    g.lineTo(Xb(mu + k * sd), BY); g.closePath(); g.fill();
  };
  for (const k of [3, 2, 1]) if (show[k - 1] > 0) shade(k, (0.12 * show[k - 1]).toFixed(3));
  g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](Xb(pts[i]), Yb(pts[i + 1]));
  g.stroke();
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, BY); g.lineTo(R, BY); g.stroke();
  const f = v => v.toFixed(B.d);
  for (let k = -3; k <= 3; k++) {
    const x = Xb(mu + k * sd);
    g.strokeStyle = INK2; g.lineWidth = 1; g.beginPath(); g.moveTo(x, BY); g.lineTo(x, BY + 5); g.stroke();
    if (k) dashed(g, x, BY, x, Yb(peak * Math.exp(-k * k / 2)), 'rgba(28,25,23,.35)', 1);
    if (Math.abs(k) < 3 || z < 1.3) text(g, f(mu + k * sd), x, BY + 20, k ? INK2 : INK, 12, z, k ? 600 : 800, 'center');
  }
  tag(g, `${B.name}: mean ${f(mu)}${unit ? ' ' + unit : ''}, SD ${num(sd, 2)}${unit ? ' ' + unit : ''}`, 6, 24, INK, 14, z, 'left');
  // a bracket for each band, with its share
  [1, 2, 3].forEach(k => {
    if (show[k - 1] <= 0) return;
    const y = 250 + (k - 1) * 50, x0 = Xb(mu - k * sd), x1 = Xb(mu + k * sd);
    g.globalAlpha = show[k - 1];
    g.strokeStyle = SDC; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y - 7); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 7); g.stroke();
    const share = spread_within(k), p = k === 3 ? (share * 100).toFixed(1) : Math.round(share * 100);
    tag(g, `${p} % within ${k} SD: ${f(mu - k * sd)} to ${f(mu + k * sd)}${unit ? ' ' + unit : ''}`, (x0 + x1) / 2, y + 26, SDC, 13, z, 'center');
    g.globalAlpha = 1;
  });
  const src = B === BELL.iq ? 'IQ tests are scaled so the mean is 100 and the SD is 15.' : 'Heights from Our World in Data (Jelenkovic et al. 2016), adults born 1980–1994.';
  $('cap5').textContent = `${src} Shares of the bell curve within 1, 2 and 3 SD: ${(spread_within(1) * 100).toFixed(2)} %, ${(spread_within(2) * 100).toFixed(2)} %, ${(spread_within(3) * 100).toFixed(2)} %.`;
}

// ---------- going further: dividing a sample by n and by n − 1 ----------
function ex6(sec) {
  const [g, w, , z] = fig('ex6');
  const a = who(), v = arr(spread_samples(arrows[a], 2)), m = v.length / 2, vr = stats[a][4];
  const byN = [], byN1 = []; for (let i = 0; i < m; i++) { byN.push(v[2 * i]); byN1.push(v[2 * i + 1]); }
  const avgN = byN.reduce((p, q) => p + q, 0) / m, avgN1 = byN1.reduce((p, q) => p + q, 0) / m;
  const top = Math.max(...byN1, vr, 1) * 1.04, L = 30, R = 610, Xs = x => L + x / top * (R - L);
  const tt = still ? 9 : sec % 9, shown = still ? m : Math.floor(clamp((tt - 0.3) / 2.6) * m), avgOn = ease((tt - 3.2) / 0.6);
  const rows = [[byN, avgN, 150, 'divide by n = 2'], [byN1, avgN1, 300, 'divide by n − 1 = 1']];
  dashed(g, Xs(vr), 28, Xs(vr), 312, SDC, 2);
  tag(g, `true variance of all ${arrows[a].length} arrows: ${num(vr, 2)} cm²`, Xs(vr), 20, SDC, 13, z, Xs(vr) > 400 ? 'right' : 'left');
  rows.forEach(([vals, avg, by, lab]) => {
    g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, by); g.lineTo(R, by); g.stroke();
    tag(g, lab, L, by - 96, INK, 13, z, 'left', 800);
    const stack = new Map(), r = 4.5;
    for (let i = 0; i < shown; i++) {
      const key = Math.round(Xs(vals[i]) / (2 * r)), h = stack.get(key) || 0; stack.set(key, h + 1);
      dot(g, key * 2 * r, by - r - h * 2 * r, r, COL[a], null);
    }
    if (avgOn > 0) {
      g.globalAlpha = avgOn; g.fillStyle = INK; const x = Xs(avg);
      g.beginPath(); g.moveTo(x, by + 3); g.lineTo(x - 7, by + 15); g.lineTo(x + 7, by + 15); g.closePath(); g.fill();
      tag(g, `average ${num(avg, 2)}`, x, by + 32, INK, 13, z, 'center');
      g.globalAlpha = 1;
    }
  });
  $('cap6').textContent = `All ${m} samples of 2 of ${NAME[a]}'s arrows, one dot each. Divided by 2 they average ${num(avgN, 2)} cm², half the true ${num(vr, 2)}; divided by 1 they average ${num(avgN1, 2)} cm², exactly right.`;
}

// ---------- In symbols, with the reader's numbers ----------
function symbols() {
  const a = who(), xs = arrows[a], d = devs[a], [n, mean, , , vr, sd, svar, ssd] = stats[a], f = v => num(v, 2);
  const list = xs.map(v => f(v)).join(' + ').replace(/\+ −/g, '− ');
  $('symWho').textContent = NAME[a] + "'s";
  $('f1').textContent = `x̄ = (x₁ + x₂ + … + xₙ) ÷ n = (${list}) ÷ ${n} = ${f(mean)} cm`;
  $('f2').textContent = `Σ (xᵢ − x̄) = ${d.map(v => sgn(v, 2)).join(' ')} = 0`;
  $('f3').textContent = `σ² = Σ (xᵢ − x̄)² ÷ n = (${d.map(v => f(v * v)).join(' + ')}) ÷ ${n} = ${f(vr)} cm²`;
  $('f4').textContent = `σ = √σ² = √${f(vr)} = ${f(sd)} cm`;
  $('f5').textContent = `s = √( Σ (xᵢ − x̄)² ÷ (n − 1) ) = √(${f(vr * n)} ÷ ${n - 1}) = √${f(svar)} = ${f(ssd)} cm`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage')) drawStage(sec);
  if (still) return;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](sec);
}
function changed() { compute(); panel(); drawAll(); }
function replay() { intro.t0 = performance.now() / 1000; cycleT0 = intro.t0 + 3.6; }

// ---------- dragging the arrows ----------
const cv = $('stage');
function at(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height, cv.width / r.width]; }
function pick(e) {
  const [x, y, k] = at(e), reach = 24 * Math.max(1, k * 0.7);
  let best = null, bd = Infinity;
  for (const a of [0, 1]) {
    const base = a ? YB : YA;
    if (Math.abs(y - base) > reach * 1.6) continue;
    arrows[a].forEach((v, i) => { const dd = Math.hypot(X(v) - x, (y - base) * 0.5); if (dd < reach && dd < bd) { bd = dd; best = { a, i }; } });
  }
  return best;
}
cv.addEventListener('pointerdown', e => {
  const p = pick(e); if (!p) return;
  drag = p; intro.t0 = -99; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); e.preventDefault(); drawStage();
});
cv.addEventListener('pointermove', e => {
  if (!drag) { const h = pick(e); if ((h && (!hot || h.a !== hot.a || h.i !== hot.i)) || (!h && hot)) { hot = h; drawStage(); } return; }
  const [x] = at(e);
  const v = clamp(Math.round((x - X0) / S * 2) / 2, -LIM, LIM);
  if (v !== arrows[drag.a][drag.i]) { arrows[drag.a][drag.i] = v; changed(); }
});
function drop() { if (drag) { drag = null; cv.classList.remove('drag'); cycleT0 = performance.now() / 1000; drawStage(); } }
cv.addEventListener('pointerup', drop);
cv.addEventListener('pointercancel', drop);
cv.addEventListener('pointerleave', () => { if (hot && !drag) { hot = null; drawStage(); } });

let seed = 20261204;
$('shoot').addEventListener('click', () => {
  arrows = [arr(spread_shoot(N, 1.8, LIM, seed)), arr(spread_shoot(N, 5.5, LIM, seed + 1))]; seed += 2;
  changed(); replay();
});
$('reset').addEventListener('click', () => { arrows = START.map(a => [...a]); changed(); replay(); });
$('sq').addEventListener('change', () => drawStage());
$('who').addEventListener('change', () => { panel(); drawAll(); });
$('bellData').addEventListener('change', () => ex5(performance.now() / 1000));

// ---------- Try this ----------
function flash(id) { const tr = $(id).closest('tr'); tr.classList.add('flash'); setTimeout(() => tr.classList.remove('flash'), 2200); }
const TRY = [
  () => { arrows = START.map(a => [...a]); changed(); flash('dA'); },
  () => { arrows = [START[0].slice(), START[1].slice()]; arrows[1][0] = -10; changed(); flash('vB'); },
  () => { arrows = [START[0].map(v => v + 4), START[1].slice()]; changed(); flash('sA'); },
  () => { arrows = [START[0].map(v => v * 2), START[1].slice()]; changed(); flash('vA'); },
  () => { arrows = [START[0].slice(), START[1].map(() => 2)]; changed(); flash('sB'); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { intro.t0 = -99; TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

compute(); panel(); replay(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Asha’s arrows are close together, Bo’s are scattered. For each archer, average the distances to their own mean, + to the right and − to the left. What comes out?', options: [
    { label: 'A bigger number for Bo', why: 'It would, without the signs. With them, his misses to the right cancel his misses to the left exactly.' },
    { label: '0 for both', right: true, why: 'The mean is the balance point, so the distances to the right cancel those to the left, for any archer.' },
    { label: 'A bigger number for Asha', why: 'Her arrows are the tighter ones, and with signs the distances to the mean cancel to 0 anyway.' }] },
  { prompt: 'Bo’s far-left arrow moves from −8 cm out to −10 cm. Which changes more, his mean or his average square?', options: [
    { label: 'The mean', why: 'The mean moves by 2 cm shared among 6 arrows, about 0.3 cm. The square of the biggest miss grows much more.' },
    { label: 'The average square', right: true, why: 'The biggest miss was already the biggest square, and a square grows faster than its side.' },
    { label: 'Both about the same', why: 'The mean shares the 2 cm among 6 arrows. The squares count a big miss extra.' }] },
  { prompt: 'Slide all six of Asha’s arrows 4 cm to the right. Her standard deviation will…', options: [
    { label: 'grow', why: 'Her arrows are further from the bullseye, but no further from each other or from their own mean.' },
    { label: 'stay the same', right: true, why: 'Her mean moves 4 cm with the arrows, so every distance to the mean is what it was.' },
    { label: 'shrink', why: 'Nothing got closer together: every distance to the mean is what it was.' }] },
  { prompt: 'Make Asha’s arrows twice as far apart. Every square becomes 4 times as big. Her standard deviation will be…', options: [
    { label: '4 times as big', why: 'That is the variance, the average square. The standard deviation is its side.' },
    { label: 'twice as big', right: true, why: 'The average square is 4 times as big, and a square with 4 times the area has twice the side.' },
    { label: 'the same', why: 'Every distance to the mean has doubled, so the typical distance has too.' }] },
  { prompt: 'Put all six of Bo’s arrows on one spot, 2 cm right of the bullseye. His standard deviation is…', options: [
    { label: '2 cm', why: 'That is his mean. Every arrow sits exactly on the mean, so every distance to it is 0.' },
    { label: '0', right: true, why: 'Every arrow is on the mean: no distances, no squares, no spread.' },
    { label: 'impossible to work out', why: 'It can be worked out: all the distances to the mean are 0, so it is 0.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from spread.rs.
{
  const r3 = v => Math.round(v * 1e3) / 1e3;
  const work = xs => { const s = spread_stats(new Float64Array(xs)), d = Array.from(spread_devs(new Float64Array(xs))); return { mean: s[1], devs: d, sq: d.map(v => v * v), sum: r3(d.reduce((t, v) => t + v * v, 0)), vr: r3(s[4]), sd: r3(s[5]) }; };
  const signed = v => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v);
  const A = work([2, 4, 5, 6, 8]), B = work([6, 7, 10, 13, 14]), C = work([4, 8, 10, 12, 16]);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Five seedlings grew 2, 4, 5, 6 and 8 cm', steps: [
      { text: 'The mean: (2 + 4 + 5 + 6 + 8) ÷ 5 =', answer: A.mean, unit: 'cm', explain: 'The total is 25, shared among 5.' },
      { text: `Each distance to the mean is ${A.devs.map(signed).join(', ')}. Square each one: ${A.sq.join(', ')}. Add the squares:`, answer: A.sum, unit: 'cm²', explain: 'The signs are gone: (−3)² = 9 just like 3² = 9.' },
      { text: 'Share that out among the 5 values. The variance is 20 ÷ 5 =', answer: A.vr, unit: 'cm²', explain: 'The average square. It is an area, in cm².' },
      { text: 'The side of that average square, √4, is the standard deviation:', answer: A.sd, unit: 'cm', explain: 'Back in centimetres: a typical seedling is about 2 cm from the mean of 5 cm.' }] },
    { kind: 'completion', title: 'Five parcels weigh 6, 7, 10, 13 and 14 kg', intro: 'The mean and the squares are done. You make the last two moves. A calculator is fine for the square root.', steps: [
      { text: 'The mean: (6 + 7 + 10 + 13 + 14) ÷ 5 =', answer: B.mean, unit: 'kg', given: true },
      { text: `The distances to the mean are ${B.devs.map(signed).join(', ')}. Their squares are ${B.sq.join(', ')}, which add up to`, answer: B.sum, unit: 'kg²', given: true },
      { text: 'The variance:', answer: B.vr, unit: 'kg²', hint: 'Share the total of the squares out among the 5 values.', explain: '50 ÷ 5: the average square.' },
      { text: 'The standard deviation:', answer: B.sd, unit: 'kg', tol: 0.02, hint: 'Take the square root of the variance.', explain: '√10. A typical parcel is about 3.2 kg from the mean of 10 kg.' }] },
    { kind: 'independent', title: 'Five jumps measured 4, 8, 10, 12 and 16 cm', intro: 'All four moves are yours.', steps: [
      { text: 'The mean:', answer: C.mean, unit: 'cm', hint: 'Add the five and divide by 5.', explain: 'The total is 50, shared among 5.' },
      { text: 'The squares of the five distances to the mean, added up:', answer: C.sum, unit: 'cm²', hint: 'Take each value minus the mean, square it, then add the five squares.', explain: `The distances are ${C.devs.map(signed).join(', ')} and their squares ${C.sq.join(', ')}.` },
      { text: 'The variance:', answer: C.vr, unit: 'cm²', hint: 'Share the total of the squares out among the 5 values.', explain: '80 ÷ 5.' },
      { text: 'The standard deviation:', answer: C.sd, unit: 'cm', hint: 'The side of the average square: its square root.', explain: 'These values are exactly twice the seedlings’ 2, 4, 5, 6, 8. The variance is 4 times as big (16 against 4) and the standard deviation twice (4 against 2).' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the buttons, the checkbox and the pickers are shared as controls; the arrows live
// here, so they are handed over too. The intro and the lit-arrow cycle are each person's own.
share(() => ({ arrows }), s => {
  const a = s?.arrows;
  if (!Array.isArray(a) || a.length !== 2) return;
  const got = a.map(x => nums(x, N));
  if (got.some(x => !x || x.length !== N || x.some(v => Math.abs(v) > LIM))) return;
  arrows = got.map(x => x.map(v => Math.round(v * 2) / 2)); changed();
});
