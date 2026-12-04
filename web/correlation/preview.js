// Home-page card: a cloud of dots leans up and down as r sweeps. Dashed lines mark the averages, the quarters
// where dots agree are blue and where they disagree pink, and each dot takes its quarter's colour.
// At 3.3 s r is about 0.85: nearly every dot is blue and the cloud leans up.
const N = 30;
// two fixed lists with average 0, spread 1 and no correlation (xorshift32 + Box–Muller), so the card is the same each time
const [A, B] = (() => {
  let s = 20261204;
  const u = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) + 0.5) / 4294967296; };
  const nrm = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const fix = v => { const m = v.reduce((a, x) => a + x, 0) / N; v = v.map(x => x - m); const sd = Math.sqrt(v.reduce((a, x) => a + x * x, 0) / N); return v.map(x => x / sd); };
  const a = fix(Array.from({ length: N }, nrm)); let b = fix(Array.from({ length: N }, nrm));
  const k = a.reduce((t, x, i) => t + x * b[i], 0) / N; b = fix(b.map((y, i) => y - k * a[i]));
  return [a, b];
})();

export default function preview(c, w, h, sec) {
  const r = 0.88 * Math.sin(sec * 0.48), q = Math.sqrt(1 - r * r);
  const L = 150, R = w - 20, T = 14, Bm = h - 14, cx = (L + R) / 2, cy = (T + Bm) / 2, kx = (R - L) / 6.2, ky = (Bm - T) / 6.2;
  c.fillStyle = 'rgba(37,99,235,.10)'; c.fillRect(cx, T, R - cx, cy - T); c.fillRect(L, cy, cx - L, Bm - cy);
  c.fillStyle = 'rgba(219,39,119,.10)'; c.fillRect(L, T, cx - L, cy - T); c.fillRect(cx, cy, R - cx, Bm - cy);
  c.strokeStyle = '#a8a29e'; c.lineWidth = 1; c.strokeRect(L, T, R - L, Bm - T);
  c.strokeStyle = '#57534e'; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(cx, T); c.lineTo(cx, Bm); c.moveTo(L, cy); c.lineTo(R, cy); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < N; i++) {
    const x = A[i], y = r * A[i] + q * B[i], p = x * y;
    c.fillStyle = p >= 0 ? '#2563eb' : '#db2777';
    c.beginPath(); c.arc(cx + x * kx, cy - y * ky, 5.5, 0, 7); c.fill();
  }
  c.textAlign = 'left'; c.fillStyle = r >= 0 ? '#2563eb' : '#db2777'; c.font = '800 30px system-ui';
  c.fillText(`r = ${r.toFixed(2)}`, 14, 60);
  c.font = '600 14px system-ui'; c.fillStyle = '#2563eb'; c.fillText('blue: agree', 14, 96);
  c.fillStyle = '#db2777'; c.fillText('pink: disagree', 14, 118);
}
