// The bell curve (the central limit theorem): balls fall through a Galton board and pile up into a bell.
// Maths: pkg/lilavati.js (galton.rs). The idea figure sorts every way some dice can land by their total; the step
// figures follow the reader's board: one ball's bounces adding up to its bin, Pascal's triangle counting the paths,
// paths × the chance of one path against the reader's own pile, the spread growing like √rows, and any nudge
// blurred into a bell by adding shifted copies. Going further draws the bell curve's formula over the exact pile.
import init, { galton_pascal, galton_binomial, galton_paths, galton_drop, galton_add_nudges, galton_dice, galton_stats, galton_bell } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const ACC = '#4338ca', CURVE = '#ea580c', INK = '#1c1917', INK2 = '#57534e', PEG = '#94a3b8', CALC = '#cbd5e1';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const pct = v => !Number.isFinite(v) ? '–' : v < 0.001 ? '< 0.1 %' : v < 0.1 ? `${(v * 100).toFixed(1)} %` : `${Math.round(v * 100)} %`;
const num = (v, d = 2) => Number.isFinite(v) ? String(+v.toFixed(d)) : '–';
const arr = a => Array.from(a);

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
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.32);
  text(g, s, x, y, col, size, z, 600, align);
}
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
// bins whose number to write under a row of n + 1 bins gap apart: all when there is room, else a few
function binLabels(n, gap, z, must = []) {
  const room = gap >= 15 * z * (n >= 10 ? 1.75 : 1), every = room ? 1 : Math.ceil(15 * z * 1.6 / gap);
  const keep = new Set();
  for (let k = 0; k <= n; k++) if (k % every === 0) keep.add(k);
  keep.add(n);
  for (const m of must) { for (const k of [...keep]) if (k !== m && Math.abs(k - m) * gap < 15 * z * 1.6) keep.delete(k); keep.add(m); }
  // drop the last regular one if it crowds n
  for (const k of [...keep]) if (k !== n && !must.includes(k) && (n - k) * gap < 15 * z * 1.6 && keep.has(n)) keep.delete(k);
  return [...keep];
}

// ---------- the reader's board ----------
let n, p, bins, exact, seed = 20261204;
function read() {
  n = clamp(Math.round(+$('rows').value), 1, 16);
  p = clamp(Math.round(+$('lean').value), 10, 90) / 100;
  exact = arr(galton_binomial(n, p));
}
const balls = [];   // in flight: { bits, t0 }
let queue = [];
function nextPath() {
  if (!queue.length) { const b = arr(galton_paths(n, p, 64, seed++)); for (let i = 0; i < 64; i++) queue.push(b.slice(i * n, i * n + n)); }
  return queue.pop();
}
function refill(count) {
  bins = arr(galton_drop(n, p, count, seed++));
  balls.length = 0; queue = [];
}
function addBalls(count) { const d = arr(galton_drop(n, p, count, seed++)); d.forEach((c, k) => { bins[k] += c; }); }

// ---------- Play: the board ----------
const ROW_T = 0.11, FALL_T = 0.35, RATE = 14;
function geo(nr, z = 1) {
  const dx = Math.min(56, 760 / (nr + 1)), dy = nr > 1 ? Math.min(dx * 0.95, 220 / nr) : 70;
  return { dx, dy, cx: 450, top: 84, base: Math.round(586 - 30 * z), pileTop: 310, br: Math.min(7, dx * 0.2), pr: Math.min(4, dx * 0.1) };
}
// where a ball is t seconds after it was dropped (null once it has landed)
function ballAt(bits, t, G, land) {
  const lvl = t / ROW_T;
  const xAt = L => { let r = 0; for (let i = 0; i < L; i++) r += bits[i]; return G.cx + (r - L / 2) * G.dx; };
  const yAt = L => G.top + L * G.dy - G.br - G.pr - 1;
  if (lvl < 0) return null;
  if (lvl < n) {
    const L = Math.floor(lvl), u = lvl - L;
    return [lerp(xAt(L), xAt(L + 1), u), lerp(yAt(L), yAt(L + 1), u) - Math.sin(Math.PI * u) * G.dy * 0.35];
  }
  const u = (t - n * ROW_T) / FALL_T;
  if (u > 1) return null;
  return [xAt(n), lerp(yAt(n), land(bits.reduce((a, v) => a + v, 0)), u * u)];
}
let lastSpawn = 0, lastT = 0;
function step(sec) {
  if (still) return;
  if (sec - lastT > 0.5) lastSpawn = sec;   // back from a hidden tab: don't drop a flood
  lastT = sec;
  while (sec - lastSpawn > 1 / RATE) { lastSpawn += 1 / RATE; balls.push({ bits: nextPath(), t0: lastSpawn }); }
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (sec - b.t0 > n * ROW_T + FALL_T) { bins[b.bits.reduce((a, v) => a + v, 0)]++; balls.splice(i, 1); }
  }
}
function drawStage(sec = performance.now() / 1000) {
  const [g, w, , z] = fig('stage'), G = geo(n, z);
  text(g, `At every peg: right ${Math.round(p * 100)} %, left ${Math.round((1 - p) * 100)} %`, 24, 36, INK, 18, z, 700);
  // pegs
  for (let r = 0; r < n; r++) for (let j = 0; j <= r; j++) dot(g, G.cx + (j - r / 2) * G.dx, G.top + r * G.dy, G.pr + 1, PEG);
  // the funnel the balls come out of
  g.strokeStyle = PEG; g.lineWidth = 2; g.beginPath(); g.moveTo(G.cx - 24, 46); g.lineTo(G.cx - 8, G.top - 18); g.moveTo(G.cx + 24, 46); g.lineTo(G.cx + 8, G.top - 18); g.stroke();
  // bin walls
  const left = G.cx - (n / 2 + 0.5) * G.dx, right = G.cx + (n / 2 + 0.5) * G.dx;
  g.strokeStyle = '#d6d3d1'; g.lineWidth = 1.5; g.beginPath();
  for (let k = 0; k <= n + 1; k++) { const x = left + k * G.dx; g.moveTo(x, G.pileTop); g.lineTo(x, G.base); }
  g.moveTo(left, G.base); g.lineTo(right, G.base); g.stroke();
  // the pile
  const total = bins.reduce((a, v) => a + v, 0), H = G.base - G.pileTop - 8;
  const peak = Math.max(...bins, ...exact.map(v => v * total)), per = Math.min(3, H / Math.max(peak, 1));
  g.fillStyle = ACC;
  bins.forEach((c, k) => { const x = left + k * G.dx, bh = c * per; g.fillRect(x + 2, G.base - bh, G.dx - 4, bh); });
  // the bell curve with the same average and spread, scaled to the pile
  if ($('bell').checked && total > 0) {
    const mu = n * p, sd = Math.sqrt(n * p * (1 - p)), pts = arr(galton_bell(mu, sd, -0.5, n + 0.5, 200));
    g.strokeStyle = CURVE; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const x = G.cx + (pts[i] - n / 2) * G.dx, y = G.base - pts[i + 1] * total * per;
      g[i ? 'lineTo' : 'moveTo'](x, Math.max(y, G.pileTop - 30));
    }
    g.stroke();
  }
  // balls in flight
  const land = k => G.base - bins[k] * per - G.br;
  for (const b of balls) { const at = ballAt(b.bits, sec - b.t0, G, land); if (at) dot(g, at[0], at[1], G.br, ACC); }
  // bin numbers
  for (const k of binLabels(n, G.dx, z)) text(g, String(k), G.cx + (k - n / 2) * G.dx, G.base + 6 + 14 * z, INK2, 14, z, 600, 'center');
  text(g, 'bin = bounces to the right', G.cx, G.base + 8 + 29 * z, INK2, 14, z, 600, 'center');
}
function panel() {
  $('rVal').textContent = n; $('lVal').textContent = `${Math.round(p * 100)} %`;
  const [N, m, s] = arr(galton_stats(bins));
  const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
  $('nBalls').textContent = N.toLocaleString('en');
  $('avg').textContent = num(m); $('avgX').textContent = `${n} × ${num(p)} = ${num(mu)}`;
  $('sd').textContent = num(s); $('sdX').textContent = `√(${n} × ${num(p)} × ${num(1 - p)}) = ${num(sd)}`;
  // balls within one spread of the worked-out average, each bin counted as the stretch k − ½ to k + ½
  let inside = 0;
  bins.forEach((c, k) => { inside += c * clamp(Math.min(k + 0.5, mu + sd) - Math.max(k - 0.5, mu - sd), 0, 1); });
  $('in1').textContent = N ? pct(inside / N) : '–';
  $('say').innerHTML = `Each ball bounces off <b>${n}</b> peg${n > 1 ? 's' : ''}; its bin is how many times it went right.`;
  $('f3').textContent = `average = n·p = ${n} × ${num(p)} = ${num(mu)}   spread σ = √(n·p·(1 − p)) = √(${n} × ${num(p)} × ${num(1 - p)}) ≈ ${num(sd)}`;
}

// ---------- the idea: dice ----------
const IDEA_T = 7.5;
function ideaFig(sec = 0) {
  const [g, , , z] = fig('ideaCanvas');
  const nd = clamp(Math.round(+$('nd').value), 1, 4); $('ndVal').textContent = nd;
  const counts = arr(galton_dice(nd)), ways = 6 ** nd, maxC = Math.max(...counts);
  const cols = 6 ** Math.ceil(nd / 2), rows = 6 ** Math.floor(nd / 2);
  const cell = Math.min(380 / cols, 290 / rows, 46), GX = 20, GY = 92;
  const nb = 5 * nd + 1, CX = 450, CW = 430, colW = CW / nb, base = 380;
  const s2 = Math.min(colW * 0.86, 290 / maxC, cell), sw = Math.min(colW * 0.86, Math.max(s2, cell * 0.9));
  const tt = still ? 6 : sec % IDEA_T, fly = (tt - 1.2) / 2.4;
  const filled = new Array(nb).fill(0);
  // where the ways started, faint, so the grid stays readable once they have moved
  g.fillStyle = 'rgba(67,56,202,.12)';
  for (let i = 0; i < ways; i++) g.fillRect(GX + (i % cols) * cell + 0.6, GY + Math.floor(i / cols) * cell + 0.6, Math.max(cell - 1.2, 0.8), Math.max(cell - 1.2, 0.8));
  const big = cell >= 30;
  text(g, `All ${ways} ways ${nd === 1 ? 'a die' : `${nd} dice`} can land`, GX, 36, INK, 17, z, 700);
  text(g, nd === 1 ? 'one square per face' : nd === 2 ? 'first die across, second die down' : 'one small square per way', GX, 60, INK2, 14, z, 600);
  text(g, 'sorted by total', CX + CW, 36, INK, 17, z, 700, 'right');
  for (let i = 0; i < ways; i++) {
    let r = i, sum = 0; for (let d = 0; d < nd; d++) { sum += r % 6 + 1; r = Math.floor(r / 6); }
    const t = sum - nd, j = filled[t]++;
    const gx = GX + (i % cols) * cell, gy = GY + Math.floor(i / cols) * cell;
    const tx = CX + (t + 0.5) * colW - sw / 2, ty = base - (j + 1) * s2;
    const u = ease((fly - 0.5 * i / ways) / 0.5);
    const x = lerp(gx + (cell - sw) / 2 * 0, tx, u), y = lerp(gy, ty, u), cw = lerp(cell, sw, u), ch = lerp(cell, s2, u);
    g.fillStyle = ACC; g.globalAlpha = 0.85; g.fillRect(x + 0.6, y + 0.6, Math.max(cw - 1.2, 0.8), Math.max(ch - 1.2, 0.8)); g.globalAlpha = 1;
    if (big && u < 0.05) text(g, String(sum), x + cw / 2, y + ch / 2 + 6 * z, '#fff', 16, z, 700, 'center');
    if (big && u >= 1 && ch >= 24) text(g, String(sum), x + cw / 2, y + ch / 2 + 5 * z, '#fff', 13, z, 700, 'center');
  }
  // the columns' totals and how many ways
  g.strokeStyle = '#d6d3d1'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(CX, base); g.lineTo(CX + CW, base); g.stroke();
  const every = colW >= 15 * z * 1.6 ? 1 : Math.ceil(15 * z * 1.7 / colW);
  for (let t = 0; t < nb; t++) {
    const x = CX + (t + 0.5) * colW, mid = Math.floor((nb - 1) / 2);
    if (t % every === 0 || t === nb - 1) text(g, String(t + nd), x, base + 22, INK2, 14, z, 600, 'center');
    if (fly >= 1.05 && (colW >= 15 * z * 1.6 || t === mid || t === 0)) text(g, String(counts[t]), x, base - counts[t] * s2 - 8, INK, 14, z, 700, 'center');
  }
  text(g, 'total', CX + CW, base + 42, INK2, 13, z, 600, 'right');
  const caps = [
    'One die: each total from 1 to 6 comes up in exactly 1 way of 6, so the columns are flat.',
    '36 ways in all. A total of 7 can be made 6 ways (1+6, 2+5, 3+4, 4+3, 5+2, 6+1), a total of 2 or 12 only 1 way.',
    '216 ways in all. Totals 10 and 11 can each be made 27 ways, 3 and 18 only 1 way: the columns already bend into a hill.',
    '1296 ways in all. A total of 14 can be made 146 ways, 4 and 24 only 1 way: a bell.',
  ];
  $('ideaCap').textContent = caps[nd - 1];
}

// ---------- step 1: one ball's bounces ----------
function ex1(sec) {
  const [g, w, , z] = fig('ex1');
  const STEP = 0.42, dur = n * STEP + 2.6, loop = still ? 0 : Math.floor(sec / dur), tt = still ? dur : sec % dur;
  const bits = arr(galton_paths(n, p, 1, 1 + loop * 7919));
  const dx = Math.min(44, 360 / (n + 1)), dy = Math.min(dx, 250 / n), cx = 200, top = 70, base = 372;
  const done = clamp(Math.floor(tt / STEP), 0, n), lvl = clamp(tt / STEP, 0, n);
  const xs = [cx], ys = [top - 16]; let r = 0;
  for (let L = 0; L < n; L++) { r += bits[L]; xs.push(cx + (r - (L + 1) / 2) * dx); ys.push(top + (L + 1) * dy - 12); }
  const k = bits.reduce((a, v) => a + v, 0), landed = tt > n * STEP + 0.3 || still;
  // pegs, bins
  for (let rr = 0; rr < n; rr++) for (let j = 0; j <= rr; j++) dot(g, cx + (j - rr / 2) * dx, top + rr * dy, 3.5, PEG);
  const bt = top + n * dy + 6, left = cx - (n / 2 + 0.5) * dx;
  g.strokeStyle = '#d6d3d1'; g.lineWidth = 1.2; g.beginPath();
  for (let b = 0; b <= n + 1; b++) { g.moveTo(left + b * dx, bt); g.lineTo(left + b * dx, base - 26); }
  g.moveTo(left, base - 26); g.lineTo(left + (n + 1) * dx, base - 26); g.stroke();
  if (landed) { g.fillStyle = 'rgba(67,56,202,.15)'; g.fillRect(left + k * dx, bt, dx, base - 26 - bt); }
  for (const b of binLabels(n, dx, z, landed ? [k] : [])) text(g, String(b), cx + (b - n / 2) * dx, base, b === k && landed ? ACC : INK2, 14, z, b === k && landed ? 800 : 600, 'center');
  // the trail so far and the ball
  g.strokeStyle = 'rgba(67,56,202,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(xs[0], ys[0]);
  for (let L = 1; L <= Math.floor(lvl); L++) g.lineTo(xs[L], ys[L]);
  const L = Math.floor(lvl), u = lvl - L;
  let bx = L < n ? lerp(xs[L], xs[L + 1], u) : xs[n], by = L < n ? lerp(ys[L], ys[L + 1], u) : ys[n];
  if (landed) by = base - 40;
  g.lineTo(bx, by); g.stroke();
  dot(g, bx, by, 8, ACC);
  // the bounces written down
  const RX = 410;
  text(g, 'Bounces', RX, 70, INK, 17, z, 700);
  const per = 6, size = 20;
  for (let i = 0; i < done; i++) text(g, bits[i] ? 'R' : 'L', RX + (i % per) * 34, 106 + Math.floor(i / per) * 32, bits[i] ? INK : INK2, size, z, bits[i] ? 800 : 500);
  const rights = bits.slice(0, done).reduce((a, v) => a + v, 0), lines = Math.ceil(n / per);
  const ry = 106 + lines * 32 + 22;
  text(g, `rights so far: ${rights}`, RX, ry, INK, 16, z, 700);
  text(g, `lefts so far: ${done - rights}`, RX, ry + 26, INK2, 15, z, 600);
  if (landed) {
    text(g, `${k} right${k === 1 ? '' : 's'}`, RX, ry + 74, ACC, 22, z, 800);
    text(g, `→ bin ${k}`, RX, ry + 104, ACC, 22, z, 800);
  }
  $('cap1').textContent = `This ball went right ${k} time${k === 1 ? '' : 's'} and left ${n - k} time${n - k === 1 ? '' : 's'} at your ${n} peg${n === 1 ? '' : 's'}, so it lands in bin ${k}. A new ball falls each time the picture starts again.`;
}

// ---------- step 2: Pascal's triangle ----------
function ex2(sec) {
  const [g, w, , z] = fig('ex2');
  const m = Math.min(n, 8), ROW = 0.8, dur = (m + 1) * ROW + 3, tt = still ? dur : sec % dur;
  const sx = Math.min(72, 600 / (m + 1)), sy = Math.min(40, 300 / Math.max(m, 1)), cx = w / 2, top = 40;
  const P = r => arr(galton_pascal(r)), at = (r, j) => [cx + (j - r / 2) * sx, top + r * sy];
  const shown = clamp(Math.floor(tt / ROW), 0, m);
  // the lattice of moves already reached
  g.strokeStyle = '#e7e5e4'; g.lineWidth = 2; g.beginPath();
  for (let r = 0; r < shown; r++) for (let j = 0; j <= r; j++) { const [x, y] = at(r, j); for (const d of [0, 1]) { const [x2, y2] = at(r + 1, j + d); g.moveTo(x, y + 8); g.lineTo(x2, y2 - 12); } }
  g.stroke();
  for (let r = 0; r <= shown; r++) {
    const row = P(r), fresh = r === shown && !still ? ease((tt - r * ROW) / 0.4) : 1;
    row.forEach((v, j) => {
      const [x, y] = at(r, j);
      g.globalAlpha = fresh;
      text(g, String(v), x, y + 6, r === m ? ACC : INK, r === m ? 18 : 16, z, r === m ? 800 : 700, 'center');
      g.globalAlpha = 1;
    });
  }
  // how one number is made: the two above it added
  const hr = clamp(shown, 2, m), hj = Math.floor(hr / 2);
  if (hr >= 2 && m >= 2) {
    const above = P(hr - 1), a = above[hj - 1], b = above[hj], [x, y] = at(hr, hj), [xa, ya] = at(hr - 1, hj - 1), [xb, yb] = at(hr - 1, hj);
    g.strokeStyle = ACC; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xa, ya + 9); g.lineTo(x - 4, y - 12); g.moveTo(xb, yb + 9); g.lineTo(x + 4, y - 12); g.stroke();
    tag(g, `${a} + ${b} = ${a + b}`, 8, 30, ACC, 17, z, 'left');
    text(g, 'add the two above', 8, 56, INK2, 14, z, 600);
  }
  const last = P(m), tot = 2 ** m;
  if (shown >= m) text(g, `bins 0 to ${m}: ${tot} paths in all`, cx, top + m * sy + 40, INK2, 15, z, 600, 'center');
  const yours = n > m ? ` Your board has ${n} rows; the numbers get too big to fit, so this picture stops at ${m}. Your bottom row: ${P(n).slice(0, Math.ceil((n + 1) / 2) + 1).join(', ')}, … (${(2 ** n).toLocaleString('en')} paths).` : '';
  $('cap2').textContent = `Each number is the two above it added. With ${m} row${m === 1 ? '' : 's'}: ${last.join(', ')} paths to the bins, ${tot} in all.${yours}`;
}

// ---------- step 3: paths × the chance of one path ----------
function ex3(sec) {
  const [g, w, , z] = fig('ex3');
  const tt = still ? 9 : sec % 9, morph = ease((tt - 1.8) / 1.4), fill = ease((tt - 3.8) / 0.8);
  const paths = arr(galton_pascal(n)), all = 2 ** n, eq = paths.map(v => v / all);
  const N = bins.reduce((a, v) => a + v, 0), mine = bins.map(v => (N ? v / N : 0));
  const L = 70, R = 620, T = 122, B = 336, bw = (R - L) / (n + 1);
  const top = Math.max(...eq, ...exact, ...mine.map(v => v * fill)) * 1.08, Y = v => B - (B - T) * v / top;
  // axes
  g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1;
  const stepV = top > 0.4 ? 0.1 : top > 0.2 ? 0.05 : 0.02;
  for (let v = 0; v <= top; v += stepV) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); text(g, `${Math.round(v * 100)}`, L - 8, Y(v) + 5, INK2, 13, z, 600, 'right'); }
  text(g, 'share of balls (%)', L, T - 12, INK2, 14, z, 600);
  g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, B); g.lineTo(R, B); g.stroke();
  // your balls, filled
  if (fill > 0) mine.forEach((v, k) => { g.globalAlpha = 0.75 * fill; g.fillStyle = ACC; g.fillRect(L + k * bw + bw * 0.18, Y(v), bw * 0.64, B - Y(v)); g.globalAlpha = 1; });
  // worked out: paths ÷ all paths, then × the chance of one path (if the pegs lean)
  exact.forEach((v, k) => {
    const h = lerp(eq[k], v, morph);
    g.fillStyle = fill > 0 ? 'rgba(203,213,225,.0)' : CALC; g.fillRect(L + k * bw + 2, Y(h), bw - 4, B - Y(h));
    g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(L + k * bw + 2, Y(h), bw - 4, B - Y(h));
  });
  const kk = exact.indexOf(Math.max(...exact));
  for (const b of binLabels(n, bw, z, [kk])) text(g, String(b), L + (b + 0.5) * bw, B + 22, b === kk ? INK : INK2, 14, z, b === kk ? 800 : 600, 'center');
  text(g, 'bin (bounces to the right)', (L + R) / 2, B + 48, INK, 14, z, 600, 'center');
  // the sum for the tallest bin
  const half = Math.abs(p - 0.5) < 1e-9;
  const s1 = `bin ${kk}: ${paths[kk].toLocaleString('en')} paths ÷ ${all.toLocaleString('en')} = ${pct(eq[kk])}`;
  const s2 = half ? `every path has the same chance, 1 in ${all.toLocaleString('en')}` : `× chance of one path ${num(p)}^${kk} × ${num(1 - p)}^${n - kk}, × ${all.toLocaleString('en')} = ${pct(exact[kk])}`;
  tag(g, s1, 10, 24, INK, 15, z);
  if (tt > 1.8 || still) tag(g, s2, 10, 50, INK, 15, z);
  if (fill > 0) tag(g, `filled: your ${N.toLocaleString('en')} balls (bin ${kk}: ${pct(mine[kk])})`, 10, 76, ACC, 15, z);
  $('cap3').textContent = half
    ? `With 50–50 pegs all ${all.toLocaleString('en')} paths are equally likely, so each bin's share is its paths ÷ ${all.toLocaleString('en')}. Outlines: worked out. Filled: your balls; drop more above and they close in.`
    : `With a lean, a path with k rights has chance ${num(p)}^k × ${num(1 - p)}^(${n} − k), so the outlines shift from "paths ÷ all paths" toward the side the pegs lean. Filled: your balls.`;
}

// ---------- step 4: the spread grows like √rows ----------
function ex4(sec) {
  const [g, w, , z] = fig('ex4');
  const NS = [4, 16, 64], tt = still ? 99 : sec % 8, L = 30, R = 610, cx = (L + R) / 2, span = 15, ux = (R - L) / (2 * span);
  const pq = p * (1 - p);
  NS.forEach((m, i) => {
    const app = ease((tt - i * 1.6) / 0.8); if (app <= 0) return;
    const d = arr(galton_binomial(m, p)), mu = m * p, sd = Math.sqrt(m * pq), peak = Math.max(...d);
    const B = 112 + i * 118, H = 62;
    g.globalAlpha = app;
    d.forEach((v, k) => {
      const x = cx + (k - mu - 0.5) * ux; if (x < L - ux || x > R) return;
      const h = H * v / peak; g.fillStyle = CALC; g.fillRect(x + 1, B - h, ux - 2, h); g.strokeStyle = INK2; g.lineWidth = 1; g.strokeRect(x + 1, B - h, ux - 2, h);
    });
    g.strokeStyle = '#d6d3d1'; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
    // the spread: a bracket one spread either side of the average
    const br = ease((tt - i * 1.6 - 0.6) / 0.6);
    if (br > 0) {
      const x0 = cx - sd * ux * br, x1 = cx + sd * ux * br, y = B + 12;
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y - 6); g.lineTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 6); g.stroke();
    }
    text(g, `${m} rows`, L, B - H - 8, INK, 16, z, 800);
    tag(g, `spread = √(${m} × ${num(pq, 3)}) = ${num(sd)}`, R, B - H - 8, INK, 15, z, 'right');
    g.globalAlpha = 1;
  });
  text(g, 'bins from the average (each pile drawn to the same height)', cx, 394, INK2, 13, z, 600, 'center');
  const s = NS.map(m => num(Math.sqrt(m * pq)));
  $('cap4').textContent = `With your pegs (right ${Math.round(p * 100)} %), every row adds ${num(p)} × ${num(1 - p)} = ${num(pq, 4)} to the squared spread. 4, 16, 64 rows: spreads ${s.join(', ')}. The bracket is one spread either side of the average; 4 × the rows, 2 × the spread.`;
}

// ---------- step 5: any nudge, added up, makes a bell ----------
const NUDGES = {
  die: { w: [0, 1, 1, 1, 1, 1, 1], name: 'a die (1 to 6)', K: 6 },
  coin: { w: [1, 1], name: 'a coin (0 or 1)', K: 12 },
  lop: { w: [6, 1, 1, 1, 1], name: 'lopsided (usually 0)', K: 10 },
};
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  const nu = NUDGES[$('nudge').value] || NUDGES.die, K = nu.K, wsum = nu.w.reduce((a, v) => a + v, 0), wt = nu.w.map(v => v / wsum);
  const ST = 1.7, dur = K * ST + 2.6, tt = still ? dur : sec % dur;
  // stage 1 shows the nudge alone; stage kk turns the pile of kk − 1 nudges into the pile of kk; then a hold
  const final = tt >= K * ST, kk = final ? K : Math.floor(tt / ST) + 1, ph = final || kk === 1 ? ST : tt - (kk - 1) * ST;
  const prev = arr(galton_add_nudges(nu.w, Math.max(kk - 1, 1))), cur = arr(galton_add_nudges(nu.w, kk));
  const L = 40, R = 620, B = 330, T = 110, xmax = K * (nu.w.length - 1), bw = (R - L) / (xmax + 1);
  const copies = kk > 1 ? ease((ph - 0.2) / 0.6) : 1, sum = kk > 1 ? ease((ph - 0.95) / 0.6) : 1;
  const top = lerp(Math.max(...prev), Math.max(...cur), sum) * 1.1, Y = v => B - (B - T) * v / top;
  const X = t => L + t * bw;
  g.strokeStyle = '#d6d3d1'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
  const tick = xmax <= 12 ? 1 : xmax <= 30 ? 5 : 10;
  for (let t = 0; t <= xmax; t += tick) text(g, String(t), X(t + 0.5), B + 22, INK2, 13, z, 600, 'center');
  text(g, 'total of the nudges', (L + R) / 2, B + 46, INK, 14, z, 600, 'center');
  if (kk === 1 || sum >= 1) {
    cur.forEach((v, t) => { if (v <= 0) return; g.fillStyle = CALC; g.fillRect(X(t) + 0.5, Y(v), Math.max(bw - 1, 1), B - Y(v)); g.strokeStyle = INK2; g.lineWidth = 1; g.strokeRect(X(t) + 0.5, Y(v), Math.max(bw - 1, 1), B - Y(v)); });
  } else {
    // the old pile fades as its shifted, shrunk copies slide out, then the copies stack into the new pile
    prev.forEach((v, t) => { if (v <= 0) return; g.globalAlpha = 1 - 0.7 * copies; g.fillStyle = CALC; g.fillRect(X(t) + 0.5, Y(v), Math.max(bw - 1, 1), B - Y(v)); g.globalAlpha = 1; });
    const stack = new Array(cur.length).fill(0);
    wt.forEach((c, s) => {
      if (c <= 0) return;
      prev.forEach((v, t) => {
        if (v <= 0) return;
        const h = v * lerp(1, c, copies), x = X(t + s * copies), base = lerp(B, Y(stack[t + s]), sum), hh = (B - Y(h));
        g.strokeStyle = 'rgba(28,25,23,.55)'; g.lineWidth = 1; g.strokeRect(x + 0.5, base - hh, Math.max(bw - 1, 1), hh);
        if (sum > 0) { g.globalAlpha = sum; g.fillStyle = CALC; g.fillRect(x + 1, base - hh + 0.5, Math.max(bw - 2, 0.5), hh - 1); g.globalAlpha = 1; }
        stack[t + s] += v * c;
      });
    });
  }
  // the bell curve with the same average and spread, at the end
  const [, mu, sd] = arr(galton_stats(cur));
  if (final && kk > 1) {
    const pts = arr(galton_bell(mu, sd, -0.5, xmax + 0.5, 240));
    g.strokeStyle = CURVE; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(pts[i] + 0.5), Math.max(Y(pts[i + 1]), T - 20));
    g.stroke();
    tag(g, 'bell curve, same average and spread', L, 86, CURVE, 14, z, 'left');
  }
  text(g, `${kk} nudge${kk === 1 ? '' : 's'} added`, L, 32, INK, 18, z, 800);
  const say = kk === 1 ? 'one nudge on its own' : sum >= 1 ? 'the new pile' : copies < 1 && ph < 0.95 ? 'a copy for each value, shifted by it' : 'shrunk by its chance, then added up';
  tag(g, say, L, 58, INK2, 15, z);
  // the nudge itself, small, top right
  const IX = 440, IY = 70, iw = 170 / nu.w.length, imax = Math.max(...wt);
  wt.forEach((c, s) => { const h = 40 * c / imax; g.fillStyle = INK2; g.fillRect(IX + s * iw + 1, IY - h, iw - 2, h); });
  text(g, `the nudge: ${nu.name}`, IX + 170, 18, INK2, 13, z, 600, 'right');
  text(g, '0', IX + iw / 2, IY + 18, INK2, 12, z, 600, 'center');
  text(g, String(nu.w.length - 1), IX + (nu.w.length - 0.5) * iw, IY + 18, INK2, 12, z, 600, 'center');
  $('cap5').textContent = `${nu.name[0].toUpperCase() + nu.name.slice(1)}, added up to ${K} times. After ${K}: average ${num(mu)}, spread ${num(sd)}, and the pile sits on the bell curve with those numbers.`;
}

// ---------- going further: the formula over the exact pile ----------
function ex6() {
  const [g, w, , z] = fig('ex6');
  const mu = n * p, sd = Math.sqrt(n * p * (1 - p)), L = 50, R = 620, T = 60, B = 290, bw = (R - L) / (n + 1);
  const peak = 1 / (sd * Math.sqrt(2 * Math.PI)), top = Math.max(peak, ...exact) * 1.12, Y = v => B - (B - T) * v / top, X = x => L + (x + 0.5) * bw;
  exact.forEach((v, k) => { g.fillStyle = CALC; g.fillRect(L + k * bw + 2, Y(v), bw - 4, B - Y(v)); });
  const pts = arr(galton_bell(mu, sd, -0.5, n + 0.5, 240));
  g.strokeStyle = CURVE; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(pts[i]), Y(pts[i + 1]));
  g.stroke();
  // heights at 0, 1 and 2 spreads from the average
  for (const [s, lab] of [[0, '100 %'], [1, '61 %'], [2, '14 %']]) for (const side of s ? [-1, 1] : [1]) {
    const x = mu + side * s * sd; if (x < -0.5 || x > n + 0.5) continue;
    const y = Y(peak * Math.exp(-s * s / 2));
    g.strokeStyle = 'rgba(28,25,23,.5)'; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(x), B); g.lineTo(X(x), y); g.stroke(); g.setLineDash([]);
    if (side === 1) tag(g, lab, X(x) + 6, y - 6, INK, 14, z);
  }
  g.strokeStyle = '#d6d3d1'; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
  for (const [s, lab] of [[-2, 'μ − 2σ'], [-1, 'μ − σ'], [0, 'μ'], [1, 'μ + σ'], [2, 'μ + 2σ']]) {
    const x = mu + s * sd; if (x < -0.5 || x > n + 0.5) continue;
    text(g, lab, X(x), B + 22, INK, 14, z, 700, 'center');
  }
  text(g, `your board: μ = ${num(mu)}, σ = ${num(sd)}; grey bars: the exact shares`, L, 30, INK2, 14, z, 600);
  $('cap6').textContent = `The bell curve with μ = ${num(mu)} and σ = ${num(sd)} over the exact pile for ${n} rows. Dashed lines: the height one and two spreads out, 61 % and 14 % of the peak.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ideaCanvas: ideaFig, ex1, ex2, ex3, ex4, ex5, ex6 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0, lastPanel = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  step(sec);
  if (onScreen.has('stage')) drawStage(sec);
  if (now - lastPanel > 250) { lastPanel = now; panel(); }
  if (still) return;
  for (const id in FIGS) if (onScreen.has(id) && id !== 'ex6') FIGS[id](sec);
}

function changed(count = 200) { read(); refill(count); panel(); drawAll(); }
for (const id of ['rows', 'lean']) $(id).addEventListener('input', () => changed());
$('bell').addEventListener('change', () => drawStage());
$('nd').addEventListener('input', () => ideaFig(performance.now() / 1000));
$('nudge').addEventListener('change', () => ex5(performance.now() / 1000));
$('burst').addEventListener('click', () => { addBalls(1000); panel(); drawAll(); });
$('empty').addEventListener('click', () => { bins = bins.map(() => 0); balls.length = 0; panel(); drawAll(); });
document.querySelector('details.deeper').addEventListener('toggle', () => ex6());
function set(rows, lean, count) { $('rows').value = rows; $('lean').value = lean; changed(count); }

// ---------- Try this ----------
const TRY = [
  () => { set(+$('rows').value, +$('lean').value, 0); addBalls(1000); panel(); drawAll(); },
  () => set(2, 50, 0),
  () => set(16, 20, 400),
  () => set(4, 50, 1000),
  () => set(16, 50, 5000),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); refill(300); panel(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe($('stage'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Every ball’s path is random. Drop 1000 balls, look at the pile, then do it again. The two piles will be…', options: [
    { label: 'much the same hill both times', right: true, why: 'Single balls are unpredictable, but the share of paths that end in each bin is fixed, and 1000 balls come close to it.' },
    { label: 'quite different shapes', why: 'A few balls would differ a lot. A thousand come close to the share of paths that lead to each bin, every time.' },
    { label: 'flat, the same height in every bin', why: 'Far more paths lead to the middle bins than to the edges, so the middle fills higher.' }] },
  { prompt: 'With 2 rows of pegs there are 3 bins. The balls will fill them in about the ratio…', options: [
    { label: '1 : 1 : 1', why: 'The middle bin can be reached two ways, right then left or left then right. Each edge only one way.' },
    { label: '1 : 2 : 1', right: true, why: 'Two paths lead to the middle and one to each edge, and all four paths are equally likely.' },
    { label: '1 : 4 : 1', why: 'There are only 4 paths in all: one to each edge and two to the middle.' }] },
  { prompt: '16 rows, and the pegs now send a ball right only 20 % of the time. Where does the middle of the pile go?', options: [
    { label: 'It stays at bin 8', why: 'Bin 8 needs 8 rights out of 16. With a 20 % chance a ball gets far fewer.' },
    { label: 'To about bin 3', right: true, why: 'A ball goes right at about 20 % of its 16 pegs: 16 × 20 % = 3.2.' },
    { label: 'To bin 0', why: 'That needs 16 lefts in a row. Most balls still go right a few times.' }] },
  { prompt: 'With 4 rows the spread of the pile is 1 bin. With 16 rows, four times as many, the spread is…', options: [
    { label: '4 bins', why: 'That would need every nudge to push the same way. Rights and lefts partly cancel, so the pile widens more slowly.' },
    { label: '2 bins', right: true, why: 'It is the squared spread that grows with the rows: 4 times the rows, 4 times the square, twice the spread.' },
    { label: 'still 1 bin', why: 'More nudges do widen the pile, only slowly.' }] },
  { prompt: 'Drop 5000 balls through 16 rows. About what share land within one spread of the average?', options: [
    { label: 'About half', why: 'It is more: about two-thirds.' },
    { label: 'About two-thirds', right: true, why: 'For a perfect bell curve it is 68 %, whatever the rows or the lean.' },
    { label: 'Nearly all', why: 'About a third land further out. Nearly all are within three spreads.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from galton.rs.
{
  const r3 = v => Math.round(v * 1e3) / 1e3;
  const pile = (rows, p) => { const s = galton_stats(galton_binomial(rows, p)); return { mean: r3(s[1]), sd: r3(s[2]), vr: r3(s[2] * s[2]), add: r3(s[2] * s[2] / rows) }; };
  const A = pile(16, 0.5), B = pile(64, 0.5), C = pile(100, 0.1);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'A board with 16 rows of 50–50 pegs', steps: [
      { text: 'A ball goes right at half of its 16 pegs on average. The average bin is 16 × ½ =', answer: A.mean, explain: 'The middle of the pile.' },
      { text: 'Every row adds chance right × chance left to the squared spread: ½ × ½ =', answer: A.add, explain: 'A quarter per row for 50–50 pegs.' },
      { text: 'Squared spreads add up. After 16 rows: 16 × ¼ =', answer: A.vr, explain: 'This is the squared spread of the whole pile.' },
      { text: 'The spread is its square root, √4 =', answer: A.sd, unit: 'bins', explain: `About two-thirds of the balls land from bin ${A.mean - A.sd} to bin ${A.mean + A.sd}.` }] },
    { kind: 'completion', title: 'A taller board: 64 rows of 50–50 pegs', intro: 'The first two moves are done. You make the last two.', steps: [
      { text: 'The average bin: 64 × ½ =', answer: B.mean, given: true },
      { text: 'Every row adds ½ × ½ =', answer: B.add, given: true },
      { text: 'The squared spread after 64 rows:', answer: B.vr, hint: 'Each of the 64 rows adds ¼.', explain: '64 × ¼.' },
      { text: 'The spread:', answer: B.sd, unit: 'bins', hint: 'Take the square root of the squared spread.', explain: `√16. Four times the rows of the first board, and only twice its spread: about two-thirds of the balls land from bin ${B.mean - B.sd} to bin ${B.mean + B.sd}, out of 65 bins.` }] },
    { kind: 'independent', title: '100 rows of leaning pegs: a ball goes right 10 % of the time', intro: 'All four moves are yours. Write 10 % as 0.1.', steps: [
      { text: 'The average bin:', answer: C.mean, hint: 'Rows × the chance of going right.', explain: '100 × 0.1: a ball goes right about 10 times.' },
      { text: 'What every row adds to the squared spread:', answer: C.add, tol: 0.001, hint: 'Chance right × chance left. The chance of going left is 0.9.', explain: '0.1 × 0.9. Leaning pegs add less than the ¼ of 50–50 pegs.' },
      { text: 'The squared spread after 100 rows:', answer: C.vr, tol: 0.05, hint: '100 rows, each adding what you just found.', explain: '100 × 0.09.' },
      { text: 'The spread:', answer: C.sd, unit: 'bins', tol: 0.02, hint: 'The square root of the squared spread.', explain: `√9. About two-thirds of the balls land from bin ${r3(C.mean - C.sd)} to bin ${r3(C.mean + C.sd)}, a narrow hill near the left of a board with 101 bins.` }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the sliders and buttons are shared as controls; the pile in the bins is handed over
// too, so everyone sees the same counts. Balls in flight and the animation clocks are each person's own.
share(() => ({ bins }), s => {
  const b = nums(s?.bins, 17);
  if (!b || b.length !== n + 1 || b.some(v => v < 0 || v > 1e7)) return;
  bins = b.map(v => Math.round(v)); balls.length = 0; panel(); drawAll();
});
