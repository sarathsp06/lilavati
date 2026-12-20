// Home-page card: a bicycle's chainring, chain, sprocket and wheel. One pedal turn, three wheel turns, 6.3 metres:
// the rates multiply.
export default function preview(c, w, h, sec) {
  const BLUE = '#2563eb', AMBER = '#d97706', VIOLET = '#5b21b6', INK = '#1c1917';
  const p = Math.min(1, (sec % 6) / 4.5), turns = 3, round = 2.1;   // at 3.3 s: 0.73 of a pedal turn
  const line = (x0, y0, x1, y1, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const G = h - 62, R = 66, wx = 92, wy = G - R, cx = wx + 150, cy = wy + 4, rF = 40, rR = 13.5;
  const ap = p * 2 * Math.PI, aw = ap * turns;
  line(14, G, 300, G, 'rgba(0,0,0,.3)', 2);
  c.strokeStyle = '#57534e'; c.lineWidth = 6; c.beginPath(); c.arc(wx, wy, R - 3, 0, 7); c.stroke();
  for (let i = 0; i < 8; i++) { const a = aw + i * Math.PI / 4; line(wx, wy, wx + (R - 6) * Math.cos(a), wy + (R - 6) * Math.sin(a), 'rgba(0,0,0,.14)', 1.5); }
  line(wx, wy, wx + (R - 6) * Math.cos(aw - Math.PI / 2), wy + (R - 6) * Math.sin(aw - Math.PI / 2), AMBER, 4);
  line(wx, wy - rR, cx, cy - rF, INK, 2.5); line(wx, wy + rR, cx, cy + rF, INK, 2.5);
  const gear = (x0, y0, r, n, a0, col) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x0, y0, r, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = col; for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n; c.beginPath(); c.arc(x0 + r * Math.cos(a), y0 + r * Math.sin(a), 2.2, 0, 7); c.fill(); }
  };
  gear(wx, wy, rR, 16, aw, AMBER); gear(cx, cy, rF, 48, ap, BLUE);
  const ca = ap - Math.PI / 2, px = cx + 54 * Math.cos(ca), py = cy + 54 * Math.sin(ca);
  line(cx, cy, px, py, BLUE, 5); c.fillStyle = BLUE; c.fillRect(px - 12, py - 4, 24, 8);
  // the counters, each the one above times a rate
  const tx = 322; c.textAlign = 'left';
  c.font = '700 17px system-ui'; c.fillStyle = BLUE; c.fillText(`pedal turns ${p.toFixed(2)}`, tx, 40);
  c.font = '600 14px system-ui'; c.fillStyle = '#57534e'; c.fillText('× 3  (48 ÷ 16 teeth)', tx, 66);
  c.font = '700 17px system-ui'; c.fillStyle = AMBER; c.fillText(`wheel turns ${(p * turns).toFixed(2)}`, tx, 96);
  c.font = '600 14px system-ui'; c.fillStyle = '#57534e'; c.fillText('× 2.1 metres per turn', tx, 122);
  c.font = '700 17px system-ui'; c.fillStyle = VIOLET; c.fillText(`metres ${(p * turns * round).toFixed(2)}`, tx, 152);
  // the road covered, on a ruler of 7 metres, a mark at each whole wheel turn
  const X0 = 24, X1 = w - 24, ry = h - 26, MX = v => X0 + (X1 - X0) * v / 7;
  line(X0, ry, X1, ry, 'rgba(0,0,0,.4)', 1.5);
  c.font = '500 12px system-ui'; c.fillStyle = '#57534e'; c.textAlign = 'center';
  for (let m = 0; m <= 7; m++) { line(MX(m), ry, MX(m), ry + 5, 'rgba(0,0,0,.4)', 1); c.fillText(m === 7 ? '7 m' : String(m), MX(m), ry + 18); }
  if (p > 0) line(X0, ry - 7, MX(p * turns * round), ry - 7, VIOLET, 8);
  for (let k = 1; k <= Math.floor(p * turns + 1e-9); k++) line(MX(k * round), ry - 14, MX(k * round), ry, AMBER, 3);
  c.textAlign = 'left';
}
