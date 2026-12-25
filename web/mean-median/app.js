// Mean, median and mode: the pay of everyone in a small company as dots on a seesaw. The mean is where the seesaw
// balances (the orange triangle slides there), the median the middle person once everyone is lined up (green ring),
// the mode the tallest stack (purple box). Bring in the boss and the mean runs away while the median barely moves.
// Maths: pkg/lilavati.js (averages.rs). The idea figure shares five friends' pocket money out equally, then lines
// them up. The step figures follow the reader's company: the distances below and above the mean laid end to end,
// the boss's distance cut into equal shares, crossing off from both ends, the top earner's pay swinging while the
// median stays, the middle two of an even count, US household incomes (a long tail), and the mode of shoe sizes.
import init, { avg_summary, avg_sorted, avg_modes, avg_level, avg_add_shift, avg_grouped_below } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const MEAN = '#ea580c', MED = '#0f766e', MODE = '#7c3aed', DOT = '#64748b', BOSS = '#1c1917';
const LEFT = '#2563eb', RIGHT = '#db2777', INK = '#1c1917', INK2 = '#57534e', GRID = '#d6d3d1', SHARE = '#fdba74';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const num = (v, d = 1) => Number.isFinite(v) ? String(+v.toFixed(d)) : '–';
const k = v => `€${num(v)}k`;
const arr = a => Array.from(a);
const ord = i => { const s = ['th', 'st', 'nd', 'rd'], v = i % 100; return i + (s[(v - 20) % 10] || s[v] || s[0]); };
const summary = xs => { const s = arr(avg_summary(new Float64Array(xs))); return { n: s[0], total: s[1], mean: s[2], median: s[3], lo: s[4], hi: s[5], left: s[6], right: s[7], below: s[8] }; };
const modesOf = xs => { const m = arr(avg_modes(new Float64Array(xs), 1e-6)); return { count: m[0], values: m.slice(1) }; };

// ---------- drawing helpers ----------
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, x, y, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left';
}
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
// a label on a white backing, kept inside the canvas; returns its left and right edges
function tag(g, s, x, y, col, size, z, align = 'left', weight = 700) {
  const w = textW(g, s, size, z, weight), W = g.canvas.width;
  let lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  lx = clamp(lx, 4, W - w - 4);
  g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(lx - 4, y - size * z * 0.98, w + 8, size * z * 1.32);
  text(g, s, lx, y, col, size, z, weight, 'left');
  return [lx - 4, lx + w + 4];
}
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g, x, y, r, col, lw = 2.5) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
function line(g, x0, y0, x1, y1, col, lw = 2, dash = null) {
  g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
}
function arrow(g, x0, y, x1, col, lw = 3, head = 8) {
  line(g, x0, y, x1, y, col, lw);
  const d = Math.sign(x1 - x0) || 1, hh = Math.min(head, Math.abs(x1 - x0));
  g.fillStyle = col; g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 - d * hh, y - hh * 0.6); g.lineTo(x1 - d * hh, y + hh * 0.6); g.fill();
}
function triangle(g, x, yTop, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, yTop); g.lineTo(x - h * 0.55, yTop + h); g.lineTo(x + h * 0.55, yTop + h); g.closePath(); g.fill(); }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
// a number line from lo to hi between x0 and x1 at height y, ticks every `step`
function axis(g, X, lo, hi, step, y, z, unit = 'k', drop = 0) {
  line(g, X(lo), y, X(hi), y, GRID, 2);
  const W = X(hi) - X(lo), every = step * Math.max(1, Math.ceil((textW(g, '€300k', 13, z) + 10) / (W * step / (hi - lo))));
  for (let v = Math.ceil(lo / every) * every; v <= hi + 1e-9; v += every) {
    line(g, X(v), y, X(v), y + 6, GRID, 1.5);
    text(g, v === 0 ? (unit === '$' ? '$0' : unit === 'k' ? '€0' : '0') : unit === 'k' ? `€${num(v)}k` : unit === '$' ? `$${num(v)}k` : num(v), X(v), y + 8 + drop + 13 * z, INK2, 13, z, 600, 'center');
  }
}

// ---------- the reader's company ----------
const START = [25, 30, 30, 30, 35, 40, 45, 50, 65], BOSS_PAY = 250, MAXV = 300, STEPV = 5, MAXSTAFF = 15;
const NEWCOMERS = [40, 30, 55, 35, 45, 25, 60, 35, 50, 30];
let staff = [...START], boss = null;
const snap = v => clamp(Math.round(v / STEPV) * STEPV, 0, MAXV);
// everyone, staff first, then the boss; `who` says which is which
const everyone = () => boss === null ? [...staff] : [...staff, boss];

// ---------- Play: the seesaw ----------
// the ruler zooms to fit everyone (0 to €100k, €150k, … €300k), so dots stay big until the boss arrives
const SL = 50;
let BEAM = 262, SR = 860, axMax = 100, R = 9, PITCH = 19.4;
const SX = v => SL + (SR - SL) * v / axMax, SV = x => (x - SL) / (SR - SL) * axMax;
const fitMax = v => Math.min(MAXV, Math.max(100, Math.ceil((Math.max(...v) + 5) / 50) * 50));
let fulcrum = null, lastT = 0, lastDrawn = false, auto = !still, autoT0 = performance.now() / 1000, drag = null, everTouched = false;
// the values shown: with the gentle demo before anyone touches the picture, the top earner's pay swings out and back
function shown(sec) {
  const v = everyone();
  if (!auto) return v;
  const top = v.indexOf(Math.max(...staff)), t = (sec - autoT0) % 8, u = t < 1 ? 0 : t < 3.5 ? ease((t - 1) / 2.5) : t < 5 ? 1 : t < 7.5 ? 1 - ease((t - 5) / 2.5) : 0;
  v[top] = v[top] + 120 * u;
  return v;
}
// positions of the dots: stacks by value, each stack from the bottom up in the order people are listed
function stacks(v) {
  const keyOf = x => Math.round(x * 1000), groups = new Map(), pos = [];
  v.forEach((x, i) => { const key = keyOf(x); const j = groups.get(key) || 0; groups.set(key, j + 1); pos[i] = j; });
  return { pos, height: x => groups.get(keyOf(x)) || 0 };
}
// rank of every dot in the line-up (ties broken left to right along the stack), for the median ring
function ranks(v, pos) {
  const idx = v.map((_, i) => i).sort((a, b) => v[a] - v[b] || pos[a] - pos[b]), r = [];
  idx.forEach((i, j) => { r[i] = j; });
  return r;
}
function drawStage(sec = performance.now() / 1000) {
  const [g, w, , z] = fig('stage');
  const v = shown(sec), S = summary(v), M = modesOf(v), { pos, height } = stacks(v), rk = ranks(v, pos), n = v.length;
  const dt = clamp(sec - lastT, 0, 0.1); lastT = sec;
  if (fulcrum === null) fulcrum = S.median;
  fulcrum = still ? S.mean : fulcrum + (S.mean - fulcrum) * (1 - Math.exp(-dt * 3.2));
  const want = fitMax(v);
  axMax = still || !lastDrawn ? want : axMax + (want - axMax) * (1 - Math.exp(-dt * 4));
  if (Math.abs(axMax - want) < 0.05) axMax = want;
  lastDrawn = true;
  // dot size from the room per €5k step, and stacks kept under the title
  const tallest = Math.max(...v.map(x => stacks(v).height(x)));
  R = Math.min(9, (SR - SL) * STEPV / axMax * 0.46);
  PITCH = Math.min(2 * R + 1.4, (BEAM - 90) / tallest); R = Math.min(R, PITCH / 2 - 0.4);
  const tilt = clamp((S.mean - fulcrum) * 0.0042 * 300 / axMax, -0.15, 0.15), px = SX(fulcrum);
  text(g, 'Pay at a small company, in thousands of euros a year', 24, 34, INK, 18, z, 700);
  text(g, 'one dot per person', 24, 34 + 22 * z, INK2, 14, z, 600);
  // ground, the fulcrum at the mean, and the ruler
  const GROUND = BEAM + 46;
  g.fillStyle = '#f5f5f4'; g.fillRect(SL - 30, GROUND, SR - SL + 60, 6);
  triangle(g, px, BEAM + 4, 42, MEAN);
  axis(g, SX, 0, axMax, axMax <= 100 ? 10 : 50, GROUND + 6, z);
  // the beam and the dots, turned about the fulcrum by the tilt
  g.save(); g.translate(px, BEAM); g.rotate(tilt); g.translate(-px, -BEAM);
  g.fillStyle = '#a8a29e'; g.fillRect(SL - 16, BEAM - 2, SR - SL + 32, 5);
  const modeKeys = M.count > 1 ? M.values : [];
  for (const mv of modeKeys) {   // the tallest stack(s), boxed
    const hgt = height(mv), x = SX(mv);
    g.strokeStyle = MODE; g.lineWidth = 2; rrect(g, x - R - 4, BEAM - 3 - hgt * PITCH - 4, 2 * R + 8, hgt * PITCH + 5, 5); g.stroke();
  }
  v.forEach((x, i) => {
    const cx = SX(x), cy = BEAM - 3 - R - pos[i] * PITCH, isBoss = boss !== null && i === n - 1;
    dot(g, cx, cy, R, isBoss ? BOSS : DOT);
    if (isBoss) text(g, 'boss', cx, cy - R - 6, BOSS, 13, z, 700, 'center');
    const mid = n % 2 ? rk[i] === (n - 1) / 2 : rk[i] === n / 2 - 1 || rk[i] === n / 2;
    if (mid) ring(g, cx, cy, R + 3.5, MED, 2.5);
    if (drag && drag.i === i) ring(g, cx, cy, R + 7, INK, 1.5);
  });
  g.restore();
  // mode labels above their stacks
  for (const mv of modeKeys) text(g, 'mode', SX(mv), BEAM - 3 - height(mv) * PITCH - 12, MODE, 13, z, 700, 'center');
  // the mean and median read off below the ruler, on their own rows so they never sit on each other
  const RY1 = GROUND + 8 + 13 * z + 30 * z, RY2 = RY1 + 26 * z, LT = GROUND + 14 + 13 * z + 4, mx = SX(S.median);
  g.fillStyle = MED; g.beginPath(); g.moveTo(mx, GROUND + 2); g.lineTo(mx - 6, GROUND + 12); g.lineTo(mx + 6, GROUND + 12); g.fill();
  line(g, px, LT, px, RY1 - 14 * z, MEAN, 1.5, [3, 3]);
  line(g, mx, LT, mx, RY2 - 14 * z, MED, 1.5, [3, 3]);
  tag(g, `mean ${k(S.mean)}: the balance point`, px, RY1, MEAN, 15, z, 'center');
  tag(g, `median ${k(S.median)}: the middle ${n % 2 ? 'person' : 'two'}`, mx, RY2, MED, 15, z, 'center');
  // a hint until the picture is touched
  if (!everTouched && auto) {
    const top = v.indexOf(Math.max(...v)), cx = SX(v[top]), cy = BEAM - 3 - R;
    ring(g, cx, cy, R + 8 + 3 * Math.sin(sec * 4), 'rgba(28,25,23,.45)', 1.5);
    tag(g, 'drag any dot', cx + 18, cy - 22, INK2, 14, z, 'left', 600);
  }
}
let lastPanel = '';
function panel(sec = performance.now() / 1000) {
  const v = shown(sec), S = summary(v), M = modesOf(v), n = S.n;
  const modeTxt = M.count <= 1 ? 'none: all different' : M.values.length > 2 ? `${M.values.length} stacks of ${M.count}` : `${M.values.map(k).join(' and ')} (${M.count}${M.values.length > 1 ? ' each' : ' people'})`;
  const sig = [n, S.total, S.median, modeTxt, auto].join('|');
  $('tN').textContent = n;
  $('tSum').textContent = k(S.total);
  $('tMean').textContent = k(S.mean);
  $('tMeanX').textContent = `${num(S.total)} ÷ ${n}`;
  $('tMed').textContent = k(S.median);
  $('tMedHow').textContent = n % 2 ? `the ${ord((n + 1) / 2)} of ${n} in line` : `halfway, ${ord(n / 2)} and ${ord(n / 2 + 1)} of ${n}`;
  $('tMedX').textContent = n % 2 ? num(S.median) : `(${num(S.lo)} + ${num(S.hi)}) ÷ 2`;
  $('tMode').textContent = modeTxt;
  $('tBelow').textContent = `${S.below} of ${n}`;
  $('say').innerHTML = auto ? `Watch the top earner's pay swing out: the mean follows it, the median stays at <b>${k(S.median)}</b>.`
    : `<b>${S.below} of ${n}</b> people earn less than the mean, <b>${k(S.mean)}</b>.`;
  $('boss').textContent = boss === null ? 'Bring in the boss' : 'Send the boss away';
  $('add').disabled = staff.length >= MAXSTAFF; $('del').disabled = staff.length <= 2;
  if (sig !== lastPanel) { lastPanel = sig; formulas(); }
}
function formulas() {
  const v = everyone(), S = summary(v), sorted = arr(avg_sorted(new Float64Array(v))), n = S.n;
  const list = v.length <= 12 ? v.map(x => num(x)).join(' + ') : `${v.slice(0, 4).map(x => num(x)).join(' + ')} + … + ${num(v[v.length - 1])}`;
  $('f1').textContent = `x̄ = (${list}) ÷ ${n} = ${num(S.total)} ÷ ${n} ${Math.abs(S.mean - +S.mean.toFixed(2)) < 1e-9 ? '=' : '≈'} ${num(S.mean, 2)}`;
  const shown = sorted.map((x, i) => (n % 2 ? i === (n - 1) / 2 : i === n / 2 - 1 || i === n / 2) ? `[${num(x)}]` : num(x));
  $('f3').textContent = n % 2 ? `median of ${shown.join(', ')} = the ${ord((n + 1) / 2)} = ${num(S.median)}`
    : `median of ${shown.join(', ')} = (${num(S.lo)} + ${num(S.hi)}) ÷ 2 = ${num(S.median, 2)}`;
}

// dragging a dot sideways
const stage = $('stage');
function canvasPoint(e) { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; }
function stopAuto() { if (auto) { auto = false; lastPanel = ''; } everTouched = true; }
stage.addEventListener('pointerdown', e => {
  stopAuto();
  const [x, y] = canvasPoint(e), v = everyone(), { pos } = stacks(v);
  let best = -1, bd = 46;
  v.forEach((val, i) => { const d = Math.hypot(SX(val) - x, BEAM - 3 - R - pos[i] * PITCH - y); if (d < bd) { bd = d; best = i; } });
  if (best < 0) return;
  // pick the top of the stack, so a dot is lifted off the pile rather than pulled from under it
  const top = v.map((val, i) => [val, pos[i], i]).filter(q => q[0] === v[best]).sort((a, b) => b[1] - a[1])[0][2];
  drag = { i: top };
  stage.setPointerCapture(e.pointerId);
  e.preventDefault();
});
stage.addEventListener('pointermove', e => {
  if (!drag) return;
  const v = snap(SV(canvasPoint(e)[0]));
  if (boss !== null && drag.i === staff.length) boss = v; else staff[drag.i] = v;
  panel(); drawSteps();
});
const endDrag = () => { if (drag) { drag = null; panel(); drawSteps(); } };
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

function setCompany(s, b) { staff = s.map(snap); boss = b === null ? null : snap(b); stopAuto(); panel(); drawSteps(); }
$('boss').addEventListener('click', () => setCompany(staff, boss === null ? BOSS_PAY : null));
$('add').addEventListener('click', () => { if (staff.length < MAXSTAFF) setCompany([...staff, NEWCOMERS[staff.length % NEWCOMERS.length]], boss); });
$('del').addEventListener('click', () => { if (staff.length > 2) setCompany(staff.slice(0, -1), boss); });
$('reset').addEventListener('click', () => setCompany([...START], null));

// ---------- the idea: five friends' pocket money ----------
const IDEA_STAGES = 4;
let ik = 0, ideaAt = 0;
const moneyInputs = [...document.querySelectorAll('input.money')];
const money = () => moneyInputs.map(i => clamp(Math.round(+i.value || 0), 0, 20));
const FRIENDS = ['A', 'B', 'C', 'D', 'E'];
function ideaFig(sec = performance.now() / 1000) {
  const [g, , , z] = fig('ideaCanvas');
  const m = money(), S = summary(m), sorted = arr(avg_sorted(new Float64Array(m)));
  const order = m.map((_, i) => i).sort((a, b) => m[a] - m[b] || a - b), place = []; order.forEach((i, j) => { place[i] = j; });
  const B = 326, U = 12, BW = 96, XS = i => 130 + i * 158, Y = v => B - v * U;
  const t = still ? 99 : (sec * 1000 - ideaAt) / 1000;
  line(g, 70, B, 860, B, GRID, 2);
  for (let v = 0; v <= 20; v += 5) { line(g, 64, Y(v), 70, Y(v), GRID, 1.5); text(g, `€${v}`, 58, Y(v) + 5, INK2, 13, z, 600, 'right'); }
  const title = ['Pocket money a week', 'Share it out equally', 'Line them up', 'Mean and median side by side'][ik];
  text(g, title, 24, 12 + 18 * z, INK, 18, z, 700);
  const SUBY = 12 + 18 * z + 24 * z;
  const barCol = '#94a3b8';
  if (ik === 0) {
    m.forEach((v, i) => { g.fillStyle = barCol; g.fillRect(XS(i), Y(v), BW, v * U); text(g, `€${v}`, XS(i) + BW / 2, Y(v) - 8, INK, 16, z, 700, 'center'); text(g, FRIENDS[i], XS(i) + BW / 2, B + 8 + 15 * z, INK2, 15, z, 700, 'center'); });
  } else if (ik === 1) {
    // the parts above the mean lift off and drop into the gaps below it, one piece after another
    const P = arr(avg_level(new Float64Array(m))), pieces = [];
    for (let q = 0; q < P.length; q += 5) pieces.push(P.slice(q, q + 5));
    const T0 = 1.0, DUR = 0.9, GAP = 0.55, done = t > T0 + pieces.length * GAP + DUR;
    const h = [...m];
    // what each bar has left after the pieces that have already gone
    const moving = [];
    pieces.forEach(([f, to, a, fb, tb], q) => {
      const u = ease((t - T0 - q * GAP) / DUR);
      if (u > 0) { h[f] -= a; moving.push([f, to, a, fb, tb, u]); }
    });
    m.forEach((v, i) => { g.fillStyle = barCol; g.fillRect(XS(i), Y(h[i]), BW, h[i] * U); text(g, FRIENDS[i], XS(i) + BW / 2, B + 8 + 15 * z, INK2, 15, z, 700, 'center'); });
    for (const [f, to, a, fb, tb, u] of moving) {
      const x = lerp(XS(f), XS(to), u), y0 = lerp(Y(fb + a), Y(tb + a), u) - Math.sin(Math.PI * u) * 46;
      g.fillStyle = u >= 1 ? barCol : SHARE; g.fillRect(x, y0, BW, a * U);
      if (u < 1) { g.strokeStyle = MEAN; g.lineWidth = 1.5; g.strokeRect(x, y0, BW, a * U); }
    }
    // the mean as a level
    line(g, 80, Y(S.mean), 860, Y(S.mean), MEAN, 2.5, [8, 6]);
    tag(g, `mean = ${S.total} ÷ 5 = ${num(S.mean, 2)}`, 862, Y(S.mean) - 10, MEAN, 16, z, 'right');
    if (!done) m.forEach((v, i) => { if (v > S.mean + 1e-9) text(g, `€${v}`, XS(i) + BW / 2, Y(v) - 8, INK2, 14, z, 600, 'center'); });
    else text(g, 'every bar the same: the money shared out equally', 24, SUBY, INK2, 14, z, 600);
  } else {
    const u = ik === 2 ? ease((t - 0.6) / 1.2) : 1, cross = ik === 2 ? t - 2.2 : 99;
    m.forEach((v, i) => {
      const x = lerp(XS(i), XS(place[i]), u), j = place[i], out = ik === 2 && ((j < 2 && cross > 0.4 + 0.8 * j) || (j > 2 && cross > 0.4 + 0.8 * (4 - j)));
      const isMid = j === 2 && cross > 2.0;
      g.globalAlpha = out ? 0.28 : 1;
      g.fillStyle = isMid ? MED : barCol; g.fillRect(x, Y(v), BW, v * U);
      text(g, `€${v}`, x + BW / 2, Y(v) - 8, isMid ? MED : INK, 16, z, 700, 'center');
      text(g, FRIENDS[i], x + BW / 2, B + 8 + 15 * z, INK2, 15, z, 700, 'center');
      if (out) line(g, x + 8, Y(v) + v * U / 2 + 10, x + BW - 8, Y(v) + v * U / 2 - 10, INK, 3);
      g.globalAlpha = 1;
    });
    if (u >= 1) text(g, '1st', XS(0) + BW / 2, B + 14 + 32 * z, INK2, 13, z, 600, 'center'), text(g, '3rd: the middle', XS(2) + BW / 2, B + 14 + 32 * z, MED, 13, z, 700, 'center'), text(g, '5th', XS(4) + BW / 2, B + 14 + 32 * z, INK2, 13, z, 600, 'center');
    if (ik === 3) {
      line(g, 80, Y(S.mean), 860, Y(S.mean), MEAN, 2.5, [8, 6]);
      tag(g, `mean €${num(S.mean, 2)}`, 862, Y(S.mean) - 10, MEAN, 16, z, 'right');
      const top = order[4];
      if (S.mean > S.median + 0.5) tag(g, `${FRIENDS[top]}'s €${m[top]} lifts the mean above the middle`, 24, SUBY, INK2, 14, z, 'left', 600);
      else if (S.mean < S.median - 0.5) tag(g, 'the small amounts pull the mean below the middle', 24, SUBY, INK2, 14, z, 'left', 600);
      else tag(g, 'mean and median agree: the amounts are spread evenly', 24, SUBY, INK2, 14, z, 'left', 600);
    }
  }
  $('iStepNo').textContent = `Step ${ik + 1} of ${IDEA_STAGES}`;
  $('iBack').disabled = ik === 0; $('iNext').disabled = ik === IDEA_STAGES - 1;
  const list = m.join(' + '), mid = sorted[2];
  $('ideaSay').innerHTML = [
    `<b>1. Five amounts.</b> A gets €${m[0]}, B €${m[1]}, C €${m[2]}, D €${m[3]} and E €${m[4]}. What is a typical amount? There are two good answers.`,
    `<b>2. Share it out: the mean.</b> Pool all the money, €${S.total}, and give everyone an equal share: €${S.total} ÷ 5 = €${num(S.mean, 2)}. Watch the bits above that level fill the gaps below it. <button class="replay outline" type="button">Watch again</button>`,
    `<b>3. Line them up: the median.</b> Sort the friends from least to most and cross off one from each end, then the next pair. The one left in the middle gets €${mid}: the median. <button class="replay outline" type="button">Watch again</button>`,
    `<b>4. Two answers.</b> The mean is €${num(S.mean, 2)}, the median €${mid}. ${S.mean > S.median + 0.5 ? `The one big amount pulls the mean up; the median only cares who is in the middle, so ${S.below} of the 5 friends get less than the mean.` : S.mean < S.median - 0.5 ? 'Here the small amounts pull the mean down below the middle one.' : 'With amounts spread evenly, the two agree.'}`,
  ][ik];
  $('ideaFormula').textContent = [
    `A, B, C, D, E = ${m.join(', ')}`,
    `mean = (${list}) ÷ 5 = ${S.total} ÷ 5 = ${num(S.mean, 2)}`,
    `in order: ${sorted.map((v, i) => i === 2 ? `[${v}]` : v).join(', ')}  →  median = ${mid}`,
    `mean = ${num(S.mean, 2)}    median = ${mid}`,
  ][ik];
  $('ideaCap').textContent = 'Each bar is one friend\'s pocket money in euros a week. The dashed orange line is the mean; the green bar is the median.';
}
function ideaGo(n) { ik = clamp(n, 0, IDEA_STAGES - 1); ideaAt = performance.now(); ideaFig(); }
$('iBack').addEventListener('click', () => ideaGo(ik - 1));
$('iNext').addEventListener('click', () => ideaGo(ik + 1));
$('ideaSay').addEventListener('click', e => { if (e.target.closest('.replay')) ideaGo(ik); });
for (const i of moneyInputs) i.addEventListener('input', () => { ideaAt = performance.now(); ideaFig(); });

// ---------- step figures: the reader's company ----------
// a number line for a step figure, wide enough for everyone
const figMax = v => Math.min(MAXV, Math.max(100, Math.ceil((Math.max(...v) + 5) / 50) * 50));
function dotPlot(g, v, X, y, r, pitch, cols = null) {
  const { pos } = stacks(v);
  v.forEach((x, i) => dot(g, X(x), y - r - 2 - pos[i] * pitch, r, cols ? cols(i) : DOT));
  return pos;
}

// step 1: the distances below and above the mean, laid end to end
function ex1(sec) {
  const [g, , , z] = fig('ex1');
  const v = everyone(), S = summary(v), hi = figMax(v), L = 40, Rr = 600, X = x => L + (Rr - L) * x / hi;
  const order = v.map((_, i) => i).sort((a, b) => v[a] - v[b]), n = v.length;
  const T = still ? 99 : sec % 10, grow = ease(T / 1.6), fly = T - 2.4;
  const AY = 100, rowTop = 148, rp = Math.min(13, 120 / n);
  text(g, `Your ${n} people, mean ${k(S.mean)}`, L, 30, INK, 16, z, 700);
  axis(g, X, 0, hi, hi <= 100 ? 10 : 50, AY, z, 'k', 16);
  dotPlot(g, v, X, AY, 5, 11);
  triangle(g, X(S.mean), AY + 3, 16, MEAN);
  // the end-to-end lines at the bottom: scaled so the longer fits
  const TY1 = 316, TY2 = 352, tot = Math.max(S.left, S.right, 1e-9), sc = Math.min((Rr - L - 10) / (tot * (Rr - L) / hi), 1);
  let accL = 0, accR = 0;
  order.forEach((i, j) => {
    const x = v[i], d = x - S.mean; if (Math.abs(d) < 1e-9) return;
    const y0 = rowTop + j * rp, x0 = X(S.mean), x1 = X(S.mean) + (X(x) - X(S.mean)) * grow;
    const below = d < 0, len = Math.abs(d) * (Rr - L) / hi * sc;
    const start = below ? L + accL : L + accR; if (below) accL += len; else accR += len;
    const u = ease((fly - 0.07 * j) / 0.9);
    const ax = lerp(Math.min(x0, x1), start, u), bx = lerp(Math.max(x0, x1), start + len, u), y = lerp(y0, below ? TY1 : TY2, u);
    const col = below ? LEFT : RIGHT;
    // arrows point from the mean out to the person; once laid in the line they are plain bars
    if (u > 0) { g.globalAlpha = 0.22; arrow(g, x0, y0, x1, col, 2.5, 6); g.globalAlpha = 1; }
    if (u < 0.05) arrow(g, x0, y, x1, col, 2.5, 6); else line(g, ax, y, bx, y, col, 7);
    if (u > 0 && u < 1) dot(g, ax, y, 0.1, col);
    if (u >= 1) line(g, start + len, y - 5, start + len, y + 5, '#fff', 1.5);
  });
  line(g, X(S.mean), rowTop - 8, X(S.mean), rowTop + n * rp, MEAN, 1.5, [4, 4]);
  if (fly > 0.6) {
    text(g, `below the mean, laid end to end: ${num(S.left)}`, L, TY1 - 12, LEFT, 14, z, 700);
    text(g, `above the mean, laid end to end: ${num(S.right)}`, L, TY2 + 24, RIGHT, 14, z, 700);
  } else {
    tag(g, 'each person\'s distance from the mean', X(S.mean) + 8, rowTop - 12, INK2, 13, z, 'left', 600);
  }
  if (fly > 0.07 * n + 1.1) {
    const end = L + Math.max(accL, accR);
    line(g, end, TY1 - 6, end, TY2 + 6, INK, 1.5, [3, 3]);
    tag(g, 'the same length', Math.min(end + 8, 600), TY1 + 24, INK, 14, z, 'left');
  }
  $('cap1').textContent = S.left < 1e-9 ? 'Everyone earns the same, so every distance from the mean is 0: nothing to balance.'
    : `Blue: how far each person below the mean is from it; pink: each person above. Laid end to end both come to ${num(S.left)} thousand euros, so the seesaw balances at ${k(S.mean)}.`;
}

// step 2: the boss's distance from the old mean, cut into n + 1 equal shares
function ex2(sec) {
  const [g, , , z] = fig('ex2');
  const old = [...staff], c = boss ?? BOSS_PAY, n = old.length, m = summary(old).mean, sh = avg_add_shift(m, n, c), m2 = m + sh;
  const L = 40, Rr = 600, X = x => L + (Rr - L) * x / MAXV, AY = 120;
  const T = still ? 99 : sec % 11, cut = T - 2.6, slide = ease((T - 5.2) / 1.4);
  text(g, boss === null ? `Your ${n} people, and a boss on ${k(c)}` : `Your ${n} people, and your boss on ${k(c)}`, L, 30, INK, 16, z, 700);
  axis(g, X, 0, MAXV, 50, AY, z, 'k', 16);
  dotPlot(g, old, X, AY, 5, 11);
  const bossIn = ease(T / 0.8);
  dot(g, lerp(Rr + 20, X(c), bossIn), AY - 7, 5.5, BOSS);
  text(g, 'boss', X(c), AY - 20, BOSS, 13, z, 700, 'center');
  // the fulcrum: at the old mean, sliding to the new one
  const fx = lerp(X(m), X(m2), slide);
  // the boss's distance from the old mean
  const BY = 230, x0 = X(m), x1 = X(c), LB = AY + 30 + 13 * z;
  if (T > 1.0) {
    line(g, x0, LB, x0, BY + 10, MEAN, 1.2, [3, 3]); line(g, x1, LB, x1, BY + 10, BOSS, 1.2, [3, 3]);
    line(g, x0, BY, x1, BY, '#fed7aa', 9);
    tag(g, `boss's distance from the old mean: ${num(c)} − ${num(m)} = ${num(c - m)}`, (x0 + x1) / 2, BY - 14, INK, 14, z, 'center');
  }
  // cut into n + 1 pieces, one after another
  const pieces = n + 1, pw = (x1 - x0) / pieces, shownCuts = Math.min(pieces - 1, Math.floor(clamp(cut / 1.6) * (pieces - 1) + 1e-9));
  if (cut > 0) {
    for (let q = 1; q <= shownCuts; q++) line(g, x0 + q * pw, BY - 7, x0 + q * pw, BY + 7, '#fff', 2.5);
    if (cut > 1.7) { tag(g, `cut into ${pieces} equal shares, one per person:`, L, BY + 34, INK, 14, z, 'left'); tag(g, `${num(c - m)} ÷ ${pieces} = ${num(sh)}`, L, BY + 34 + 20 * z, INK, 14, z, 'left'); }
  }
  // one share slides up to move the fulcrum
  if (T > 4.8) {
    const yy = lerp(BY, AY + 11, slide);
    line(g, lerp(x0, X(m), slide), yy, lerp(x0 + pw, X(m2), slide), yy, MEAN, 9);
  }
  triangle(g, fx, AY + 3, 16, MEAN);
  if (slide > 0.98) {
    tag(g, `old mean ${num(m)} + one share ${num(sh)} = new mean ${num(m2)}`, L, 330, MEAN, 15, z, 'left');
    tag(g, `the median: ${num(summary(old).median)} → ${num(summary([...old, c]).median)}`, L, 330 + 26 * z, MED, 15, z, 'left');
  }
  $('cap2').textContent = `${boss === null ? 'Your company has no boss yet, so this figure brings one in on €250k. ' : ''}Old mean ${k(m)}; the boss's distance above it, ${num(c - m)}, cut into ${pieces} shares of ${num(sh)}; the mean moves by one share to ${k(m2)}.`;
}

// step 3: line up and cross off from both ends
function lineUp(g, sorted, y, z, crossed, mid, L = 30, Rr = 610) {
  const n = sorted.length, cw = (Rr - L) / n, bw = Math.min(54, cw - 4);
  sorted.forEach((v, j) => {
    const x = L + j * cw + (cw - bw) / 2, isOut = crossed(j), isMid = mid(j);
    g.globalAlpha = isOut ? 0.3 : 1;
    g.fillStyle = isMid ? MED : boss !== null && v === boss && j === n - 1 ? BOSS : '#e2e8f0';
    rrect(g, x, y, bw, 40, 6); g.fill();
    text(g, num(v), x + bw / 2, y + 26, isMid || (boss !== null && v === boss && j === n - 1) ? '#fff' : INK, 15, z, 700, 'center');
    if (isOut) line(g, x + 3, y + 37, x + bw - 3, y + 3, INK, 2.5);
    g.globalAlpha = 1;
  });
  return { cw, bw, x: j => L + j * cw + cw / 2 };
}
function ex3(sec) {
  const [g, , , z] = fig('ex3');
  const v = everyone(), sorted = arr(avg_sorted(new Float64Array(v))), n = sorted.length, S = summary(v);
  const pairs = Math.floor((n - 1) / 2), PT = 0.6, T = still ? 99 : sec % (2 + pairs * PT + 3.5), c = T - 1.2;
  const out = j => { const p = Math.min(j, n - 1 - j); return p < pairs && c > p * PT; }, done = c > pairs * PT;
  const mid = j => done && !out(j);
  text(g, `Your ${n} people's pay, lowest to highest (€ thousand)`, 30, 32, INK, 16, z, 700);
  const Ln = lineUp(g, sorted, 130, z, out, mid);
  text(g, 'lowest', 30, 116, INK2, 13, z, 600); text(g, 'highest', 610, 116, INK2, 13, z, 600, 'right');
  // place numbers under the boxes when there is room
  if (Ln.cw >= 26 * z) sorted.forEach((_, j) => text(g, String(j + 1), Ln.x(j), 192, INK2, 12, z, 600, 'center'));
  const crossedNow = Math.min(pairs, Math.max(0, Math.ceil(c / PT)));
  if (c > 0) tag(g, `crossed off: ${crossedNow} from the bottom, ${crossedNow} from the top`, 30, 232, INK, 14, z, 'left', 600);
  if (done) {
    if (n % 2) tag(g, `one left: the ${ord((n + 1) / 2)} of ${n}, so the median is ${k(S.median)}`, 30, 266, MED, 16, z, 'left');
    else { tag(g, `two left: ${num(S.lo)} and ${num(S.hi)}`, 30, 266, MED, 16, z, 'left'); tag(g, 'with an even count, step 5 takes halfway between them', 30, 296, INK2, 14, z, 'left', 600); }
    if (n % 2) tag(g, `${pairs} people earn less, ${pairs} earn more`, 30, 296, INK2, 14, z, 'left', 600);
  }
  // the same people on a number line: crossed-off ones fade, the middle one turns green
  const hi = figMax(sorted), NX = x => 40 + 560 * x / hi, NY = 352, seen = new Map();
  line(g, NX(0), NY, NX(hi), NY, GRID, 2);
  text(g, '€0', NX(0), NY + 8 + 13 * z, INK2, 13, z, 600, 'center'); text(g, `€${hi}k`, NX(hi), NY + 8 + 13 * z, INK2, 13, z, 600, 'center');
  sorted.forEach((x, j) => {
    const q = seen.get(x) || 0; seen.set(x, q + 1);
    g.globalAlpha = out(j) ? 0.25 : 1; dot(g, NX(x), NY - 7 - q * 11, 5, mid(j) ? MED : DOT); g.globalAlpha = 1;
  });
  $('cap3').textContent = `The boxes are your ${n} people's pay in order. One pair is crossed off at a time, the lowest and the highest, until ${n % 2 ? 'one is' : 'two are'} left.`;
}

// step 4: the top earner's pay swings; the mean follows, the median stays
function ex4(sec) {
  const [g, , , z] = fig('ex4');
  const base = everyone(), n = base.length, top = base.indexOf(Math.max(...base)), v0 = base[top];
  const rest = base.filter((_, i) => i !== top), lowest = Math.min(...rest);
  const T = still ? 2.5 : sec % 12;
  // up to €300k, hold, down past the middle to the bottom, back home
  const path = [[0, v0], [0.8, v0], [2.6, MAXV], [3.6, MAXV], [6.4, Math.max(0, lowest - 5)], [7.6, Math.max(0, lowest - 5)], [9.6, v0], [12, v0]];
  let tv = v0; for (let q = 1; q < path.length; q++) if (T <= path[q][0]) { const [t0, a] = path[q - 1], [t1, b] = path[q]; tv = lerp(a, b, ease((T - t0) / (t1 - t0))); break; }
  const v = [...base]; v[top] = tv;
  const S = summary(v);
  // top: the mean and the median against the top earner's pay
  const CL = 70, CR = 600, CT = 58, CB = 158, X = x => CL + (CR - CL) * x / MAXV;
  const ymax = Math.max(summary([...rest, MAXV]).mean, ...rest) * 1.08, Y = y => CB - (CB - CT) * y / ymax;
  line(g, CL, CB, CR, CB, GRID, 1.5); line(g, CL, CT - 6, CL, CB, GRID, 1.5);
  text(g, 'Mean and median as the top earner\'s pay changes', 24, 26, INK, 15, z, 700);
  for (let y = ymax > 60 ? 50 : 25; y <= ymax; y += ymax > 60 ? 50 : 25) { line(g, CL - 5, Y(y), CL, Y(y), GRID, 1.5); text(g, `€${y}k`, CL - 8, Y(y) + 5, INK2, 12, z, 600, 'right'); }
  for (let x = 0; x <= MAXV; x += 100) { line(g, X(x), CB, X(x), CB + 5, GRID, 1.5); text(g, x ? `€${x}k` : '€0', X(x), CB + 6 + 12 * z, INK2, 12, z, 600, 'center'); }
  const pts = []; for (let q = 0; q <= 120; q++) { const x = MAXV * q / 120; pts.push([x, summary([...rest, x])]); }
  for (const [key, col] of [['mean', MEAN], ['median', MED]]) {
    g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 0.55; g.beginPath();
    pts.forEach(([x, s], q) => g[q ? 'lineTo' : 'moveTo'](X(x), Y(s[key]))); g.stroke(); g.globalAlpha = 1;
    dot(g, X(tv), Y(S[key]), 6, col);
  }
  const slopeTxt = `mean: up €1k for every €${n}k`, sx = X(MAXV * 0.7), sy = Y(summary([...rest, MAXV * 0.7]).mean);
  tag(g, slopeTxt, sx, sy - 14, MEAN, 13, z, 'right');
  tag(g, 'median: flat while they stay on top', X(MAXV * 0.62), Y(S.median) + 22, MED, 13, z, 'left');
  // the dots on the number line, the moving one ringed
  const AY = 282;
  axis(g, X, 0, MAXV, 50, AY, z, 'k', 16);
  const { pos } = stacks(v);
  v.forEach((x, i) => dot(g, X(x), AY - 7 - pos[i] * 11, 5, i === top ? BOSS : DOT));
  ring(g, X(tv), AY - 7 - pos[top] * 11, 9, BOSS, 1.5);
  triangle(g, X(S.mean), AY + 3, 15, MEAN);
  const RY1 = AY + 16 + 13 * z + 28 * z, RY2 = RY1 + 24 * z;
  const LT = AY + 26 + 13 * z;
  line(g, X(S.mean), LT, X(S.mean), RY1 - 14 * z, MEAN, 1.2, [3, 3]);
  line(g, X(S.median), LT, X(S.median), RY2 - 14 * z, MED, 1.2, [3, 3]);
  tag(g, `mean ${k(S.mean)}`, X(S.mean), RY1, MEAN, 15, z, 'center');
  tag(g, `median ${k(S.median)}`, X(S.median), RY2, MED, 15, z, 'center');
  text(g, 'the same people on the pay line:', 24, CB + 14 + 30 * z, INK2, 13, z, 600);
  $('cap4').textContent = `The top earner's pay (ringed) swings from ${k(v0)} up to ${k(MAXV)} and down past the middle. Top: the mean is a sloping line, the median stays flat until the dot crosses the middle of the line-up.`;
}

// step 5: an even count, halfway between the middle two
function ex5(sec) {
  const [g, , , z] = fig('ex5');
  let v = everyone(), note = '';
  if (v.length % 2) { const top = v.indexOf(Math.max(...v)); v = v.filter((_, i) => i !== top); note = `Your ${v.length + 1} people are an odd number, so this figure leaves out the top earner. `; }
  const sorted = arr(avg_sorted(new Float64Array(v))), n = sorted.length, S = summary(v), a = S.lo, b = S.hi;
  const T = still ? 99 : sec % 9, drop = ease((T - 1.2) / 1.0), half = ease((T - 2.8) / 1.0);
  text(g, `${n} people: an even number`, 30, 32, INK, 16, z, 700);
  const Ln = lineUp(g, sorted, 60, z, j => j < n / 2 - 1 || j > n / 2, j => j === n / 2 - 1 || j === n / 2);
  // a close-up number line around the two middle values
  const span = Math.max(10, b - a), lo = Math.max(0, a - span), hi = b + span, L = 80, Rr = 560, X = x => L + (Rr - L) * (x - lo) / (hi - lo), AY = 250;
  axis(g, X, lo, hi, 5, AY, z, 'k', 16);
  for (const [j, val] of [[n / 2 - 1, a], [n / 2, b]]) {
    const sx = Ln.x(j), sy = 104, tx = X(val), ty = AY - 9;
    const off = a === b ? (j === n / 2 - 1 ? -11 : 11) * drop : 0;
    dot(g, lerp(sx, tx, drop) + off, lerp(sy, ty, drop), 8, MED);
    if (drop >= 1) text(g, num(val), tx + off, ty - 16, MED, 14, z, 700, 'center');
  }
  if (half > 0) {
    const mx = X((a + b) / 2);
    const BY = AY + 30 + 16 * z;
    line(g, X(a), BY, X(b), BY, MED, 2);
    line(g, X(a), BY - 6, X(a), BY + 6, MED, 2); line(g, X(b), BY - 6, X(b), BY + 6, MED, 2);
    g.globalAlpha = half; triangle(g, mx, AY + 2, 14, MED); g.globalAlpha = 1;
    if (half >= 1) tag(g, a === b ? `both are ${num(a)}, so the median is ${num(a)}` : `median = (${num(a)} + ${num(b)}) ÷ 2 = ${num(S.median)}`, mx, AY + 62 + 16 * z, MED, 16, z, 'center');
  }
  $('cap5').textContent = `${note}Crossing off from both ends leaves the ${ord(n / 2)} and the ${ord(n / 2 + 1)}. They drop onto a close-up number line and the median is the point halfway between them.`;
}

// step 6: US household incomes, 2024 (US Census Bureau, P60-286, Table A-2)
const US_EDGES = [0, 15, 25, 35, 50, 75, 100, 150, 200], US_SHARE = [7.1, 6.4, 6.8, 9.9, 15.1, 12.0, 16.7, 10.1], US_TOP = 16.0, US_MED = 83.73, US_MEAN = 121.0;
function ex6(sec) {
  const [g, , , z] = fig('ex6');
  const L = 50, Rr = 470, B = 300, X = x => L + (Rr - L) * x / 200, dens = US_SHARE.map((s, q) => s / ((US_EDGES[q + 1] - US_EDGES[q]) / 10));
  const top = Math.max(...dens) * 1.25, Y = d => B - (B - 80) * d / top;
  const T = still ? 99 : sec % 10, grow = ease(T / 1.2), shade = ease((T - 1.6) / 0.8), slide = ease((T - 3.2) / 1.6);
  text(g, 'US households by income, 2024', 24, 30, INK, 16, z, 700);
  text(g, 'height: share of households per $10k of income', 24, 52, INK2, 13, z, 600);
  const modeQ = dens.indexOf(Math.max(...dens));
  dens.forEach((d, q) => {
    const x0 = X(US_EDGES[q]), x1 = X(US_EDGES[q + 1]), y = lerp(B, Y(d), grow);
    // left of the median shaded green, right of it grey, once the median appears
    const xm = X(US_MED);
    g.fillStyle = '#cbd5e1'; g.fillRect(x0 + 1, y, x1 - x0 - 2, B - y);
    if (shade > 0 && x0 < xm) { g.globalAlpha = shade; g.fillStyle = '#99d5cc'; g.fillRect(x0 + 1, y, Math.min(x1, xm) - x0 - 1 - (x1 <= xm ? 1 : 0), B - y); g.globalAlpha = 1; }
    if (q === modeQ && grow >= 1) { g.strokeStyle = MODE; g.lineWidth = 2.5; g.strokeRect(x0 + 1, y, x1 - x0 - 2, B - y); }
  });
  // the 16 % with $200k and more: an open-ended bracket, drawn as a box off to the right
  const bx = 500, bw = 110, bh = (B - 80) * 0.16 * 0.9;
  g.globalAlpha = grow; g.fillStyle = '#cbd5e1'; g.fillRect(bx, B - bh, bw, bh); g.globalAlpha = 1;
  g.strokeStyle = INK2; g.setLineDash([4, 4]); g.lineWidth = 1; g.strokeRect(bx, B - bh, bw, bh); g.setLineDash([]);
  text(g, '16 %: $200k', bx + bw / 2, B - bh - 26, INK, 13, z, 700, 'center');
  text(g, 'and more, far out', bx + bw / 2, B - bh - 9, INK, 13, z, 700, 'center');
  arrow(g, bx + 10, B - bh / 2, bx + bw - 6, INK2, 2, 8);
  line(g, L, B, Rr, B, GRID, 2);
  for (const x of [0, 50, 100, 150, 200]) text(g, `$${x}k`, X(x), B + 20, INK2, 13, z, 600, 'center');
  if (grow >= 1) tag(g, 'purple: the most common bracket (mode), $25k–35k', L - 20, B + 50 + 40 * z, MODE, 13, z, 'left');
  if (shade > 0) {
    const xm = X(US_MED), below = avg_grouped_below(new Float64Array([...US_EDGES, 1000]), new Float64Array([...US_SHARE, US_TOP]), US_MED);
    line(g, xm, 96, xm, B, MED, 2.5);
    tag(g, `median $83,730`, xm, 96, MED, 14, z, 'center');
    if (shade >= 1) { tag(g, `${Math.round(below * 100)} %`, X(42), B - 20, MED, 14, z, 'center'); tag(g, `${100 - Math.round(below * 100)} %`, X(150), B - 52, INK2, 14, z, 'center'); }
  }
  if (slide > 0) {
    const fx = lerp(X(US_MED), X(US_MEAN), slide);
    triangle(g, fx, B + 28, 18, MEAN);
    if (slide >= 1) { tag(g, 'mean $121,000', fx + 16, B + 40, MEAN, 14, z, 'left'); tag(g, 'pulled right by the tail', fx + 16, B + 40 + 19 * z, MEAN, 13, z, 'left', 600); }
  }
  $('cap6').textContent = 'US Census Bureau, Income in the United States: 2024, Table A-2. Brackets are $15k to $50k wide, so the bars show share per $10k. The green part holds half of all households; the mean sits well to the right of it.';
}

// step 7: the mode, by tallying
const SHOES = { 35: 1, 36: 2, 37: 4, 38: 6, 39: 5, 40: 4, 41: 3, 42: 3, 43: 1, 44: 1 };
const COLOURS = [['red', '#dc2626', 7], ['blue', '#2563eb', 9], ['green', '#16a34a', 5], ['yellow', '#eab308', 3], ['brown', '#92400e', 4], ['orange', '#f97316', 2]];
// the order the 30 children answer in: a fixed shuffle so the piles grow unevenly
function shuffled(list) { const a = [...list]; let x = 20261204; for (let i = a.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const SHOE_LIST = shuffled(Object.entries(SHOES).flatMap(([s, c]) => Array(c).fill(+s)));
const COLOUR_LIST = shuffled(COLOURS.flatMap(([, , c], q) => Array(c).fill(q)));
function ex7(sec) {
  const [g, , , z] = fig('ex7');
  const shoes = $('cat').value !== 'colour', list = shoes ? SHOE_LIST : COLOUR_LIST;
  const cats = shoes ? Object.keys(SHOES).map(Number) : COLOURS.map((_, q) => q);
  const L = 40, Rr = 600, B = 300, cw = (Rr - L) / cats.length, sq = Math.min(cw - 10, 22), pitch = sq + 3;
  const T = still ? 99 : sec % 9, landed = Math.min(list.length, Math.floor(T / 0.13));
  text(g, shoes ? 'Shoe sizes (EU) of 30 children, counted one by one' : 'Favourite colours of 30 children, counted one by one', 24, 30, INK, 15, z, 700);
  const piles = new Map(cats.map(c => [c, 0]));
  for (let q = 0; q < landed; q++) {
    const c = list[q], j = piles.get(c); piles.set(c, j + 1);
    const ci = cats.indexOf(c), x = L + ci * cw + (cw - sq) / 2, y = B - (j + 1) * pitch;
    const fresh = clamp((T - q * 0.13) / 0.13), yy = lerp(60, y, ease(fresh));
    g.fillStyle = shoes ? DOT : COLOURS[c][1]; rrect(g, x, yy, sq, sq, 4); g.fill();
  }
  line(g, L, B + 2, Rr, B + 2, GRID, 2);
  cats.forEach((c, ci) => text(g, shoes ? String(c) : COLOURS[c][0], L + ci * cw + cw / 2, B + 22, INK2, 13, z, 600, 'center'));
  if (landed >= list.length) {
    const M = modesOf(list), best = M.values[0], ci = cats.indexOf(best), h = M.count * pitch;
    g.strokeStyle = MODE; g.lineWidth = 2.5; rrect(g, L + ci * cw + (cw - sq) / 2 - 5, B - h - 5, sq + 10, h + 6, 6); g.stroke();
    tag(g, `mode: ${shoes ? `size ${best}` : COLOURS[best][0]} (${M.count} of 30)`, L + ci * cw + cw / 2, B - h - 16, MODE, 14, z, 'center');
    if (shoes) {
      const S = summary(list);
      tag(g, `median ${num(S.median)}   mean ${num(S.mean, 2)}: not a size you can buy`, 24, B + 56, INK2, 14, z, 'left', 600);
    } else {
      tag(g, 'mean: can\'t add colours.  median: colours have no order.', 24, B + 56, INK2, 14, z, 'left', 600);
    }
  }
  $('cap7').textContent = shoes ? 'Each square is one child, dropped onto the pile for their shoe size. The tallest pile is the mode: the size a shop should stock most of.'
    : 'Each square is one child, dropped onto the pile for their favourite colour. Colours can be counted but not added or put in order, so only the mode makes sense.';
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ideaCanvas: ideaFig, ex1, ex2, ex3, ex4, ex5, ex6, ex7 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawSteps(sec = performance.now() / 1000) { for (const id in FIGS) if (id !== 'ideaCanvas') FIGS[id](sec); }
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0, lastPanelT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage')) drawStage(sec);
  if (auto && now - lastPanelT > 200) { lastPanelT = now; panel(sec); }
  if (still) return;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](sec);
}
$('cat').addEventListener('change', () => ex7(performance.now() / 1000));

// ---------- Try this ----------
const TRY = [
  () => setCompany([...START], BOSS_PAY),
  () => setCompany([...START], MAXV),
  () => setCompany(START.map(() => 40), null),
  () => setCompany([25, 30, 30, 30, 35, 40, 40, 40, 65], null),
  () => setCompany([5, 5, 5, 40, 45, 45, 45, 45, 50], null),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

panel(); drawAll(); ideaGo(0);
requestAnimationFrame(frame);
// a narrower drawing on phones, so the dots come out bigger
function fitStage() { const narrow = stage.clientWidth && stage.clientWidth < 600, want = narrow ? 600 : 900; if (stage.width !== want) { stage.width = want; stage.height = narrow ? 390 : 430; SR = want - 40; BEAM = narrow ? 212 : 262; } }
new ResizeObserver(() => { fitStage(); drawAll(); }).observe($('stage'));
fitStage();

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'Nine people earn between €25k and €65k. A boss on €250k joins them. Which moves more, the mean or the median?', options: [
    { label: 'The mean jumps, the median hardly moves', right: true, why: 'The boss’s huge pay is shared out among all ten in the mean. In the line-up the boss is just one more person at the end.' },
    { label: 'Both rise by about the same', why: 'The mean uses how big the boss’s pay is. The median only sees one more person at the top of the line.' },
    { label: 'The median jumps, the mean hardly moves', why: 'It is the other way round: the mean listens to every euro, the median only to the order.' },
    { label: 'Neither moves much: it is 1 person in 10', why: 'One in ten is enough for the mean when that one earns several times what the others do.' }] },
  { prompt: 'The boss’s pay goes up from €250k to €300k. What does the median do?', options: [
    { label: 'It rises by €5k', why: 'That is how far the mean rises: €50k shared among 10. The median does not use amounts.' },
    { label: 'It rises a little', why: 'The boss was already last in the line and still is, so the middle of the line is where it was.' },
    { label: 'It does not move at all', right: true, why: 'The boss was already last in the line. Nobody changed places, so the middle is the same.' }] },
  { prompt: 'Everyone gets the same pay, €40k. Where do the mean, the median and the mode sit?', options: [
    { label: 'All three on €40k', right: true, why: 'Shared out equally it is €40k each, the middle person earns €40k, and €40k is the only stack.' },
    { label: 'Mean and median on €40k, but there is no mode', why: 'There is one: €40k is the value that turns up most often, in fact every time.' },
    { label: 'In three different places', why: 'They only come apart when the values are spread out unevenly. Here nothing is spread out.' }] },
  { prompt: 'Two different values each turn up three times, more often than any other. How many modes does the list have?', options: [
    { label: 'One: the larger of the two', why: 'The mode is about how often a value turns up, not how big it is. Both turn up equally often.' },
    { label: 'Two', right: true, why: 'Both stacks are the tallest, so both values are modes.' },
    { label: 'None', why: 'A list has no mode when every value is different. Here two values are tied for most common.' }] },
  { prompt: 'Three interns on €5k join six people who earn €40k to €50k. Where does the mean land?', options: [
    { label: 'Below the median', right: true, why: 'The three low values pull the mean down towards them. The middle person of the nine is still one of the well-paid six.' },
    { label: 'Above the median', why: 'That happens with a tail of high values, like the boss. Here the tail is on the low side.' },
    { label: 'On the median', why: 'They agree when the values are spread evenly on both sides. Three values far below the rest spoil that.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from averages.rs.
{
  const A = [3, 7, 4, 6, 30], B = [4, 36, 2, 8, 4, 6], C = [30, 55, 20, 40, 30], NEW = 245;
  const a = avg_summary(new Float64Array(A)), b = avg_summary(new Float64Array(B)), c = avg_summary(new Float64Array(C));
  const shift = avg_add_shift(c[2], C.length, NEW), c2 = avg_summary(new Float64Array([...C, NEW]));
  const line = v => Array.from(avg_sorted(new Float64Array(v))).join(', ');
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Five buses were 3, 7, 4, 6 and 30 minutes late', steps: [
      { text: 'Add them up: 3 + 7 + 4 + 6 + 30 =', answer: a[1], explain: 'The total, in minutes.' },
      { text: 'Share the total out equally among the 5 buses. The mean is 50 ÷ 5 =', answer: a[2], explain: 'If every bus had been equally late, each would have been 10 minutes late.' },
      { text: `Line them up: ${line(A)}. The middle one, the median, is`, answer: a[3], explain: 'Two buses were less late than this and two were more late.' },
      { text: 'How many of the 5 buses were less late than the mean?', answer: a[8], explain: 'All but one. The single bus that was 30 minutes late pulled the mean up; the median hardly noticed it.' }] },
    { kind: 'completion', title: 'Six parcels weigh 4, 36, 2, 8, 4 and 6 kg', intro: 'The total and the mean are done. You find the median and count how many are below the mean.', steps: [
      { text: 'Add them up: 4 + 36 + 2 + 8 + 4 + 6 =', answer: b[1], given: true },
      { text: 'The mean is 60 ÷ 6 =', answer: b[2], given: true },
      { text: `Line them up: ${line(B)}. With six values two are left in the middle. The median is`, answer: b[3], hint: `Cross off from both ends. The two left are ${b[4]} and ${b[5]}: take halfway between them.`, explain: `Halfway between ${b[4]} and ${b[5]}. No parcel weighs this, and that is fine.` },
      { text: 'How many of the 6 parcels weigh less than the mean?', answer: b[8], hint: 'Compare each weight with the mean, 10 kg.', explain: 'Every parcel but the 36 kg one. The mean sits far above the median because of that one parcel.' }] },
    { kind: 'independent', title: 'Five people earn 30, 55, 20, 40 and 30 thousand euros. Then someone on 245 joins.', intro: 'All four answers are yours, in thousands of euros.', steps: [
      { text: 'The mean pay of the five:', answer: c[2], hint: 'Add the five and divide by 5.', explain: `The total is ${c[1]}, shared among 5.` },
      { text: 'The median pay of the five:', answer: c[3], hint: 'Put them in order first, then take the middle one.', explain: `In order: ${line(C)}. The third of five is the middle.` },
      { text: 'The newcomer on 245 joins. The mean of the six:', answer: c2[2], hint: 'Take the newcomer’s distance above the old mean, share it among all 6, and add that to the old mean. Or add all six and divide by 6.', explain: `The mean moves up by 210 ÷ 6 = ${shift}. It has doubled because of one person.` },
      { text: 'The median of the six:', answer: c2[3], hint: 'Six values leave two in the middle: take halfway between them.', explain: `In order: ${line([...C, NEW])}. Halfway between ${c2[4]} and ${c2[5]}. The median moved by 5 while the mean moved by 35.` }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the buttons and the pocket-money boxes are shared as controls; the company's pay
// (which lives here, changed by dragging) is handed over too. The demo swing and the animation clocks are each
// person's own.
share(() => ({ staff, boss }), s => {
  const st = nums(s?.staff, MAXSTAFF);
  if (!st || st.length < 2 || st.some(v => v < 0 || v > MAXV)) return;
  const b = s.boss === null ? null : typeof s.boss === 'number' && Number.isFinite(s.boss) && s.boss >= 0 && s.boss <= MAXV ? s.boss : undefined;
  if (b === undefined) return;
  setCompany(st, b);
});
