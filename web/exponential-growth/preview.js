// Home-page card: £1 at 100% a year, paid 1, 2, 4, 12, 52, 365 times: the staircase climbs towards the smooth
// curve and the year's total closes in on e. At 3.3 s the interest is paid in 4 parts (£2.44).
const NS = [1, 2, 4, 12, 52, 365, 0];
export default function preview(c, w, h, sec) {
  const n = NS[Math.floor(sec / 1.2) % NS.length];
  const L = 34, R = w - 96, T = 44, B = h - 22, X = t => L + (R - L) * t, Y = v => B - (B - T) * (v - 0.8) / 2.1;
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, T - 8); c.lineTo(L, B); c.lineTo(R, B); c.stroke();
  // the smooth curve: interest paid every instant
  c.strokeStyle = '#1c1917'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath();
  for (let i = 0; i <= 100; i++) { const t = i / 100; i ? c.lineTo(X(t), Y(Math.exp(t))) : c.moveTo(X(t), Y(1)); }
  c.stroke(); c.setLineDash([]);
  // the staircase for n payments
  let end = Math.E;
  if (n) {
    const f = 1 + 1 / n; let b = 1;
    for (let k = 0; k < n; k++) {
      c.strokeStyle = '#ea580c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(X(k / n), Y(b)); c.lineTo(X((k + 1) / n), Y(b)); c.stroke();
      c.strokeStyle = '#16a34a'; c.beginPath(); c.moveTo(X((k + 1) / n), Y(b)); c.lineTo(X((k + 1) / n), Y(b * f)); c.stroke();
      b *= f;
    }
    end = b;
  } else {
    c.strokeStyle = '#ea580c'; c.lineWidth = 3.5; c.beginPath();
    for (let i = 0; i <= 100; i++) { const t = i / 100; i ? c.lineTo(X(t), Y(Math.exp(t))) : c.moveTo(X(t), Y(1)); }
    c.stroke();
  }
  c.fillStyle = '#1c1917'; c.beginPath(); c.arc(X(1), Y(Math.E), 4, 0, 7); c.fill();
  c.fillStyle = '#ea580c'; c.beginPath(); c.arc(X(1), Y(end), 6, 0, 7); c.fill();
  c.font = '700 16px system-ui'; c.textAlign = 'left';
  c.fillStyle = '#9a3412'; c.fillText(n ? `100% a year in ${n} payment${n > 1 ? 's' : ''}: £1 → £${end.toFixed(4)}` : '100% a year, paid every instant: £1 → £2.7183', 16, 24);
  c.font = '700 15px system-ui'; c.fillStyle = '#1c1917'; c.fillText('e = 2.718…', R + 10, Y(Math.E) + 5);
  c.font = '600 13px system-ui'; c.fillStyle = '#57534e'; c.fillText('£1', 12, Y(1) + 4); c.fillText('£2', 12, Y(2) + 4);
  c.textAlign = 'center'; c.fillText('one year', (L + R) / 2, B + 16);
}
