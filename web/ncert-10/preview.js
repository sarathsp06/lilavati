// Link-preview picture for the NCERT Class 10 hub: four lessons, and the recall dots that come back on days 1, 3 and 7.
export default function preview(c, w, h, sec) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const names = [['Electricity', '#b45309'], ['Life Processes', '#15803d'], ['Nationalism in India', '#c2410c'], ['Print Culture', '#6d28d9']];
  c.font = '600 15px system-ui'; c.textBaseline = 'middle';
  names.forEach(([n, col], i) => {
    const y = 46 + i * 46;
    c.fillStyle = col; c.beginPath(); c.roundRect(24, y - 15, 8, 30, 4); c.fill();
    c.fillStyle = '#1c1917'; c.textAlign = 'left'; c.fillText(n, 42, y);
    c.strokeStyle = '#d6d3d1'; c.lineWidth = 2; c.beginPath(); c.moveTo(230, y); c.lineTo(w - 30, y); c.stroke();
    [0, 1, 3, 7].forEach((d, k) => {
      const x = 240 + d * (w - 290) / 7, on = sec > 0.6 + k * 0.6 + i * 0.15;
      c.beginPath(); c.arc(x, y, k ? 9 : 6, 0, 7); c.fillStyle = on ? col : '#fff'; c.fill(); c.strokeStyle = col; c.stroke();
    });
  });
  c.fillStyle = '#57534e'; c.font = '600 12px system-ui'; c.textAlign = 'center';
  [['lesson', 0], ['1 day', 1], ['3 days', 3], ['7 days', 7]].forEach(([t, d]) => c.fillText(t, 240 + d * (w - 290) / 7, h - 22));
}
