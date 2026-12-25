// Home-page card for Life Processes: the loop of four jobs, with one parcel of fuel going round it. At 3.3 s the
// parcel is on its way from Transportation to Respiration, so the still picture shows the hand-over.
export default function preview(c, w, h, sec) {
  const GREEN = '#15803d', FUEL = '#b45309', INK = '#1c1917', SOFT = '#57534e';
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const jobs = [['Nutrition', 'fuel in'], ['Transportation', 'delivery'], ['Respiration', 'energy: ATP'], ['Excretion', 'waste out']];
  const bw = 190, bh = 60, at = [[40, 30], [w - 40 - bw, 30], [w - 40 - bw, h - 30 - bh], [40, h - 30 - bh]];
  const mid = at.map(([x, y]) => [x + bw / 2, y + bh / 2]);
  const lap = (sec / 6.6 * 4 + 3.5) % 4, i0 = Math.floor(lap), f = lap - i0;      // at 3.3 s: half-way along leg 1
  const from = mid[i0], to = mid[(i0 + 1) % 4];
  // the track
  c.strokeStyle = '#a8a29e'; c.lineWidth = 3; c.beginPath(); c.moveTo(...mid[0]); for (const m of [mid[1], mid[2], mid[3], mid[0]]) c.lineTo(...m); c.stroke();
  // the lit leg and its parcel
  const e = f, px = from[0] + (to[0] - from[0]) * e, py = from[1] + (to[1] - from[1]) * e;
  c.strokeStyle = GREEN; c.lineWidth = 6; c.beginPath(); c.moveTo(...from); c.lineTo(px, py); c.stroke();
  jobs.forEach(([n, tag], i) => {
    const [x, y] = at[i], on = i === i0;
    c.beginPath(); c.roundRect(x, y, bw, bh, 12); c.fillStyle = on ? GREEN : '#fff'; c.fill(); c.strokeStyle = on ? GREEN : SOFT; c.lineWidth = 2; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 20px system-ui'; c.fillStyle = on ? '#fff' : INK; c.fillText(n, x + bw / 2, y + 21);
    c.font = '500 15px system-ui'; c.fillStyle = on ? '#fff' : SOFT; c.fillText(tag, x + bw / 2, y + 42);
  });
  const inBox = at.some(([x, y]) => px > x - 9 && px < x + bw + 9 && py > y - 9 && py < y + bh + 9);
  if (!inBox) { c.beginPath(); c.arc(px, py, 9, 0, 7); c.fillStyle = FUEL; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 17px system-ui'; c.fillStyle = SOFT;
  c.fillText(['glucose handed on', 'glucose and oxygen delivered', 'carbon dioxide and urea left over', 'ready for more fuel'][i0], w / 2, h / 2);
}
