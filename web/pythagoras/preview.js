// Home-page card: four 3-4-5 triangles slide inside a 7 × 7 square; the uncovered part is c², then a² + b².
const A = 3, B = 4, S = 7, Q = Math.PI / 2;
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const MOVES = [[[0, 0], [0, A], 0], [[S, 0], [S, 0], Q], [[S, S], [A, S], 2 * Q], [[0, S], [A, A], 3 * Q]];
export default function preview(c, w, h, sec) {
  const k = sec % 8, t = k < 1 ? 0 : k < 3 ? ease((k - 1) / 2) : k < 5 ? 1 : 1 - ease((k - 5) / 2);
  const u = (h - 40) / S, ox = w / 2 - S * u / 2 - 70, oy = h - 18, X = x => ox + x * u, Y = y => oy - y * u;
  const shape = (pts, fill, stroke) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); };
  shape([[0, 0], [S, 0], [S, S], [0, S]], '#fff', '#1c1917');
  if (t < 0.02) shape([[A, 0], [S, A], [B, S], [0, B]], 'rgba(217,119,6,.3)', '#d97706');
  if (t > 0.98) { shape([[0, 0], [A, 0], [A, A], [0, A]], 'rgba(37,99,235,.25)', '#2563eb'); shape([[A, A], [S, A], [S, S], [A, S]], 'rgba(22,163,74,.25)', '#16a34a'); }
  MOVES.forEach(([r0, r1, phi], i) => {
    const v = ease(t * 1.6 - 0.2 * i), r = [r0[0] + (r1[0] - r0[0]) * v, r0[1] + (r1[1] - r0[1]) * v], cs = Math.cos(phi), sn = Math.sin(phi);
    shape([r, [r[0] + A * cs, r[1] + A * sn], [r[0] - B * sn, r[1] + B * cs]], 'rgba(15,118,110,.6)', '#0f766e');
  });
  c.font = '700 26px system-ui'; c.textAlign = 'left';
  const tx = X(S) + 24;
  c.fillStyle = t < 0.5 ? '#92400e' : '#1c1917'; c.fillText(t < 0.5 ? 'c² = 25' : 'a² + b²', tx, h / 2 - 6);
  c.font = '600 18px system-ui'; c.fillStyle = '#57534e'; c.fillText(t < 0.5 ? 'one square' : '= 9 + 16 = 25', tx, h / 2 + 22);
}
