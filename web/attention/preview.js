// Home-page card: six words on a map of meaning; "sat" asks who sat, the lines to "cat" and "dog" thicken,
// their meaning flows in, and the attention matrix fills in beside it.
const WORDS = ['cat', 'dog', 'sat', 'slept', 'mat', 'sofa'];
const PTS = [[2.1, 0.2], [1.6, 1.3], [-0.6, 1.9], [-1.1, 1.7], [-0.9, -1.9], [-0.2, -2.1]];
const COL = ['#ea580c', '#d97706', '#2563eb', '#0891b2', '#16a34a', '#65a30d'];
// every word's query is its point turned by −90°; weights are the softmax of the dot products with the points
const W = PTS.map(([x, y]) => {
  const qx = y, qy = -x, e = PTS.map(([a, b]) => Math.exp(qx * a + qy * b)), t = e.reduce((s, v) => s + v, 0);
  return e.map(v => v / t);
});
export default function preview(c, w, h, sec) {
  c.fillStyle = '#fcfbf9'; c.fillRect(0, 0, w, h);
  const s = h / 5.6, X = x => w * 0.3 + s * x, Y = y => h / 2 + 6 - s * y;
  const ask = Math.floor(sec / 4.5) % 2 ? 4 : 2, grow = Math.min(1, (sec % 4.5) / 1.5), me = PTS[ask], wt = W[ask];
  // the lines, thick where the weight is big, with dots flowing in
  for (let j = 0; j < 6; j++) {
    if (j === ask) continue;
    c.strokeStyle = `rgba(225,29,72,${0.12 + 0.55 * wt[j] * grow})`; c.lineWidth = 1 + 14 * wt[j] * grow; c.lineCap = 'round';
    c.beginPath(); c.moveTo(X(PTS[j][0]), Y(PTS[j][1])); c.lineTo(X(me[0]), Y(me[1])); c.stroke();
    const k = Math.round(wt[j] * 10 * grow);
    for (let m = 0; m < k; m++) {
      const t = (sec * 0.45 + m / k) % 1;
      c.fillStyle = COL[j]; c.beginPath(); c.arc(X(PTS[j][0] + (me[0] - PTS[j][0]) * t), Y(PTS[j][1] + (me[1] - PTS[j][1]) * t), 3, 0, 7); c.fill();
    }
  }
  c.font = '600 14px system-ui';
  PTS.forEach(([x, y], j) => {
    if (j === ask) { c.strokeStyle = '#e11d48'; c.lineWidth = 2.5; c.beginPath(); c.arc(X(x), Y(y), 12, 0, 7); c.stroke(); }
    c.fillStyle = COL[j]; c.beginPath(); c.arc(X(x), Y(y), 7, 0, 7); c.fill();
    c.fillText(WORDS[j], X(x) + (x > 0 ? 12 : -12 - c.measureText(WORDS[j]).width), Y(y) - 8);
  });
  // the attention matrix
  const cs = 21, L = w - 6 * cs - 18, T = 44;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const v = i === ask ? W[i][j] * grow : W[i][j];
    c.fillStyle = `rgba(225,29,72,${0.05 + 0.9 * v})`; c.fillRect(L + j * cs + 1, T + i * cs + 1, cs - 2, cs - 2);
  }
  c.strokeStyle = '#1c1917'; c.lineWidth = 2; c.strokeRect(L, T + ask * cs, 6 * cs, cs);
  c.font = '600 12px system-ui'; c.fillStyle = '#57534e'; c.fillText('who looks at whom', L, T + 6 * cs + 18);
  c.font = '600 16px system-ui'; c.fillStyle = '#e11d48';
  c.fillText(ask === 2 ? '“sat” asks: who sat?' : '“mat” asks: what happened on it?', 14, 24);
}
