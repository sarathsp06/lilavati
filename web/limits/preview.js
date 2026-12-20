// Home-page card: sin(x) ÷ x with its gap at x = 0. A band around the height 1 gets thinner, the window around 0
// that keeps the curve inside it gets narrower, and two dots close in on the gap from both sides.
export default function preview(c, w, h, sec) {
  const f = x => (x ? Math.sin(x) / x : 1);
  const L = 24, R = w - 24, T = 44, B = h - 30, X = x => L + (R - L) * (x + 9) / 18, Y = y => B - (B - T) * (y + 0.35) / 1.6;
  // four challenges, 1.2 s each, then a pause; at 3.3 s the third is on screen
  const EPS = [0.6, 0.35, 0.18, 0.08], k = Math.min(EPS.length - 1, Math.floor((sec % 6.4) / 1.2)), eps = EPS[k];
  // the window: where the curve first leaves the band (it only falls away from 1, so walk outward)
  let d = 0; while (d < 9 && 1 - f(d + 0.01) < eps) d += 0.01;
  c.fillStyle = 'rgba(37,99,235,.14)'; c.fillRect(L, Y(1 + eps), R - L, Y(1 - eps) - Y(1 + eps));
  c.fillStyle = 'rgba(217,119,6,.2)'; c.fillRect(X(-d), T - 8, X(d) - X(-d), B - T + 8);
  c.strokeStyle = '#2563eb'; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(L, Y(1)); c.lineTo(R, Y(1)); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(R, Y(0)); c.stroke();
  c.strokeStyle = '#1c1917'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i <= 240; i++) { const x = -9 + 18 * i / 240; i ? c.lineTo(X(x), Y(f(x))) : c.moveTo(X(x), Y(f(x))); }
  c.stroke();
  // the two dots closing in, and the gap they never land on
  const p = ((sec % 6.4) / 6.4) ** 0.6, dx = 6 * (1 - p) + 0.25;
  c.fillStyle = '#7c3aed'; c.beginPath(); c.arc(X(-dx), Y(f(dx)), 6, 0, 7); c.fill();
  c.fillStyle = '#0f766e'; c.beginPath(); c.arc(X(dx), Y(f(dx)), 6, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#1c1917'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(0), Y(1), 6, 0, 7); c.fill(); c.stroke();
  c.font = '700 16px system-ui'; c.fillStyle = '#1c1917'; c.textAlign = 'left';
  c.fillText('sin(x) ÷ x:  at x = 0 it is 0 ÷ 0', L, 24);
  c.fillStyle = '#2563eb'; c.textAlign = 'right'; c.fillText('limit 1', R, 24);
  c.font = '600 13px system-ui'; c.fillStyle = '#b45309'; c.textAlign = 'center';
  c.fillText(`within ${d.toFixed(2)} of 0, the curve is within ${eps} of 1`, w / 2, h - 9);
}
