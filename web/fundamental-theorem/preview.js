// Home-page card: an edge sweeps along a curve, shading the area so far (top), while that area is traced as a
// graph underneath; the amber bar (the curve's height) and the amber line (the area's slope) are the same number.
// At 3.3 s the edge is about half way, with both in view.
const f = x => 1.1 - 0.9 * Math.cos(1.7 * x), A = x => 1.1 * x - 0.9 / 1.7 * Math.sin(1.7 * x);   // A is the area under f from 0 to x
export default function preview(c, w, h, sec) {
  const L = 26, R = w - 26, T1 = 34, B1 = 122, T2 = 144, B2 = h - 18, X0 = 0, X1 = 5;
  const X = x => L + (R - L) * (x - X0) / (X1 - X0), Y1 = y => B1 - (B1 - T1) * y / 2.1, Y2 = y => B2 - (B2 - T2) * y / A(X1);
  const t = sec % 7, x = X1 * Math.min(1, t / 6.2), n = 160;
  // top: the curve and the area up to the edge
  c.fillStyle = 'rgba(4,120,87,.3)'; c.beginPath(); c.moveTo(X(0), B1);
  for (let i = 0; i <= n; i++) { const v = x * i / n; c.lineTo(X(v), Y1(f(v))); }
  c.lineTo(X(x), B1); c.closePath(); c.fill();
  c.strokeStyle = '#1c1917'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i <= n; i++) { const v = X0 + (X1 - X0) * i / n; i ? c.lineTo(X(v), Y1(f(v))) : c.moveTo(X(v), Y1(f(v))); }
  c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
  for (const y of [B1, B2]) { c.beginPath(); c.moveTo(L, y); c.lineTo(R, y); c.stroke(); }
  c.strokeStyle = '#d97706'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(x), B1); c.lineTo(X(x), Y1(f(x))); c.stroke();
  // bottom: the area so far, and the line that touches it at the edge
  c.strokeStyle = '#047857'; c.lineWidth = 3.5; c.beginPath();
  for (let i = 0; i <= n; i++) { const v = x * i / n; i ? c.lineTo(X(v), Y2(A(v))) : c.moveTo(X(v), Y2(A(v))); }
  c.stroke();
  const half = 0.55; c.strokeStyle = '#d97706'; c.lineWidth = 3; c.beginPath();
  c.moveTo(X(x - half), Y2(A(x) - f(x) * half)); c.lineTo(X(x + half), Y2(A(x) + f(x) * half)); c.stroke();
  c.fillStyle = '#047857'; c.beginPath(); c.arc(X(x), Y2(A(x)), 5, 0, 7); c.fill();
  c.font = '600 15px system-ui'; c.textAlign = 'left';
  c.fillStyle = '#b45309'; c.fillText(`height ${f(x).toFixed(2)} = slope ${f(x).toFixed(2)}`, L, 22);
  c.fillStyle = '#047857'; c.textAlign = 'right'; c.fillText(`area so far ${A(x).toFixed(2)}`, R, 22); c.textAlign = 'left';
}
