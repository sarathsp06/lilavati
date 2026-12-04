// Home-page card: balls fall through ten rows of pegs and pile up in the bins under an orange bell curve.
// At 3.3 s about 480 balls have landed and the pile is clearly a bell.
const ROWS = 10, RATE = 150, ROW_T = 0.05, BALLS = 600;
// fixed bounces for every ball (xorshift32), so the card looks the same each time
const PATHS = (() => {
  let x = 20261204; const out = [];
  for (let b = 0; b < BALLS; b++) { const bits = []; for (let r = 0; r < ROWS; r++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; bits.push((x >>> 0) / 4294967296 < 0.5 ? 1 : 0); } out.push(bits); }
  return out;
})();
const BINOM = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1].map(v => v / 1024);

export default function preview(c, w, h, sec) {
  const t = sec % 9, dx = 30, dy = 11, cx = w / 2, top = 22, base = h - 10, pileTop = 150;
  const fallT = ROWS * ROW_T + 0.15;
  c.fillStyle = '#94a3b8';
  for (let r = 0; r < ROWS; r++) for (let j = 0; j <= r; j++) { c.beginPath(); c.arc(cx + (j - r / 2) * dx, top + r * dy, 2.2, 0, 7); c.fill(); }
  const left = cx - (ROWS / 2 + 0.5) * dx;
  c.strokeStyle = '#d6d3d1'; c.lineWidth = 1; c.beginPath();
  for (let k = 0; k <= ROWS + 1; k++) { c.moveTo(left + k * dx, pileTop); c.lineTo(left + k * dx, base); }
  c.moveTo(left, base); c.lineTo(left + (ROWS + 1) * dx, base); c.stroke();
  const bins = new Array(ROWS + 1).fill(0), landed = Math.min(BALLS, Math.floor(Math.max(0, t - fallT) * RATE));
  for (let b = 0; b < landed; b++) bins[PATHS[b].reduce((a, v) => a + v, 0)]++;
  const per = (base - pileTop - 6) / (0.25 * 600);
  c.fillStyle = '#4338ca';
  bins.forEach((n, k) => { const bh = Math.min(n * per, base - pileTop); c.fillRect(left + k * dx + 2, base - bh, dx - 4, bh); });
  // balls in flight
  for (let b = landed; b < Math.min(BALLS, Math.floor(t * RATE)); b++) {
    const s = t - b / RATE, lvl = s / ROW_T, bits = PATHS[b];
    const L = Math.min(Math.floor(lvl), ROWS); let r = 0; for (let i = 0; i < L; i++) r += bits[i];
    const x = cx + (r - L / 2) * dx, y = L < ROWS ? top + lvl * dy - 4 : top + ROWS * dy + (s - ROWS * ROW_T) / 0.15 * (base - top - ROWS * dy - 10);
    c.beginPath(); c.arc(x, Math.min(y, base - 8), 3, 0, 7); c.fill();
  }
  // the bell curve for the balls landed so far
  if (landed > 60) {
    c.strokeStyle = '#ea580c'; c.lineWidth = 2.5; c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const x = -0.5 + (ROWS + 1) * i / 120, d = Math.exp(-((x - 5) ** 2) / 5) / Math.sqrt(5 * Math.PI);
      const px = cx + (x - ROWS / 2) * dx, py = base - Math.min(d * landed * per, base - pileTop + 10);
      c[i ? 'lineTo' : 'moveTo'](px, py);
    }
    c.stroke();
  }
  c.font = '600 15px system-ui'; c.fillStyle = '#1c1917'; c.textAlign = 'left';
  c.fillText('random bounces,', 14, 32); c.fillText('the same bell', 14, 52);
}
