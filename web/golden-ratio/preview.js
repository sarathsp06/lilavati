// Home-page card: a sunflower head grows seed by seed at the golden angle, then its two spiral families
// (34 one way, 55 the other) light up; at 3.3 s the head is full and the spirals are showing.
const GA = 360 / (((1 + Math.sqrt(5)) / 2) ** 2), N = 420;
const P = Array.from({ length: N }, (_, k) => { const a = (k + 1) * GA * Math.PI / 180, r = Math.sqrt((k + 1) / N); return [r * Math.cos(a), r * Math.sin(a)]; });
export default function preview(c, w, h, sec) {
  const t = sec % 7, shown = Math.min(N, Math.floor(N * Math.min(1, t / 2.4) ** 1.5) + 1), lit = Math.min(1, Math.max(0, (t - 2.6) / 0.5));
  const R = h * 0.44, cx = w * 0.3, cy = h / 2, X = p => cx + R * p[0], Y = p => cy - R * p[1];
  const s = Math.sqrt(2 * Math.PI / (Math.sqrt(3) * N)), lim = (1.75 * s) ** 2;
  for (let k = 0; k < shown; k++) {
    const q = k / N; c.fillStyle = `hsl(${30 + 18 * q}, ${55 + 20 * q}%, ${24 + 22 * q}%)`;
    c.beginPath(); c.arc(X(P[k]), Y(P[k]), 3.1, 0, 7); c.fill();
  }
  for (const [m, col] of [[21, `rgba(234,88,12,${0.85 * lit})`], [34, `rgba(37,99,235,${0.8 * lit})`]]) {
    if (!lit) break;
    c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath();
    for (let k = 0; k + m < shown; k++) {
      const a = P[k], b = P[k + m];
      if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 > lim) continue;
      c.moveTo(X(a), Y(a)); c.lineTo(X(b), Y(b));
    }
    c.stroke();
  }
  c.font = '700 22px system-ui'; c.fillStyle = '#854d0e'; c.fillText('137.5°', w * 0.6, h * 0.36);
  c.font = '600 15px system-ui'; c.fillStyle = '#57534e'; c.fillText('each seed turned 137.5°', w * 0.6, h * 0.36 + 26);
  c.fillStyle = `rgba(234,88,12,${lit})`; c.fillText('21 spirals one way', w * 0.6, h * 0.36 + 56);
  c.fillStyle = `rgba(37,99,235,${lit})`; c.fillText('34 the other', w * 0.6, h * 0.36 + 78);
}
