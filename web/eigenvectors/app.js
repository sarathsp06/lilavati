// Eigenvectors: drag v until Av stays on v's line; apply the matrix again and again (power
// iteration). Maths: pkg/lilavati.js (linalg); drawing: ../la.js.
import init, { eig2, det2, apply2 } from '../pkg/lilavati.js';
import { Plane, COL, I2, MATRICES, apply, mul, fmt, vec, matrixToy, basis, figPlane, clearFig } from '../la.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const P = new Plane($('plane'), 4);
const PRESETS = [...MATRICES, ['Fibonacci rabbits', [1, 1, 1, 0]]];
let v = [1.5, -0.3], trail = [];   // short enough that Av stays inside the picture, with its label
const st = matrixToy(P, { presets: PRESETS, start: 7, change: s => { draw(s); } });
P.handle(() => v, (x, y) => { v = [x, y]; trail = []; draw(st); });
const unit2 = (x, y, r = 1.5) => { const n = Math.hypot(x, y) || 1; return [x * r / n, y * r / n]; };
$('again').addEventListener('click', () => { trail.push(v); if (trail.length > 12) trail.shift(); v = unit2(...apply(st.m, ...v)); draw(st); });
$('restart').addEventListener('click', () => { v = [1.5, -0.3]; trail = []; draw(st); });
const angleBetween = (a, b) => { let d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function eigenText(e) {
  if (e.length === 2) return `Eigenvalues are complex (${fmt(e[0])} ± ${fmt(e[1])}i): <b>every direction gets turned</b>.`;
  const same = Math.abs(e[2] * e[5] - e[3] * e[4]) < 1e-6;
  return same ? `One eigenvalue, <b>λ = ${fmt(e[0])}</b>, and only one line of eigenvectors, along ${vec(e[2], e[3])}.`
    : `Eigenvalues <b>λ₁ = ${fmt(e[0])}</b> along ${vec(e[2], e[3])} and <b>λ₂ = ${fmt(e[1])}</b> along ${vec(e[4], e[5])}.`;
}
// a label beside the point (x, y), pushed off it by gap px towards the world direction (nx, ny), so it sits
// clear of a line or arrow through that point
function side(p, text, x, y, nx, ny, color, size = 20, gap = 14) {
  const n = Math.hypot(nx, ny) || 1, ux = nx / n, uy = -ny / n, z = p.zoom, [px, py] = p.P(x, y), { c } = p;
  c.save(); c.font = `600 ${size * z}px system-ui`; c.fillStyle = color; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)';
  c.textAlign = ux > 0.35 ? 'left' : ux < -0.35 ? 'right' : 'center'; c.textBaseline = uy > 0.35 ? 'top' : uy < -0.35 ? 'bottom' : 'middle';
  const X = px + ux * gap * z, Y = py + uy * gap * z; c.strokeText(text, X, Y); c.fillText(text, X, Y); c.restore();
}
// a short number: 3 not 3.00, 0.5 not 0.50
const num = x => fmt(x).replace(/\.?0+$/, '');
// the side of a line through (x, y) that a label goes on: to the right, or below if the line is upright
const offLine = (x, y) => { const nx = y, ny = -x; return nx > 1e-9 || (Math.abs(nx) < 1e-9 && ny < 0) ? [nx, ny] : [-nx, -ny]; };
function eigenLines(p, e, labels = true) {
  if (e.length === 2) return;
  const lab = (l, x, y, k) => { if (!labels) return; const r = (k ? 2.2 : 2.9) * p.range / 4, n = Math.hypot(x, y); side(p, `λ${k ? '₂' : '₁'} = ${num(l)}`, x * r / n, y * r / n, ...offLine(x, y), '#7e22ce', 20, 26); };
  p.through(e[2], e[3], 'rgba(147,51,234,.7)', 2.5, [10, 7]); lab(e[0], e[2], e[3], 0);
  if (Math.abs(e[2] * e[5] - e[3] * e[4]) > 1e-6) { p.through(e[4], e[5], 'rgba(147,51,234,.45)', 2.5, [4, 6]); lab(e[1], e[4], e[5], 1); }
}

function draw(s) {
  const m = s.mt, e = eig2(...s.m), Av = apply(m, ...v);
  P.clear().grid(I2, COL.old).grid(m, 'rgba(37,99,235,.2)').axes();
  eigenLines(P, eig2(...m));
  trail.forEach((t, k) => P.arrow(t[0], t[1], `rgba(245,158,11,${0.12 + 0.05 * k})`, { width: 2, head: 8 }));
  P.through(v[0], v[1], 'rgba(0,0,0,.18)', 1.5, [4, 6]);
  basis(P, m);
  const turn = angleBetween(v, Av), on = Math.min(Math.abs(turn), Math.PI - Math.abs(turn)) < 0.02 && Math.hypot(...Av) > 1e-6;
  P.arrow(v[0], v[1], 'rgba(245,158,11,.5)', { width: 3, label: on ? '' : 'v' }).dot(v[0], v[1], 7, 'rgba(245,158,11,.7)');
  P.arrow(Av[0], Av[1], COL.v, { width: 4, label: 'Av' });
  // on its own line Av lies over v, so v's name goes beside the line, on whichever side is further from î and ĵ
  if (on) {
    const [nx, ny] = offLine(...v), n = Math.hypot(nx, ny) || 1, gap = 28 * P.zoom, [tx, ty] = P.P(...v), o = P.P(0, 0);
    const seg = (px, py, [x, y]) => { x -= o[0]; y -= o[1]; px -= o[0]; py -= o[1]; const q = Math.max(0, Math.min(1, (px * x + py * y) / (x * x + y * y || 1))); return Math.hypot(px - q * x, py - q * y); };
    // in pixels: how far the label's middle would be from the î and ĵ arrows on each side
    const room = sd => { const px = tx + sd * gap * nx / n, py = ty - sd * gap * ny / n; return Math.min(seg(px, py, P.P(...apply(m, 1, 0))), seg(px, py, P.P(...apply(m, 0, 1)))); };
    const sd = room(1) >= room(-1) ? 1 : -1;
    side(P, 'v', v[0], v[1], sd * nx, sd * ny, 'rgba(217,119,6,.75)', 22, 16);
  }
  const ratio = Math.hypot(...Av) / (Math.hypot(...v) || 1) * (Math.abs(turn) > Math.PI / 2 ? -1 : 1);
  $('say').innerHTML = eigenText(e) + ' ' + (on ? `<b style="color:#7e22ce">v is on its own line: Av = ${fmt(ratio)} × v.</b>` : `v gets turned by ${Math.round(Math.abs(turn) * 180 / Math.PI)}°.`);
  $('againSay').textContent = trail.length ? `Applied ${trail.length} time${trail.length > 1 ? 's' : ''}. ${e.length === 6 ? `Angle to the λ₁ line: ${Math.round(Math.abs(Math.asin(Math.max(-1, Math.min(1, (v[0] * e[3] - v[1] * e[2]) / Math.hypot(...v))))) * 180 / Math.PI)}°.` : 'With no real eigenvectors it just keeps turning.'}` : 'Each press replaces v by Av, scaled back to length 1.5 so it stays on screen.';
  explain(s.m, e);
}

// a figure that animates only while it is on screen: frame(t) draws it t seconds after it last came into
// view (for length seconds); before that it shows the frame at still seconds, and a redraw from the toy
// shows the frame it has reached
function animated(id, frame, length, still = length) {
  const cv = $(id); let t = still, t0 = 0, id2 = 0, on = false;
  const tick = now => { t = (now - t0) / 1000; frame(t); id2 = on && t < length ? requestAnimationFrame(tick) : 0; };
  new IntersectionObserver(([en]) => { on = en.isIntersecting; if (on && !id2) { t0 = performance.now(); id2 = requestAnimationFrame(tick); } }, { threshold: 0.4 }).observe(cv);
  return () => frame(t);
}
// eased 0 → 1 between seconds a and b
const ramp = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
let M = [2, 1, 1, 2], E = [];

// Step 4: A − λI, its determinant, the quadratic, then the curve and its roots, one after another
const ex4 = animated('ex4', t => {
  const m = M, e = E, cv = clearFig('ex4'), c = cv.getContext('2d'), W = cv.width, tr = m[0] + m[3], d = det2(...m), f = l => l * l - tr * l + d;
  const show = k => ramp(t, 0.9 * k, 0.9 * k + 0.5), ink = a => `rgba(28,25,23,${a})`, pur = a => `rgba(126,34,206,${a})`;
  const par = x => (x < 0 ? `(${num(x)})` : num(x)), dia = a => (Math.abs(a) < 5e-3 ? '−λ' : `${num(a)} − λ`);
  c.textBaseline = 'middle';
  // 1. the matrix A − λI, with the λs on its diagonal in purple
  if (show(0)) {
    const a = show(0), y1 = 34, y2 = 66, mono = '20px system-ui'; c.font = mono; c.fillStyle = ink(a); c.fillText('A − λI =', 16, 50);
    const x0 = c.measureText('A − λI = ').width + 22, cells = [[dia(m[0]), num(m[1])], [num(m[2]), dia(m[3])]];
    const cw = [0, 1].map(j => Math.max(...cells.map(r => c.measureText(r[j]).width)) + 22);
    cells.forEach((row, i) => row.forEach((s, j) => { c.fillStyle = i === j ? pur(a) : ink(a); c.fillText(s, x0 + 10 + (j ? cw[0] : 0), i ? y2 : y1); }));
    c.strokeStyle = ink(a); c.lineWidth = 2; const xr = x0 + cw[0] + cw[1] - 4;
    for (const [x, dx] of [[x0, 6], [xr, -6]]) { c.beginPath(); c.moveTo(x + dx, y1 - 16); c.lineTo(x, y1 - 16); c.lineTo(x, y2 + 16); c.lineTo(x + dx, y2 + 16); c.stroke(); }
    c.font = '15px system-ui'; c.fillStyle = `rgba(87,83,78,${a})`; c.fillText('A with λ taken off the diagonal', xr + 18, 50);
  }
  // 2. its determinant, 3. multiplied out
  c.font = '20px system-ui';
  if (show(1)) { c.fillStyle = ink(show(1)); c.fillText(`det = (${dia(m[0])})·(${dia(m[3])}) − ${par(m[1])}·${par(m[2])}`, 16, 112); }
  const term = (k, s) => (Math.abs(k) < 5e-3 ? '' : ` ${k < 0 ? '+' : '−'} ${s && Math.abs(Math.abs(k) - 1) < 5e-3 ? '' : num(Math.abs(k))}${s}`);
  if (show(2)) { c.fillStyle = ink(show(2)); c.fillText(`    = λ²${term(tr, 'λ')}${term(-d, '')}`, 16, 146); }
  // 4. the curve of that determinant against λ; it is 0 at the eigenvalues
  const top = 178, bot = cv.height - 44, X0 = 40, X1 = W - 30, mid = tr / 2;
  const span = Math.max(3, e.length === 6 ? (e[0] - e[1]) / 2 + 1.2 : 0), lo = mid - span, hi = mid + span, step = span > 4 ? 2 : 1;
  const X = l => X0 + (X1 - X0) * (l - lo) / (hi - lo), qmax = Math.max(1, f(lo)), qmin = Math.min(-0.5, f(mid));
  const Y = q => top + (bot - top) * (qmax - q) / (qmax - qmin);
  if (show(3)) {
    const a = show(3); c.globalAlpha = a;
    c.strokeStyle = '#999'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X0, Y(0)); c.lineTo(X1, Y(0)); c.stroke();
    c.font = '14px system-ui'; c.fillStyle = '#555'; c.textAlign = 'center';
    for (let k = Math.ceil(lo / step) * step; k <= hi; k += step) c.fillRect(X(k) - 1, Y(0) - 5, 2, 10);
    c.textAlign = 'right'; c.font = 'italic 17px system-ui'; c.fillText('λ', X1, Y(0) - 14);
    c.textAlign = 'center'; c.font = '14px system-ui'; c.fillStyle = '#7e22ce'; c.fillText('det(A − λI), the curve', X(mid), top); c.textAlign = 'left';
    const n = Math.round(120 * ramp(t, 3.0, 4.4)); c.strokeStyle = '#7e22ce'; c.lineWidth = 3; c.beginPath();
    for (let k = 0; k <= n; k++) { const l = lo + (hi - lo) * k / 120; k ? c.lineTo(X(l), Y(f(l))) : c.moveTo(X(l), Y(f(l))); } c.stroke();
    // the λ numbers on top of the curve, with a white edge where it dips below the axis
    c.font = '14px system-ui'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)'; c.fillStyle = '#555';
    for (let k = Math.ceil(lo / step) * step; k <= hi; k += step) { const s = String(k).replace('-', '−'); c.strokeText(s, X(k), Y(0) + 17); c.fillText(s, X(k), Y(0) + 17); }
    c.textAlign = 'left';
    c.globalAlpha = 1;
  }
  // 5. the roots, labelled
  const r = ramp(t, 4.4, 4.9); c.textBaseline = 'alphabetic';
  if (r && e.length === 6 && X(e[0]) - X(e[1]) < 2) {
    // one double root: the curve only touches the axis, so the label goes below it
    c.fillStyle = `rgba(17,17,17,${r})`; c.beginPath(); c.arc(X(e[0]), Y(0), 7, 0, 7); c.fill();
    c.font = '600 17px system-ui'; c.textAlign = 'center'; c.fillStyle = pur(r); c.fillText(`λ₁ = λ₂ = ${num(e[0])}, touching 0 once`, X(e[0]), Y(0) + 44); c.textAlign = 'left';
  } else if (r && e.length === 6) {
    // above the axis and between the roots, where the curve is below it; stacked if they would meet
    c.font = '600 17px system-ui'; const t1 = `λ₁ = ${num(e[0])}`, t2 = `λ₂ = ${num(e[1])}`;
    const stack = X(e[0]) - X(e[1]) < c.measureText(t1).width + c.measureText(t2).width + 24;
    [[e[0], t1, 'right', -8, stack ? 40 : 16], [e[1], t2, 'left', 8, 16]].forEach(([l, txt, al, dx, dy]) => { c.fillStyle = `rgba(17,17,17,${r})`; c.beginPath(); c.arc(X(l), Y(0), 7, 0, 7); c.fill();
      c.textAlign = al; c.fillStyle = pur(r); c.fillText(txt, X(l) + dx, Y(0) - dy); });
    c.textAlign = 'left';
  } else if (r) { c.font = '600 16px system-ui'; c.fillStyle = pur(r); c.textAlign = 'center'; c.fillText('the curve never reaches 0: no real λ', (X0 + X1) / 2, Y(0) + 44); c.textAlign = 'left'; }
}, 5);

// Step 6: a square on the eigen grid turns into a λ₁ × λ₂ rectangle, again and again
const ex6 = animated('ex6', t => {
  const m = M, e = E, cv = clearFig('ex6'), c = cv.getContext('2d'), H = cv.height, p = new Plane(cv, 3.4, [cv.width - H - 6, 0, H]);
  if (!(e.length === 6 && Math.abs(e[2] * e[5] - e[3] * e[4]) > 1e-6)) {
    c.font = '17px system-ui'; c.fillStyle = '#555'; c.fillText('no second eigen direction', 20, 40);
    $('cap6').textContent = 'Your matrix has no two separate eigen directions (a turn or a shear), so it can\'t be written as a pure stretch. Try "Symmetric".'; return;
  }
  const k = Math.min(1, 2.6 / Math.max(1, Math.abs(e[0]), Math.abs(e[1]))), B = [e[2] * k, e[4] * k, e[3] * k, e[5] * k];
  const u = ramp(t % 4.5, 1, 2.6), D = [1 + (e[0] - 1) * u, 0, 0, 1 + (e[1] - 1) * u], S = mul(B, D), SQ = [0, 0, 1, 0, 1, 1, 0, 1];
  p.clip().grid(B, 'rgba(147,51,234,.16)').axes(); eigenLines(p, e, false);
  p.poly(SQ, B, null, 'rgba(0,0,0,.35)', 2).poly(SQ, S, 'rgba(147,51,234,.18)', '#7e22ce', 3).done();
  // the two sides, labelled with how much they have been stretched
  const g = 1 + (e[0] - 1) * u, h = 1 + (e[1] - 1) * u;
  side(p, `× ${num(g)}`, S[0] / 2, S[2] / 2, -S[1], -S[3], '#7e22ce', 18, 12);
  side(p, `× ${num(h)}`, S[1] / 2, S[3] / 2, -S[0], -S[2], '#7e22ce', 18, 12);
  c.textBaseline = 'alphabetic'; c.font = '600 18px system-ui'; c.fillStyle = '#333';
  c.fillText(u < 0.5 ? 'a square on' : 'after A:', 16, 36); c.fillText(u < 0.5 ? 'the eigen grid' : `${num(e[0])} × ${num(e[1])}`, 16, 60);
  c.font = '15px system-ui'; c.fillStyle = '#555'; c.fillText('no turning,', 16, H - 40); c.fillText('only stretching', 16, H - 18);
  $('cap6').textContent = `A square on the grid of your eigenvectors becomes a ${num(e[0])} × ${num(e[1])} rectangle: along these directions your matrix is just two stretches.`;
}, Infinity, 2.7);

function explain(m, e) {
  M = m; E = e;
  // Step 1: eight arrows v round a circle (grey), where they land (Av, coloured by how far they turned), linked by a faint arc
  { const cv = clearFig('ex1'), c = cv.getContext('2d'), H = cv.height, p = new Plane(cv, 3.4, [cv.width - H - 6, 0, H]), hue = tw => `hsl(${280 - 90 * tw}, ${75 - 35 * tw}%, ${45 + 8 * tw}%)`;
    p.clip().axes();
    for (let k = 0; k < 8; k++) { const t = Math.PI * k / 4, x = Math.cos(t), y = Math.sin(t), [ax, ay] = apply(m, x, y), d = Math.abs(angleBetween([x, y], [ax, ay])), tw = Math.min(d, Math.PI - d) / (Math.PI / 2);
      const [px, py] = p.P(x, y), [qx, qy] = p.P(ax, ay), bend = 0.25, cx = (px + qx) / 2 - (qy - py) * bend, cy = (py + qy) / 2 + (qx - px) * bend;
      c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(cx, cy, qx, qy); c.stroke(); c.setLineDash([]);
      p.arrow(x, y, 'rgba(0,0,0,.45)', { width: 2.5, head: 9 }); p.arrow(ax, ay, hue(tw), { width: 3, head: 11 }); }
    p.done();
    // the key: which arrow is which, and what the colours mean
    c.font = '600 16px system-ui'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(16, 30); c.lineTo(50, 30); c.stroke(); c.fillStyle = '#555'; c.fillText('v', 58, 36);
    c.strokeStyle = hue(0); c.lineWidth = 3; c.beginPath(); c.moveTo(16, 58); c.lineTo(50, 58); c.stroke(); c.fillText('Av', 58, 64);
    c.font = '14px system-ui'; c.fillText('turned by', 16, H - 60);
    const g = c.createLinearGradient(16, 0, 156, 0); for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, hue(k / 4)); c.fillStyle = g; c.fillRect(16, H - 48, 140, 12);
    c.fillStyle = '#555'; c.fillText('0°', 16, H - 16); c.textAlign = 'right'; c.fillText('90°', 156, H - 16); c.textAlign = 'left'; }
  // Step 2: each eigenvector v (wide, light) under Av (narrow, dark), on its line
  { const p = figPlane('ex2', 3.4); clearFig('ex2'); p.clip().grid(m, 'rgba(37,99,235,.12)').axes(); eigenLines(p, e, false);
    const k = e.length === 6 ? Math.min(1.4, 3.1 / Math.max(1, Math.abs(e[0]), Math.abs(e[1]))) : 0, two = e.length === 6 && Math.abs(e[2] * e[5] - e[3] * e[4]) > 1e-6;
    const arrows = e.length === 6 ? (two ? [[e[2], e[3], e[0], '₁'], [e[4], e[5], e[1], '₂']] : [[e[2], e[3], e[0], '']]) : [];
    arrows.forEach(([x, y]) => { p.arrow(x * k, y * k, 'rgba(245,158,11,.35)', { width: 12, head: 22 }); p.arrow(...apply(m, x * k, y * k), '#b45309', { width: 3.5, head: 12 }); });
    p.done();
    // labels after the clip, so a long one may run into the figure's margin
    // each label goes on the side of its line away from the other line's arrows; v's sits halfway along v,
    // unless Av ends near there
    arrows.forEach(([x, y, l, s], i) => { const A = apply(m, x * k, y * k), tv = l > 0.3 && l < 0.75 ? 1 : 0.5, o = arrows[1 - i];
      const q = o ? [o[0] * (1 + o[2]), o[1] * (1 + o[2])] : offLine(x, y).map(v => -v), t = Math.sign(-y * q[0] + x * q[1]) || 1, n = [y * t, -x * t];
      side(p, `v${s}`, x * k * tv, y * k * tv, ...n, '#d97706', 20, 16);
      side(p, `Av${s} = ${num(l)}·v${s}`, A[0], A[1], ...n, '#b45309', 18, 14); });
    $('cap2').innerHTML = e.length === 6 ? 'Each eigenvector v (wide, light) and Av (dark, on top) lie on the same dashed line: Av is just v times λ.' : 'Your matrix turns every direction: no real eigenvector lines. Try another matrix.'; }
  { const cv = clearFig('ex3'), c = cv.getContext('2d'), W = cv.width, H = cv.height, X = v => 40 + (W - 80) * (v + 3) / 6, y = H / 2;
    const zones = [[-3, -1, 'flips and grows', '#fee2e2'], [-1, 0, 'flips and shrinks', '#ffedd5'], [0, 1, 'shrinks', '#e0f2fe'], [1, 3, 'grows', '#dcfce7']];
    // each zone's name wraps onto as many lines as its band needs (on phones the text is bigger than the band is wide)
    for (const [a, b, t, col] of zones) {
      c.fillStyle = col; c.fillRect(X(a), y - 76, X(b) - X(a), 126); c.fillStyle = '#555'; c.font = '16px system-ui';
      const lh = 1.15 * parseFloat(/([\d.]+)px/.exec(c.font)[1]), lines = [];
      for (const word of t.split(' ')) { const last = lines.length && `${lines[lines.length - 1]} ${word}`; if (last && c.measureText(last).width < X(b) - X(a) - 12) lines[lines.length - 1] = last; else lines.push(word); }
      lines.forEach((l, k) => c.fillText(l, X(a) + 6, y - 56 + k * lh));
    }
    c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(-3), y); c.lineTo(X(3), y); c.stroke();
    c.font = '15px system-ui'; c.fillStyle = '#333'; for (let k = -3; k <= 3; k++) { c.fillRect(X(k) - 1, y - 6, 2, 12); c.fillText(String(k).replace('-', '−'), X(k) - 4, y + 26); }
    if (e.length === 6) [[e[0], 'λ₁'], [e[1], 'λ₂']].forEach(([l, n], k) => { const x = X(Math.max(-3, Math.min(3, l))); c.fillStyle = '#7e22ce'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.font = '600 18px system-ui'; c.fillText(`${n} = ${fmt(l)}`, x - 30, y + 60 + 22 * k); });
    else { c.fillStyle = '#7e22ce'; c.font = '600 18px system-ui'; c.fillText(`complex: ${fmt(e[0])} ± ${fmt(e[1])}i, no point on this line`, 50, y + 70); } }
  ex4();
  $('cap4').textContent = e.length === 6 ? `Your matrix's quadratic; its roots are the eigenvalues. Check: ${num(e[0])} + ${num(e[1])} = ${num(m[0] + m[3])} (the trace, a + d) and ${num(e[0])} × ${num(e[1])} = ${num(det2(...m))} (the determinant).` : 'Your matrix\'s quadratic never reaches zero, so it has no real eigenvalues: no direction keeps its line.';
  // Step 5: the arrow after 0, 1, 2, … 10 applications; only 0, 1, 2 and 10 are numbered, just past their
  // tips, and a number that would sit on another is moved further out
  { const p = figPlane('ex5', 3.4); clearFig('ex5'); p.clip().axes(); eigenLines(p, e, false);
    let u = [1, 0.15]; const tags = [];
    for (let k = 0; k <= 10; k++) { const [x, y] = unit2(...u, 2.6); p.arrow(x, y, `rgba(245,158,11,${0.2 + 0.08 * k})`, { width: 2.5, head: 9 }); if (k < 3 || k === 10) tags.push([k, x / 2.6, y / 2.6]); u = apply(m, ...u); }
    p.done(); const placed = [], gap = 30 * p.zoom / p.s, c = p.c; c.save(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.9)'; c.font = `600 ${17 * p.zoom}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [k, x, y] of tags.sort((a, b) => b[0] - a[0])) { let r = 2.95; while (placed.some(([q, w]) => Math.hypot(q - x * r, w - y * r) < gap)) r += 0.3;
      placed.push([x * r, y * r]); c.fillStyle = '#92400e'; c.strokeText(String(k), ...p.P(x * r, y * r)); c.fillText(String(k), ...p.P(x * r, y * r)); }
    c.restore(); $('cap5').textContent = e.length === 6 ? `Starting from (1, 0.15): after 10 steps it lies ${Math.round(Math.abs(Math.asin(Math.max(-1, Math.min(1, (unit2(...u, 1)[0] * e[3] - unit2(...u, 1)[1] * e[2]))))) * 180 / Math.PI)}° from the λ₁ line.` : 'With complex eigenvalues the arrow keeps turning round and never settles.'; }
  ex6();
}

const TRY = [() => { st.set([2, 0, 0, 0.5], 4); v = [1.5, 0]; trail = []; draw(st); }, () => st.set([0, -1, 1, 0], 1), () => { st.set([2, 1, 1, 2], 7); v = [2, -0.8]; trail = []; let k = 0; const id = setInterval(() => { $('again').click(); if (++k >= 5) clearInterval(id); }, 450); },
  () => { st.set([1, 1, 1, 0], PRESETS.length - 1); v = [0.4, 2]; trail = []; let k = 0; const id = setInterval(() => { $('again').click(); if (++k >= 8) clearInterval(id); }, 450); }];
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { TRY[+b.dataset.try](); $('play').scrollIntoView({ behavior: 'smooth' }); });
st.update();

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
{
  // A guess before each "Try this": the result stays hidden until the reader has committed to one.
  const GUESS = [
    { prompt: 'This matrix doubles everything across and halves everything up and down. v lies along the x-axis. Av will…', options: [
      { label: 'stay on the x-axis, twice as long', right: true, why: 'v has only an across part, and that is doubled. Nothing pulls it off its line.' },
      { label: 'turn towards the y-axis', why: 'v has no up-and-down part to change. Only arrows between the axes get turned; this one stays on the x-axis, twice as long.' },
      { label: 'stay exactly as it is', why: 'It keeps its line, but its length is doubled.' }] },
    { prompt: 'A quarter turn moves every arrow round by 90°. How many directions keep their own line?', options: [
      { label: 'None', right: true, why: 'Every arrow ends up at right angles to where it started, so not one stays on its line.' },
      { label: 'One', why: 'A turn by 90° moves every direction off its line. There is none.' },
      { label: 'Two', why: 'Two is the most a 2×2 matrix can have. A quarter turn moves every direction, so it has none.' }] },
    { prompt: 'This matrix stretches the direction (1, 1) by 3 and leaves the direction (1, −1) as it is. Each press replaces v by Av. After five presses, v will…', options: [
      { label: 'lie almost on the (1, 1) line', right: true, why: 'The part of v along (1, 1) is tripled at every press while the other part stays, so after five presses it is 243 times bigger.' },
      { label: 'keep swinging round and round', why: 'Nothing turns it back. The part along (1, 1) triples every press, so v swings onto that line and stays.' },
      { label: 'lie on the (1, −1) line', why: 'That direction is only kept, not stretched. The tripled direction, (1, 1), wins.' }] },
    { prompt: 'The matrix [[1, 1], [1, 0]] turns (a, b) into (a + b, a): one step along the Fibonacci numbers 1, 1, 2, 3, 5, 8… Keep applying it. The ratio of the arrow’s two parts will…', options: [
      { label: 'keep growing', why: 'Both parts grow, but at the same rate, so their ratio settles: 8 ÷ 5 = 1.6, 13 ÷ 8 = 1.625, closing in on 1.618….' },
      { label: 'settle near 1.618', right: true, why: '8 ÷ 5 = 1.6, 13 ÷ 8 = 1.625, 21 ÷ 13 ≈ 1.615: closing in on the golden ratio.' },
      { label: 'settle at 2', why: 'Each number is the sum of the two before it, which is less than double the last one. The ratio settles near 1.618.' }] },
  ];
  document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

  // Worked example → you finish it → on your own. Every number comes from linalg.rs.
  const n = x => String(Math.round(x * 1e4) / 1e4).replace('-', '−'), pt = q => `(${n(q[0])}, ${n(q[1])})`;
  const A1 = [2, 1, 1, 2], A2 = [4, 1, 2, 3], A3 = [0, 2, 2, 3];
  const e1 = eig2(...A1), a1 = apply2(...A1, 1, 1), e2 = eig2(...A2), off = apply2(...A2, 1, 2), a2 = apply2(...A2, 1, 1), e3 = eig2(...A3), a3 = apply2(...A3, 2, -1);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'Is v = (1, 1) an eigenvector of the matrix with rows 2, 1 and 1, 2?', steps: [
      { text: 'A v, first number: 2×1 + 1×1 =', answer: a1[0], explain: 'The top row times v.' },
      { text: 'A v, second number: 1×1 + 2×1 =', answer: a1[1], explain: `So A v = ${pt(a1)}.` },
      { text: `${pt(a1)} is the same multiple of (1, 1) in both numbers, so v keeps its line: it is an eigenvector. Its eigenvalue λ =`, answer: e1[0], explain: '3 ÷ 1 both times: v is made 3 times as long and not turned.' },
      { text: 'The two eigenvalues add up to a + d = 2 + 2 = 4. So the other one is 4 − 3 =', answer: e1[1], explain: 'Check: they must multiply to the determinant, 2×2 − 1×1 = 3, and 3 × 1 = 3.' }] },
    { kind: 'completion', title: 'The matrix with rows 4, 1 and 2, 3: first v = (1, 2), then v = (1, 1)', intro: 'The first arrow is checked for you. You check the second.', steps: [
      { text: `With v = (1, 2): A v = (4×1 + 1×2, 2×1 + 3×2) = ${pt(off)}. But 6 ÷ 1 = 6 and 8 ÷ 2 = 4. Not the same multiple, so this v is turned off its line: not an eigenvector.`, given: true },
      { text: 'Now v = (1, 1). A v, first number:', answer: a2[0], hint: 'The top row times v: 4×1 + 1×1.', explain: 'One number to go.' },
      { text: 'A v, second number:', answer: a2[1], hint: 'The bottom row times v: 2×1 + 3×1.', explain: `A v = ${pt(a2)}: the same multiple of (1, 1) both times.` },
      { text: 'So (1, 1) is an eigenvector. Its eigenvalue λ:', answer: e2[0], hint: 'What do you multiply (1, 1) by to get (5, 5)?', explain: 'v is made 5 times as long and stays on its line.' },
      { text: 'The other eigenvalue:', answer: e2[1], hint: 'The two add up to a + d = 4 + 3.', explain: '7 − 5. Check: 5 × 2 = 10, and the determinant is 4×3 − 1×2 = 10.' }] },
    { kind: 'independent', title: 'Is v = (2, −1) an eigenvector of the matrix with rows 0, 2 and 2, 3?', intro: 'All four moves are yours.', steps: [
      { text: 'A v, first number:', answer: a3[0], hint: 'The top row times v: 0×2 + 2×(−1).', explain: 'Negative, where v’s first number was positive.' },
      { text: 'A v, second number:', answer: a3[1], hint: 'The bottom row times v: 2×2 + 3×(−1).', explain: `A v = ${pt(a3)}.` },
      { text: `What number times (2, −1) gives ${pt(a3)}? That is the eigenvalue λ:`, answer: e3[1], hint: 'Divide matching numbers: −2 ÷ 2, and 1 ÷ (−1). They should agree.', explain: 'Both give −1: v keeps its line but is flipped to point backwards.' },
      { text: 'The other eigenvalue:', answer: e3[0], hint: 'The two add up to a + d = 0 + 3.', explain: '3 − (−1) = 4. Check: (−1) × 4 = −4, and the determinant is 0×3 − 2×2 = −4.' }] },
  ] });
  exitTicket($('ticket'), BANK);
}

// Together (together/share.js): the matrix, the arrow v and its trail
const m4 = v => (nums(v, 4)?.length === 4 ? [...v] : null), t01 = t => (Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1);
share(() => ({ m: st.m, t: st.t, v, trail }), s => {
  const m = m4(s?.m), V = nums(s?.v, 2); if (!m || V?.length !== 2 || !Array.isArray(s.trail) || s.trail.length > 12) return;
  const T = s.trail.map(p => nums(p, 2)).filter(p => p?.length === 2); if (T.length !== s.trail.length) return;
  st.m = m; st.t = t01(s.t); v = [...V]; trail = T; st.update();
});
