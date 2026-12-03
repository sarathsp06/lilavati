// Bayes' theorem: 1000 people take a test; the positives move into a box and a bar shows how many of them are
// ill. Maths: pkg/lilavati.js (bayes.rs). The idea figure does the same sum with five bags of sweets; the step
// figures derive the answer from the reader's three numbers: colouring in the ill, the tree that splits each
// group by the test, throwing away the negatives and stretching what is left, the curve against how common the
// illness is, and a second and third test with the last answer as the next prior.
import init, { bayes_posterior, bayes_negative, bayes_counts, bayes_after_tests, bayes_curve, bayes_crowd, bayes_sweets } from '../pkg/lilavati.js';
import { share } from '../together/share.js';

await init();
const $ = id => document.getElementById(id);
const ACC = '#0284c7', INK = '#1c1917', INK2 = '#57534e', ILL = '#dc2626', OK = '#a8b3c2', OKT = '#64748b', LEMON = '#eab308', MINT = '#16a34a';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
function pct(v) {
  const x = v * 100;
  if (!Number.isFinite(x)) return '–';
  if (x > 0 && x < 1) return `${x.toFixed(1)} %`;
  if (x > 99 && x < 100) return `${Math.min(x, 99.9).toFixed(1)} %`;
  return `${Math.round(x)} %`;
}
const pctIn = v => `${String(+(v * 100).toFixed(1))} %`;   // a setting: 0.1 %, 1 %, 90 %

// ---------- the reader's numbers ----------
const PREV = [0.1, 0.2, 0.3, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 40, 50];
const N = 1000, START = { prev: 4, sens: 90, fpr: 9 };
let p, sens, fpr, C, crowd, post, negv;
function read() {
  p = PREV[clamp(+$('prev').value | 0, 0, PREV.length - 1)] / 100;
  sens = clamp(+$('sens').value, 50, 100) / 100;
  fpr = clamp(+$('fpr').value, 0, 20) / 100;
  C = Array.from(bayes_counts(N, p, sens, fpr));
  crowd = Array.from(bayes_crowd(N, p, sens, fpr, 20261203));
  post = bayes_posterior(p, sens, fpr); negv = bayes_negative(p, sens, fpr);
}
const [ILLN, TP, FN, OKN, FP, TN] = [0, 1, 2, 3, 4, 5];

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
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.32);
  text(g, s, x, y, col, size, z, 600, align);
}
function person(g, x, y, r, ill, alpha = 1) {
  g.globalAlpha = alpha; g.fillStyle = ill ? ILL : OK;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
}
function ring(g, x, y, r, lw, alpha = 1) {
  g.globalAlpha = alpha; g.strokeStyle = INK; g.lineWidth = lw;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// ---------- the idea: five bags of sweets ----------
const IDEA_T = 8;
function ideaFig(sec = 0) {
  const [g, w, , z] = fig('ideaCanvas');
  const na = +$('na').value, ra = +$('ra').value, rb = +$('rb').value;
  $('naVal').textContent = na; $('raVal').textContent = ra; $('rbVal').textContent = rb;
  const s = Array.from(bayes_sweets(na, ra, 5 - na, rb));
  const tt = still ? 7 : sec % IDEA_T, fade = ease((tt - 1.4) / 1), fly = tt - 2.6;
  const bagX = i => 30 + i * 172, BY = 84, BW = 150, BH = 150, R = 20;
  // lemons in order, A bags first: where each one ends up in its pile
  const pileA = [], pileB = [];
  for (let i = 0; i < 5; i++) {
    const isA = i < na, lem = isA ? ra : rb;
    for (let k = 0; k < 4; k++) {
      const x = bagX(i) + 45 + (k % 2) * 60, y = BY + 48 + Math.floor(k / 2) * 58;
      if (k < lem) (isA ? pileA : pileB).push([x, y]);
    }
  }
  const slot = (j, right) => [(right ? 470 : 30) + 22 + (j % 8) * 46, 330 + Math.floor(j / 8) * 42];
  for (let i = 0; i < 5; i++) {
    const isA = i < na, x = bagX(i), lem = isA ? ra : rb;
    g.fillStyle = isA ? '#eef2ff' : '#f8fafc'; g.strokeStyle = '#94a3b8'; g.lineWidth = 2 * z * 0.6;
    rrect(g, x, BY, BW, BH, 18); g.fill(); g.stroke();
    text(g, isA ? 'A bag' : 'B bag', x + BW / 2, BY - 10, INK, 16, z, 700, 'center');
    for (let k = 0; k < 4; k++) {
      const cx = x + 45 + (k % 2) * 60, cy = BY + 48 + Math.floor(k / 2) * 58, isLemon = k < lem;
      if (isLemon) {
        // a ghost stays in the bag once the lemon has gone to its pile
        g.globalAlpha = fly > 0 ? 0.25 : 1; g.fillStyle = LEMON; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.globalAlpha = 1;
      } else {
        g.globalAlpha = 1 - 0.85 * fade; g.fillStyle = MINT; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.globalAlpha = 1;
        if (fade > 0) { g.strokeStyle = rgba(INK2, fade * 0.8); g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 14, cy - 14); g.lineTo(cx + 14, cy + 14); g.moveTo(cx + 14, cy - 14); g.lineTo(cx - 14, cy + 14); g.stroke(); }
      }
    }
  }
  // the lemons fly into two piles, one by one
  const piles = [[pileA, false], [pileB, true]];
  for (const [pile, right] of piles) pile.forEach(([x0, y0], j) => {
    const u = ease((fly - 0.08 * j) / 0.9);
    if (fly <= 0) return;
    const [x1, y1] = slot(j, right);
    g.fillStyle = LEMON; g.beginPath(); g.arc(lerp(x0, x1, u), lerp(y0, y1, u), 17, 0, 7); g.fill();
  });
  if (fly > 0) {
    text(g, `lemons from A bags: ${s[0]}`, 30, 292, INK, 17, z, 700);
    text(g, `lemons from B bags: ${s[1]}`, 470, 292, INK, 17, z, 700);
  }
  const say = tt < 1.4 ? '20 sweets, each as likely to be pulled as any other' : tt < 2.6 ? 'You pulled a lemon: cross out every mint' : s[0] + s[1] === 0 ? 'No lemons anywhere: you could not have pulled one' : `${s[0]} of the ${s[0] + s[1]} lemons are in A bags`;
  tag(g, say, w / 2, 24, INK, 17, z, 'center');
  $('ideaCap').textContent = s[0] + s[1] === 0
    ? 'There are no lemons to pull. Give the bags some lemons.'
    : `Chance the bag was an A = lemons in A bags ÷ all lemons = ${na} × ${ra} ÷ (${na} × ${ra} + ${5 - na} × ${rb}) = ${s[0]} ÷ ${s[0] + s[1]} ≈ ${pct(s[2])}`;
}

// ---------- Play: the crowd ----------
const cv = $('stage'), STAGE_T = 10;
const COLS = 40, PITCH = 12, CX0 = 30, CY0 = 66;
const BOX = { x: 540, y: 66, w: 340, h: 300 };
let t0 = performance.now() / 1000 - 6;   // start on the finished picture, then loop
const crowdXY = i => [CX0 + (i % COLS + 0.5) * PITCH, CY0 + (Math.floor(i / COLS) + 0.5) * PITCH];
function slots(np) {
  const ix = BOX.x + 14, iy = BOX.y + 44, iw = BOX.w - 28, ih = BOX.h - 54;
  const pitch = clamp(Math.sqrt(iw * ih / Math.max(np, 1)), 6, 28), cols = Math.max(1, Math.floor(iw / pitch));
  return { pitch, at: j => [ix + (j % cols + 0.5) * pitch, iy + (Math.floor(j / cols) + 0.5) * pitch] };
}
function drawStage(sec = performance.now() / 1000) {
  const [g, w, , z] = fig('stage');
  const tt = still ? 7 : ((sec - t0) % STAGE_T + STAGE_T) % STAGE_T;
  const sweep = clamp((tt - 1) / 2.2), fly = tt - 3.3, bar = ease((tt - 5) / 1);
  const np = C[TP] + C[FP], S = slots(np), rb = Math.min(S.pitch * 0.38, 8);
  // where each positive sits in the box: ill ones first
  const order = new Map(); let j = 0;
  crowd.forEach((s, i) => { if (s === 2) order.set(i, j++); });
  crowd.forEach((s, i) => { if (s === 1) order.set(i, j++); });
  // the box
  g.fillStyle = '#fafaf9'; g.strokeStyle = INK; g.lineWidth = 1.5;
  rrect(g, BOX.x, BOX.y, BOX.w, BOX.h, 14); g.fill(); g.stroke();
  text(g, fly > 0 ? `Tested positive: ${np}` : 'Tested positive', BOX.x + 14, BOX.y + 30, INK, 15, z, 700);
  // the crowd
  for (let i = 0; i < N; i++) {
    const s = crowd[i], ill = s >= 2, pos = s === 1 || s === 2, [x, y] = crowdXY(i);
    const tested = (i % COLS + 0.5) / COLS <= sweep;
    if (pos && fly > 0) {
      const k = order.get(i), u = ease((fly - 0.6 * k / Math.max(np, 1)) / 0.9), [x1, y1] = S.at(k);
      person(g, x, y, 4.2, ill, 0.18);
      const r = lerp(4.2, rb, u);
      person(g, lerp(x, x1, u), lerp(y, y1, u), r, ill);
      ring(g, lerp(x, x1, u), lerp(y, y1, u), r + 1.8, 2);
    } else {
      person(g, x, y, 4.2, ill, pos || !tested || sweep < 1 ? 1 : 0.8);
      if (pos && tested) ring(g, x, y, 6, 2);
    }
  }
  if (sweep > 0 && sweep < 1) {
    const x = CX0 + sweep * COLS * PITCH;
    g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(x, CY0 - 6); g.lineTo(x, CY0 + 25 * PITCH + 6); g.stroke();
  }
  // the answer bar: the positives, ill and healthy
  const L = 30, R = 880, BT = 404, BH = 40, share = np ? C[TP] / np : 0;
  g.fillStyle = '#f5f5f4'; g.fillRect(L, BT, R - L, BH);
  if (bar > 0) {
    const wr = (R - L) * share * bar, wg = (R - L) * (1 - share) * bar;
    g.fillStyle = ILL; g.fillRect(L, BT, wr, BH);
    g.fillStyle = OK; g.fillRect(R - wg, BT, wg, BH);
    g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(L, BT, R - L, BH);
    text(g, `${C[TP]} ill`, L, BT + BH + 6 + 16 * z, ILL, 16, z, 700);
    text(g, `${C[FP]} healthy`, R, BT + BH + 6 + 16 * z, OKT, 16, z, 700, 'right');
  } else text(g, 'the positives, ill and healthy', L + 10, BT + 27, INK2, 16, z, 600);
  if (bar > 0.6) text(g, `So a positive means ${pct(post)} ill`, w / 2, 546, ACC, 20, z, 800, 'center');
  const say = tt < 1 ? `1000 people. ${C[ILLN]} of them are ill (red).` : tt < 3.3 ? 'Everyone takes the test…' : tt < 5 ? `${np} test positive and move into the box.` : `Only ${C[TP]} of the ${np} positives are ill.`;
  text(g, say, CX0, 40, INK, 18, z, 700);
}
function panel() {
  $('pVal').textContent = pctIn(p); $('sVal').textContent = pctIn(sens); $('fVal').textContent = pctIn(fpr);
  $('cIll').textContent = C[ILLN]; $('cTP').textContent = C[TP]; $('cFN').textContent = C[FN];
  $('cOK').textContent = C[OKN]; $('cFP').textContent = C[FP]; $('cTN').textContent = C[TN];
  $('post').textContent = pct(post); $('neg').textContent = pct(negv);
  $('say').innerHTML = `A positive means <strong>${pct(post)}</strong> ill: ${C[TP]} of ${C[TP] + C[FP]} positives.`;
  // In symbols, with the reader's numbers
  const pp = sens * p + fpr * (1 - p);
  $('f3').textContent = `P(ill | +) = ${pctIn(sens)} × ${pctIn(p)} ÷ (${pctIn(sens)} × ${pctIn(p)} + ${pctIn(fpr)} × ${pctIn(1 - p)}) = ${(sens * p).toFixed(4)} ÷ ${pp.toFixed(4)} ≈ ${pct(post)}`;
  const lr = fpr > 0 ? sens / fpr : Infinity, oddsTxt = o => o >= 1 ? `${+o.toFixed(2)} to 1` : `1 to ${+(1 / o).toFixed(1)}`;
  $('f4').textContent = fpr > 0
    ? `odds after = odds before × P(+ | ill) ÷ P(+ | healthy):  ${oddsTxt(p / (1 - p))} × ${+lr.toFixed(2)} = ${oddsTxt(p / (1 - p) * lr)}`
    : 'odds after = odds before × P(+ | ill) ÷ P(+ | healthy): with no false alarms that is ÷ 0, so a positive makes you certain';
}

// ---------- step 1: colour in the ill ----------
function ex1(sec) {
  const [g, , , z] = fig('ex1');
  const tt = still ? 5 : sec % 6, k = Math.round(C[ILLN] * ease(tt / 1.8)), P = 10, X0 = 16, Y0 = 58;
  for (let i = 0; i < N; i++) person(g, X0 + (i % 40 + 0.5) * P, Y0 + (Math.floor(i / 40) + 0.5) * P, 3.6, i < k);
  tag(g, `Ill so far: ${k}`, X0, 38, ILL, 17, z);
  const RX = 440;
  text(g, '1000 people', RX, 92, INK, 17, z, 700);
  text(g, `× ${pctIn(p)}, how common`, RX, 120, INK2, 14, z, 600);
  if (tt > 1.8 || still) text(g, `= ${C[ILLN]} ill`, RX, 152, ILL, 21, z, 800);
  if (tt > 2.4 || still) {
    text(g, `1000 − ${C[ILLN]}`, RX, 204, INK, 17, z, 700);
    text(g, `= ${C[OKN]} healthy`, RX, 236, OKT, 21, z, 800);
  }
  if (tt > 3 || still) text(g, `P(ill) = ${C[ILLN]} ÷ 1000 = ${pctIn(C[ILLN] / N)}`, X0, 350, INK, 19, z, 700);
  $('cap1').textContent = `The ill are coloured in one by one until there are 1000 × ${pctIn(p)} = ${C[ILLN]} of them.`;
}

// ---------- step 2: the tree ----------
function ex2(sec) {
  const [g, w, , z] = fig('ex2');
  const tt = still ? 6 : sec % 7, g1 = ease(tt / 1), g2 = ease((tt - 1.6) / 1);
  const root = [w / 2, 52], mid = [[160, 160], [480, 160]], leaf = [[85, 300], [235, 300], [405, 300], [555, 300]];
  const branch = (a, b, u, lab, col) => {
    if (u <= 0) return;
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1] + 22); g.lineTo(lerp(a[0], b[0], u), lerp(a[1] + 22, b[1] - 26, u)); g.stroke();
    if (u > 0.6) tag(g, lab, (a[0] + b[0]) / 2, (a[1] + 22 + b[1] - 26) / 2 + 6, col, 15, z, 'center');
  };
  const node = (x, y, num, word, col, pos, show) => {
    if (!show) return;
    g.fillStyle = '#fff'; g.strokeStyle = pos ? INK : '#d6d3d1'; g.lineWidth = pos ? 3 : 1.5;
    g.setLineDash(pos === false ? [5, 4] : []); rrect(g, x - 68, y - 28, 136, 62, 10); g.fill(); g.stroke(); g.setLineDash([]);
    text(g, num, x, y + 2, col, 24, z, 800, 'center');
    text(g, word, x, y + 24, col, 14, z, 600, 'center');
  };
  branch(root, mid[0], g1, `× ${pctIn(p)}`, ILL);
  branch(root, mid[1], g1, `× ${pctIn(1 - p)}`, OKT);
  branch(mid[0], leaf[0], g2, `× ${pctIn(sens)}`, ILL);
  branch(mid[0], leaf[1], g2, `× ${pctIn(1 - sens)}`, ILL);
  branch(mid[1], leaf[2], g2, `× ${pctIn(fpr)}`, OKT);
  branch(mid[1], leaf[3], g2, `× ${pctIn(1 - fpr)}`, OKT);
  node(root[0], root[1], '1000', 'people', INK, null, true);
  node(mid[0][0], mid[0][1], String(C[ILLN]), 'ill', ILL, null, g1 >= 1);
  node(mid[1][0], mid[1][1], String(C[OKN]), 'healthy', OKT, null, g1 >= 1);
  node(leaf[0][0], leaf[0][1], String(C[TP]), 'test positive', ILL, true, g2 >= 1);
  node(leaf[1][0], leaf[1][1], String(C[FN]), 'missed', ILL, false, g2 >= 1);
  node(leaf[2][0], leaf[2][1], String(C[FP]), 'test positive', OKT, true, g2 >= 1);
  node(leaf[3][0], leaf[3][1], String(C[TN]), 'test negative', OKT, false, g2 >= 1);
  if (g2 >= 1) text(g, 'dark border: tested positive', w / 2, 385, INK2, 14, z, 600, 'center');
  $('cap2').textContent = `${C[ILLN]} × ${pctIn(sens)} ≈ ${C[TP]} ill people test positive; ${C[OKN]} × ${pctIn(fpr)} ≈ ${C[FP]} healthy people test positive too.`;
}

// ---------- step 3: throw away the negatives, stretch what is left ----------
function ex3(sec) {
  const [g, , , z] = fig('ex3');
  const tt = still ? 7 : sec % 8, cut = ease((tt - 1.2) / 1.4), grow = ease((tt - 2.9) / 1.5);
  const L = 30, R = 610, W = R - L, parts = [[C[TP], ILL, true], [C[FN], ILL, false], [C[FP], OK, true], [C[TN], OK, false]];
  const seg = (x, y, w, h, col, pos, a = 1) => {
    if (w <= 0) return;
    g.globalAlpha = a * (pos ? 1 : 0.35); g.fillStyle = col; g.fillRect(x, y, w, h); g.globalAlpha = 1;
    if (pos && a > 0.5) { g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
  };
  // all 1000 people
  text(g, `ill ${C[ILLN]}`, L, 58, ILL, 15, z, 700);
  text(g, `healthy ${C[OKN]}`, R, 58, OKT, 15, z, 700, 'right');
  let x = L;
  for (const [n, col, pos] of parts) { const wd = W * n / N; seg(x, 66, wd, 40, col, pos); x += wd; }
  text(g, 'All 1000 people (dark border: tested positive)', L, 128, INK2, 14, z, 600);
  // the copy that loses its negatives and then stretches
  const np = C[TP] + C[FP], scale = lerp(1, N / Math.max(np, 1), grow);
  x = L;
  for (const [n, col, pos] of parts) {
    const wd = W * n / N * (pos ? scale : 1 - cut);
    seg(x, 190, wd, 48, col, pos, pos ? 1 : 1 - cut);
    x += wd;
  }
  tag(g, tt < 1.2 ? 'You tested positive…' : tt < 2.8 ? 'so throw away the negatives' : grow < 1 ? 'then stretch the positives to full width' : `the ${np} positives`, L, 176, INK, 16, z);
  if (grow >= 1 || still) {
    text(g, `${C[TP]} ill`, L, 268, ILL, 18, z, 800);
    text(g, `${C[FP]} healthy`, R, 268, OKT, 18, z, 800, 'right');
    text(g, `${C[TP]} ÷ (${C[TP]} + ${C[FP]}) ≈ ${pct(C[TP] / np)} ill`, L, 322, ACC, 24, z, 800);
    text(g, `A negative: ${C[TN]} ÷ (${C[FN]} + ${C[TN]}) ≈ ${pct(C[TN] / (C[FN] + C[TN]))} healthy`, L, 362, INK2, 15, z, 600);
  }
  $('cap3').textContent = `Of the ${np} people with a positive result, ${C[TP]} are ill: about ${pct(C[TP] / np)} (exactly ${pct(post)} without rounding to whole people).`;
}

// ---------- step 4: the chance against how common the illness is ----------
const LO = 0.001, HI = 0.5;
function ex4(sec) {
  const [g, , , z] = fig('ex4');
  const L = 70, R = 610, T = 100, B = 330;
  const X = q => L + (R - L) * Math.log(q / LO) / Math.log(HI / LO), Y = v => B - (B - T) * v;
  g.fillStyle = '#fcfbf9'; g.fillRect(L, T, R - L, B - T);
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1;
  for (const q of [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 0.5]) { g.beginPath(); g.moveTo(X(q), T); g.lineTo(X(q), B); g.stroke(); text(g, String(q * 100), X(q), B + 24, INK2, 13, z, 600, 'center'); }
  for (const v of [0, 0.25, 0.5, 0.75, 1]) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); text(g, String(v * 100), L - 8, v ? Y(v) + 5 : Y(v) - 2, INK2, 13, z, 600, 'right'); }
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.strokeRect(L, T, R - L, B - T);
  text(g, 'how common the illness is (% of people, log scale)', (L + R) / 2, B + 44, INK, 14, z, 600, 'center');
  text(g, 'chance ill after a positive (%)', L, T - 10, INK, 14, z, 600);
  const pts = Array.from(bayes_curve(sens, fpr, LO, HI, 160));
  g.strokeStyle = ACC; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(pts[i]), Y(pts[i + 1]));
  g.stroke();
  // the sweeping marker and what the positives are made of there
  const u = still ? Math.log(p / LO) / Math.log(HI / LO) : (sec % 7) / 7, q = LO * (HI / LO) ** u, v = bayes_posterior(q, sens, fpr);
  const ill = N * q * sens, okp = N * (1 - q) * fpr, tot = ill + okp;
  g.strokeStyle = rgba(INK, 0.5); g.setLineDash([4, 4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(q), B); g.lineTo(X(q), Y(v)); g.stroke(); g.setLineDash([]);
  g.fillStyle = ACC; g.beginPath(); g.arc(X(q), Y(v), 6, 0, 7); g.fill();
  const n1 = x => x < 10 ? x.toFixed(1) : Math.round(x);
  text(g, `at ${pctIn(+q.toPrecision(2))}: ${n1(ill)} ill + ${n1(okp)} healthy positives per 1000`, L, 24, INK, 14, z, 600);
  const share = tot > 0 ? ill / tot : 0;
  g.fillStyle = ILL; g.fillRect(L, 34, (R - L) * share, 20); g.fillStyle = OK; g.fillRect(L + (R - L) * share, 34, (R - L) * (1 - share), 20);
  g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(L, 34, R - L, 20);
  // the reader's own setting
  const px = X(p), py = Y(post);
  g.fillStyle = INK; g.beginPath(); g.arc(px, py, 6.5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  const lab = `you: ${pctIn(p)} → ${pct(post)}`, right = px > (L + R) / 2;
  tag(g, lab, px + (right ? -12 : 12), py + (post > 0.8 ? 24 : -12), INK, 15, z, right ? 'right' : 'left');
  $('cap4').textContent = `With your test (catches ${pctIn(sens)}, flags ${pctIn(fpr)}): a positive means ${pct(bayes_posterior(0.001, sens, fpr))} when 1 in 1000 are ill, ${pct(bayes_posterior(0.1, sens, fpr))} when 1 in 10 are, ${pct(bayes_posterior(0.5, sens, fpr))} when half are.`;
}

// ---------- step 5: test again ----------
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  const chain = Array.from(bayes_after_tests(p, sens, fpr, 3)), TR = 2.2, tt = still ? 99 : sec % (3 * TR + 2.4);
  const cx = [95, 245, 395, 545], BW = 74, T = 70, B = 300, H = B - T;
  const LAB = [['before', 'any test'], ['after 1', 'positive'], ['after 2', 'positives'], ['after 3', 'positives']];
  const bar = (x, r, gr, a = 1) => {   // r, gr: heights as shares of H, from the bottom
    g.globalAlpha = a;
    g.fillStyle = ILL; g.fillRect(x - BW / 2, B - H * r, BW, H * r);
    g.fillStyle = OK; g.fillRect(x - BW / 2, B - H * (r + gr), BW, H * gr);
    g.globalAlpha = 1;
  };
  g.strokeStyle = '#d6d3d1'; g.lineWidth = 1; g.beginPath(); g.moveTo(30, B); g.lineTo(w - 30, B); g.stroke();
  for (let k = 0; k < 4; k++) {
    const done = k === 0 || tt >= k * TR;
    if (done) {
      bar(cx[k], chain[k], 1 - chain[k]);
      g.strokeStyle = INK; g.lineWidth = 1.2; g.strokeRect(cx[k] - BW / 2, T, BW, H);
      text(g, pct(chain[k]), cx[k], T - 12, ACC, 19, z, 800, 'center');
    } else if (tt > (k - 1) * TR) {
      // the previous bar, red × sens and grey × fpr, then stretched back to full height
      const u = (tt - (k - 1) * TR) / TR, prev = chain[k - 1], r1 = prev * sens, g1 = (1 - prev) * fpr, tot = r1 + g1 || 1;
      const sh = ease(u / 0.45), st = ease((u - 0.55) / 0.45);
      const r = lerp(lerp(prev, r1, sh), r1 / tot, st), gr = lerp(lerp(1 - prev, g1, sh), g1 / tot, st);
      bar(cx[k], r, gr);
      g.strokeStyle = rgba(INK, 0.35); g.setLineDash([4, 4]); g.strokeRect(cx[k] - BW / 2, T, BW, H); g.setLineDash([]);
      tag(g, st > 0 ? 'stretch back' : `red × ${pctIn(sens)}`, cx[k], T - 30, ILL, 13, z, 'center');
      if (st <= 0) tag(g, `grey × ${pctIn(fpr)}`, cx[k], T - 12, OKT, 13, z, 'center');
    }
    text(g, LAB[k][0], cx[k], B + 24, INK, 14, z, 700, 'center');
    text(g, LAB[k][1], cx[k], B + 42, INK2, 13, z, 600, 'center');
  }
  text(g, `Each positive: red × ${pctIn(sens)}, grey × ${pctIn(fpr)}, then stretch to full height`, w / 2, 386, INK2, 14, z, 600, 'center');
  $('cap5').textContent = `Starting at ${pctIn(p)}: one positive gives ${pct(chain[1])}, two give ${pct(chain[2])}, three give ${pct(chain[3])}.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ideaCanvas: ideaFig, ex1, ex2, ex3, ex4, ex5 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || still || now - last < 33) return;
  last = now;
  if (onScreen.has('stage')) drawStage(now / 1000);
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

function changed() { read(); panel(); t0 = performance.now() / 1000 - 6; drawAll(); }
for (const id of ['prev', 'sens', 'fpr']) $(id).addEventListener('input', changed);
for (const id of ['na', 'ra', 'rb']) $(id).addEventListener('input', () => ideaFig(performance.now() / 1000));
$('replay').addEventListener('click', () => { t0 = performance.now() / 1000; drawStage(); });
function set(prev, s, f) { $('prev').value = prev; $('sens').value = s; $('fpr').value = f; changed(); }
$('reset').addEventListener('click', () => set(START.prev, START.sens, START.fpr));

// ---------- Try this ----------
const TRY = [
  () => { set(START.prev, START.sens, START.fpr); t0 = performance.now() / 1000; },
  () => set(PREV.indexOf(30), 90, 9),
  () => set(PREV.indexOf(1), 100, 9),
  () => set(PREV.indexOf(1), 90, 1),
  () => set(PREV.indexOf(10), 90, 9),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); panel(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe(cv);

// Together (together/share.js): everything on this page is a slider, shared as a control; the animation clock is each
// person's own
share();
