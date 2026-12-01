// Home-page card: a long valley as contour bands, and a ball zig-zagging down it in steps of −η·∇f.
const A = 25 * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A), ETA = 0.29, STEP = 0.42;
let path = null;
function walk() {
  const out = [[-3.8, -0.2]];
  for (let i = 0; i < 18; i++) {
    const [x, y] = out[out.length - 1], u = x * CA + y * SA, v = -x * SA + y * CA, fu = u, fv = 6 * v;
    out.push([x - ETA * (fu * CA - fv * SA), y - ETA * (fu * SA + fv * CA)]);
  }
  return out;
}
const COLS = ['#fdcda0', '#feddb0', '#feecbf', '#fef9c3', '#eefbd9', '#dcfce7', '#d2f7ee', '#c9eef6', '#bfdbfe'];
export default function preview(c, w, h, sec) {
  path ??= walk();
  const s = Math.min(w / 8.4, h / 3.8), X = x => w / 2 + s * x, Y = y => h / 2 - s * y;
  c.fillStyle = COLS[0]; c.fillRect(0, 0, w, h);
  // contour bands: ellipses u² + 6·v² = 2·level, from high to low
  COLS.forEach((col, i) => {
    const lvl = 9 * (1 - i / COLS.length) ** 2 + 0.05, a = Math.sqrt(2 * lvl), b = Math.sqrt(2 * lvl / 6);
    c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1;
    c.beginPath(); c.ellipse(X(0), Y(0), a * s, b * s, -A, 0, 7); c.fill(); c.stroke();
  });
  const t = (sec % 9) / STEP, k = Math.min(path.length - 1, Math.floor(t)), u = Math.min(1, t - k), e = 1 - (1 - u) ** 3;
  const p = path[k], q = path[Math.min(k + 1, path.length - 1)], bx = p[0] + (q[0] - p[0]) * e, by = p[1] + (q[1] - p[1]) * e;
  c.strokeStyle = '#1c1917'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(path[0][0]), Y(path[0][1]));
  for (let i = 1; i <= k; i++) c.lineTo(X(path[i][0]), Y(path[i][1]));
  c.lineTo(X(bx), Y(by)); c.stroke();
  for (let i = 1; i <= k; i++) { c.fillStyle = 'rgba(28,25,23,.5)'; c.beginPath(); c.arc(X(path[i][0]), Y(path[i][1]), 3, 0, 7); c.fill(); }
  c.fillStyle = '#1c1917'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(bx), Y(by), 8, 0, 7); c.fill(); c.stroke();
  c.font = '600 16px system-ui'; c.fillStyle = '#a21caf'; c.fillText(`step ${k}: downhill, against the gradient`, 14, 24);
}
