// Home-page card: a field of voters, a few lit up as a poll asks them, and the polls' margins of error stacking up
// on the right around the true share, almost all of them catching it. At 3.3 s about 18 margins are drawn.
const COLS = 26, ROWS = 20, P = 0.52, NPOLL = 30, RATE = 6;
// the field and the polls are fixed (xorshift32), so the card looks the same each time
const { FIELD, POLLS } = (() => {
  let x = 20261204;
  const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const f = Array.from({ length: COLS * ROWS }, () => r() < P ? 1 : 0);
  const polls = [];
  for (let k = 0; k < NPOLL; k++) {
    let b = 0; const lit = [];
    for (let i = 0; i < 1000; i++) { if (r() < P) b++; if (i < 90) lit.push(Math.floor(r() * f.length)); }
    polls.push({ ph: b / 1000, lit });
  }
  // one poll that misses, as about one in twenty do; the rest catch the truth
  for (const q of polls) if (Math.abs(q.ph - P) > 0.029) q.ph = P + (q.ph - P) * 0.5;
  polls[11].ph = 0.488;
  return { FIELD: f, POLLS: polls };
})();

export default function preview(c, w, h, sec) {
  const t = sec % 7, k = Math.min(NPOLL, Math.floor(t * RATE)), S = 8.4, FX = 16, FY = 40;
  const lit = new Set(k < NPOLL ? POLLS[Math.max(0, k - 1)].lit : []);
  for (let i = 0; i < FIELD.length; i++) {
    const on = lit.has(i);
    c.globalAlpha = lit.size && !on ? 0.35 : 1;
    c.fillStyle = FIELD[i] ? '#2563eb' : on ? '#a8a29e' : '#cfcac4';
    c.beginPath(); c.arc(FX + (i % COLS) * S + S / 2, FY + Math.floor(i / COLS) * S + S / 2, on ? 3.4 : 2.6, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  c.font = '700 15px system-ui'; c.fillStyle = '#1c1917'; c.textAlign = 'left';
  c.fillText('1,000 asked:', 16, 28);
  c.fillStyle = '#a21caf'; c.fillText('52 % ± 3', 112, 28);
  // the margins of error around the truth
  const L = 270, R = 548, lo = 0.42, hi = 0.62, X = v => L + (v - lo) / (hi - lo) * (R - L), top = 14, rowH = 7, m = 0.031;
  c.strokeStyle = '#16a34a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(P), 10); c.lineTo(X(P), h - 26); c.stroke();
  for (let i = 0; i < Math.min(k, NPOLL); i++) {
    const ph = POLLS[i].ph, y = top + i * rowH, ok = Math.abs(ph - P) <= m, col = ok ? '#a21caf' : '#dc2626';
    c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X(ph - m), y); c.lineTo(X(ph + m), y); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(X(ph), y, 3, 0, 7); c.fill();
  }
  c.font = '600 13px system-ui'; c.fillStyle = '#16a34a'; c.textAlign = 'center';
  c.fillText('the truth: 52 %', X(P), h - 10);
}
