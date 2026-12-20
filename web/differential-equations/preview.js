// Home-page card: the slope field of growth with a ceiling, y′ = y·(1 − y), a few of its curves, and one curve
// threading through the marks from its starting dot (finished by 3 s, so the still picture shows it whole).
const sol = (y0, t) => (y0 === 0 ? 0 : 1 / (1 + (1 / y0 - 1) * Math.exp(-t)));
export default function preview(c, w, h, sec) {
  const L = 18, R = w - 18, T = 34, B = h - 14, TT = 9, Y1 = 1.45;
  const X = t => L + (R - L) * t / TT, Y = y => B - (B - T) * y / Y1;
  c.save(); c.beginPath(); c.rect(L, T - 4, R - L, B - T + 8); c.clip();
  // the marks: the slope the rule gives at each height
  c.strokeStyle = 'rgba(87,83,78,.5)'; c.lineWidth = 1.6;
  for (let i = 0; i < 19; i++) for (let j = 0; j < 9; j++) {
    const t = TT * (i + 0.5) / 19, y = Y1 * (j + 0.5) / 9, r = y * (1 - y);
    const dx = (R - L) / TT, dy = -(B - T) / Y1 * r, n = Math.hypot(dx, dy), ux = dx / n * 7, uy = dy / n * 7;
    c.beginPath(); c.moveTo(X(t) - ux, Y(y) - uy); c.lineTo(X(t) + ux, Y(y) + uy); c.stroke();
  }
  // where the rate is 0
  c.strokeStyle = '#16a34a'; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(L, Y(1)); c.lineTo(R, Y(1)); c.stroke(); c.setLineDash([]);
  const curve = (y0, upto, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 160 * upto; i++) { const t = TT * i / 160; i ? c.lineTo(X(t), Y(sol(y0, t))) : c.moveTo(X(t), Y(sol(y0, t))); } c.stroke(); };
  for (const s of [0.004, 0.2, 0.6, 1.4]) curve(s, 1, 'rgba(37,99,235,.28)', 2);
  const p = Math.min(1, (sec % 6.5) / 3);
  curve(0.03, p, '#2563eb', 4);
  c.restore();
  c.fillStyle = '#db2777'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(0) + 2, Y(0.03), 7, 0, 7); c.fill(); c.stroke();
  c.font = '600 16px system-ui'; c.fillStyle = '#1e3a8a'; c.fillText('a rule for the slope, and the curve that follows it', L, 22);
}
