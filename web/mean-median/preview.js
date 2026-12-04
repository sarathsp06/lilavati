// Home-page card: nine people's pay as dots on a seesaw, balanced on the mean (orange triangle), the middle person
// ringed green. The boss walks in far to the right; the seesaw tips, the triangle runs after it, the ring hardly
// moves. At 3.3 s the boss is in and the mean has settled well right of the median.
const STAFF = [25, 30, 30, 30, 35, 40, 45, 50, 65], BOSS = 250, MAX = 300;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const mean = v => v.reduce((a, b) => a + b, 0) / v.length;

export default function preview(c, w, h, sec) {
  const t = sec % 8, walk = ease((t - 0.6) / 1.1), settle = ease((t - 1.5) / 1.4);
  const L = 26, R = w - 26, X = v => L + (R - L) * v / MAX, BEAM = 150, r = 6.5, pitch = 14;
  const m0 = mean(STAFF), m1 = mean([...STAFF, BOSS]), fv = m0 + (m1 - m0) * settle;
  const target = walk > 0 ? m1 : m0, tilt = clamp((target - fv) * 0.006 * Math.min(1, walk * 3), -0.16, 0.16);
  c.fillStyle = '#f5f5f4'; c.fillRect(L - 10, BEAM + 40, R - L + 20, 6);
  c.fillStyle = '#ea580c'; c.beginPath(); c.moveTo(X(fv), BEAM + 3); c.lineTo(X(fv) - 21, BEAM + 40); c.lineTo(X(fv) + 21, BEAM + 40); c.fill();
  c.save(); c.translate(X(fv), BEAM); c.rotate(tilt); c.translate(-X(fv), -BEAM);
  c.fillStyle = '#a8a29e'; c.fillRect(L - 8, BEAM - 2, R - L + 16, 5);
  const seen = {};
  STAFF.forEach((v, i) => {
    const j = seen[v] = (seen[v] ?? -1) + 1, x = X(v), y = BEAM - 3 - r - j * pitch;
    c.fillStyle = '#64748b'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    if (i === 4) { c.strokeStyle = '#0f766e'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r + 3.5, 0, 7); c.stroke(); }
  });
  if (walk > 0) {
    const bx = X(MAX + 20) + (X(BOSS) - X(MAX + 20)) * walk;
    c.fillStyle = '#1c1917'; c.beginPath(); c.arc(bx, BEAM - 3 - r, r + 1, 0, 7); c.fill();
    c.font = '700 13px system-ui'; c.textAlign = 'center'; c.fillText('boss', bx, BEAM - 3 - 2 * r - 8);
  }
  c.restore();
  c.textAlign = 'center'; c.font = '700 15px system-ui';
  c.fillStyle = '#0f766e'; c.fillText('median', X(35), BEAM + 66);
  c.fillStyle = '#ea580c'; c.fillText(settle > 0.6 ? `mean ${Math.round(fv)}k` : 'mean', Math.max(X(fv), X(35) + 80), BEAM + 92);
  c.textAlign = 'left'; c.fillStyle = '#1c1917'; c.font = '600 15px system-ui';
  c.fillText('one big salary moves the mean,', 14, 28); c.fillText('not the median', 14, 48);
}
