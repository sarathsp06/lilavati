// Home-page card: thirty players' season 1 scores joined by lines to season 2. The five best (orange) fall back
// toward the average and the five worst (blue) rise. By 3.3 s every line has reached season 2.
const N = 30;
const P = (() => {
  let x = 2661;   // a crowd where the top 5 and bottom 5 clearly fall back but stay on their side of the average
  const u = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) + 0.5) / 4294967296; };
  const nrm = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const out = [];
  for (let i = 0; i < N; i++) { const s = 50 + 7.07 * nrm(); out.push([s + 7.07 * nrm(), s + 7.07 * nrm()]); }
  const order = out.map((p, i) => i).sort((a, b) => out[b][0] - out[a][0]);
  return out.map((p, i) => [...p, order.indexOf(i) < 5 ? 1 : order.indexOf(i) >= N - 5 ? -1 : 0]);
})();

export default function preview(c, w, h, sec) {
  const t = sec % 8, k = Math.min(1, Math.max(0, (t - 0.8) / 2.2)), u = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  const A1 = 250, A2 = 500, Y = v => h - 18 - (Math.min(80, Math.max(20, v)) - 20) / 60 * (h - 40);
  c.strokeStyle = '#d6d3d1'; c.lineWidth = 2;
  for (const x of [A1, A2]) { c.beginPath(); c.moveTo(x, 14); c.lineTo(x, h - 12); c.stroke(); }
  c.setLineDash([5, 4]); c.strokeStyle = 'rgba(28,25,23,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(A1, Y(50)); c.lineTo(A2, Y(50)); c.stroke(); c.setLineDash([]);
  for (const g of [0, 1, -1]) for (const [a, b, grp] of P) {
    if (grp !== g) continue;
    const col = g === 1 ? '#ea580c' : g === -1 ? '#2563eb' : 'rgba(87,83,78,.4)';
    const x = A1 + (A2 - A1) * u, y = Y(a + (b - a) * u);
    c.strokeStyle = col; c.lineWidth = g ? 2 : 1; c.beginPath(); c.moveTo(A1, Y(a)); c.lineTo(x, y); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(A1, Y(a), g ? 4 : 3, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, g ? 4 : 3, 0, 7); c.fill();
  }
  c.font = '600 15px system-ui'; c.fillStyle = '#1c1917'; c.textAlign = 'left';
  c.fillText('the best of season 1', 14, 34); c.fillText('fall back in season 2', 14, 54);
  c.font = '600 13px system-ui'; c.fillStyle = '#57534e'; c.textAlign = 'center';
  c.fillText('season 1', A1, h - 2); c.fillText('season 2', A2, h - 2);
}
