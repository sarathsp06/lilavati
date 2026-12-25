// Pythagoras' theorem: squares on the sides of a triangle to count, and two proofs as moving pieces (four
// triangles sliding inside a square of side a + b, and Bhāskara's "Behold!"). Maths: pkg/lilavati.js
// (pythagoras.rs). The step figures build the proof on screen: the square of side a + b cut in four, the
// rectangles cut into triangles, the triangles slid into the corners with the hole's angles worked out, the two
// leftovers compared, Bhāskara's algebra lit piece by piece, and the 12-knot rope pulled into 3-4-5.
import init, { slide_pieces, bhaskara_pieces, triples, pyth_square, pyth_long_side, pyth_short_side, pyth_distance } from '../pkg/lilavati.js';
import { share } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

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

// ---------- The idea: why c = √(a² + b²), in four stages ----------
// 1 the three squares, 2 the two small ones poured into the big one (it fills exactly), 3 so its area is
// a² + b², 4 its side is the number that times itself gives that area: the square root.
let ia = 3, ib = 4, ik = 0, ideaAt = 0;
const IDEA_STAGES = 4, POUR = 3;   // seconds the pour takes
const sinceIdea = () => (performance.now() - ideaAt) / 1000;
function idea() {
  const [g, w, h, z] = fig('ideaCv'), c = Math.hypot(ia, ib), a2 = ia * ia, b2 = ib * ib, c2 = a2 + b2;
  // the right angle C, then turned so that the side c lies flat at the bottom with C above it
  let C = [0, 0], A = [ib, 0], B = [0, ia];
  const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), rot = p => { const x = p[0] - A[0], y = p[1] - A[1], cs = Math.cos(-ang), sn = Math.sin(-ang); return [cs * x - sn * y, sn * x + cs * y]; };
  [C, A, B] = [rot(C), rot(A), rot(B)];
  if (C[1] < 0) { C[1] = -C[1]; A[1] = -A[1]; B[1] = -B[1]; }
  // a square on side P–Q, on the side away from R; n points outwards, away from the triangle
  const sq = (P, Q, R) => {
    let n = [-(Q[1] - P[1]), Q[0] - P[0]]; const L = Math.hypot(...n); n = [n[0] / L, n[1] / L];
    if ((R[0] - P[0]) * n[0] + (R[1] - P[1]) * n[1] > 0) n = [-n[0], -n[1]];
    return { P, Q, n, L, pts: [P[0], P[1], Q[0], Q[1], Q[0] + n[0] * L, Q[1] + n[1] * L, P[0] + n[0] * L, P[1] + n[1] * L] };
  };
  // the band of a square between distances d0 and d1 from its triangle side
  const band = (s, d0, d1) => [s.P[0] + s.n[0] * d0, s.P[1] + s.n[1] * d0, s.Q[0] + s.n[0] * d0, s.Q[1] + s.n[1] * d0,
    s.Q[0] + s.n[0] * d1, s.Q[1] + s.n[1] * d1, s.P[0] + s.n[0] * d1, s.P[1] + s.n[1] * d1];
  const sa = sq(C, B, A), sb = sq(A, C, B), sc = sq(A, B, C);
  const all = [...sa.pts, ...sb.pts, ...sc.pts], xs = all.filter((_, i) => i % 2 === 0), ys = all.filter((_, i) => i % 2);
  const f = fit(20, w - 20, 24 * z, h - 46 * z, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
  // how far the pour has got: a's square first, then b's
  const t = ik === 1 ? (still ? POUR : sinceIdea()) : ik > 1 ? POUR : 0;
  const ua = ease(t / (POUR / 2)), ub = ease((t - POUR / 2) / (POUR / 2));
  const grid = (s, col) => {
    const u = [(s.Q[0] - s.P[0]) / s.L, (s.Q[1] - s.P[1]) / s.L];
    g.strokeStyle = col; g.globalAlpha = 0.35; g.lineWidth = 1; g.beginPath();
    for (let k = 1; k < s.L - 1e-6; k++) {
      g.moveTo(f.X(s.P[0] + u[0] * k), f.Y(s.P[1] + u[1] * k)); g.lineTo(f.X(s.P[0] + u[0] * k + s.n[0] * s.L), f.Y(s.P[1] + u[1] * k + s.n[1] * s.L));
      g.moveTo(f.X(s.P[0] + s.n[0] * k), f.Y(s.P[1] + s.n[1] * k)); g.lineTo(f.X(s.Q[0] + s.n[0] * k), f.Y(s.Q[1] + s.n[1] * k));
    }
    g.stroke(); g.globalAlpha = 1;
  };
  // the small squares, emptying towards the triangle as they pour
  for (const [s, fill, col, u] of [[sa, FILL.a, BLUE, ua], [sb, FILL.b, GREEN, ub]]) {
    if (u < 1) poly(g, f, band(s, 0, s.L * (1 - u)), fill);
    grid(s, col); poly(g, f, s.pts, null, col, 2.5, u >= 1 ? [6, 5] : null);
  }
  // the big square, filling from its far side: a's area makes a layer a²/c deep, b's area b²/c on top of it
  const ha = a2 / c, hb = b2 / c, POURED_A = 'rgba(37,99,235,.3)', POURED_B = 'rgba(22,163,74,.3)';
  if (ua > 0) poly(g, f, band(sc, c - ha * ua, c), POURED_A);
  if (ub > 0) poly(g, f, band(sc, c - ha - hb * ub, c - ha), POURED_B);
  grid(sc, AMBER); poly(g, f, sc.pts, null, AMBER, ik === 3 ? 3.5 : 2.5);
  poly(g, f, [...A, ...B, ...C], '#fff', INK, 3);
  rightMark(g, f, C, A, B, z);
  // arrows from the small squares into the big one while pouring
  if (ik === 1 && ub < 1) {
    const to = centre(sc.pts);
    for (const [s, col, u] of [[sa, BLUE, ua], [sb, GREEN, ub]]) {
      if (u >= 1) continue;
      const fr = centre(s.pts), x0 = f.X(fr[0]), y0 = f.Y(fr[1]), x1 = f.X(to[0]), y1 = f.Y(to[1]);
      g.strokeStyle = col; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 40 * z, x1, y1 - 10 * z); g.stroke(); g.setLineDash([]);
      g.fillStyle = col; g.beginPath(); g.arc(x1, y1 - 10 * z, 5 * z, 0, 7); g.fill();
    }
  }
  // labels
  label(g, f, sa.pts, ik === 0 ? `a² = ${num(a2)}` : ua < 1 ? `${num(a2 * (1 - ua))}` : `a² = ${num(a2)}`, BLUE, 16, z);
  label(g, f, sb.pts, ik === 0 ? `b² = ${num(b2)}` : ub < 1 ? `${num(b2 * (1 - ub))}` : `b² = ${num(b2)}`, GREEN, 16, z);
  const inBig = ik === 0 ? 'c² = ?' : ik === 1 && ub < 1 ? `${num(a2 * ua + b2 * ub)}` : ik === 1 ? `${num(a2)} + ${num(b2)} = ${num(c2)}` : `c² = ${num(c2)}`;
  label(g, f, sc.pts, inBig, '#92400e', 18, z);
  // stage 4: the side of the big square measured in units, and read off as the square root
  if (ik === 3) {
    const P = [sc.P[0] + sc.n[0] * c, sc.P[1] + sc.n[1] * c], Q = [sc.Q[0] + sc.n[0] * c, sc.Q[1] + sc.n[1] * c], u = [(Q[0] - P[0]) / c, (Q[1] - P[1]) / c];
    g.strokeStyle = '#92400e'; g.lineWidth = 2; g.beginPath();
    for (let k = 0; k <= Math.floor(c + 1e-9); k++) { const x = f.X(P[0] + u[0] * k), y = f.Y(P[1] + u[1] * k); g.moveTo(x, y); g.lineTo(x, y + 9 * z); }
    g.stroke();
    for (let k = 1; k <= Math.floor(c + 1e-9); k++) text(g, String(k), f.X(P[0] + u[0] * k), f.Y(P[1] + u[1] * k) + 22 * z, '#92400e', 12, z, 700, 'center');
    const ok = Math.abs(c - Math.round(c)) < 1e-9;
    text(g, `side c = √${num(c2)} = ${ok ? num(c) : num(c) + '…'}`, f.X((P[0] + Q[0]) / 2), f.Y(P[1]) + 40 * z, '#92400e', 16, z, 700, 'center');
  }
  $('iaV').textContent = num(ia); $('ibV').textContent = num(ib);
  $('iStepNo').textContent = `Step ${ik + 1} of ${IDEA_STAGES}`;
  $('iBack').disabled = ik === 0; $('iNext').disabled = ik === IDEA_STAGES - 1;
  const whole = Math.abs(c - Math.round(c)) < 1e-9, sides = `${num(ia)} × ${num(ia)}`;
  $('ideaSay').innerHTML = [
    `<b>1. A square on every side.</b> The corner between a and b is a right angle. The square on a has side ${num(ia)}, so it holds ${sides} = ${num(a2)} unit squares. The square on b holds ${num(ib)} × ${num(ib)} = ${num(b2)}. How big is the square on the long side c?`,
    `<b>2. Pour the two small squares into the big one.</b> All ${num(a2)} of a's square and all ${num(b2)} of b's square go in. They fill the square on c exactly: nothing left over, no gap. <button class="replay outline" type="button">Watch again</button>`,
    `<b>3. So the big square's area is a² + b².</b> c² is just the name for the area of the square on c. It holds what was poured in: ${num(a2)} + ${num(b2)} = ${num(c2)}.`,
    `<b>4. From the area back to the side.</b> A square's area is its side times itself. So c is the number that, times itself, gives ${num(c2)}: ${whole ? `${num(c)} × ${num(c)} = ${num(c2)}, so c = ${num(c)}` : `${num(c)} × ${num(c)} ≈ ${num(c2)}, so c ≈ ${num(c)}`}. That number is called the square root, written √${num(c2)}. So c = √(a² + b²).`,
  ][ik];
  $('ideaFormula').textContent = [
    `a² = ${num(a2)}    b² = ${num(b2)}    c² = ?`,
    `a² + b² = ${num(a2)} + ${num(b2)} = ${num(c2)}`,
    `c² = a² + b² = ${num(c2)}`,
    `c = √(a² + b²) = √${num(c2)} = ${num(c)}${whole ? '' : '…'}`,
  ][ik];
  $('ideaCap').textContent = `Sides a = ${num(ia)} and b = ${num(ib)} at a right angle, with a square built outward on every side. The faint lines mark unit squares, so you can count.`;
}
function ideaGo(n) { ik = clamp(n, 0, IDEA_STAGES - 1); ideaAt = performance.now(); idea(); }
$('iBack').addEventListener('click', () => ideaGo(ik - 1));
$('iNext').addEventListener('click', () => ideaGo(ik + 1));
$('ideaSay').addEventListener('click', e => { if (e.target.closest('.replay')) ideaGo(1); });
for (const [id, set] of [['ia', v => { ia = v; }], ['ib', v => { ib = v; }]]) $(id).addEventListener('input', () => { set(+$(id).value); idea(); });

// ---------- Play: the proof told one stage at a time ----------
// Each stage draws the pieces with their sides labelled, says in words what to look at, and (from the
// "add it up" stage on) shows the areas as bars drawn to scale, so equal areas are visibly equal lengths.
let proof = 0, a = 3, b = 4, k = 0, enteredAt = 0;
const cv = $('stage'), c = cv.getContext('2d');
const STAGES = [7, 5];
const sinceEntered = () => (performance.now() - enteredAt) / 1000;
// a label beside segment P–Q, pushed away from point O
function side(g, f, P, Q, s, col, z, O, push = 16) {
  const mx = (f.X(P[0]) + f.X(Q[0])) / 2, my = (f.Y(P[1]) + f.Y(Q[1])) / 2;
  let nx = -(f.Y(Q[1]) - f.Y(P[1])), ny = f.X(Q[0]) - f.X(P[0]); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
  // pushed away from O, or towards it when push is negative
  if ((f.X(O[0]) - mx) * nx + (f.Y(O[1]) - my) * ny > 0) { nx = -nx; ny = -ny; }
  tag(g, s, mx + nx * push * z, my + ny * push * z + 5 * z, col, 15, z, 'center');
}
function rightMark(g, f, V, P, Q, z, col = INK) {
  const u = [P[0] - V[0], P[1] - V[1]], v = [Q[0] - V[0], Q[1] - V[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), r = 14 * z / f.k;
  const A1 = [V[0] + u[0] / lu * r, V[1] + u[1] / lu * r], B1 = [V[0] + v[0] / lv * r, V[1] + v[1] / lv * r];
  g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(f.X(A1[0]), f.Y(A1[1])); g.lineTo(f.X(A1[0] + B1[0] - V[0]), f.Y(A1[1] + B1[1] - V[1])); g.lineTo(f.X(B1[0]), f.Y(B1[1])); g.stroke();
}
// bars drawn to scale: rows of [value, fill, stroke, label]
function bars(g, x0, x1, y, z, title, parts, total, dim = false) {
  const sc = (x1 - x0) / total, h = 40 * z;
  text(g, title, x0, y - 8 * z, INK, 14, z, 700);
  let x = x0;
  g.globalAlpha = dim ? 0.35 : 1;
  for (const [v, fill, stroke, lab] of parts) {
    const w = v * sc; g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = stroke; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    if (w > 34 * z) text(g, lab, x + w / 2, y + h / 2 + 5 * z, stroke === TEAL ? '#134e4a' : stroke, 13, z, 700, 'center');
    else text(g, lab, x + w / 2, y + h + 15 * z, stroke, 12, z, 700, 'center');
    x += w;
  }
  g.globalAlpha = 1;
  return y + h;
}
function drawStage() {
  // phones get a taller picture with the bars under the drawing instead of beside it
  const wantH = (cv.clientWidth || cv.width) < 600 ? 1200 : 560; if (cv.height !== wantH) cv.height = wantH;
  const W = cv.width, H = cv.height, z = clamp(0.8 * W / (cv.clientWidth || W), 1, 2.2), cc2 = a * a + b * b, cc = Math.sqrt(cc2), ab2 = 2 * a * b;
  c.clearRect(0, 0, W, H);
  const n = STAGES[proof]; k = clamp(k, 0, n - 1);
  const narrow = H > 700, BX0 = narrow ? 30 * z : W * 0.56, BX1 = W - (narrow ? 30 : 24) * z;   // the bars' column
  const BY1 = narrow ? 640 : 90 * z, BY2 = BY1 + 110 * z, DX1 = narrow ? W - 44 * z : BX0 - 36 * z, DY1 = narrow ? 600 : H - 40 * z;
  let say = '';
  if (proof === 0) {
    const s = a + b, m0 = Math.max(a, b) + 0.5, f = k === 0 ? fit(44 * z, DX1, 46 * z, DY1, -0.5, m0, -0.5, m0) : fit(44 * z, DX1, 46 * z, DY1, 0, s, 0, s), O = [s / 2, s / 2];
    const slideT = k < 4 ? 0 : k === 4 ? ease((sinceEntered() - 0.6) / 2.4) : 1;
    const tris = split(slide_pieces(a, b, slideT), [3, 3, 3, 3]);
    if (k >= 1) poly(c, f, rect(0, 0, s, s), '#fff', INK, 2.5);
    const hole = [a, 0, s, a, b, s, 0, b];
    if (k >= 2 && k <= 3) poly(c, f, hole, FILL.c, AMBER, 3);
    if (k >= 5) { poly(c, f, rect(0, 0, a, a), FILL.a, BLUE, 3); poly(c, f, rect(a, a, s, s), FILL.b, GREEN, 3); }
    const show = k === 0 ? 1 : k === 1 ? Math.min(4, 1 + Math.floor(sinceEntered() / 0.5)) : 4;
    tris.slice(0, show).forEach((t3, i) => poly(c, f, t3, k === 0 || (k === 3 && Math.floor(sinceEntered() * 2) % 2 === 0) ? FILL.move : FILL.tri, k === 0 ? ORANGE : TEAL, 2));
    if (k === 0) {
      const [P, Q, R] = [[0, 0], [a, 0], [0, b]];
      side(c, f, P, Q, `a = ${num(a)}`, BLUE, z, R); side(c, f, P, R, `b = ${num(b)}`, GREEN, z, Q); side(c, f, Q, R, 'c = ?', '#92400e', z, P);
      rightMark(c, f, P, Q, R, z);
      say = `<b>1. One right-angled triangle.</b> Its short sides are a = ${num(a)} and b = ${num(b)}, meeting at a right angle (the little square). The long side c is unknown. The claim: c² = a² + b².`;
    }
    if (k >= 1 && k <= 3) {
      // the sides of the big square, piece by piece: a then b along every side
      const segs = [[[0, 0], [a, 0], 'a'], [[a, 0], [s, 0], 'b'], [[s, 0], [s, a], 'a'], [[s, a], [s, s], 'b'], [[s, s], [b, s], 'a'], [[b, s], [0, s], 'b'], [[0, s], [0, b], 'a'], [[0, b], [0, 0], 'b']];
      if (k === 1) for (const [P, Q, l] of segs) side(c, f, P, Q, l, l === 'a' ? BLUE : GREEN, z, O, 14);
      if (k === 1) say = `<b>2. Four copies in the corners of a square.</b> Each copy is turned a quarter turn from the last. Walk along any side of the big square: one triangle's a, then the next one's b. So the big square has side a + b = ${num(s)} and area (a + b)² = ${num(s * s)}.`;
    }
    if (k === 2 || k === 3) {
      for (let i = 0; i < 4; i++) side(c, f, [hole[2 * i], hole[2 * i + 1]], [hole[(2 * i + 2) % 8], hole[(2 * i + 3) % 8]], 'c', '#92400e', z, O, -16);
      label(c, f, hole, `c²`, '#92400e', 22, z);
      if (k === 2) {
        for (let i = 0; i < 4; i++) { const V = [hole[2 * i], hole[2 * i + 1]], P = [hole[(2 * i + 2) % 8], hole[(2 * i + 3) % 8]], Q = [hole[(2 * i + 6) % 8], hole[(2 * i + 7) % 8]]; rightMark(c, f, V, P, Q, z, '#92400e'); }
        const al = Math.atan2(b, a), be = Math.atan2(a, b), cx = f.X(a), cy = f.Y(0), r = 34 * z;
        const arc = (from, to, col, lab, rr) => { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, rr, -to, -from); c.stroke(); const m = (from + to) / 2; tag(c, lab, cx + Math.cos(m) * (rr + 30 * z), cy - Math.sin(m) * (rr + 22 * z) + 4, col, 13, z, 'center'); };
        arc(0, be, BLUE, `β ${deg(be).toFixed(0)}°`, r); arc(Math.PI - al, Math.PI, GREEN, `α ${deg(al).toFixed(0)}°`, r);
        say = `<b>3. The gap in the middle is a square.</b> Its four sides are the triangles' long sides, all c. Its corners are right angles: where two triangles meet on the bottom edge, their small angles α = ${deg(Math.atan2(b, a)).toFixed(1)}° and β = ${deg(Math.atan2(a, b)).toFixed(1)}° add to 90° (a triangle's angles make 180°), and the straight edge is 180°, so 90° is left for the gap. Its area is c².`;
      }
    }
    if (k >= 3) {
      const y1 = bars(c, BX0, BX1, BY1, z, `big square (a + b)² = ${num(s * s)}`, [[ab2, FILL.tri, TEAL, `4 triangles ${num(ab2)}`], [cc2, FILL.c, AMBER, 'c²']], s * s, k === 4 || k === 5);
      if (k === 3) {
        text(c, `= 4 × ½ × ${num(a)} × ${num(b)}  +  c²`, BX0, y1 + 34 * z, INK, 14, z, 600);
        text(c, `so c² = ${num(s * s)} − ${num(ab2)}`, BX0, y1 + 62 * z, '#92400e', 15, z, 700);
        say = `<b>4. Add up the big square.</b> It is the four triangles plus the gap. Each triangle is half an a × b rectangle, ½ × ${num(a)} × ${num(b)} = ${num(a * b / 2)}, so the four make ${num(ab2)}. The bar is the big square's area, ${num(s * s)}, cut into those two parts.`;
      }
    }
    if (k === 4) say = `<b>5. Slide the same triangles.</b> Move each triangle without turning it, so they pair up into two a × b rectangles. Nothing is added or taken away: it is still the same big square, area ${num(s * s)}, with the same four triangles in it. <button class="replay outline" type="button">Watch again</button>`;
    if (k >= 5) {
      if (k === 5) {
        side(c, f, [0, 0], [a, 0], `a`, BLUE, z, [a / 2, a / 2]); side(c, f, [0, 0], [0, a], `a`, BLUE, z, [a / 2, a / 2]);
        side(c, f, [a, s], [s, s], `b`, GREEN, z, [a + b / 2, a + b / 2]); side(c, f, [s, a], [s, s], `b`, GREEN, z, [a + b / 2, a + b / 2]);
      }
      label(c, f, rect(0, 0, a, a), `a² = ${num(a * a)}`, BLUE, 16, z); label(c, f, rect(a, a, s, s), `b² = ${num(b * b)}`, GREEN, 16, z);
      const y2 = bars(c, BX0, BX1, BY2, z, `same big square = ${num(s * s)}`, [[ab2, FILL.tri, TEAL, `4 triangles ${num(ab2)}`], [a * a, FILL.a, BLUE, 'a²'], [b * b, FILL.b, GREEN, 'b²']], s * s);
      if (k === 5) say = `<b>6. Now the gaps are two squares.</b> One gap has side a, so it is a² = ${num(a * a)}; the other has side b, so it is b² = ${num(b * b)}. The bottom bar: the big square is now 4 triangles + a² + b² = ${num(ab2)} + ${num(a * a)} + ${num(b * b)} = ${num(s * s)}.`;
      if (k === 6) {
        // a bracket showing the amber part above and the blue + green part below cover the same stretch
        const sc = (BX1 - BX0) / (s * s), xL = BX0 + ab2 * sc;
        c.fillStyle = 'rgba(15,118,110,.12)'; c.fillRect(BX0, BY1 - 2, ab2 * sc, y2 - BY1 + 4);
        c.strokeStyle = '#92400e'; c.lineWidth = 2.5; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(xL, BY1 - 10 * z); c.lineTo(xL, y2 + 10 * z); c.moveTo(BX1, BY1 - 10 * z); c.lineTo(BX1, y2 + 10 * z); c.stroke(); c.setLineDash([]);
        text(c, 'same', BX0 + ab2 * sc / 2, y2 + 24 * z, TEAL, 13, z, 700, 'center');
        text(c, 'so these must match', (xL + BX1) / 2, y2 + 24 * z, '#92400e', 13, z, 700, 'center');
        text(c, `c² = a² + b²`, (BX0 + BX1) / 2, y2 + 70 * z, INK, 26, z, 800, 'center');
        text(c, `${num(cc2)} = ${num(a * a)} + ${num(b * b)},  c = √${num(cc2)} = ${num(cc)}`, (BX0 + BX1) / 2, y2 + 100 * z, INK2, 15, z, 600, 'center');
        say = `<b>7. Compare the two bars.</b> Both are the same big square, ${num(s * s)}. Both start with the same four triangles, ${num(ab2)}. So the rest must be equal too: the one square c² before the slide equals the two squares a² + b² after it. c² = ${num(cc2)}, c = ${num(cc)}. The argument never used the numbers ${num(a)} and ${num(b)}, so it holds for every right-angled triangle.`;
      }
    }
  } else {
    // Bhāskara: p ≤ q are the short sides; the square on c holds four triangles and a small square
    const p = Math.min(a, b), q = Math.max(a, b), sm = (q - p) ** 2;
    const tt = k < 3 ? 1 : k === 3 ? 1 - ease((sinceEntered() - 0.6) / 2.4) : 0;
    const [L, R, T, U, S] = split(bhaskara_pieces(a, b, tt), [3, 3, 3, 3, 4]);
    const f = fit(44 * z, DX1, 46 * z, DY1, -0.3, p + q + 0.3, -0.3, p + q + 0.3), O = [(p + q) / 2, (p + q) / 2];
    const big = [p, 0, p + q, p, q, p + q, 0, q];
    if (k >= 1 && k <= 2) poly(c, f, big, '#fff', AMBER, 3);
    const tris = k === 0 ? [T] : [T, U, L, R];
    tris.forEach((t3, i) => poly(c, f, t3, k === 0 ? FILL.move : i >= 2 && k >= 3 ? FILL.move : FILL.tri, k === 0 || (i >= 2 && k >= 3) ? ORANGE : TEAL, 2));
    if (k >= 2 && q - p > 1e-9) poly(c, f, S, FILL.small, PURPLE, 2.5);
    if (k === 0) {
      const V = [p, q], A1 = [0, q], B1 = [p, 0];
      side(c, f, V, A1, `${a <= b ? 'a' : 'b'} = ${num(p)}`, a <= b ? BLUE : GREEN, z, B1); side(c, f, V, B1, `${a <= b ? 'b' : 'a'} = ${num(q)}`, a <= b ? GREEN : BLUE, z, A1); side(c, f, A1, B1, 'c = ?', '#92400e', z, V);
      rightMark(c, f, V, A1, B1, z);
      say = `<b>1. One right-angled triangle.</b> Short sides a = ${num(a)} and b = ${num(b)} at the right angle, long side c unknown. Bhāskara, who wrote <em>Līlāvatī</em>, proved c² = a² + b² with one picture and one word: "Behold!"`;
    }
    if (k === 1 || k === 2) {
      for (let i = 0; i < 4; i++) side(c, f, [big[2 * i], big[2 * i + 1]], [big[(2 * i + 2) % 8], big[(2 * i + 3) % 8]], 'c', '#92400e', z, O, 16);
      if (k === 1) say = `<b>2. Four copies inside the square on c.</b> Lay the four triangles with their long sides along the edges of a square of side c, right angles pointing inwards. The outline is the square on c, area c².`;
    }
    if (k >= 2 && q - p > 1e-9) {
      const [x0, y0] = [S[0], S[1]], [x1] = [S[2]];
      if (k === 2) tag(c, `${num(q)} − ${num(p)} = ${num(q - p)}`, f.X((x0 + x1) / 2), f.Y(y0) + 22 * z, PURPLE, 13, z, 'center');
    }
    if (k >= 2) {
      const y1 = bars(c, BX0, BX1, BY1, z, `square on c = c²`, [[ab2, FILL.tri, TEAL, `4 triangles ${num(ab2)}`], [sm, FILL.small, PURPLE, `${num(q - p)}²`]], cc2, k === 3);
      if (k === 2) {
        text(c, `c² = 4 × ½·a·b + (b − a)²`, BX0, y1 + 34 * z, INK, 15, z, 700);
        text(c, `   = ${num(ab2)} + ${num(sm)} = ${num(ab2 + sm)}`, BX0, y1 + 62 * z, '#92400e', 15, z, 700);
        say = `<b>3. A small square is left in the middle.</b> Each triangle's short side a reaches along the next one's side b and stops short by b − a = ${num(q - p)}${q === p ? ' (here nothing: a = b, so the triangles meet exactly)' : ''}. So c² is four triangles (${num(ab2)}) plus a small square (${num(sm)}).`;
      }
    }
    if (k === 3) say = `<b>4. Swing two triangles.</b> Keep the small square and two triangles where they are. Turn the other two a quarter turn about one corner each. The same five pieces now make a different shape. <button class="replay outline" type="button">Watch again</button>`;
    if (k === 4) {
      poly(c, f, [0, 0, q + p, 0, q + p, p, q, p, q, q, 0, q], null, INK, 3);
      c.setLineDash([5, 5]); c.strokeStyle = INK2; c.lineWidth = 1.5; c.beginPath(); c.moveTo(f.X(q), f.Y(0)); c.lineTo(f.X(q), f.Y(p)); c.stroke(); c.setLineDash([]);
      side(c, f, [0, 0], [q, 0], `${num(q)}`, a >= b ? BLUE : GREEN, z, [q / 2, q / 2]); side(c, f, [0, 0], [0, q], `${num(q)}`, a >= b ? BLUE : GREEN, z, [q / 2, q / 2]);
      side(c, f, [q, 0], [q + p, 0], `${num(p)}`, a >= b ? GREEN : BLUE, z, [q + p / 2, p / 2]); side(c, f, [q + p, 0], [q + p, p], `${num(p)}`, a >= b ? GREEN : BLUE, z, [q + p / 2, p / 2]);
      text(c, `${a >= b ? 'a' : 'b'}² = ${num(q * q)}`, f.X(q / 2), f.Y(q) - 10 * z, a >= b ? BLUE : GREEN, 15, z, 700, 'center');
      text(c, `${a >= b ? 'b' : 'a'}² = ${num(p * p)}`, f.X(q + p / 2), f.Y(p) - 10 * z, a >= b ? GREEN : BLUE, 15, z, 700, 'center');
      const y2 = bars(c, BX0, BX1, BY2, z, `a² + b² = ${num(a * a)} + ${num(b * b)}`, [[a * a, FILL.a, BLUE, 'a²'], [b * b, FILL.b, GREEN, 'b²']], cc2);
      text(c, 'same five pieces, so', (BX0 + BX1) / 2, y2 + 30 * z, INK2, 13, z, 600, 'center');
      text(c, `c² = a² + b²`, (BX0 + BX1) / 2, y2 + 70 * z, INK, 26, z, 800, 'center');
      text(c, `${num(cc2)} = ${num(a * a)} + ${num(b * b)},  c = ${num(cc)}`, (BX0 + BX1) / 2, y2 + 100 * z, INK2, 15, z, 600, 'center');
      say = `<b>5. Behold: the two squares a² and b² side by side.</b> The dashed line splits the shape into a square of side ${num(q)} and one of side ${num(p)}. They are made of exactly the pieces that made c², so c² = a² + b² = ${num(cc2)}. In algebra: c² = 2·a·b + (b − a)² = 2·a·b + b² − 2·a·b + a² = a² + b².`;
    }
  }
  return say;
}
function readout() {
  const say = drawStage(), n = STAGES[proof], cc2 = a * a + b * b, s = a + b;
  $('say').innerHTML = say;
  $('stepNo').textContent = `Step ${k + 1} of ${n}`;
  $('back').disabled = k === 0; $('next').textContent = k === n - 1 ? 'Start again' : 'Next →';
  $('aV').textContent = num(a); $('bV').textContent = num(b);
  const rows = proof === 0
    ? [[`Big square (a + b)²`, `${num(s)}² = ${num(s * s)}`], [`Four triangles 4 × ½·a·b`, num(2 * a * b)], [`Left uncovered`, `${num(s * s)} − ${num(2 * a * b)} = ${num(cc2)}`], [`Before the slide: c²`, num(cc2)], [`After it: a² + b²`, `${num(a * a)} + ${num(b * b)}`]]
    : [[`Four triangles 4 × ½·a·b`, num(2 * a * b)], [`Small square (b − a)²`, num((b - a) ** 2)], [`Together: c²`, num(2 * a * b + (b - a) ** 2)], [`a² + b²`, `${num(a * a)} + ${num(b * b)} = ${num(cc2)}`]];
  $('tbody').innerHTML = rows.map(([x, v]) => `<tr><td>${x}</td><td>${v}</td></tr>`).join('');
  $('note').textContent = `So c² = ${num(cc2)} and the long side is c = √${num(cc2)} = ${num(Math.sqrt(cc2))}.`;
}
function goTo(stage) { k = clamp(stage, 0, STAGES[proof] - 1); enteredAt = performance.now(); readout(); }
$('back').addEventListener('click', () => goTo(k - 1));
$('next').addEventListener('click', () => goTo(k === STAGES[proof] - 1 ? 0 : k + 1));
$('say').addEventListener('click', e => { if (e.target.closest('.replay')) goTo(k); });
$('proof').addEventListener('change', () => { proof = +$('proof').value === 1 ? 1 : 0; goTo(0); });
$('a').addEventListener('input', () => { a = clamp(+$('a').value, 1, 12); readout(); });
$('b').addEventListener('input', () => { b = clamp(+$('b').value, 1, 12); readout(); });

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
  text(g, 'c (not known yet)', X, 250 * z, AMBER, 15, z, 700);   // c = √(a² + b²) is only earned in step 4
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
for (const id of ['ideaCv', 'stage', 'ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'ex6']) io.observe($(id));
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6 };
let last = 0, lastFigs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
  if (document.hidden) return;
  // a stage that moves (copies appearing, the slide, the swing, the blinking parts) is redrawn while it moves
  if (onScreen.has('ideaCv') && ik === 1 && sinceIdea() < POUR + 0.3) idea();
  if (onScreen.has('stage') && sinceEntered() < 4.5) drawStage();
  else if (onScreen.has('stage') && (k === 6 || (proof === 0 && k === 3)) && now - lastFigs >= 33) drawStage();
  if (now - lastFigs < 33) return;
  lastFigs = now;
  for (const id in FIGS) if (onScreen.has(id)) FIGS[id](now / 1000);
}

// ---------- Try this ----------
function setup(pr, aa, bb, stage = 0) {
  proof = pr; $('proof').value = String(pr); a = aa; b = bb; $('a').value = aa; $('b').value = bb;
  goTo(stage);
}
const TRY = [
  () => setup(0, 3, 4, 4),
  () => setup(0, 5, 12, 6),
  () => setup(1, 4, 4, 2),
  () => setup(0, 1, 8, 6),
  () => { ia = 2; ib = 3; $('ia').value = 2; $('ib').value = 3; ideaGo(3); $('idea').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { const k = +btn.dataset.try; TRY[k](); if (k < 4) $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

idea(); goTo(0);
for (const id in FIGS) FIGS[id](still ? 0 : 0.01);
requestAnimationFrame(frame);
new ResizeObserver(() => { idea(); readout(); }).observe(cv);

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'The four triangles slide to new places inside the same square of side 7. The area they leave uncovered will…', options: [
    { label: 'grow', why: 'The square is the same and the triangles are the same four, so what they leave cannot grow.' },
    { label: 'shrink', why: 'The same four triangles cover the same 24 wherever they sit.' },
    { label: 'stay the same', right: true, why: '49 less the same four triangles, both times. Only its shape changes: one square, then two.' }] },
  { prompt: 'Short sides 5 and 12. The long side will be…', options: [
    { label: '17', why: 'That adds the lengths. The squares add: 25 + 144.' },
    { label: '13', right: true, why: '25 + 144 = 169, and 13 × 13 = 169.' },
    { label: '169', why: 'That is c², the area of the square on the long side. The side is its square root.' }] },
  { prompt: 'In Bhāskara’s picture the square in the middle has side b − a. Make a and b equal, and that square will…', options: [
    { label: 'shrink to nothing', right: true, why: 'b − a is 0, so four triangles alone make the square on c.' },
    { label: 'stay as it was', why: 'Its side is b − a, and that changes when a and b do.' },
    { label: 'fill the whole picture', why: 'It is at its smallest when a and b are equal: b − a = 0.' }] },
  { prompt: 'A thin triangle: a = 1 and b = 8. The long side c will be…', options: [
    { label: '9', why: 'That adds the lengths. The squares add: 1 + 64 = 65.' },
    { label: 'hardly longer than 8', right: true, why: 'c² = 1 + 64 = 65, only 1 more than 64, so c is just past 8.' },
    { label: 'exactly 8', why: 'The square on a is tiny, but it is not nothing: c² is 65, not 64.' }] },
  { prompt: 'With a = 2 and b = 3 the big square fills to 4 + 9 = 13. Its side c will be…', options: [
    { label: 'a whole number', why: '3 × 3 = 9 is too little and 4 × 4 = 16 is too much.' },
    { label: 'between 3 and 4', right: true, why: '13 lies between 3 × 3 = 9 and 4 × 4 = 16, so its square root lies between 3 and 4.' },
    { label: '6.5', why: 'That is half of 13. The side of a square is the square root of its area.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from pythagoras.rs.
{
  const r2 = v => Math.round(v * 100) / 100;
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'The long side, from short sides 8 and 15', steps: [
      { text: 'The square on a: 8² = 8 × 8 =', answer: pyth_square(8), explain: 'A square with side 8 has area 64.' },
      { text: 'The square on b: 15² = 15 × 15 =', answer: pyth_square(15), explain: 'A square with side 15 has area 225.' },
      { text: 'Add the two squares: 64 + 225 =', answer: pyth_square(8) + pyth_square(15), explain: 'This is c², the area of the square on the long side.' },
      { text: 'Take the square root: c = √289 =', answer: pyth_long_side(8, 15), explain: '17 × 17 = 289. The long side is 17, not 8 + 15 = 23: the squares add, the lengths do not.' }] },
    { kind: 'completion', title: 'A short side, from long side 10 and short side 4', intro: 'This time c is known and b is missing, so the known small square is taken away from the big one. The first two moves are done. A calculator is fine.', steps: [
      { text: 'The square on the long side: c² = 10² =', answer: pyth_square(10), given: true },
      { text: 'The square on the known short side: a² = 4² =', answer: pyth_square(4), given: true },
      { text: 'The square on the missing side: b² = c² − a² =', answer: pyth_square(10) - pyth_square(4), hint: 'a² + b² = c², so b² is what is left of 100 when 16 is taken away.', explain: 'The two small squares fill the big one, so the missing square is the big one less the known one.' },
      { text: 'The missing side: b = √84 =', answer: r2(pyth_short_side(10, 4)), tol: 0.05, hint: 'Take the square root of the number you just found. It lies between 9 and 10, because 9 × 9 = 81 and 10 × 10 = 100.', explain: 'About 9.17: shorter than the long side 10, as a short side must be.' }] },
    { kind: 'independent', title: 'The straight-line distance between the points (2, 1) and (7, 4)', intro: 'The point (2, 1) is 2 across and 1 up. Going from one point to the other, the distance across and the distance up are the two short sides of a right-angled triangle. The straight line between the points is its long side.', steps: [
      { text: 'Distance across, from 2 to 7:', answer: pyth_distance(2, 1, 7, 1), hint: '7 − 2.', explain: 'This is one short side.' },
      { text: 'Distance up, from 1 to 4:', answer: pyth_distance(7, 1, 7, 4), hint: '4 − 1.', explain: 'This is the other short side, at right angles to the first.' },
      { text: 'across² + up² =', answer: pyth_square(pyth_distance(2, 1, 7, 1)) + pyth_square(pyth_distance(7, 1, 7, 4)), hint: '5 × 5, plus 3 × 3.', explain: '25 + 9: the area of the square on the straight line between the points.' },
      { text: 'The straight-line distance:', answer: r2(pyth_distance(2, 1, 7, 4)), tol: 0.05, hint: 'The square root of 34. It is a little under 6, because 6 × 6 = 36.', explain: 'About 5.83: shorter than going 5 across and then 3 up, which is 8.' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the proof, a, b and the triangle above are controls; the stage lives here
share(() => ({ k, ik }), s => {
  proof = +$('proof').value === 1 ? 1 : 0; a = clamp(+$('a').value, 1, 12); b = clamp(+$('b').value, 1, 12);
  if (Number.isInteger(s?.k) && s.k >= 0 && s.k < STAGES[proof] && s.k !== k) { k = s.k; enteredAt = performance.now(); }
  ia = clamp(+$('ia').value, 1, 6); ib = clamp(+$('ib').value, 1, 6);
  if (Number.isInteger(s?.ik) && s.ik >= 0 && s.ik < IDEA_STAGES && s.ik !== ik) { ik = s.ik; ideaAt = performance.now(); }
  idea(); readout();
});
