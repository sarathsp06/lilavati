// Figure text that stays readable and on the canvas, for every page at once.
// Pages draw their figures on canvases a fixed number of pixels wide and let CSS shrink them to the screen, so a
// 13 px label on a 640 px canvas comes out about 7 px on a phone. Two small patches to the 2D context fix that
// without touching each page's drawing code:
// 1. font: a size that would show smaller than MIN css pixels is raised until it shows at MIN (at most GROW times).
// 2. fillText / strokeText: a label that would run past the left or right edge is moved back inside.
// Rotated or skewed text (axis titles) and canvases that are not on the page are left alone.

const MIN = 11.5, GROW = 2.4, PAD = 3;
const P = CanvasRenderingContext2D.prototype;
const fontDesc = Object.getOwnPropertyDescriptor(P, 'font');

// css pixels per drawing unit: the context's own scale times how much CSS shrinks the canvas
function cssScale(ctx) {
  const cv = ctx.canvas;
  if (!cv || !cv.isConnected || !cv.width) return 0;
  const w = cv.clientWidth;
  if (!w) return 0;
  const m = ctx.getTransform();
  if (m.b || m.c) return 0;
  return Math.abs(m.a) * w / cv.width;
}

if (fontDesc && !P.__figPatched) {
  P.__figPatched = true;
  Object.defineProperty(P, 'font', {
    configurable: true,
    get() { return fontDesc.get.call(this); },
    set(v) {
      const s = cssScale(this), m = s && /(\d+(?:\.\d+)?)px/.exec(v);
      if (m) {
        const size = +m[1], shown = size * s;
        if (shown < MIN) v = v.replace(m[0], `${Math.min(size * GROW, MIN / s).toFixed(1)}px`);
      }
      fontDesc.set.call(this, v);
    },
  });

  // left edge of the text in drawing units, from the current alignment
  const left = (ctx, x, w) => {
    const a = ctx.textAlign, rtl = ctx.direction === 'rtl';
    if (a === 'center') return x - w / 2;
    if (a === 'right' || (a === 'end' && !rtl) || (a === 'start' && rtl)) return x - w;
    return x;
  };
  for (const name of ['fillText', 'strokeText']) {
    const orig = P[name];
    P[name] = function (text, x, y, maxWidth) {
      const m = this.getTransform(), cv = this.canvas;
      if (cv && !m.b && !m.c && m.a > 0) {
        const w = Math.min(this.measureText(String(text)).width, maxWidth ?? Infinity);
        const x0 = left(this, x, w), lo = (PAD - m.e) / m.a, hi = (cv.width - PAD - m.e) / m.a;
        if (w < hi - lo) {
          if (x0 < lo) x += lo - x0;
          else if (x0 + w > hi) x -= x0 + w - hi;
        }
      }
      return maxWidth === undefined ? orig.call(this, text, x, y) : orig.call(this, text, x, y, maxWidth);
    };
  }
}
