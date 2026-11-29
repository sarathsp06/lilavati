// Pythagoras' theorem: squares on the sides of a triangle to count, and two proofs as moving pieces (four
// triangles sliding inside a square of side a + b, and Bhāskara's "Behold!"). Maths: pkg/lilavati.js
// (pythagoras.rs). The step figures build the proof on screen: the square of side a + b cut in four, the
// rectangles cut into triangles, the triangles slid into the corners with the hole's angles worked out, the two
// leftovers compared, Bhāskara's algebra lit piece by piece, and the 12-knot rope pulled into 3-4-5.
import init, { slide_pieces, bhaskara_pieces, third_side, triples } from '../pkg/lilavati.js';
import { share } from '../together/share.js';

await init();
const $ = id => document.getElementById(id);
const INK = '#1c1917', INK2 = '#57534e', TEAL = '#0f766e', BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', ORANGE = '#ea580c', PURPLE = '#7c3aed';
const FILL = { a: 'rgba(37,99,235,.18)', b: 'rgba(22,163,74,.18)', c: 'rgba(217,119,6,.22)', tri: 'rgba(15,118,110,.55)', move: 'rgba(234,88,12,.55)', small: 'rgba(124,58,237,.35)' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const num = v => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2).replace(/0$/, '')).replace('-', '−');
const deg = r => r * 180 / Math.PI;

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
// world (x, y up) box [x0, x1] × [y0, y1] fitted into the canvas box [L, R] × [T, B], same scale both ways
function fit(L, R, T, B, x0, x1, y0, y1) {
  const k = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0)), ox = (L + R) / 2 - k * (x0 + x1) / 2, oy = (T + B) / 2 + k * (y0 + y1) / 2;
  return { X: x => ox + k * x, Y: y => oy - k * y, k };
}
function poly(g, f, pts, fill, stroke, lw = 2, dash) {
  g.beginPath(); for (let i = 0; i < pts.length; i += 2) { const x = f.X(pts[i]), y = f.Y(pts[i + 1]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }
}
const rect = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];
const centre = pts => { let x = 0, y = 0; const n = pts.length / 2; for (let i = 0; i < pts.length; i += 2) { x += pts[i]; y += pts[i + 1]; } return [x / n, y / n]; };
const split = (v, sizes) => { const out = []; let i = 0; for (const n of sizes) { out.push(Array.from(v.slice(i, i + 2 * n))); i += 2 * n; } return out; };
function label(g, f, pts, s, col, size, z) { const [x, y] = centre(pts); text(g, s, f.X(x), f.Y(y) + 5 * z, col, size, z, 700, 'center'); }

// ---------- The idea: squares on the sides of one triangle ----------
let ia = 3, ib = 4, ig = 90;
function idea() {
  const [g, w, h, z] = fig('ideaCv'), gam = ig * Math.PI / 180, c = third_side(ia, ib, gam);
  // the corner C between a and b, then turned so that the side c lies flat at the bottom with C above it
  let C = [0, 0], A = [ib, 0], B = [ia * Math.cos(gam), ia * Math.sin(gam)];
  const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), rot = p => { const x = p[0] - A[0], y = p[1] - A[1], cs = Math.cos(-ang), sn = Math.sin(-ang); return [cs * x - sn * y, sn * x + cs * y]; };
  [C, A, B] = [rot(C), rot(A), rot(B)];
  if (C[1] < 0) { C[1] = -C[1]; A[1] = -A[1]; B[1] = -B[1]; }
  // a square on side P–Q, on the side away from R
  const sq = (P, Q, R) => {
    let n = [-(Q[1] - P[1]), Q[0] - P[0]]; const L = Math.hypot(...n); n = [n[0] / L, n[1] / L];
    if ((R[0] - P[0]) * n[0] + (R[1] - P[1]) * n[1] > 0) n = [-n[0], -n[1]];
    return { P, Q, n, L, pts: [P[0], P[1], Q[0], Q[1], Q[0] + n[0] * L, Q[1] + n[1] * L, P[0] + n[0] * L, P[1] + n[1] * L] };
  };
  const sa = sq(C, B, A), sb = sq(A, C, B), sc = sq(A, B, C);
  const all = [...sa.pts, ...sb.pts, ...sc.pts], xs = all.filter((_, i) => i % 2 === 0), ys = all.filter((_, i) => i % 2);
  const f = fit(20, w - 20, 20, h - 20, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
  for (const [s, fill, col] of [[sa, FILL.a, BLUE], [sb, FILL.b, GREEN], [sc, FILL.c, AMBER]]) {
    poly(g, f, s.pts, fill, col, 2.5);
    // unit squares, in the square's own directions, so they can be counted
    const u = [(s.Q[0] - s.P[0]) / s.L, (s.Q[1] - s.P[1]) / s.L];
    g.strokeStyle = col; g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath();
    for (let k = 1; k < s.L - 1e-6; k++) {
      g.moveTo(f.X(s.P[0] + u[0] * k), f.Y(s.P[1] + u[1] * k)); g.lineTo(f.X(s.P[0] + u[0] * k + s.n[0] * s.L), f.Y(s.P[1] + u[1] * k + s.n[1] * s.L));
      g.moveTo(f.X(s.P[0] + s.n[0] * k), f.Y(s.P[1] + s.n[1] * k)); g.lineTo(f.X(s.Q[0] + s.n[0] * k), f.Y(s.Q[1] + s.n[1] * k));
    }
    g.stroke(); g.globalAlpha = 1;
  }
  poly(g, f, [...A, ...B, ...C], '#fff', INK, 3);
  label(g, f, sa.pts, `a² = ${num(ia * ia)}`, BLUE, 16, z); label(g, f, sb.pts, `b² = ${num(ib * ib)}`, GREEN, 16, z); label(g, f, sc.pts, `c² = ${num(c * c)}`, '#92400e', 17, z);
  // the corner: a square mark at 90°, an arc otherwise
  const d1 = [(A[0] - C[0]) / ib, (A[1] - C[1]) / ib], d2 = [(B[0] - C[0]) / ia, (B[1] - C[1]) / ia], r = 0.45;
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath();
  if (Math.abs(ig - 90) < 0.5) { g.moveTo(f.X(C[0] + d1[0] * r), f.Y(C[1] + d1[1] * r)); g.lineTo(f.X(C[0] + (d1[0] + d2[0]) * r), f.Y(C[1] + (d1[1] + d2[1]) * r)); g.lineTo(f.X(C[0] + d2[0] * r), f.Y(C[1] + d2[1] * r)); }
  else { const a1 = Math.atan2(-d1[1], d1[0]), a2 = Math.atan2(-d2[1], d2[0]); g.arc(f.X(C[0]), f.Y(C[1]), r * f.k, Math.min(a1, a2), Math.max(a1, a2)); }
  g.stroke();
  text(g, `${ig}°`, f.X(C[0]), f.Y(C[1]) - 10 * z, INK, 13, z, 700, 'center');
  $('iaV').textContent = num(ia); $('ibV').textContent = num(ib); $('igV').textContent = `${ig}°`;
  const sum = ia * ia + ib * ib, c2 = c * c, diff = c2 - sum;
  $('ideaFormula').textContent = `a² + b² = ${num(ia * ia)} + ${num(ib * ib)} = ${num(sum)}    c² = ${num(c2)}   ${Math.abs(diff) < 1e-6 ? '✓ equal' : diff > 0 ? '(c² is bigger)' : '(c² is smaller)'}`;
  $('ideaSay').textContent = Math.abs(diff) < 1e-6
    ? `A right angle: the two smaller squares have exactly the area of the big one. c = √${num(c2)} = ${num(c)}.`
    : `The corner is ${ig}°, ${ig > 90 ? 'wider' : 'narrower'} than a right angle, so c² is ${num(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than a² + b². That gap is 2·a·b·cos(${ig}°), which is 0 only at 90°.`;
  $('ideaCap').textContent = `Sides a = ${num(ia)} and b = ${num(ib)} meeting at ${ig}°, with a square built outward on every side. The faint lines mark unit squares.`;
}
for (const [id, set] of [['ia', v => { ia = v; }], ['ib', v => { ib = v; }], ['ig', v => { ig = v; }]]) $(id).addEventListener('input', () => { set(+$(id).value); idea(); });

// ---------- Play: the proofs ----------
let proof = 0, a = 3, b = 4, t = 0, auto = !still, autoClock = 0;
const cv = $('stage'), c = cv.getContext('2d');
function drawProof(g, f, z, pr, a0, b0, tt, big = true) {
  const s = a0 + b0, cc = Math.sqrt(a0 * a0 + b0 * b0), p = Math.min(a0, b0), q = Math.max(a0, b0), fs = big ? 16 : 12;
  if (pr === 0) {
    poly(g, f, rect(0, 0, s, s), '#fff', INK, 2.5);
    if (tt < 0.02) { const hole = [a0, 0, s, a0, b0, s, 0, b0]; poly(g, f, hole, FILL.c, AMBER, 2.5); label(g, f, hole, `c² = ${num(cc * cc)}`, '#92400e', fs + 2, z); }
    if (tt > 0.98) {
      poly(g, f, rect(0, 0, a0, a0), FILL.a, BLUE, 2.5); label(g, f, rect(0, 0, a0, a0), `a² = ${num(a0 * a0)}`, BLUE, fs, z);
      poly(g, f, rect(a0, a0, s, s), FILL.b, GREEN, 2.5); label(g, f, rect(a0, a0, s, s), `b² = ${num(b0 * b0)}`, GREEN, fs, z);
    }
    for (const tri of split(slide_pieces(a0, b0, tt), [3, 3, 3, 3])) poly(g, f, tri, FILL.tri, TEAL, 2);
    if (big) {
      // the sides of the big square: a then b along the bottom and up the left
      text(g, 'a', f.X(a0 / 2), f.Y(0) + 18 * z, INK2, 13, z, 700, 'center'); text(g, 'b', f.X(a0 + b0 / 2), f.Y(0) + 18 * z, INK2, 13, z, 700, 'center');
      text(g, 'b', f.X(0) - 12 * z, f.Y(b0 / 2) + 4, INK2, 13, z, 700, 'center'); text(g, 'a', f.X(0) - 12 * z, f.Y(b0 + a0 / 2) + 4, INK2, 13, z, 700, 'center');
    }
  } else {
    const [L, R, T, U, S] = split(bhaskara_pieces(a0, b0, tt), [3, 3, 3, 3, 4]);
    if (tt < 0.02) { poly(g, f, [0, 0, q + p, 0, q + p, p, q, p, q, q, 0, q], null, INK, 2.5); g.setLineDash([5, 5]); g.strokeStyle = INK2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(f.X(q), f.Y(0)); g.lineTo(f.X(q), f.Y(p)); g.stroke(); g.setLineDash([]); }
    if (tt > 0.98) poly(g, f, [p, 0, p + q, p, q, p + q, 0, q], null, AMBER, 3);
    for (const tri of [T, U]) poly(g, f, tri, FILL.tri, TEAL, 2);
    for (const tri of [L, R]) poly(g, f, tri, FILL.move, ORANGE, 2);
    if (q - p > 1e-9) { poly(g, f, S, FILL.small, PURPLE, 2); if (big || q - p > 0.8) label(g, f, S, `${num(q - p)}²`, PURPLE, fs - 2, z); }
    if (big && tt < 0.02) { text(g, `${a0 >= b0 ? 'a' : 'b'}² = ${num(q * q)}`, f.X(q / 2), f.Y(q) - 10 * z, a0 >= b0 ? BLUE : GREEN, fs, z, 700, 'center'); text(g, `${a0 >= b0 ? 'b' : 'a'}² = ${num(p * p)}`, f.X(q + p / 2), f.Y(p) - 10 * z, a0 >= b0 ? GREEN : BLUE, fs, z, 700, 'center'); }
    if (big && tt > 0.98) text(g, `c² = ${num(cc * cc)}`, f.X(q + p / 2 + 0.3), f.Y(p + q) + 4 * z, '#92400e', fs + 2, z, 700, 'left');
  }
}
function readout() {
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2), s = a + b, cc2 = a * a + b * b;
  c.clearRect(0, 0, W, H);
  const f = fit(40 * z, W - 40 * z, 50 * z, H - 36 * z, 0, s, 0, s);
  drawProof(c, f, z, proof, a, b, t);
  const where = t < 0.02 ? 'start' : t > 0.98 ? 'end' : 'moving';
  if (proof === 0) tag(c, where === 'start' ? 'uncovered: one square on the long side, c²' : where === 'end' ? 'uncovered: a square on each short side, a² + b²' : 'the four triangles slide; the big square stays the same', 12, 24 * z, INK, 14, z);
  else tag(c, where === 'start' ? 'the squares a² and b² side by side, cut into five pieces' : where === 'end' ? 'the same five pieces make the square c²' : 'two triangles swing a quarter turn', 12, 24 * z, INK, 14, z);
  $('aV').textContent = num(a); $('bV').textContent = num(b); $('t').value = t;
  const rows = proof === 0
    ? [[`Big square (a + b)²`, `${num(s)}² = ${num(s * s)}`], [`Four triangles 4 × ½·a·b`, num(2 * a * b)], [`Left uncovered`, `${num(s * s)} − ${num(2 * a * b)} = ${num(cc2)}`], [`At the start: c²`, num(cc2)], [`At the end: a² + b²`, `${num(a * a)} + ${num(b * b)}`]]
    : [[`Four triangles 4 × ½·a·b`, num(2 * a * b)], [`Small square (b − a)²`, num((b - a) ** 2)], [`Together: c²`, num(2 * a * b + (b - a) ** 2)], [`The chair: a² + b²`, `${num(a * a)} + ${num(b * b)} = ${num(cc2)}`]];
  $('tbody').innerHTML = rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  $('note').textContent = `So c² = ${num(cc2)} and the long side is c = √${num(cc2)} = ${num(Math.sqrt(cc2))}.`;
  $('say').innerHTML = `a = <b>${num(a)}</b>, b = <b>${num(b)}</b>: a² + b² = <b>${num(cc2)}</b> = c², c = <b>${num(Math.sqrt(cc2))}</b>`;
}
function setAuto(on) { auto = on; autoClock = 0; $('auto').textContent = on ? '■ Stop' : '▶ Move the pieces'; }
$('t').addEventListener('input', () => { setAuto(false); t = clamp(+$('t').value); readout(); });
$('auto').addEventListener('click', () => setAuto(!auto));
$('proof').addEventListener('change', () => { proof = +$('proof').value === 1 ? 1 : 0; readout(); });
$('a').addEventListener('input', () => { a = clamp(+$("a").value, 1, 12); readout(); });
$('b').addEventListener('input', () => { b = clamp(+$("b").value, 1, 12); readout(); });

// ---------- step figures ----------
// 1: the square of side a + b, its four pieces drawn apart
function ex1(sec) {
  const [g, w, h, z] = fig('ex1'), s = a + b, gap = still ? 0.12 : 0.12 * ease(Math.sin((sec % 6) / 6 * Math.PI) * 1.6);
  const f = fit(30, w * 0.6, 50 * z, h - 30 * z, -0.2, s + 0.4, -0.2, s + 0.4), d = gap * s;
  const pieces = [[rect(0, 0, a, a), FILL.a, BLUE, `a² = ${num(a * a)}`], [rect(a + d, a + d, s + d, s + d), FILL.b, GREEN, `b² = ${num(b * b)}`], [rect(a + d, 0, s + d, a), FILL.tri, TEAL, `a·b = ${num(a * b)}`], [rect(0, a + d, a, s + d), FILL.tri, TEAL, `a·b = ${num(a * b)}`]];
  for (const [pts, fill, col, s2] of pieces) { poly(g, f, pts, fill, col, 2.5); label(g, f, pts, s2, col === TEAL ? '#134e4a' : col, 13, z); }
  const X = w * 0.63;
  tag(g, `(a + b)² = (${num(a)} + ${num(b)})² = ${num(s * s)}`, 10, 22 * z, INK, 14, z);
  text(g, 'pieces:', X, 90 * z, INK2, 13, z, 600);
  text(g, `a² = ${num(a * a)}`, X, 116 * z, BLUE, 15, z, 700);
  text(g, `a·b = ${num(a * b)}`, X, 142 * z, TEAL, 15, z, 700);
  text(g, `a·b = ${num(a * b)}`, X, 168 * z, TEAL, 15, z, 700);
  text(g, `b² = ${num(b * b)}`, X, 194 * z, GREEN, 15, z, 700);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, 206 * z); g.lineTo(w - 16, 206 * z); g.stroke();
  text(g, `total ${num(a * a + 2 * a * b + b * b)}`, X, 232 * z, INK, 15, z, 700);
  text(g, `not ${num(a * a + b * b)}: the two`, X, 262 * z, INK2, 13, z, 500);
  text(g, 'rectangles are extra', X, 282 * z, INK2, 13, z, 500);
  $('cap1').textContent = `Your a = ${num(a)} and b = ${num(b)}: (a + b)² = a² + 2·a·b + b² = ${num(a * a)} + ${num(2 * a * b)} + ${num(b * b)} = ${num(s * s)}.`;
}

// 2: each rectangle cut along its diagonal
function ex2(sec) {
  const [g, w, h, z] = fig('ex2'), s = a + b, u = still ? 1 : ease(((sec % 6) - 0.5) / 1.6);
  const f = fit(30, w * 0.6, 50 * z, h - 30 * z, -0.2, s + 0.2, -0.2, s + 0.2);
  poly(g, f, rect(0, 0, a, a), FILL.a, BLUE, 2.5); label(g, f, rect(0, 0, a, a), `a²`, BLUE, 14, z);
  poly(g, f, rect(a, a, s, s), FILL.b, GREEN, 2.5); label(g, f, rect(a, a, s, s), `b²`, GREEN, 14, z);
  for (const tri of split(slide_pieces(a, b, 1), [3, 3, 3, 3])) poly(g, f, tri, u > 0.99 ? FILL.tri : 'rgba(15,118,110,.25)', TEAL, 2);
  // the cut, drawn along each diagonal
  g.strokeStyle = ORANGE; g.lineWidth = 3;
  for (const [x0, y0, x1, y1] of [[a, 0, s, a], [0, s, a, a]]) { g.beginPath(); g.moveTo(f.X(x0), f.Y(y0)); g.lineTo(f.X(x0 + (x1 - x0) * u), f.Y(y0 + (y1 - y0) * u)); g.stroke(); }
  const X = w * 0.63;
  tag(g, 'cut each a × b rectangle along its diagonal', 10, 22 * z, ORANGE, 14, z);
  text(g, 'each half:', X, 100 * z, INK2, 13, z, 600);
  text(g, `½ × ${num(a)} × ${num(b)} = ${num(a * b / 2)}`, X, 126 * z, TEAL, 15, z, 700);
  text(g, 'four halves:', X, 162 * z, INK2, 13, z, 600);
  text(g, `4 × ${num(a * b / 2)} = ${num(2 * a * b)} = 2·a·b`, X, 188 * z, TEAL, 15, z, 700);
  text(g, `long side of each:`, X, 224 * z, INK2, 13, z, 600);
  text(g, `c = √${num(a * a + b * b)} = ${num(Math.sqrt(a * a + b * b))}`, X, 250 * z, AMBER, 15, z, 700);
  $('cap2').textContent = `The square of side ${num(s)} now holds four copies of the triangle with sides ${num(a)}, ${num(b)} and c, and leaves a² and b² uncovered.`;
}

// 3: the triangles slide into the corners; the hole's corner angle worked out
function ex3(sec) {
  const [g, w, h, z] = fig('ex3'), s = a + b, ph = still ? 1 : (sec % 8) / 8, tt = 1 - ease(ph / 0.45);
  const f = fit(30, w - 30, 54 * z, h - 10 * z, -0.3, s + 0.3, -0.3, s + 0.3);
  poly(g, f, rect(0, 0, s, s), '#fff', INK, 2);
  if (tt < 0.02) poly(g, f, [a, 0, s, a, b, s, 0, b], FILL.c, AMBER, 2.5);
  for (const tri of split(slide_pieces(a, b, tt), [3, 3, 3, 3])) poly(g, f, tri, FILL.tri, TEAL, 2);
  tag(g, tt > 0.02 ? 'slide the four triangles into the corners' : 'four sides of length c; and the corners?', 10, 22 * z, INK, 14, z);
  if (tt < 0.02) {
    // at the point (a, 0): α from triangle 1, the hole's corner, β from triangle 2, along a straight line
    const al = Math.atan2(b, a), be = Math.atan2(a, b), cx = f.X(a), cy = f.Y(0), r = 40 * z;
    const arc = (from, to, col, lab, rr) => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, rr, -to, -from); g.stroke(); const m = (from + to) / 2; tag(g, lab, cx + Math.cos(m) * (rr + 34 * z), cy - Math.sin(m) * (rr + 26 * z) + 4, col, 13, z, 'center'); };
    arc(0, be, BLUE, `β = ${deg(be).toFixed(1)}°`, r);
    arc(be, Math.PI - al, AMBER, '90°', r * 0.8);
    arc(Math.PI - al, Math.PI, GREEN, `α = ${deg(al).toFixed(1)}°`, r);
    tag(g, `α + β = ${deg(al).toFixed(1)}° + ${deg(be).toFixed(1)}° = 90°, so the corner between them is 180° − 90° = 90°`, 10, 44 * z, '#92400e', 12, z);
  }
  $('cap3').textContent = `Your triangle's two small angles are ${deg(Math.atan2(b, a)).toFixed(1)}° and ${deg(Math.atan2(a, b)).toFixed(1)}°: always 90° together. So all four corners of the hole are right angles and the hole is a square, c × c.`;
}

// 4: the two arrangements side by side, the triangles taken away
function ex4(sec) {
  const [g, w, h, z] = fig('ex4'), s = a + b, fade = still ? 0.35 : 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(sec * 1.2));
  const fl = fit(16, w / 2 - 16, 70 * z, h - 64 * z, 0, s, 0, s), fr = fit(w / 2 + 16, w - 16, 70 * z, h - 64 * z, 0, s, 0, s);
  for (const [f, tt] of [[fl, 0], [fr, 1]]) {
    poly(g, f, rect(0, 0, s, s), '#fff', INK, 2);
    if (tt === 0) { poly(g, f, [a, 0, s, a, b, s, 0, b], FILL.c, AMBER, 2.5); label(g, f, [a, 0, s, a, b, s, 0, b], `c²`, '#92400e', 16, z); }
    else { poly(g, f, rect(0, 0, a, a), FILL.a, BLUE, 2.5); label(g, f, rect(0, 0, a, a), 'a²', BLUE, 15, z); poly(g, f, rect(a, a, s, s), FILL.b, GREEN, 2.5); label(g, f, rect(a, a, s, s), 'b²', GREEN, 15, z); }
    g.globalAlpha = fade; for (const tri of split(slide_pieces(a, b, tt), [3, 3, 3, 3])) poly(g, f, tri, FILL.tri, TEAL, 2); g.globalAlpha = 1;
  }
  const left = `${num(s * s)} − ${num(2 * a * b)} = ${num(a * a + b * b)}`;
  text(g, '=', w / 2, h / 2, INK, 26, z, 800, 'center');
  tag(g, 'same square, same four triangles: take the triangles away', 10, 22 * z, INK, 14, z);
  tag(g, `(a + b)² − 2·a·b = ${left} on both sides`, 10, 44 * z, TEAL, 13, z);
  text(g, `c² = ${num(a * a + b * b)}`, w / 4, h - 30 * z, '#92400e', 16, z, 700, 'center');
  text(g, `a² + b² = ${num(a * a)} + ${num(b * b)} = ${num(a * a + b * b)}`, 3 * w / 4, h - 30 * z, INK, 16, z, 700, 'center');
  $('cap4').textContent = `Left: the triangles in the corners leave c². Right: slid into two rectangles they leave a² + b². The leftover is ${num(a * a + b * b)} either way, so c² = a² + b².`;
}

// 5: Bhāskara's square on c, its pieces lit as the algebra goes, then the swing into the chair
function ex5(sec) {
  const [g, w, h, z] = fig('ex5'), p = Math.min(a, b), q = Math.max(a, b), ph = still ? 0.5 : (sec % 12) / 12;
  const stage = ph < 0.6 ? Math.floor(ph / 0.15) : 4, tt = ph < 0.6 ? 1 : 1 - ease((ph - 0.65) / 0.2);
  const f = fit(20, w * 0.5, 50 * z, h - 20 * z, -0.2, p + q + 0.2, -0.2, p + q + 0.2);
  const [L, R, T, U, S] = split(bhaskara_pieces(a, b, tt), [3, 3, 3, 3, 4]);
  if (tt > 0.98) poly(g, f, [p, 0, p + q, p, q, p + q, 0, q], null, AMBER, 3);
  const lit = k => (stage === 1 && k < 4) || (stage === 2 && k === 4) || stage >= 3;
  [L, R, T, U].forEach((tri, k) => poly(g, f, tri, lit(k) ? FILL.tri : 'rgba(15,118,110,.2)', TEAL, 2));
  if (q - p > 1e-9) poly(g, f, S, lit(4) ? FILL.small : 'rgba(124,58,237,.12)', PURPLE, 2);
  const X = w * 0.53, lines = [
    [`c² = 4 × ½·a·b + (b − a)²`, INK],
    [`4 × ½·a·b = ${num(2 * a * b)}  (the triangles)`, TEAL],
    [`(b − a)² = ${num((b - a) ** 2)}  (the small square)`, PURPLE],
    [`= 2·a·b + b² − 2·a·b + a²`, INK],
    [`= a² + b² = ${num(a * a)} + ${num(b * b)} = ${num(a * a + b * b)}`, '#92400e'],
  ];
  lines.forEach(([s2, col], i) => { if (i <= stage) text(g, s2, X, (80 + i * 34) * z, col, 13, z, 700); });
  tag(g, tt > 0.98 ? 'Behold! The square on c is four triangles and a small square' : 'swing two triangles: the same pieces make a² and b² side by side', 10, 22 * z, INK, 13, z);
  $('cap5').textContent = `Your a = ${num(a)} and b = ${num(b)}: the small square has side ${num(q - p)}${q === p ? ' (none at all when a = b)' : ''}. The 2·a·b from the triangles cancels the −2·a·b inside (b − a)².`;
}

// 6: the 12-knot rope pulled into a 3-4-5 triangle
const TRIPLES = Array.from(triples(100));
function ex6(sec) {
  const [g, w, h, z] = fig('ex6'), u = still ? 1 : ease(((sec % 8) - 0.8) / 2.5);
  // the triangle: knot 3 at the right angle, knot 0 three along, knot 7 four up
  const K3 = [0, 0], K0 = [3, 0], K7 = [0, 4], knots = [];
  for (let k = 0; k < 12; k++) {
    let p;
    if (k <= 3) p = [3 - k, 0]; else if (k <= 7) p = [0, k - 3]; else { const f2 = (k - 7) / 5; p = [K7[0] + (K0[0] - K7[0]) * f2, K7[1] + (K0[1] - K7[1]) * f2]; }
    const r = 12 / (2 * Math.PI), a0 = -Math.PI / 2 + 2 * Math.PI * k / 12 + 0.6, circ = [1 + r * Math.cos(a0), 1.33 + r * Math.sin(a0)];
    knots.push([circ[0] + (p[0] - circ[0]) * u, circ[1] + (p[1] - circ[1]) * u]);
  }
  const f = fit(30, w * 0.58, 50 * z, h - 30 * z, -1.2, 4.2, -1.2, 4.6);
  g.strokeStyle = '#a16207'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
  knots.forEach(([x, y], k) => (k ? g.lineTo(f.X(x), f.Y(y)) : g.moveTo(f.X(x), f.Y(y)))); g.closePath(); g.stroke();
  knots.forEach(([x, y], k) => { g.fillStyle = [0, 3, 7].includes(k) && u > 0.98 ? ORANGE : '#78350f'; g.beginPath(); g.arc(f.X(x), f.Y(y), 6 * z, 0, 7); g.fill(); });
  if (u > 0.98) {
    const r = 0.35; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(f.X(r), f.Y(0)); g.lineTo(f.X(r), f.Y(r)); g.lineTo(f.X(0), f.Y(r)); g.stroke();
    text(g, '3', f.X(1.5), f.Y(0) + 22 * z, INK, 15, z, 700, 'center'); text(g, '4', f.X(0) - 16 * z, f.Y(2) + 5, INK, 15, z, 700, 'center'); text(g, '5', f.X(1.7), f.Y(2.2), INK, 15, z, 700, 'center');
    tag(g, '3² + 4² = 9 + 16 = 25 = 5²: a right angle', 10, 22 * z, ORANGE, 14, z);
  } else tag(g, 'a loop of rope with 12 evenly spaced knots', 10, 22 * z, '#78350f', 14, z);
  const X = w * 0.62;
  text(g, 'whole-number right triangles:', X, 70 * z, INK2, 12, z, 600);
  for (let i = 0; i < 9; i++) { const [x, y, cc] = TRIPLES.slice(3 * i, 3 * i + 3); text(g, `${x}² + ${y}² = ${cc}²`, X, (96 + i * 24) * z, i === 0 ? ORANGE : INK, 13, z, 700); }
  text(g, `… ${TRIPLES.length / 3} with c up to 100`, X, (96 + 9 * 24) * z, INK2, 12, z, 500);
  $('cap6').textContent = 'Corners at knots 0, 3 and 7 give sides 3, 4 and 5. Egyptian surveyors are often said to have used such ropes; builders still use 3-4-5 with a tape measure.';
}

// ---------- the animation: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
for (const id of ['stage', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6']) io.observe($(id));
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  if (auto && onScreen.has('stage')) {
    // there and back: 1.2 s still, 2.2 s moving, 1.2 s still, 2.2 s back
    autoClock = (autoClock + dt) % 6.8;
    const k = autoClock;
    t = k < 1.2 ? 0 : k < 3.4 ? ease((k - 1.2) / 2.2) : k < 4.6 ? 1 : 1 - ease((k - 4.6) / 2.2);
    readout();
  }
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

// ---------- Try this ----------
function setup(pr, aa, bb, play = true) {
  proof = pr; $('proof').value = String(pr); a = aa; b = bb; $('a').value = aa; $('b').value = bb;
  setAuto(play); if (!play) t = 0;
  readout();
}
const TRY = [
  () => setup(0, 3, 4),
  () => setup(0, 5, 12),
  () => setup(1, 4, 4),
  () => setup(0, 1, 8),
  () => { ia = 3; ib = 4; ig = 120; $('ia').value = 3; $('ib').value = 4; $('ig').value = 120; idea(); $('idea').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { const k = +btn.dataset.try; TRY[k](); if (k < 4) $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

setAuto(auto);
idea(); readout();
for (const id in FIGS) FIGS[id](still ? 0 : 0.01);
requestAnimationFrame(frame);
new ResizeObserver(() => { idea(); readout(); }).observe(cv);

// Together (together/share.js): the proof, a, b, the slider and the triangle above are controls; whether the
// pieces move by themselves lives here
share(() => ({ auto }), s => {
  if (typeof s?.auto === 'boolean' && s.auto !== auto) setAuto(s.auto);
  proof = +$('proof').value === 1 ? 1 : 0; a = clamp(+$("a").value, 1, 12); b = clamp(+$("b").value, 1, 12); t = clamp(+$('t').value);
  ia = clamp(+$('ia').value, 1, 6); ib = clamp(+$('ib').value, 1, 6); ig = clamp(+$('ig').value, 40, 140);
  idea(); readout();
});
