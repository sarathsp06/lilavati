// Home-page card: the 1986 kidney stone numbers. A's bar is taller with small stones and with large stones,
// then the all-patients bars fill up and B's comes out taller. At 3.3 s every bar is up and the flip is marked.
const A = '#2563eb', A2 = '#93c5fd', B = '#ea580c', B2 = '#fdba74';
const RATES = [[0.931, 0.867], [0.730, 0.688], [0.780, 0.826]];
const ease = t => { t = Math.min(1, Math.max(0, t)); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

export default function preview(c, w, h, sec) {
  const t = sec % 8, base = h - 34, top = 70, H = base - top;
  const cx = [w * 0.2, w * 0.48, w * 0.8], bw = 46, off = 27;
  const titles = ['small stones', 'large stones', 'all patients'];
  c.strokeStyle = '#e7e5e4'; c.lineWidth = 1;
  for (const v of [0.25, 0.5, 0.75, 1]) { c.beginPath(); c.moveTo(20, base - H * v); c.lineTo(w - 20, base - H * v); c.stroke(); }
  c.strokeStyle = '#d6d3d1'; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(w * 0.64, top - 10); c.lineTo(w * 0.64, base + 20); c.stroke(); c.setLineDash([]);
  RATES.forEach(([ra, rb], j) => {
    const u = j < 2 ? ease(t / 1) : ease((t - 1.2) / 1.4);
    [[ra, j === 0 ? A2 : A, 'A'], [rb, j === 0 ? B2 : B, 'B']].forEach(([v, col, name], k) => {
      const x = cx[j] + (k ? off : -off) - bw / 2;
      c.fillStyle = j === 2 ? (k ? B : A) : col; c.fillRect(x, base - H * v * u, bw, H * v * u);
      c.font = '700 14px system-ui'; c.textAlign = 'center'; c.fillStyle = k ? B : A; c.fillText(name, x + bw / 2, base + 16);
      if (u >= 1) { c.fillStyle = '#1c1917'; c.font = '700 12px system-ui'; c.fillText(`${Math.round(v * 100)}%`, x + bw / 2, base - H * v - 5); }
    });
    c.fillStyle = '#57534e'; c.font = '600 13px system-ui'; c.textAlign = 'center'; c.fillText(titles[j], cx[j], base + 30);
    if (j < 2 || t > 2.7) { c.font = '800 14px system-ui'; c.fillStyle = j < 2 ? A : B; c.fillText(j < 2 ? 'A wins' : 'B wins!', cx[j], top - 16); }
  });
  c.textAlign = 'left'; c.font = '700 15px system-ui'; c.fillStyle = '#1c1917';
  c.fillText('cured', 14, 22);
}
