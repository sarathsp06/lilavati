// Home-page card for Electricity: the same three bulbs wired two ways. One bulb fails at 1.5 s. In series the
// single path is broken and all go dark; in parallel the other two stay lit. The frame at 3.3 s shows both.
export default function preview(c, w, h, sec) {
  const AMP = '#0e7490', VOLT = '#a16207', WATT = '#6d28d9', INK = '#1c1917', INK2 = '#57534e';
  const dead = sec % 7 > 1.5, t = sec;
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const line = (pts, col = INK, lw = 2) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const dots = (pts, speed) => {
    if (!speed) return; c.fillStyle = AMP; let d = (t * speed) % 20;
    for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], L = Math.hypot(x1 - x0, y1 - y0); for (; d < L; d += 20) { c.beginPath(); c.arc(x0 + (x1 - x0) * d / L, y0 + (y1 - y0) * d / L, 3, 0, 7); c.fill(); } d -= L; }
  };
  const bulb = (x, y, lit, broken) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill();
    if (lit) { c.globalAlpha = 0.6; c.fillStyle = WATT; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.globalAlpha = 1; }
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke();
    if (broken) { line([[x - 7, y + 6], [x - 3, y - 5]]); line([[x + 7, y + 6], [x + 3, y - 2]]); } else { c.beginPath(); c.moveTo(x - 7, y + 6); c.quadraticCurveTo(x - 7, y - 7, x, y - 7); c.quadraticCurveTo(x + 7, y - 7, x + 7, y + 6); c.stroke(); }
  };
  const cell = (x, y) => { c.fillStyle = '#fff'; c.fillRect(x - 10, y - 8, 20, 16); line([[x - 10, y - 4], [x + 10, y - 4]], VOLT, 1.5); line([[x - 5, y + 4], [x + 5, y + 4]], VOLT, 4); };
  c.font = '700 18px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // series, on the left
  const s = [[30, 200], [30, 80], [250, 80], [250, 200], [30, 200]];
  line(s); dots(s, dead ? 0 : 30); cell(30, 140);
  [80, 140, 200].forEach((x, k) => bulb(x, 80, !dead, dead && k === 1));
  c.fillStyle = INK; c.fillText('In series', 140, 30);
  c.font = '600 16px system-ui'; c.fillStyle = INK2; c.fillText(dead ? 'one fails: all go dark' : 'one path for the current', 140, 232);
  // parallel, on the right
  const xs = [380, 450, 520];
  line([[310, 200], [310, 60], [520, 60]]); line([[520, 200], [310, 200]]);
  for (const x of xs) line([[x, 60], [x, 200]]);
  dots([[310, 200], [310, 60], [380, 60]], dead ? 40 : 60); dots([[380, 60], [450, 60]], dead ? 20 : 40); dots([[450, 60], [520, 60]], 20);
  xs.forEach((x, k) => { const out = dead && k === 1; dots([[x, 60], [x, 200]], out ? 0 : 20); bulb(x, 130, !out, out); });
  dots([[520, 200], [450, 200]], 20); dots([[450, 200], [380, 200]], dead ? 20 : 40); dots([[380, 200], [310, 200]], dead ? 40 : 60);
  cell(310, 130);
  c.font = '700 18px system-ui'; c.fillStyle = INK; c.fillText('In parallel', 415, 30);
  c.font = '600 16px system-ui'; c.fillStyle = INK2; c.fillText(dead ? 'one fails: the rest stay on' : 'a branch for each bulb', 415, 232);
}
