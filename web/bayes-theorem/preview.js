// Home-page card: 1000 people, the ill ones red; a test sweeps across, the positives move into a box, and a bar
// shows that only 9 of the 98 positives are ill. At 3.3 s the box is full and the bar drawn.
const N = 1000, COLS = 40, P = 6.4, X0 = 16, Y0 = 44;
// 9 ill and positive, 1 ill but missed, 89 healthy but positive, the rest healthy; a fixed shuffle
const S = (() => {
  const v = [...Array(9).fill(2), 3, ...Array(89).fill(1), ...Array(N - 99).fill(0)];
  let x = 20261203;
  for (let i = v.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [v[i], v[j]] = [v[j], v[i]]; }
  return v;
})();
const ORDER = (() => { const m = new Map(); let j = 0; S.forEach((s, i) => { if (s === 2) m.set(i, j++); }); S.forEach((s, i) => { if (s === 1) m.set(i, j++); }); return m; })();
const clamp = v => Math.min(1, Math.max(0, v)), ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

export default function preview(c, w, h, sec) {
  const t = sec % 7, sweep = clamp((t - 0.5) / 1.2), fly = t - 1.8, bar = ease((t - 2.7) / 0.5);
  const bx = 300, by = 44, bw = w - bx - 14, bh = 160, pitch = 15.5, cols = Math.floor((bw - 12) / pitch);
  c.fillStyle = '#fafaf9'; c.strokeStyle = '#1c1917'; c.lineWidth = 1.2; c.fillRect(bx, by, bw, bh); c.strokeRect(bx, by, bw, bh);
  for (let i = 0; i < N; i++) {
    const s = S[i], ill = s >= 2, pos = s === 1 || s === 2, x = X0 + (i % COLS + 0.5) * P, y = Y0 + (Math.floor(i / COLS) + 0.5) * P;
    c.fillStyle = ill ? '#dc2626' : '#a8b3c2';
    if (pos && fly > 0) {
      const k = ORDER.get(i), u = ease((fly - 0.5 * k / 98) / 0.6);
      const x1 = bx + 6 + (k % cols + 0.5) * pitch, y1 = by + 8 + (Math.floor(k / cols) + 0.5) * pitch;
      c.globalAlpha = 0.2; c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.arc(x + (x1 - x) * u, y + (y1 - y) * u, 2.3 + 3 * u, 0, 7); c.fill();
    } else {
      c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill();
      if (pos && (i % COLS + 0.5) / COLS <= sweep) { c.strokeStyle = '#1c1917'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.stroke(); }
    }
  }
  const L = 16, R = w - 14, T = 216;
  c.fillStyle = '#f5f5f4'; c.fillRect(L, T, R - L, 16);
  c.fillStyle = '#dc2626'; c.fillRect(L, T, (R - L) * 9 / 98 * bar, 16);
  c.fillStyle = '#a8b3c2'; c.fillRect(R - (R - L) * 89 / 98 * bar, T, (R - L) * 89 / 98 * bar, 16);
  c.font = '600 15px system-ui'; c.textAlign = 'left'; c.fillStyle = '#1c1917';
  c.fillText(t < 1.8 ? '1000 people take a test (red: ill)' : t < 2.7 ? '98 test positive' : 'Only 9 of the 98 positives are ill', L, 30);
  if (bar > 0.5) { c.fillStyle = '#0284c7'; c.font = '700 15px system-ui'; c.fillText('a positive means about 9 %', L, h - 8); }
}
