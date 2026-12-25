// The chain rule: a nudge Δx followed through an inner link u = g(x) and an outer link y = f(u). Maths:
// pkg/lilavati.js (chain.rs). The step figures build each result on screen: the nudge carried from one graph
// to the next, the three number lines with the stretches between them, the ratios settling as the nudge
// shrinks, the outer slope read at the wrong and the right place, a worked derivative checked against the
// curve, and a third link multiplied in.
import init, { chain_inner, chain_outer, chain_inner_rate, chain_outer_rate, chain_value, chain_rate, chain_wrong,
  chain_nudge, chain_third, chain_nudge3, chain_rates3, chain_gear } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one meaning: x and Δx blue, u and Δu amber, y and Δy violet, z teal; the right slope green, the wrong one red
const BLUE = '#2563eb', AMBER = '#d97706', VIOLET = '#5b21b6', TEAL = '#0d9488', GREEN = '#15803d', RED = '#dc2626', INK = '#1c1917', INK2 = '#57534e';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
// a number the way people write it: four figures that matter, no trailing zeros, a real minus sign
function num(v, sig = 4) {
  if (!Number.isFinite(v)) return '–';
  if (Math.abs(v) < 1e-9) return '0';
  return String(Number(v.toPrecision(sig))).replace('-', '−');
}
// a slope written as its formula and its value here, or just the number when the formula is that number
const eq = (expr, v) => (expr === num(v) ? expr : `${expr} = ${num(v)}`);
const par = (v, sig) => (v < 0 ? `(${num(v, sig)})` : num(v, sig));   // a negative number inside a product

// ---------- the chains ----------
// names of the links and of their slopes, the x range drawn, the starting x, what x, u and y are called
const CH = [
  { name: '(3·x + 1)²', inner: '3·x + 1', outer: 'u²', gr: '3', fr: '2·u', all: '2·(3·x + 1)·3', d: [-2, 2], x: 1, n: ['x', 'u', 'y'] },
  { name: 'sin(x²)', inner: 'x²', outer: 'sin u', gr: '2·x', fr: 'cos u', all: 'cos(x²)·2·x', d: [0, 3], x: 1.5, n: ['x', 'u', 'y'] },
  { name: '√(1 + x²)', inner: '1 + x²', outer: '√u', gr: '2·x', fr: '1 ÷ (2·√u)', all: '2·x ÷ (2·√(1 + x²))', d: [-3, 3], x: 1, n: ['x', 'u', 'y'] },
  { name: '1 ÷ (1 + x²)', inner: '1 + x²', outer: '1 ÷ u', gr: '2·x', fr: '−1 ÷ u²', all: '−2·x ÷ (1 + x²)²', d: [-3, 3], x: 1, n: ['x', 'u', 'y'] },
  { name: '2.1·(3·x)', inner: '3·x', outer: '2.1·u', gr: '3', fr: '2.1', all: '2.1·3', d: [0, 4], x: 1, n: ['x: pedal turns', 'u: wheel turns', 'y: metres'] },
];
const THIRD = ['sin y', 'y ÷ 2', 'y²'];
const DXS = [1, 0.5, 0.25, 0.1, 0.05, 0.01, 0.001];
let kind = 0, x = 1, di = 0, auto = !still;
const C = () => CH[kind], DX = () => DXS[di];
// what the graphs show: u over the x range, y over that u range
const RANGES = CH.map((c, k) => {
  let ulo = Infinity, uhi = -Infinity, ylo = Infinity, yhi = -Infinity;
  for (let i = 0; i <= 200; i++) { const u = chain_inner(k, c.d[0] + (c.d[1] - c.d[0]) * i / 200); ulo = Math.min(ulo, u); uhi = Math.max(uhi, u); }
  for (let i = 0; i <= 200; i++) { const y = chain_outer(k, ulo + (uhi - ulo) * i / 200); if (Number.isFinite(y)) { ylo = Math.min(ylo, y); yhi = Math.max(yhi, y); } }
  const pu = (uhi - ulo) * 0.06, py = (yhi - ylo) * 0.1;
  return { u: [ulo - pu, uhi + pu], y: [ylo - py, yhi + py] };
});

// ---------- drawing helpers ----------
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
function frameOf(L, R, T, B, x0, x1, y0, y1) {
  return { X: v => L + (R - L) * (v - x0) / (x1 - x0), Y: v => B - (B - T) * (v - y0) / (y1 - y0), x0, x1, y0, y1, L, R, T, B };
}
function plot(g, f, fn, col, lw, dash) {
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
  g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath();
  const m = 300, span = f.y1 - f.y0; let pen = false;
  for (let i = 0; i <= m; i++) {
    const xv = f.x0 + (f.x1 - f.x0) * i / m, yv = fn(xv);
    if (!Number.isFinite(yv) || yv > f.y1 + 3 * span || yv < f.y0 - 3 * span) { pen = false; continue; }
    pen ? g.lineTo(f.X(xv), f.Y(yv)) : g.moveTo(f.X(xv), f.Y(yv)); pen = true;
  }
  g.stroke(); g.setLineDash([]); g.restore();
}
function niceStep(span, target) { const r = span / target, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
const digits = step => Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
// grid, numbers and the two axis names (each in the colour of its quantity)
function axes(g, f, z, xn, xc, yn, yc) {
  g.lineWidth = 1; g.font = `${Math.round(10 * z)}px system-ui`;
  const sx = niceStep(f.x1 - f.x0, 4), sy = niceStep(f.y1 - f.y0, 4);
  for (let v = Math.ceil(f.x0 / sx - 1e-9) * sx; v <= f.x1 + 1e-9; v += sx) { g.strokeStyle = 'rgba(0,0,0,.07)'; g.beginPath(); g.moveTo(f.X(v), f.T); g.lineTo(f.X(v), f.B); g.stroke(); g.fillStyle = INK2; g.textAlign = 'center'; g.fillText(num(+v.toFixed(6)), f.X(v), f.B + 13 * z); }
  for (let v = Math.ceil(f.y0 / sy - 1e-9) * sy; v <= f.y1 + 1e-9; v += sy) { g.strokeStyle = 'rgba(0,0,0,.07)'; g.beginPath(); g.moveTo(f.L, f.Y(v)); g.lineTo(f.R, f.Y(v)); g.stroke(); g.fillStyle = INK2; g.textAlign = 'right'; g.fillText(num(+v.toFixed(6)), f.L - 4, f.Y(v) + 4); }
  g.textAlign = 'left';
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath();
  if (f.y0 < 0 && f.y1 > 0) { g.moveTo(f.L, f.Y(0)); g.lineTo(f.R, f.Y(0)); }
  if (f.x0 < 0 && f.x1 > 0) { g.moveTo(f.X(0), f.T); g.lineTo(f.X(0), f.B); }
  g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(f.L, f.T, f.R - f.L, f.B - f.T);
  text(g, xn, f.R, f.B + 27 * z, xc, 12, z, 700, 'right');
  text(g, yn, f.L, f.T - 6 * z, yc, 12, z, 700);
}
function dot(g, px, py, r, fill, stroke) { g.fillStyle = fill; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
function seg(g, x0, y0, x1, y1, col, lw, dash) { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }
// a thick arrow along a line
function arrow(g, x0, y0, x1, y1, col, lw) {
  const len = Math.hypot(x1 - x0, y1 - y0); if (len < 0.5) return;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len, hd = Math.min(lw * 2.2, len);
  seg(g, x0, y0, x1 - ux * hd * 0.6, y1 - uy * hd * 0.6, col, lw);
  g.fillStyle = col; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * hd - uy * hd * 0.6, y1 - uy * hd + ux * hd * 0.6); g.lineTo(x1 - ux * hd + uy * hd * 0.6, y1 - uy * hd - ux * hd * 0.6); g.closePath(); g.fill();
}
// the two graphs side by side for chain k: u against x on the left, y against u on the right
function twoGraphs(g, w, z, T, B, k) {
  const c = CH[k], r = RANGES[k], mid = w / 2;
  const f1 = frameOf(36 * z, mid - 12 * z, T, B, c.d[0], c.d[1], r.u[0], r.u[1]);
  const f2 = frameOf(mid + 36 * z, w - 10, T, B, r.u[0], r.u[1], r.y[0], r.y[1]);
  axes(g, f1, z, c.n[0], BLUE, c.n[1], AMBER);
  axes(g, f2, z, c.n[1], AMBER, c.n[2], VIOLET);
  plot(g, f1, v => chain_inner(k, v), INK, 2.5);
  plot(g, f2, v => chain_outer(k, v), INK, 2.5);
  return [f1, f2];
}
// the line through two points, drawn right across the frame
function through(g, f, ax, ay, bx, by, col) {
  if (!(Math.abs(bx - ax) > 0)) return;
  const m = (by - ay) / (bx - ax);
  g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
  seg(g, f.X(f.x0), f.Y(ay + m * (f.x0 - ax)), f.X(f.x1), f.Y(ay + m * (f.x1 - ax)), col, 1.5);
  g.restore();
}

// ---------- the idea: a bicycle, two constant rates ----------
const ROUND = 2.1;   // metres round the wheel
function drawIdea(sec) {
  const [g, w, h, z] = fig('ideaCanvas'), front = +$('front').value, rear = +$('rear').value;
  const [turns, metres] = chain_gear(front, rear, ROUND);
  const t = still ? 5 : sec % 8, p = clamp(t / 5);   // one pedal turn in 5 s, then hold
  const G = h - 104, Rw = 100, wx = 126, wy = G - Rw, cx = wx + 212, cy = wy + 6, rF = front * 1.2, rR = rear * 1.2;
  // the road, and the wheel on it
  seg(g, 10, G, w * 0.56, G, 'rgba(0,0,0,.35)', 2);
  const aw = p * turns * 2 * Math.PI, ap = p * 2 * Math.PI;
  g.strokeStyle = INK2; g.lineWidth = 7; g.beginPath(); g.arc(wx, wy, Rw - 4, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = aw + i * Math.PI / 4; seg(g, wx, wy, wx + (Rw - 8) * Math.cos(a), wy + (Rw - 8) * Math.sin(a), 'rgba(0,0,0,.14)', 1.5); }
  seg(g, wx, wy, wx + (Rw - 8) * Math.cos(aw - Math.PI / 2), wy + (Rw - 8) * Math.sin(aw - Math.PI / 2), AMBER, 4);   // the marked spoke starts pointing up
  // the chain: over the top and under the bottom of both
  seg(g, wx, wy - rR, cx, cy - rF, INK, 2.5); seg(g, wx, wy + rR, cx, cy + rF, INK, 2.5);
  // sprocket and chainring, one dot per tooth
  const teeth = (x0, y0, r, n, a0, col) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x0, y0, r, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = col; for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n; g.beginPath(); g.arc(x0 + r * Math.cos(a), y0 + r * Math.sin(a), 2.4, 0, 7); g.fill(); }
  };
  teeth(wx, wy, rR, rear, aw, AMBER);
  teeth(cx, cy, rF, front, ap, BLUE);
  // the crank and pedal, starting straight up
  const ca = ap - Math.PI / 2, px = cx + 74 * Math.cos(ca), py = cy + 74 * Math.sin(ca);
  seg(g, cx, cy, px, py, BLUE, 6); g.fillStyle = BLUE; g.fillRect(px - 15, py - 5, 30, 10);
  dot(g, cx, cy, 5, BLUE); dot(g, wx, wy, 4, AMBER);
  // the counters: each one is the one above times a rate
  const tx = w * 0.57, lh = 25 * z; let ty = 30 * z;
  text(g, `pedal turns: ${(p).toFixed(2)}`, tx, ty, BLUE, 15, z, 700); ty += lh;
  text(g, `× ${num(turns, 3)}  (${front} ÷ ${rear} teeth)`, tx, ty, INK2, 12, z, 600); ty += lh;
  text(g, `wheel turns: ${(p * turns).toFixed(2)}`, tx, ty, AMBER, 15, z, 700); ty += lh;
  text(g, `× ${ROUND} metres per wheel turn`, tx, ty, INK2, 12, z, 600); ty += lh;
  text(g, `metres: ${(p * metres).toFixed(2)}`, tx, ty, VIOLET, 15, z, 700);
  // the road covered, on a ruler of 10 metres, with a mark at each whole wheel turn
  const X0 = 36, X1 = w - 36, ry = h - 52, MX = v => X0 + (X1 - X0) * v / 10;
  seg(g, X0, ry, X1, ry, 'rgba(0,0,0,.4)', 1.5);
  for (let m = 0; m <= 10; m++) { seg(g, MX(m), ry, MX(m), ry + 6, 'rgba(0,0,0,.4)', 1); if (m % 2 === 0) text(g, m === 10 ? '10 m' : String(m), MX(m), ry + 20 * z, INK2, 11, z, 500, 'center'); }
  if (p > 0) seg(g, X0, ry - 7, MX(p * metres), ry - 7, VIOLET, 9);
  for (let k = 1; k <= Math.floor(p * turns + 1e-9); k++) { seg(g, MX(k * ROUND), ry - 15, MX(k * ROUND), ry + 1, AMBER, 3); text(g, String(k), MX(k * ROUND), ry - 19, AMBER, 11, z, 700, 'center'); }
}
function ideaText() {
  const front = +$('front').value, rear = +$('rear').value, [turns, metres] = chain_gear(front, rear, ROUND);
  $('frontVal').textContent = front; $('rearVal').textContent = rear;
  $('ideaSum').textContent = `${front} ÷ ${rear} = ${num(turns, 3)} wheel turns per pedal turn   ·   ${num(turns, 3)} × ${ROUND} = ${num(metres, 3)} metres per pedal turn`;
  $('ideaCap').textContent = `One turn of the pedals. Blue: the pedals and chainring (x, pedal turns). Amber: the sprocket and wheel (u, wheel turns), with a mark on the road at each whole turn. Violet: the road covered (y, metres). The wheel is ${ROUND} m round, about the size of a road bike's.`;
}
for (const id of ['front', 'rear']) $(id).addEventListener('input', () => { ideaText(); drawIdea(0); });

// ---------- the main picture ----------
const cv = $('stage'), c = cv.getContext('2d');
function drawStage() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.1), ch = C(), dx = DX();
  c.clearRect(0, 0, W, H);
  const [f1, f2] = twoGraphs(c, W, z, 62 * z, H - 34 * z, kind);
  const u = chain_inner(kind, x), y = chain_outer(kind, u), [du, dy, ri, ro] = chain_nudge(kind, x, dx);
  // left: from x along by Δx, up by Δu; the amber u is carried to the left edge
  through(c, f1, x, u, x + dx, u + du, 'rgba(28,25,23,.45)');
  seg(c, f1.X(x), f1.B, f1.X(x), f1.Y(u), 'rgba(37,99,235,.5)', 1.5, [4, 4]);
  seg(c, f1.L, f1.Y(u), f1.X(x), f1.Y(u), 'rgba(217,119,6,.6)', 1.5, [4, 4]);
  seg(c, f1.X(x), f1.Y(u), f1.X(x + dx), f1.Y(u), BLUE, 4);
  seg(c, f1.X(x + dx), f1.Y(u), f1.X(x + dx), f1.Y(u + du), AMBER, 4);
  dot(c, f1.X(x + dx), f1.Y(u + du), 4 * z, INK); dot(c, f1.X(x), f1.Y(u), 5 * z, INK, '#fff');
  dot(c, f1.X(x), f1.B, 5 * z, BLUE, '#fff'); dot(c, f1.L, f1.Y(u), 5 * z, AMBER, '#fff');
  // right: stand at that u, along by Δu, up by Δy
  through(c, f2, u, y, u + du, y + dy, 'rgba(28,25,23,.45)');
  seg(c, f2.X(u), f2.B, f2.X(u), f2.Y(y), 'rgba(217,119,6,.6)', 1.5, [4, 4]);
  seg(c, f2.L, f2.Y(y), f2.X(u), f2.Y(y), 'rgba(91,33,182,.5)', 1.5, [4, 4]);
  seg(c, f2.X(u), f2.Y(y), f2.X(u + du), f2.Y(y), AMBER, 4);
  seg(c, f2.X(u + du), f2.Y(y), f2.X(u + du), f2.Y(y + dy), VIOLET, 4);
  dot(c, f2.X(u + du), f2.Y(y + dy), 4 * z, INK); dot(c, f2.X(u), f2.Y(y), 5 * z, INK, '#fff');
  dot(c, f2.X(u), f2.B, 5 * z, AMBER, '#fff'); dot(c, f2.L, f2.Y(y), 5 * z, VIOLET, '#fff');
  tag(c, `x = ${num(x, 3)}`, f1.X(x) + 8 * z, f1.B - 7 * z, BLUE, 11, z, f1.X(x) > f1.R - 70 * z ? 'right' : 'left');
  tag(c, `u = ${num(u, 3)}`, f2.X(u) + 8 * z, f2.B - 7 * z, AMBER, 11, z, f2.X(u) > f2.R - 70 * z ? 'right' : 'left');
  // what each graph is, and the stretch it gives this nudge
  text(c, `inner link: u = ${ch.inner}`, f1.L, 18 * z, INK, 13, z, 700);
  text(c, `stretch Δu ÷ Δx = ${num(ri)}`, f1.L, 38 * z, INK, 12, z, 600);
  text(c, `outer link: y = ${ch.outer}`, f2.L, 18 * z, INK, 13, z, 700);
  text(c, `stretch Δy ÷ Δu = ${num(ro)}`, f2.L, 38 * z, INK, 12, z, 600);
}
function readout() {
  drawStage();
  const ch = C(), dx = DX(), u = chain_inner(kind, x), y = chain_outer(kind, u), [du, dy, ri, ro, prod, direct] = chain_nudge(kind, x, dx);
  const gi = chain_inner_rate(kind, x), fo = chain_outer_rate(kind, u), rate = chain_rate(kind, x);
  $('xVal').textContent = num(x, 3); $('dxVal').textContent = num(dx);
  const row = (a, b, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><td>${a}</td><td>${b}</td></tr>`;
  const wide = (a, b) => `<tr><td colspan="2">${a}: <span class="mono">${b}</span></td></tr>`;
  $('tbody').innerHTML = wide('x → u → y', `${num(x, 3)} → ${num(u)} → ${num(y)}`)
    + wide('Δx → Δu → Δy', `${num(dx)} → ${num(du)} → ${num(dy)}`)
    + row('inner: Δu ÷ Δx', num(ri)) + row('outer: Δy ÷ Δu', num(ro))
    + row('product', num(prod), 'sum') + row('Δy ÷ Δx directly', num(direct))
    + `<tr class="head"><td colspan="2">What they settle on as the nudge shrinks</td></tr>`
    + row(ch.gr === num(gi) ? 'inner slope' : `inner slope ${ch.gr}`, num(gi)) + row(ch.fr === num(fo) ? 'outer slope' : `outer slope ${ch.fr}`, num(fo))
    + row('slope of the chain', num(rate), 'sum');
  $('note').textContent = du === 0
    ? 'Here Δu is exactly 0: this nudge left u where it was, so Δy ÷ Δu is 0 ÷ 0 and has no value. Make the nudge smaller.'
    : kind === 4 ? 'The bicycle from above: 3 wheel turns per pedal turn, 2.1 metres per wheel turn. Both links are straight lines.'
      : `The chain is y = ${ch.name}: first u = ${ch.inner}, then y = ${ch.outer}.`;
  $('say').innerHTML = `Δx = ${num(dx)} → Δu = ${num(du)} → Δy = ${num(dy)} · ${Number.isFinite(prod) ? `stretches ${num(ri)} × ${par(ro)} = <b>${num(prod)}</b>` : 'Δu is 0, so the outer stretch has no value'} · settles on <b>${num(rate)}</b>`;
}

// ---------- the controls ----------
let autoT = 0;
function setDi(v) { di = clamp(Math.round(v), 0, DXS.length - 1); $('dx').value = di; }
function setAuto(on) { auto = on; $('auto').textContent = on ? '■ Stop' : '▶ Shrink the nudge'; if (on) { autoT = 0; setDi(0); } }
function useKind(k, x0) {
  kind = k; const d = C().d, el = $('x');
  el.min = d[0]; el.max = d[1] - 1; x = clamp(x0 ?? C().x, d[0], d[1] - 1); el.value = x;
}
$('x').addEventListener('input', () => { x = clamp(+$('x').value, C().d[0], C().d[1] - 1); readout(); });
$('dx').addEventListener('input', () => { setAuto(false); setDi(+$('dx').value); readout(); });
$('auto').addEventListener('click', () => { setAuto(!auto); readout(); });
$('kind').addEventListener('change', () => { const k = clamp(+$('kind').value | 0, 0, CH.length - 1); if (k !== kind) useKind(k); readout(); });

// ---------- step figures ----------
// a nudge big enough to see on a graph: yours, or 0.5 when yours is too small to draw
const seen = () => (DX() >= 0.25 ? DX() : 0.5);

// 1: Δx on the left graph becomes Δu, which is carried to the right graph and becomes Δy
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), dx = seen(), t = still ? 99 : sec % 10;
  const [f1, f2] = twoGraphs(g, w, z, 66 * z, h - 34 * z, kind);
  const u = chain_inner(kind, x), y = chain_outer(kind, u), [du, dy] = chain_nudge(kind, x, dx);
  const p1 = ease(t / 1.2), p2 = ease((t - 1.6) / 1.4), p3 = ease((t - 3.4) / 1.5), p4 = ease((t - 5.3) / 1.4);
  const lw = 6;
  // Δx along the bottom of the left graph
  seg(g, f1.X(x), f1.B, f1.X(x + dx * p1), f1.B, BLUE, lw);
  if (p2 > 0) {
    // up to the curve and across to the left edge: the old u and the new u
    for (const [xv, uv] of [[x, u], [x + dx, u + du]]) { seg(g, f1.X(xv), f1.B, f1.X(xv), f1.Y(uv), 'rgba(37,99,235,.45)', 1.2, [4, 4]); seg(g, f1.X(xv), f1.Y(uv), f1.L, f1.Y(uv), 'rgba(217,119,6,.55)', 1.2, [4, 4]); dot(g, f1.X(xv), f1.Y(uv), 3.5 * z, INK); }
    seg(g, f1.L, f1.Y(u), f1.L, f1.Y(u + du * p2), AMBER, lw);
  }
  if (p3 > 0) {
    // the same Δu, carried over to lie along the bottom of the right graph
    const a = [f1.L, f1.Y(u), f1.L, f1.Y(u + du)], b = [f2.X(u), f2.B, f2.X(u + du), f2.B];
    const m = a.map((v, i) => v + (b[i] - v) * p3);
    if (p3 < 1) { g.globalAlpha = 0.75; seg(g, m[0], m[1], m[2], m[3], AMBER, lw); g.globalAlpha = 1; }
    else seg(g, b[0], b[1], b[2], b[3], AMBER, lw);
  }
  if (p4 > 0) {
    for (const [uv, yv] of [[u, y], [u + du, y + dy]]) { seg(g, f2.X(uv), f2.B, f2.X(uv), f2.Y(yv), 'rgba(217,119,6,.55)', 1.2, [4, 4]); seg(g, f2.X(uv), f2.Y(yv), f2.L, f2.Y(yv), 'rgba(91,33,182,.45)', 1.2, [4, 4]); dot(g, f2.X(uv), f2.Y(yv), 3.5 * z, INK); }
    seg(g, f2.L, f2.Y(y), f2.L, f2.Y(y + dy * p4), VIOLET, lw);
  }
  const un = chain_inner(kind, x + dx), yn = chain_outer(kind, un);
  text(g, `Δx = ${num(dx)}, from x = ${num(x, 3)}`, f1.L, 18 * z, BLUE, 13, z, 700);
  if (p2 > 0.5) text(g, `Δu = ${num(un)} − ${par(u)} = ${num(du)}`, f1.L, 38 * z, AMBER, 13, z, 700);
  if (p3 > 0.5) text(g, p4 > 0.5 ? 'the same Δu, starting at u' : 'carry Δu over →', f2.L, 18 * z, AMBER, 13, z, 700);
  if (p4 > 0.5) text(g, `Δy = ${num(yn)} − ${par(y)} = ${num(dy)}`, f2.L, 38 * z, VIOLET, 13, z, 700);
  $('cap1').textContent = `Your chain y = ${C().name} at x = ${num(x, 3)}${dx !== DX() ? `, with a nudge of 0.5 so it can be seen (yours is ${num(DX())})` : ''}. Left: u = ${C().inner}. Right: y = ${C().outer}. The amber Δu that comes out of the left graph is what goes into the right one.`;
}

// 2 and 6: number lines with one scale, each change drawn as an arrow, the stretch written between them
// rows: [{ name, col, v, d, sym }]; stretches: the ratios between one row and the next
function lines(g, w, h, z, top, rows, stretches, t, bottom) {
  const n = rows.length, lo = Math.min(0, ...rows.map(r => r.d)), hi = Math.max(0, ...rows.map(r => r.d));
  const S = w * 0.74 / ((hi - lo) || 1), X0 = w * 0.13 - lo * S, gap = (h - top - bottom) / (n - 0.45), step = niceStep(w / S, 5), dg = digits(step);
  let stub = false;
  rows.forEach((r, i) => {
    const ly = top + gap * (i + 0.55), grow = ease(t - i * 1.5), shown = t >= i * 1.5;
    seg(g, 12, ly, w - 12, ly, 'rgba(0,0,0,.3)', 1.2);
    // numbers along the line, the same distance apart on every line
    for (let v = Math.ceil((r.v - X0 / S) / step) * step; v <= r.v + (w - X0) / S; v += step) {
      const px = X0 + (v - r.v) * S; if (px < 30 || px > w - 30) continue;
      seg(g, px, ly - 4, px, ly + 4, 'rgba(0,0,0,.35)', 1); text(g, v.toFixed(dg).replace('-', '−').replace(/^−(0(\.0+)?)$/, '$1'), px, ly + 17 * z, INK2, 10, z, 500, 'center');
    }
    text(g, r.name, X0 > w * 0.55 ? 14 : w - 14, ly - 9 * z, r.col, 12, z, 700, X0 > w * 0.55 ? 'left' : 'right');
    dot(g, X0, ly, 4.5 * z, r.col, '#fff');
    if (!shown) return;
    let len = r.d * S;
    if (r.d !== 0 && Math.abs(len) < 4) { len = 4 * Math.sign(len); stub = true; }
    arrow(g, X0, ly, X0 + len * grow, ly, r.col, 7);
    // the label sits above the middle of the arrow, but never over the name at the end of the line
    g.font = `600 ${Math.round(12 * z)}px system-ui`;
    const lab = `Δ${r.sym} = ${num(r.d)}`, lw = g.measureText(lab).width, nameW = g.measureText(r.name).width + 22;
    const cx = clamp(X0 + len / 2, (X0 > w * 0.55 ? nameW : 8) + lw / 2, w - (X0 > w * 0.55 ? 8 : nameW) - lw / 2);
    text(g, lab, cx, ly - 9 * z, r.col, 12, z, 700, 'center');
    if (i > 0 && grow > 0.6) {
      const s = stretches[i - 1], my = ly - gap * 0.5 + 5 * z;
      tag(g, Number.isFinite(s) ? `↓ stretch × ${par(s)}   = Δ${r.sym} ÷ Δ${rows[i - 1].sym}` : `↓ Δ${rows[i - 1].sym} is 0: no stretch can be worked out`, w * 0.2, my, INK, 12, z);
    }
  });
  return stub;
}
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), dx = DX(), u = chain_inner(kind, x), y = chain_outer(kind, u), [du, dy, ri, ro, prod, direct] = chain_nudge(kind, x, dx);
  const t = still ? 99 : sec % 9;
  const rows = [{ name: 'x', col: BLUE, v: x, d: dx, sym: 'x' }, { name: `u = ${C().inner}`, col: AMBER, v: u, d: du, sym: 'u' }, { name: `y = ${C().outer}`, col: VIOLET, v: y, d: dy, sym: 'y' }];
  const stub = lines(g, w, h, z, 8 * z, rows, [ri, ro], t, 62 * z);
  if (t > 4.4) tag(g, Number.isFinite(prod) ? `both stretches: ${num(ri)} × ${par(ro)} = ${num(prod)}, and Δy ÷ Δx = ${num(dy)} ÷ ${num(dx)} = ${num(direct)}` : `Δy ÷ Δx = ${num(direct)}`, 12, h - 12 * z, GREEN, 12, z);
  $('cap2').textContent = `Your chain y = ${C().name} at x = ${num(x, 3)} with your nudge Δx = ${num(dx)}. The three lines have the same scale${dx < 0.25 ? ', magnified so the nudge can be seen' : ''}, so the lengths of the arrows show the stretches.${stub ? ' An arrow too short to draw at this scale is shown 4 pixels long.' : ''}`;
}

// 3: the two ratios and their product for each nudge in turn, settling on the slopes
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), N = DXS.length, u = chain_inner(kind, x);
  const data = DXS.map(d => chain_nudge(kind, x, d)), exact = [chain_inner_rate(kind, x), chain_outer_rate(kind, u), chain_rate(kind, x)];
  const k = still ? N - 1 : Math.min(N - 1, Math.floor((sec % (N * 0.9 + 3.5)) / 0.9));
  const series = [2, 3, 4].map(j => data.map(r => r[j]));
  const all = [...series.flat(), ...exact].filter(Number.isFinite);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
  const L = 44 * z, R = w - 132 * z, T = 62 * z, B = h - 44 * z, X = i => L + (R - L) * (i + 0.5) / N, Y = v => B - (B - T) * (v - lo) / (hi - lo);
  const sy = niceStep(hi - lo, 5);
  for (let v = Math.ceil(lo / sy) * sy; v <= hi; v += sy) { seg(g, L, Y(v), R, Y(v), 'rgba(0,0,0,.07)', 1); text(g, num(+v.toFixed(6)), L - 5, Y(v) + 4, INK2, 10, z, 500, 'right'); }
  if (lo < 0 && hi > 0) seg(g, L, Y(0), R, Y(0), 'rgba(0,0,0,.4)', 1);
  DXS.forEach((d, i) => text(g, num(d), X(i), B + 14 * z, i === di ? BLUE : INK2, 10, z, i === di ? 800 : 500, 'center'));
  text(g, 'nudge Δx, shrinking →', (L + R) / 2, B + 31 * z, BLUE, 11, z, 600, 'center');
  seg(g, X(di), T, X(di), B, 'rgba(37,99,235,.25)', 1.5);
  // inner ratio thin and dashed, outer ratio thin, the product thick and green; each heads for its dotted level
  const style = [[INK2, 2, [6, 4]], [INK2, 2, null], [GREEN, 4, null]], names = ['Δu ÷ Δx', 'Δy ÷ Δu', 'product'];
  const ends = [];
  series.forEach((s, j) => {
    const [col, lw, dash] = style[j];
    if (Number.isFinite(exact[j])) seg(g, L, Y(exact[j]), R, Y(exact[j]), col === GREEN ? 'rgba(21,128,61,.5)' : 'rgba(87,83,78,.45)', 1, [2, 4]);
    g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); let pen = false;
    for (let i = 0; i <= k; i++) { if (!Number.isFinite(s[i])) { pen = false; continue; } pen ? g.lineTo(X(i), Y(s[i])) : g.moveTo(X(i), Y(s[i])); pen = true; }
    g.stroke(); g.setLineDash([]);
    for (let i = 0; i <= k; i++) if (Number.isFinite(s[i])) dot(g, X(i), Y(s[i]), (j === 2 ? 4 : 3) * z, col);
    if (Number.isFinite(exact[j])) ends.push({ y: Y(exact[j]), s: `${names[j]} → ${num(exact[j])}`, col });
  });
  // the names at the right, pushed apart where two levels are close
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16 * z) ends[i].y = ends[i - 1].y + 16 * z;
  for (const e of ends) text(g, e.s, R + 6 * z, e.y + 4, e.col, 11, z, 700);
  const r = data[k];
  tag(g, `Δx = ${num(DXS[k])}:  ${num(r[2])} × ${par(r[3])} = ${num(r[4])}`, 10, 20 * z, INK, 13, z);
  if (k === N - 1) tag(g, `settling on  ${num(exact[0])} × ${par(exact[1])} = ${num(exact[2])}`, 10, 42 * z, GREEN, 13, z);
  $('cap3').textContent = `Your chain y = ${C().name} at x = ${num(x, 3)}. Dashed: the inner stretch Δu ÷ Δx. Thin: the outer stretch Δy ÷ Δu. Green: their product. The dotted levels are the slopes they settle on: ${eq(C().gr, exact[0])} for the inner link, ${eq(C().fr, exact[1])} at u = ${num(u, 3)} for the outer link, and ${num(exact[2])} for the chain.${kind === 4 ? ' Straight links: nothing changes, because the stretches never depended on the nudge.' : ''}`;
}

// 4: the slope of the outer curve read at u = x (wrong) and at u = g(x) (right), against the measured slope
function ex4(sec) {
  // Example inputs (docs/CONCEPT_PAGE.md): straight links have the same slope everywhere, so the place cannot
  // matter; the figure then borrows sin(x²) at x = 1.5 and says so
  const k = kind === 4 ? 1 : kind, xv = kind === 4 ? 1.5 : x, ch = CH[k];
  const [g, w, h, z] = fig('ex4'), u = chain_inner(k, xv), gi = chain_inner_rate(k, xv), fr = chain_outer_rate(k, u), fw = chain_outer_rate(k, xv);
  const right = chain_rate(k, xv), wrong = chain_wrong(k, xv), measured = chain_nudge(k, xv, 0.001)[5];
  // the outer curve over its usual range, widened to take in u = x
  const r = RANGES[k], u0 = Math.min(r.u[0], xv - 0.6), u1 = Math.max(r.u[1], xv + 0.6), span = r.y[1] - r.y[0];
  let lo = r.y[0], hi = r.y[1];
  for (let i = 0; i <= 200; i++) { const v = chain_outer(k, u0 + (u1 - u0) * i / 200); if (Number.isFinite(v) && v > r.y[0] - 2 * span && v < r.y[1] + 2 * span) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  const f = frameOf(40 * z, w - 12, 88 * z, h - 34 * z, u0, u1, lo, hi);
  axes(g, f, z, ch.n[1], AMBER, ch.n[2], VIOLET);
  plot(g, f, v => chain_outer(k, v), INK, 2.5);
  const t = still ? 99 : sec % 9, s = ease((t - 1.2) / 2.8), at = xv + (u - xv) * s, done = s >= 1;
  const tangent = (p, col) => {
    const yv = chain_outer(k, p), m = chain_outer_rate(k, p); if (!Number.isFinite(yv) || !Number.isFinite(m)) return;
    // a piece of the tangent about 150 px long, whatever its slope
    const kx = (f.R - f.L) / (f.x1 - f.x0), ky = (f.B - f.T) / (f.y1 - f.y0), half = 75 * z / Math.hypot(kx, m * ky);
    g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
    seg(g, f.X(p - half), f.Y(yv - m * half), f.X(p + half), f.Y(yv + m * half), col, 3.5); g.restore();
    dot(g, f.X(p), f.Y(yv), 5 * z, col, '#fff');
  };
  // the two places on the u axis
  const mark = (p, col) => { seg(g, f.X(p), f.B, f.X(p), f.Y(Number.isFinite(chain_outer(k, p)) ? chain_outer(k, p) : f.y0), col, 1.2, [4, 4]); dot(g, f.X(p), f.B, 5 * z, col, '#fff'); };
  mark(xv, RED); if (done) mark(u, GREEN);
  if (done) { tangent(xv, 'rgba(220,38,38,.45)'); tangent(u, GREEN); } else tangent(at, RED);
  const canW = Number.isFinite(fw);
  tag(g, canW ? `wrong place, u = x = ${num(xv, 3)}: slope ${num(fw)}, and ${num(fw)} × ${par(gi)} = ${num(wrong)}` : `wrong place, u = x = ${num(xv, 3)}: ${ch.outer} has no slope there`, 10, 20 * z, RED, 12, z);
  if (done) tag(g, `right place, u = ${num(u, 3)}: slope ${num(fr)}, and ${num(fr)} × ${par(gi)} = ${num(right)}`, 10, 41 * z, GREEN, 12, z);
  else tag(g, 'slide to where the inner link really put u …', 10, 41 * z, INK2, 12, z);
  if (done) tag(g, `measured: Δy ÷ Δx with Δx = 0.001 is ${num(measured)}`, 10, 62 * z, INK, 12, z);
  const same = Math.abs(u - xv) < 0.12;
  $('cap4').textContent = `${kind === 4 ? 'The bicycle\'s links are straight lines with one slope everywhere, so the place cannot matter there. This figure uses y = sin(x²) at x = 1.5 instead. ' : `Your chain y = ${ch.name} at x = ${num(xv, 3)}. `}The curve is the outer link, y = ${ch.outer}. The inner slope is ${eq(ch.gr, gi)} either way; only the outer slope depends on where you read it.${same ? ' Here u happens to be almost equal to x, so the two places nearly agree. Move x to see them part.' : ''}`;
}

// 5: the four moves written out for the reader's chain, then the answer checked as a tangent to the chain's curve
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), ch = C(), u = chain_inner(kind, x), y = chain_outer(kind, u), gi = chain_inner_rate(kind, x), fo = chain_outer_rate(kind, u), rate = chain_rate(kind, x);
  const t = still ? 99 : sec % 12, lh = 21 * z;
  const rowsT = [
    [`1. name the inside: u = ${ch.inner}. At x = ${num(x, 3)}, u = ${num(u)}`, AMBER],
    [`2. slope of the inside at x: ${eq(ch.gr, gi)}`, INK],
    [`3. slope of the outside at u: ${eq(ch.fr, fo)}`, INK],
    [`4. multiply: ${num(fo)} × ${par(gi)} = ${num(rate)}`, GREEN],
    [`check: the green line has slope ${num(rate)}, and it just touches the curve`, GREEN],
  ];
  rowsT.forEach(([s, col], i) => { if (t >= (i < 4 ? i * 1.4 : 7.4)) text(g, s, 10, 20 * z + i * lh, col, 12.5, z, i < 4 ? 700 : 600); });
  const r = RANGES[kind], f = frameOf(40 * z, w - 12, 20 * z + 5 * lh + 12 * z, h - 34 * z, ch.d[0], ch.d[1], r.y[0], r.y[1]);
  axes(g, f, z, ch.n[0], BLUE, `${ch.n[2]} = ${ch.name}`, VIOLET);
  plot(g, f, v => chain_value(kind, v), INK, 2.5);
  const grow = ease((t - 5.8) / 1.6);
  if (grow > 0) {
    const kx = (f.R - f.L) / (f.x1 - f.x0), ky = (f.B - f.T) / (f.y1 - f.y0), half = grow * 110 * z / Math.hypot(kx, rate * ky);
    g.save(); g.beginPath(); g.rect(f.L, f.T, f.R - f.L, f.B - f.T); g.clip();
    seg(g, f.X(x - half), f.Y(y - rate * half), f.X(x + half), f.Y(y + rate * half), GREEN, 3.5); g.restore();
  }
  seg(g, f.X(x), f.B, f.X(x), f.Y(y), 'rgba(37,99,235,.5)', 1.2, [4, 4]);
  dot(g, f.X(x), f.Y(y), 5 * z, INK, '#fff'); dot(g, f.X(x), f.B, 5 * z, BLUE, '#fff');
  $('cap5').textContent = `Your chain y = ${ch.name} at x = ${num(x, 3)}. Written in x alone, its slope is ${ch.all}: at your x that is ${num(rate)}. The curve below the working is the whole chain, y against x.`;
}

// 6: a third link z = h(y) on the end of the reader's chain
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), link = clamp(+$('link').value | 0, 0, 2), dx = DX(), u = chain_inner(kind, x), y = chain_outer(kind, u), zv = chain_third(link, y);
  const [du, dy, dz, r1, r2, r3, prod, direct] = chain_nudge3(kind, link, x, dx), ex = chain_rates3(kind, link, x);
  const t = still ? 99 : sec % 11;
  const rows = [{ name: 'x', col: BLUE, v: x, d: dx, sym: 'x' }, { name: `u = ${C().inner}`, col: AMBER, v: u, d: du, sym: 'u' }, { name: `y = ${C().outer}`, col: VIOLET, v: y, d: dy, sym: 'y' }, { name: `z = ${THIRD[link]}`, col: TEAL, v: zv, d: dz, sym: 'z' }];
  const stub = lines(g, w, h, z, 8 * z, rows, [r1, r2, r3], t, 84 * z);
  if (t > 5.9) {
    tag(g, Number.isFinite(prod) ? `three stretches: ${num(r1)} × ${par(r2)} × ${par(r3)} = ${num(prod)} = Δz ÷ Δx` : `Δz ÷ Δx = ${num(direct)}`, 12, h - 34 * z, GREEN, 12, z);
    tag(g, `as the nudge shrinks: ${num(ex[0])} × ${par(ex[1])} × ${par(ex[2])} = ${num(ex[3])}`, 12, h - 11 * z, GREEN, 12, z);
  }
  $('cap6').textContent = `Your chain with one more link: z = ${THIRD[link]}, where y = ${C().name}, at x = ${num(x, 3)} with Δx = ${num(dx)}. Four lines, one scale, three stretches. The slope of the third link is read at y = ${num(y)}.${stub ? ' An arrow too short to draw at this scale is shown 4 pixels long.' : ''}`;
}
$('link').addEventListener('change', () => ex6(still ? 99 : 0));

// ---------- the animation: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ideaCanvas: drawIdea, ex1, ex2, ex3, ex4, ex5, ex6 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
// each figure's own clock starts when it comes on screen, so its story starts at the beginning
const since = {};
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  if (auto) {
    autoT += dt;
    // one size smaller every 1.3 s; the smallest is held for 3.5 s before starting again
    if (autoT > (di === DXS.length - 1 ? 3.5 : 1.3)) { autoT = 0; setDi(di === DXS.length - 1 ? 0 : di + 1); readout(); }
  }
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) {
    if (!onScreen.has(id)) { delete since[id]; continue; }
    since[id] ??= now;
    FIGS[id]((now - since[id]) / 1000);
  }
}

// ---------- Try this ----------
function setup(k, x0, d, play = false) {
  $('kind').value = String(k); useKind(k, x0);
  setAuto(play); if (!play) setDi(d);
  readout();
}
const TRY = [
  () => setup(0, 1, 0, true),
  () => setup(0, 0, 6),
  () => setup(1, 1.5, 6),
  () => setup(1, 0, 6),
  () => setup(4, 1, 0, true),
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

useKind(0); setAuto(auto); if (!auto) setDi(1);
ideaText(); readout();
for (const id in FIGS) FIGS[id](still ? 99 : 0);
requestAnimationFrame(frame);
new ResizeObserver(() => readout()).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'The inner link stretches by 3 and, at u = 4, the outer link by 8. As the nudge shrinks, the stretch of the whole chain settles on…', options: [
    { label: '3', why: 'That is the inner link alone.' }, { label: '8', why: 'That is the outer link alone.' },
    { label: '11', why: 'That adds them. The outer link stretches a change the inner link has already stretched.' }, { label: '24', right: true, why: '3 × 8: each link stretches what the one before handed it.' }] },
  { prompt: 'Slide x from 1 down to 0. The inner rate stays 3 the whole way. The slope of the chain will…', options: [
    { label: 'stay at 24', why: 'The inner rate stays, but you move along the outer curve, from u = 4 to u = 1.' },
    { label: 'drop', right: true, why: 'At u = 1 the outer curve is far less steep: 2·u falls from 8 to 2.' }, { label: 'rise', why: 'The outer curve u² gets flatter as u falls towards 0.' }] },
  { prompt: 'sin(x²) at x = 1.5. Move x up a little and u = x² goes up. Does y go up too?', options: [
    { label: 'Yes, y follows u up', why: 'Only where the sine is climbing. At u = 2.25 it is past its peak and coming down.' },
    { label: 'No, y goes down', right: true, why: 'At u = 2.25 the sine is falling, so its slope there is negative.' }, { label: 'y stays put', why: 'It would only stand still at the very top of the sine, near u = 1.57.' }] },
  { prompt: 'sin(x²) at x = 0. The outer rate there is 1. What is the slope of the chain?', options: [
    { label: '1', why: 'The outer link would pass a change on in full, but look at what the inner link gives it at x = 0.' },
    { label: '0', right: true, why: 'x² is flat at 0, so the inner rate is 0, and 1 × 0 = 0.' }, { label: 'It cannot be worked out', why: 'It can: both rates exist there, and they multiply.' }] },
  { prompt: 'The bicycle’s two links are straight lines. As the nudge shrinks, the three ratios will…', options: [
    { label: 'settle slowly, as before', why: 'Curved links need a small nudge. A straight line has the same steepness over any stretch.' },
    { label: 'be the same for every nudge', right: true, why: 'A straight link has one rate everywhere, so the size of the nudge does not matter.' }, { label: 'keep growing', why: 'A ratio of changes along a straight line never changes.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from chain.rs.
const r4 = v => Math.round(v * 1e4) / 1e4;
{
  const u1 = chain_inner(1, 1.5), o1 = chain_outer_rate(1, u1), u3 = chain_inner(3, 1), o3 = chain_outer_rate(3, u3);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The slope of y = (3·x + 1)² at x = 1', steps: [
      { text: 'Name the inside: u = 3·x + 1. At x = 1, u =', answer: chain_inner(0, 1), explain: 'The outside is then y = u².' },
      { text: 'Slope of the inside, 3·x + 1, at x = 1:', answer: chain_inner_rate(0, 1), explain: 'A straight line a·x + b has slope a everywhere.' },
      { text: 'Slope of the outside, u², read at u = 4: 2·u =', answer: chain_outer_rate(0, chain_inner(0, 1)), explain: 'Read at u = 4, where you stand on the outer curve. Not at x = 1.' },
      { text: 'Multiply: 3 × 8 =', answer: chain_rate(0, 1), explain: 'For each 1 that x moves, y moves about 24.' }] },
    { kind: 'completion', title: 'The slope of y = sin(x²) at x = 1.5', intro: 'The first two moves are done. You make the last two. A calculator is fine (in radians).', steps: [
      { text: 'Name the inside: u = x². At x = 1.5, u =', answer: r4(u1), given: true },
      { text: 'Slope of the inside, x², at x = 1.5: 2·x =', answer: chain_inner_rate(1, 1.5), given: true },
      { text: 'Slope of the outside, sin u, read at u = 2.25: cos(2.25) =', answer: r4(o1), tol: 0.01, hint: 'The slope of sin u is cos u. Put in u = 2.25, not x = 1.5. It comes out negative.', explain: 'The sine is already coming down at u = 2.25.' },
      { text: 'Multiply the two slopes:', answer: r4(chain_rate(1, 1.5)), tol: 0.03, hint: 'Inner slope 3 times the outer slope you just found.', explain: 'y falls about 1.9 for each 1 that x rises, even though u is rising.' }] },
    { kind: 'independent', title: 'The slope of y = 1 ÷ (1 + x²) at x = 1', intro: 'All four moves are yours. You will need: the slope of 1 ÷ u is −1 ÷ u².', steps: [
      { text: 'The inside is u = 1 + x². At x = 1, u =', answer: u3, hint: 'Put x = 1 into 1 + x².', explain: 'So the outside is y = 1 ÷ u.' },
      { text: 'Slope of the inside at x = 1:', answer: chain_inner_rate(3, 1), hint: 'The slope of 1 + x² is 2·x.', explain: 'The 1 adds nothing to the slope.' },
      { text: 'Slope of the outside at that u:', answer: o3, tol: 0.005, hint: '−1 ÷ u², with the u you found, not with x.', explain: 'Read at u = 2: −1 ÷ 4.' },
      { text: 'Slope of the chain at x = 1:', answer: chain_rate(3, 1), tol: 0.005, hint: 'Multiply the two slopes.', explain: 'Pick this chain in the picture above and set x = 1 to see the tangent with this slope.' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the chain, x, the nudge, the gears and the third link are controls; whether
// the nudge is shrinking by itself lives here
share(() => ({ auto, di }), s => {
  if (typeof s?.auto !== 'boolean') return;
  if (s.auto !== auto) setAuto(s.auto);
  if (!auto && Number.isInteger(s.di) && s.di >= 0 && s.di < DXS.length) setDi(s.di);
  readout();
});
