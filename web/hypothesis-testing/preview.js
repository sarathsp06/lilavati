// Home-page card: 20 flips of a coin land one by one (gold heads, hollow tails), then the pile a fair coin would
// give appears with the count marked and the tails at least as lopsided shaded red: the p-value.
// At 3.3 s all 20 flips are in (15 heads) and the red tails and "p = 4.1 %" are showing.
const N = 20, FLIPS = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1], K = 15;
// ways to get j heads in 20 fair flips, ÷ 2^20
const FAIR = (() => { const r = [1]; for (let i = 0; i < N; i++) { for (let j = r.length; j > 0; j--) r[j] = (r[j] || 0) + r[j - 1]; } return r.map(v => v / 2 ** N); })();

export default function preview(c, w, h, sec) {
  const t = sec % 8, shown = Math.min(N, Math.floor(t / 0.09));
  // the flips
  const s = 22, ox = (w - N * s) / 2;
  for (let i = 0; i < shown; i++) {
    const x = ox + (i + 0.5) * s, y = 26;
    c.beginPath(); c.arc(x, y, 8.5, 0, 7);
    if (FLIPS[i]) { c.fillStyle = '#a16207'; c.fill(); } else { c.strokeStyle = '#a8a29e'; c.lineWidth = 2; c.stroke(); }
  }
  // the fair pile
  const L = 40, R = w - 40, B = h - 30, T = 70, bw = (R - L) / (N + 1), top = FAIR[10] * 1.1;
  const red = Math.min(1, Math.max(0, (t - 2.2) / 0.6));
  for (let j = 0; j <= N; j++) {
    const bh = (B - T) * FAIR[j] / top, far = Math.abs(j - 10) >= K - 10;
    c.fillStyle = far && red > 0 ? `rgba(220,38,38,${0.3 + 0.5 * red})` : '#cbd5e1';
    c.fillRect(L + j * bw + 1.5, B - bh, bw - 3, bh);
  }
  c.strokeStyle = '#57534e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L, B); c.lineTo(R, B); c.stroke();
  c.font = '600 12px system-ui'; c.fillStyle = '#57534e'; c.textAlign = 'center';
  for (const j of [0, 5, 10, 20]) c.fillText(String(j), L + (j + 0.5) * bw, B + 16);
  if (shown === N) {
    const x = L + (K + 0.5) * bw;
    c.strokeStyle = '#a16207'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, B); c.lineTo(x, T - 4); c.stroke();
    c.fillStyle = '#a16207'; c.font = '800 13px system-ui'; c.fillText('15', x, B + 16);
    c.textAlign = 'left'; c.fillText('15 heads', x + 6, T + 8);
  }
  c.textAlign = 'left';
  if (red > 0.5) { c.font = '800 17px system-ui'; c.fillStyle = '#dc2626'; c.fillText('p = 4.1 %', 18, 76); c.font = '600 13px system-ui'; c.fillStyle = '#57534e'; c.fillText('if the coin were fair', 18, 96); }
}
