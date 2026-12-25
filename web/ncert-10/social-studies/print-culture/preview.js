// Home-page card for Print Culture and the Modern World: three ways to copy one line (by hand, woodblock, press),
// and under each the effort one copy costs falling while the pile of copies grows. A sketch of the trend, as on
// the page itself: the bars are not measured figures.
export default function preview(c, w, h, sec) {
  const TECH = '#1d4ed8', COST = '#92400e', REACH = '#0f766e', INK = '#44403c', FAINT = '#d6d3d1';
  const p = Math.min(1, (sec % 7) / 3.3);                       // at 3.3 s everything has arrived
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const cols = [['By hand', 5, 2], ['Woodblock', 1.7, 8], ['Movable type', 1.2, 14]], cw = w / 3;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  cols.forEach(([name, effort, copies], i) => {
    const x = i * cw + cw / 2, on = Math.max(0, Math.min(1, p * 3 - i * 0.8));
    c.font = '700 17px system-ui'; c.fillStyle = INK; c.fillText(name, x, 26);
    c.lineWidth = 2.5; c.strokeStyle = TECH; c.fillStyle = TECH;
    if (i === 0) {                                               // a page and a pen
      c.strokeStyle = INK; c.strokeRect(x - 34, 38, 50, 62);
      c.strokeStyle = FAINT; c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x - 27, 52 + k * 12); c.lineTo(x + 9, 52 + k * 12); c.stroke(); }
      c.strokeStyle = TECH; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 2, 76); c.lineTo(x + 34, 42); c.stroke();
    } else if (i === 1) {                                        // paper over a carved block
      c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(x - 38, 40, 76, 16);
      c.fillStyle = '#efeae2'; c.fillRect(x - 38, 68, 76, 30); c.strokeStyle = TECH; c.lineWidth = 3; c.strokeRect(x - 38, 68, 76, 30);
      c.fillStyle = TECH; for (let k = 0; k < 6; k++) c.fillRect(x - 30 + k * 11, 78, 7, 10);
    } else {                                                     // a screw press
      c.lineWidth = 4; c.beginPath(); c.moveTo(x - 34, 100); c.lineTo(x - 34, 38); c.lineTo(x + 34, 38); c.lineTo(x + 34, 100); c.stroke();
      c.beginPath(); c.moveTo(x, 38); c.lineTo(x, 70); c.moveTo(x - 4, 50); c.lineTo(x + 26, 50); c.stroke();
      c.fillRect(x - 24, 70, 48, 8); c.fillStyle = INK; c.fillRect(x - 28, 90, 56, 8);
    }
    // effort per copy (falls) and copies made (rises)
    const bx = x - 62, bw = 124;
    c.textAlign = 'left'; c.font = '600 14px system-ui';
    c.fillStyle = COST; c.fillText('effort per copy', bx, 128); c.globalAlpha = 0.25; c.fillRect(bx, 134, bw * (effort / 5) * on, 16); c.globalAlpha = 1; c.fillRect(bx, 134, 3, 16);
    c.fillStyle = REACH; c.fillText('copies', bx, 172);
    const n = Math.round(copies * on);
    for (let k = 0; k < n; k++) { c.strokeStyle = REACH; c.lineWidth = 1.5; c.strokeRect(bx + k * 8.6, 178, 6, 16); }
    c.textAlign = 'center';
  });
  c.font = '600 15px system-ui'; c.fillStyle = '#57534e';
  c.fillText('Cheaper copies, more readers. Who gains a voice? Who fears it?', w / 2, h - 20);
}
