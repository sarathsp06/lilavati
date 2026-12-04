// Home-page card: two archers' arrows land on a line, each miss grows into a square from the mean, and the
// average square appears on the right with its side, the standard deviation. By 2.3 s everything is drawn (the link-preview card is drawn at 2.6 s, the home card at 3.3 s).
const ARROWS = [[-3, -1.5, -0.5, 1, 1.5, 2.5], [-8, -4.5, -1, 2, 4.5, 7]];
const COL = ['#0f766e', '#c2410c'], FILL = ['rgba(15,118,110,', 'rgba(194,65,12,'], SD = [Math.sqrt(3.5), Math.sqrt(158.5 / 6)];
const ease = t => { t = Math.min(1, Math.max(0, t)); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

export default function preview(c, w, h, sec) {
  const t = sec % 9, S = 13, X0 = 200, Y = [118, 142], X = v => X0 + v * S, PX = 400;
  c.fillStyle = '#faf8f4'; c.fillRect(0, Y[0], 340, Y[1] - Y[0]);
  for (const a of [0, 1]) {
    const up = a === 0, base = Y[a];
    c.strokeStyle = '#57534e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(-10), base); c.lineTo(X(10), base); c.stroke();
    const grow = ease((t - 1.1) / 0.7);
    for (const v of ARROWS[a]) {
      const side = Math.abs(v) * S * grow, x0 = Math.min(X(0), X(v));
      if (side > 0) { c.fillStyle = FILL[a] + '.10)'; c.fillRect(x0, up ? base - side : base, side, side); c.strokeStyle = FILL[a] + '.6)'; c.lineWidth = 1; c.strokeRect(x0, up ? base - side : base, side, side); }
    }
    c.strokeStyle = '#1c1917'; c.setLineDash([4, 3]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(X(0), up ? 12 : base); c.lineTo(X(0), up ? base : h - 12); c.stroke(); c.setLineDash([]);
    ARROWS[a].forEach((v, i) => {
      const land = ease((t - 0.07 * (2 * i + a)) / 0.4); if (land <= 0) return;
      const y = up ? 10 + (base - 10) * land : h - 10 - (h - 10 - base) * land;
      c.fillStyle = COL[a]; c.beginPath(); c.arc(X(v), y, 5, 0, 7); c.fill();
    });
    const ag = ease((t - 1.8) / 0.5), side = SD[a] * S * ag;
    if (ag > 0) {
      c.fillStyle = 'rgba(126,34,206,.18)'; c.fillRect(PX, up ? base - side : base, side, side);
      c.strokeStyle = '#7e22ce'; c.lineWidth = 2; c.strokeRect(PX, up ? base - side : base, side, side);
      c.lineWidth = 4; c.beginPath(); c.moveTo(PX, base); c.lineTo(PX + side, base); c.stroke();
      c.font = '700 14px system-ui'; c.fillStyle = '#7e22ce'; c.textAlign = 'left';
      c.fillText(`SD ${SD[a].toFixed(1)} cm`, PX + side + 8, up ? base - 4 : base + 16);
    }
  }
  c.font = '600 14px system-ui'; c.fillStyle = '#1c1917'; c.textAlign = 'left';
  c.fillText('same average,', 12, 26); c.fillText('different spread', 12, 44);
}
