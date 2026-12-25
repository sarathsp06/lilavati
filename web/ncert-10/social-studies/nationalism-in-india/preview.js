// Home-page card for Nationalism in India: one word, Swaraj, and four people who each meant something else by
// it; underneath, the walk from Sabarmati to Dandi. At 3.3 s all four meanings are showing and the march is
// most of the way to the sea.
export default function preview(c, w, h, sec) {
  const MOVE = '#c2410c', MEAN = '#6b21a8', INK = '#1c1917', SOFT = '#57534e';
  const t = sec % 7;
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const cx = w / 2, cy = 92;
  const who = [
    ['Tenant farmer', 'no begar, lighter dues', 96, 40], ['Tea-garden worker', 'walk out, go home', w - 96, 40],
    ['Town student', 'British rule gone', 96, 144], ['Mill owner', 'business set free', w - 96, 144],
  ];
  c.textAlign = 'center'; c.textBaseline = 'middle';
  who.forEach(([name, means, x, y], i) => {
    if (t < 0.5 + i * 0.6) return;
    c.strokeStyle = MEAN; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + (x < cx ? -52 : 52), cy + (y < cy ? -10 : 10)); c.lineTo(x + (x < cx ? 74 : -74), y); c.stroke();
    c.font = '700 14px system-ui'; c.fillStyle = INK; c.fillText(name, x, y - 9);
    c.font = '600 13px system-ui'; c.fillStyle = MEAN; c.fillText(means, x, y + 9);
  });
  c.fillStyle = MOVE; c.beginPath(); c.roundRect(cx - 54, cy - 20, 108, 40, 10); c.fill();
  c.font = '700 21px Georgia, serif'; c.fillStyle = '#fff'; c.fillText('Swaraj', cx, cy + 1);
  // the march: 240 miles in 24 days, ending at the sea
  const x0 = 70, x1 = w - 96, y = h - 44, p = Math.min(1, t / 4.4);
  c.strokeStyle = '#a8a29e'; c.lineWidth = 2; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]);
  c.strokeStyle = MOVE; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (x1 - x0) * p, y); c.stroke();
  c.fillStyle = MOVE; for (let i = 0; i < 5; i++) { const x = x0 + (x1 - x0) * p - i * 9; if (x > x0) { c.beginPath(); c.arc(x, y - 9, 3.2, 0, 7); c.fill(); } }
  c.strokeStyle = '#1e3a8a'; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 3; i++) { const sx = x1 + 12 + i * 24; c.moveTo(sx, y + 2); c.quadraticCurveTo(sx + 6, y - 5, sx + 12, y + 2); c.quadraticCurveTo(sx + 18, y + 9, sx + 24, y + 2); }
  c.stroke();
  c.font = '600 12px system-ui'; c.fillStyle = SOFT;
  c.textAlign = 'left'; c.fillText('Sabarmati', x0 - 44, y + 20);
  c.textAlign = 'right'; c.fillText('Dandi, 6 April 1930', w - 16, y + 20);
  c.textAlign = 'center'; c.fillText('over 240 miles · 24 days · 78 volunteers', (x0 + x1) / 2, y + 20);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
