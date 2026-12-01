// Home-page card: points, a line that wobbles and settles on the best one, and the squares of its misses.
const P = [[0.6, 1.9], [1.7, 1.6], [2.8, 3.2], [3.9, 2.6], [5.0, 4.4], [6.1, 3.7], [7.2, 5.3], [8.3, 4.8], [9.4, 6.6], [10.5, 6.0]];
let best = null;
function fit() {
  const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
  const m = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  return { m, b: my - m * mx, mx };
}
export default function preview(c, w, h, sec) {
  best ??= fit();
  const s = Math.min((w - 40) / 11.2, (h - 50) / 7.2), X = x => 20 + s * x, Y = y => h - 12 - s * y;
  const t = sec % 8, d = 0.6 * Math.cos(t * 1.4) * Math.exp(-t / 1.6), m = best.m + d, b = best.b - d * best.mx;
  let sse = 0;
  for (const [x, y] of P) {
    const r = y - (b + m * x), a = Math.abs(r) * s; sse += r * r;
    c.fillStyle = 'rgba(77,124,15,.16)'; c.strokeStyle = 'rgba(77,124,15,.7)'; c.lineWidth = 1;
    c.fillRect(X(x), Y(Math.max(y, b + m * x)), a, a); c.strokeRect(X(x), Y(Math.max(y, b + m * x)), a, a);
  }
  c.strokeStyle = '#4d7c0f'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(0), Y(b)); c.lineTo(X(11), Y(b + m * 11)); c.stroke();
  for (const [x, y] of P) { c.fillStyle = '#fff'; c.strokeStyle = '#1c1917'; c.lineWidth = 2; c.beginPath(); c.arc(X(x), Y(y), 5, 0, 7); c.fill(); c.stroke(); }
  c.font = '600 16px system-ui'; c.fillStyle = '#3f6212'; c.fillText(`squares add to ${sse.toFixed(2)}`, 20, 24);
}
