// Electricity (NCERT Class 10 Science). Five parts, each opening with a picture to move:
//   1 a pump and a battery side by side (push, flow, squeeze), then the circuit symbols
//   2 a V–I plotter whose slope is R, then a wire workbench for R = ρ·l ÷ A
//   3 a resistor board in series or parallel with an ammeter and a voltmeter to place, then worked → completion → own
//   4 a three-room house on 220 V: series against parallel, P = V·I, the fuse (H = I²·R·t) and the bill (kW h)
//   5 six mixed problems from memory, then the exit ticket
// Every number on screen comes from the Rust functions in src/circuits.rs (pkg/lilavati.js).
// The teaching pieces (hints switch, checks, faded problems, cards into slots, exit ticket) are the track's shared
// kit, ../../kit.js, where the research behind them is listed (Sweller, van Merriënboer & Paas 1998; Renkl &
// Atkinson 2003; Kalyuga et al. 2003; Mayer 2009; Roediger & Butler 2011; Cepeda et al. 2006; Flavell 1979).
import init, * as R from '../../../pkg/lilavati.js';
import { modeToggle, lowStakesCheck, pausePredict, fadedProblem, matchBoard, exitTicket, whyModal, guessFirst, noteStep } from '../../kit.js';
import { share, nums } from '../../../together/share.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
// one colour, one meaning (declared once, in page.css)
const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
const VOLT = col('--volt'), AMP = col('--amp'), OHM = col('--ohm'), WATT = col('--watt');
const INK = '#1c1917', INK2 = '#57534e', LINE = '#d6d3d1';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a number the way people write it: a few figures that matter, powers of ten for the very large and very small
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const pow10 = e => '10' + [...String(e)].map(ch => SUP[ch]).join('');
function num(v, sig = 3) {
  if (!Number.isFinite(v)) return '–';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e5 || a < 1e-3) {
    const e = Math.floor(Math.log10(a) + 1e-9), m = +(v / 10 ** e).toPrecision(sig);
    return m === 1 ? pow10(e) : `${m} × ${pow10(e)}`;
  }
  return String(+v.toPrecision(sig));
}
const V_ = s => `<span class="cV">${s}</span>`, I_ = s => `<span class="cI">${s}</span>`, R_ = s => `<span class="cR">${s}</span>`, P_ = s => `<span class="cP">${s}</span>`;

// ---------- drawing helpers ----------
// canvases are drawn 560 units wide at twice that many pixels, and CSS fits them to the column
function setup(id, W, H) {
  const cv = $(id); cv.width = W * 2; cv.height = H * 2;
  const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
  // how many screen pixels one drawing unit takes: on a phone about 0.6, so text() enlarges the labels to stay readable
  const fit = () => { cv.unit = (cv.clientWidth || W) / W; }; fit(); addEventListener('resize', fit);
  return { cv, c, W, H };
}
function text(c, s, x, y, color = INK, o = {}) {
  const size = Math.max(o.s || 14, 11.5 / (c.canvas.unit || 1));   // never under 11.5 px on the screen
  c.font = `${o.w || 600} ${size}px system-ui, sans-serif`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle';
  c.lineWidth = 4; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.strokeText(s, x, y);
  c.fillStyle = color; c.fillText(s, x, y);
}
function poly(c, pts, color = INK, lw = 2) {
  c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.setLineDash([]);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}
const disc = (c, x, y, r, fill, stroke, lw = 2) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.setLineDash([]); c.stroke(); } };
const wipe = (c, x, y, w, h) => { c.fillStyle = '#fff'; c.fillRect(x, y, w, h); };
// a resistor: a zigzag from one point to another
function zigzag(c, x0, y0, x1, y1, color = OHM) {
  const n = 6, a = 7, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, pts = [[x0, y0]];
  for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, s = k % 2 ? -a : a; pts.push([x0 + dx * f + nx * s, y0 + dy * f + ny * s]); }
  pts.push([x1, y1]); poly(c, pts, color, 2.5);
}
// cells on a vertical wire, + plate (the long thin line) on top
function cells(c, x, yc, n) {
  const span = n * 10; wipe(c, x - 12, yc - span / 2 - 1, 24, span + 2);
  for (let k = 0; k < n; k++) {
    const y = yc - span / 2 + k * 10 + 2;
    poly(c, [[x - 11, y], [x + 11, y]], VOLT, 1.5); poly(c, [[x - 6, y + 5], [x + 6, y + 5]], VOLT, 4);
  }
  text(c, '+', x - 19, yc - span / 2 + 1, VOLT, { s: 13 }); text(c, '−', x - 19, yc + span / 2 - 1, VOLT, { s: 13 });
}
// moving dots along a path: evenly spaced, their speed in step with the current
function flow(c, pts, I, t) {
  if (!(I > 0)) return;
  const sp = 22, off = (t * Math.min(170, 16 * I)) % sp;
  c.fillStyle = AMP;
  let d = off;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], L = Math.hypot(x1 - x0, y1 - y0);
    for (; d < L; d += sp) { c.beginPath(); c.arc(x0 + (x1 - x0) * d / L, y0 + (y1 - y0) * d / L, 3, 0, 7); c.fill(); }
    d -= L;
  }
}
const meter = (c, x, y, letter, color) => { disc(c, x, y, 14, '#fff', color, 2.5); text(c, letter, x, y + 0.5, color, { s: 14, w: 700 }); };
const loop = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];   // clockwise from top-left

// pictures that move are redrawn each frame, but only while they are on screen
const moving = [], onScreen = new Set();
const watch = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target); });
function animate(s, draw) { moving.push({ cv: s.cv, draw }); watch.observe(s.cv); draw(0); }
let T = 0, last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!still) T += dt;
  for (const m of moving) if (onScreen.has(m.cv)) m.draw(T);
  requestAnimationFrame(frame);
}

// =====================================================================================================
// 1  Push, flow, squeeze
// =====================================================================================================
const s1 = setup('c1', 560, 340);
function draw1(t) {
  const { c, W, H } = s1; c.clearRect(0, 0, W, H);
  const V = +$('v1').value, Rr = +$('r1').value, open = $('key1').checked, I = R.circuit_current(V, Rr);
  text(c, 'Water', 135, 20, INK2); text(c, 'Electricity', 425, 20, INK2);
  poly(c, [[280, 10], [280, H - 10]], LINE, 1);
  // The water side. A pump lifts water to a tank, and how high the tank stands is the push (the person's request,
  // 2026-12-28): 14 px for each volt. The water runs back down and along the ground through a tap (the squeeze,
  // turned further shut as the resistance goes up) and a valve (the key).
  const top = 262 - V * 14, wl = loop(40, top, 230, 262), PIPE = '#cbd5e1';
  poly(c, wl, PIPE, 16);
  c.fillStyle = PIPE; c.fillRect(93, top - 14, 84, 28); c.strokeStyle = '#94a3b8'; c.lineWidth = 2; c.setLineDash([]); c.strokeRect(93, top - 14, 84, 28);   // the tank
  if (262 - top > 44) {                                                                  // its height above the ground pipe
    poly(c, [[135, top + 20], [135, 248]], VOLT, 1.5);
    poly(c, [[131, top + 26], [135, top + 20], [139, top + 26]], VOLT, 1.5); poly(c, [[131, 242], [135, 248], [139, 242]], VOLT, 1.5);
  }
  // an open key is a shut valve: the water is still in the pipes, but it stands still and the pump stops
  flow(c, wl, I, open ? 0 : t);
  { const gy = open ? 252 : 274;   // the valve's gate: up across the pipe when shut, dropped clear when open
    c.fillStyle = INK; c.fillRect(76, gy, 8, 22);
    poly(c, [[80, gy + 22], [80, gy + 31]], INK, 2.5); poly(c, [[70, gy + 31], [90, gy + 31]], INK, 3.5); }
  { const d = 3 + (Rr - 1) * 10 / 11;   // how far the tap's gate reaches into the 16-wide pipe: 3 at 1 Ω, 13 at 12 Ω, never fully shut
    c.fillStyle = OHM; c.fillRect(183, 270 - d, 24, d);
    poly(c, [[195, 270], [195, 283]], OHM, 3);
    // the tap's wheel: its spokes turn as the tap is closed
    disc(c, 195, 292, 9, '#fff', OHM, 2.5);
    for (let k = 0; k < 2; k++) { const a = Rr * 0.55 + k * Math.PI / 2; poly(c, [[195 - 9 * Math.cos(a), 292 - 9 * Math.sin(a)], [195 + 9 * Math.cos(a), 292 + 9 * Math.sin(a)]], OHM, 2); } }
  disc(c, 40, 262, 16, '#fff', VOLT, 3);
  for (let k = 0; k < 3; k++) { const a = (open ? 0.5 : t * V * 0.9) + k * 2.094; poly(c, [[40, 262], [40 + 12 * Math.cos(a), 262 + 12 * Math.sin(a)]], VOLT, 3); }
  text(c, open ? 'no flow' : 'flow', 135, 46, AMP);
  text(c, 'push: height', 135, top - 26, VOLT);
  text(c, 'pump', 40, 290, VOLT, { s: 13 });
  text(c, open ? 'valve shut' : 'valve open', 80, 324, INK2, { s: 13 });
  text(c, 'squeeze: tap', 195, 324, OHM, { s: 13 });
  // the circuit: cells on the left, a resistor on the right, a key at the bottom
  const el = loop(330, 74, 520, 274);
  poly(c, el, INK, 2);
  cells(c, 330, 174, V / 1.5);
  wipe(c, 510, 132, 20, 84); zigzag(c, 520, 134, 520, 214);
  wipe(c, 409, 266, 32, 16);
  disc(c, 410, 274, 3, INK); disc(c, 440, 274, 3, INK);
  poly(c, open ? [[410, 274], [436, 256]] : [[410, 274], [440, 274]], INK, 2.5);
  if (!open) flow(c, el, I, t);
  text(c, `I = ${num(open ? 0 : I)} A`, 425, 50, AMP);
  text(c, `V = ${num(V)} V`, 356, 152, VOLT, { a: 'left' });
  text(c, `R = ${num(Rr)} Ω`, 502, 198, OHM, { a: 'right' });
  text(c, open ? 'key open' : 'key closed', 425, 300, INK2, { s: 13 });
}
function say1() {
  const V = +$('v1').value, Rr = +$('r1').value, open = $('key1').checked, I = R.circuit_current(V, Rr);
  $('v1o').textContent = `${num(V)} V`; $('r1o').textContent = `${num(Rr)} Ω`;
  $('cap1').textContent = open
    ? `The key is open, so the path is broken: no current anywhere in the wire, whatever the battery's ${num(V)} V. In the water picture that is a shut valve: the pipe is still full, but nothing moves.`
    : `${num(V)} V across ${num(Rr)} Ω drives ${num(I)} A: ${num(R.circuit_charge(I, 1))} coulombs pass any point each second, and each coulomb is given ${num(R.circuit_work(V, 1))} joules.`;
}
for (const id of ['v1', 'r1', 'key1']) $(id).addEventListener('input', () => { say1(); draw1(T); });
say1(); animate(s1, draw1);
guessFirst($('guess1'), {
  prompt: 'The battery stays at 6 V. You double the squeeze, from 3 Ω to 6 Ω. What happens to the flow, now 2 A?',
  options: ['It doubles', 'It stays the same', 'It halves'],
  ctl: $('v1').closest('.ctl'), hides: [$('told1')],
  todo: 'drag Squeeze to 6 Ω and read I on the picture.',
  seen: () => +$('v1').value === 6 && +$('r1').value === 6 && !$('key1').checked,
  reveal: 'It halves: 2 A has become 1 A. The tap is further shut and the push has not changed, so less gets through.',
});

// ---- the circuit symbols, drawn as in the textbook's table ----
const sym = (label, body) => `<svg viewBox="0 0 76 40" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${body}</svg>`;
const SYMS = {
  cell: sym('one long thin line beside one short thick line', '<path d="M4 20H33M43 20H72M33 6V34"/><path d="M43 12V28" stroke-width="5"/>'),
  battery: sym('three pairs of long thin and short thick lines in a row', '<path d="M4 20H20M56 20H72M20 6V34M34 6V34M48 6V34M26 20H34M40 20H48"/><path d="M26 12V28M40 12V28M56 12V28" stroke-width="4.5"/>'),
  open: sym('two brackets facing each other with an empty gap', '<path d="M4 20H28M48 20H72M32 10Q24 20 32 30M44 10Q52 20 44 30"/>'),
  closed: sym('two brackets with a dot filling the gap', '<path d="M4 20H28M48 20H72M32 10Q24 20 32 30M44 10Q52 20 44 30"/><circle cx="38" cy="20" r="3.5" fill="currentColor"/>'),
  bulb: sym('a circle with a looped wire inside', '<path d="M4 30H30M46 30H72M30 30V22Q30 12 38 12Q46 12 46 22V30"/><circle cx="38" cy="18" r="14"/>'),
  resistor: sym('a zigzag line', '<path d="M4 20H16L20 10L28 30L36 10L44 30L52 10L56 20H72"/>'),
  ammeter: sym('a circle with the letter A', '<path d="M4 20H24M52 20H72"/><circle cx="38" cy="20" r="14"/><text x="38" y="26" text-anchor="middle" font-size="16" font-weight="700" stroke="none" fill="currentColor">A</text>'),
  voltmeter: sym('a circle with the letter V', '<path d="M4 20H24M52 20H72"/><circle cx="38" cy="20" r="14"/><text x="38" y="26" text-anchor="middle" font-size="16" font-weight="700" stroke="none" fill="currentColor">V</text>'),
};
const SYM_WHY = {
  cell: 'One cell: the long thin line is its + end, the short thick line its − end.',
  battery: 'A battery is several cells joined end to end, so its symbol is the cell symbol repeated.',
  open: 'An open key leaves a gap: the path is broken and no current flows.',
  closed: 'A closed key fills the gap: the path is complete and current can flow.',
  bulb: 'The loop is the filament that glows.',
  resistor: 'A zigzag: a harder road for the current.',
  ammeter: 'A for ampere. It measures current, so it sits in the path, in series.',
  voltmeter: 'V for volt. It measures potential difference, so it is connected across a part, in parallel with it.',
};
const SYM_NAME = { cell: 'An electric cell', battery: 'A battery', open: 'A plug key, open', closed: 'A plug key, closed', bulb: 'An electric bulb', resistor: 'A resistor', ammeter: 'An ammeter', voltmeter: 'A voltmeter' };
const SYM_NUDGE = {
  cell: 'A single cell has just two lines, one for each end.', battery: 'A battery is more than one cell.', open: 'Open means there is a gap in the path.',
  closed: 'Closed means the gap is filled.', bulb: 'Look for the one with a filament inside.', resistor: 'Look for the one that makes the path longer and harder.',
  ammeter: 'Which unit does current have? Its first letter is on the symbol.', voltmeter: 'Which unit does potential difference have? Its first letter is on the symbol.',
};
const order = ['resistor', 'closed', 'voltmeter', 'cell', 'bulb', 'open', 'ammeter', 'battery'];
matchBoard($('symbols'), {
  cards: order.map(id => ({ id, label: SYMS[id] })),
  slots: Object.keys(SYM_NAME).map(id => ({ id, label: SYM_NAME[id], accepts: id })),
  why: (card, slot) => (card === slot ? SYM_WHY[card] : SYM_NUDGE[slot]),
});
lowStakesCheck($('check1'), {
  prompt: 'A current of 2 A flows through a torch bulb. How much charge passes through it in 10 seconds?',
  options: [
    { label: '0.2 C', why: 'That is 2 ÷ 10. Current is charge per second, so over more seconds more charge passes: multiply.' },
    { label: '5 C', why: 'That is 10 ÷ 2. 2 A means 2 C every second; count that up over 10 seconds.' },
    { label: '20 C', right: true, why: 'I = Q ÷ t, so Q = I·t = 2 A × 10 s = 20 C.' },
  ],
  justify: {
    prompt: 'And if the battery is 3 V, how much work does it do on those 20 C?',
    options: [
      { label: '60 J', right: true, why: 'V = W ÷ Q, so W = V·Q = 3 V × 20 C = 60 J: three joules for each coulomb.' },
      { label: '6.7 J', why: 'That is 20 ÷ 3. A volt is a joule for each coulomb, so more coulombs means more joules: multiply.' },
      { label: '23 J', why: 'Volts and coulombs do not add. Each of the 20 C is given 3 J.' },
    ],
  },
});
pausePredict($('pp1'), {
  prompt: 'You double the battery voltage across the same resistor. What do you expect the current to do?',
  options: ['Stay the same', 'Double', 'Halve'],
  reveal: 'It doubles. In part 2 you take the readings yourself and find the one number that never changes.',
});

// =====================================================================================================
// 2  Ohm's law: the V–I plotter
// =====================================================================================================
const COMP = { X: 5, Y: 10, Z: 20 }, MARK = { X: 'dot', Y: 'square', Z: 'triangle' };
const STEPS = [1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12];
let pts = { X: [], Y: [], Z: [] };          // the voltages read so far, for each resistor
const s2 = setup('c2', 560, 340);
function draw2() {
  const { c, W, H } = s2; c.clearRect(0, 0, W, H);
  const L = 52, Rt = 18, Tp = 34, B = 44, IM = 2.5, VM = 12.6;
  const X = i => L + (W - L - Rt) * i / IM, Y = v => H - B - (H - B - Tp) * v / VM;
  for (let v = 0; v <= 12; v += 3) { poly(c, [[L, Y(v)], [W - Rt, Y(v)]], '#eeeae4', 1); text(c, String(v), L - 8, Y(v), VOLT, { a: 'right', s: 13 }); }
  for (let i = 0; i <= 2.5; i += 0.5) { poly(c, [[X(i), Y(0)], [X(i), Tp]], '#eeeae4', 1); text(c, String(i), X(i), H - B + 14, AMP, { s: 13 }); }
  poly(c, [[L, Tp], [L, Y(0)], [W - Rt, Y(0)]], INK2, 1.5);
  text(c, 'potential difference V (volts)', L - 40, 14, VOLT, { a: 'left', s: 13 });
  text(c, 'current I (amperes)', W - Rt, H - 10, AMP, { a: 'right', s: 13 });
  const cur = $('comp').value, v = +$('v2').value;
  for (const k of Object.keys(COMP)) {
    const vs = pts[k], is = vs.map(x => R.circuit_current(x, COMP[k]));
    if (vs.length >= 2) {
      const slope = R.vi_slope(vs, is), iEnd = Math.min(IM, 12.3 / slope);
      poly(c, [[X(0), Y(0)], [X(iEnd), Y(iEnd * slope)]], k === cur ? INK : '#a8a29e', k === cur ? 2 : 1.5);
      text(c, `${k}: R = ${num(slope)} Ω`, X(iEnd) + (k === 'X' ? -8 : 8), Y(iEnd * slope) - 2 + (k === 'X' ? -14 : 0), OHM, { a: k === 'X' ? 'right' : 'left', s: 13 });
    }
    vs.forEach((x, j) => {
      const px = X(is[j]), py = Y(x); c.fillStyle = k === cur ? INK : '#a8a29e'; c.beginPath();
      if (MARK[k] === 'dot') c.arc(px, py, 4.5, 0, 7); else if (MARK[k] === 'square') c.rect(px - 4, py - 4, 8, 8); else { c.moveTo(px, py - 5.5); c.lineTo(px + 5, py + 4); c.lineTo(px - 5, py + 4); }
      c.fill();
    });
  }
  // the newest reading: up is V, along is I, and their ratio
  if (v > 0) {
    const i = R.circuit_current(v, COMP[cur]);
    c.setLineDash([5, 4]); c.lineWidth = 1.5;
    c.strokeStyle = VOLT; c.beginPath(); c.moveTo(X(i), Y(v)); c.lineTo(X(i), Y(0)); c.stroke();
    c.strokeStyle = AMP; c.beginPath(); c.moveTo(X(i), Y(0) - 0.5); c.lineTo(X(0), Y(0) - 0.5); c.stroke();
    c.setLineDash([]);
    disc(c, X(i), Y(v), 7, null, INK, 2);
    text(c, `V ÷ I = ${num(v)} V ÷ ${num(i)} A = ${num(R.circuit_resistance(v, i))} Ω`, W - Rt - 6, Y(0) - 16, OHM, { a: 'right' });
  }
}
function say2() {
  const cur = $('comp').value, v = +$('v2').value, i = R.circuit_current(v, COMP[cur]);
  $('v2o').textContent = `${num(v)} V`;
  $('cap2').textContent = v > 0
    ? `Resistor ${cur}: the voltmeter reads ${num(v)} V and the ammeter ${num(i)} A, so V ÷ I = ${num(R.circuit_resistance(v, i))} Ω. ${pts[cur].length} reading${pts[cur].length === 1 ? '' : 's'} plotted for ${cur}.`
    : `Resistor ${cur}: no cells connected, so 0 V and 0 A. Add a cell.`;
}
function read2() {
  const cur = $('comp').value, v = +$('v2').value;
  if (v > 0 && !pts[cur].includes(v)) pts[cur].push(v);
  say2(); draw2();
}
$('v2').addEventListener('input', read2); $('comp').addEventListener('input', read2);
$('clear2').addEventListener('click', () => { pts = { X: [], Y: [], Z: [] }; read2(); });
read2();
guessFirst($('guess2'), {
  prompt: 'You add cells one at a time and plot each pair of readings. What shape will the points make?',
  options: ['A curve that gets steeper', 'A straight line through zero', 'A flat line'],
  ctl: $('v2').closest('.ctl'), hides: [$('told2'), $('told2x')],
  todo: 'raise the battery cell by cell until you have at least four points.',
  seen: () => pts[$('comp').value].length >= 4,
  reveal: 'They lie on a straight line through zero: each extra 1.5 V adds the same extra current.',
});

// ---- the wire workbench: R = ρ·l ÷ A ----
const MAT = ['copper', 'nichrome', 'tungsten', 'hard rubber'], TINT = ['#e7e5e4', '#a8a29e', '#d6d3d1', '#57534e'];
const s2b = setup('c2b', 560, 250);
function bench() {
  const l = +$('len').value, a = +$('area').value, m = +$('mat').value, rho = R.wire_resistivity(m);
  return { l, a, m, rho, r: R.wire_resistance(rho, l, a) };
}
// written the way the textbook's table writes them (nichrome as 100 × 10⁻⁶, hard rubber as a range)
const rhoNum = m => (m === 1 ? `100 × ${pow10(-6)}` : num(R.wire_resistivity(m)));
const rhoText = m => (m === 3 ? `${pow10(13)} to ${pow10(16)} Ω·m` : `${rhoNum(m)} Ω·m`);
function draw2b() {
  const { c, W, H } = s2b; c.clearRect(0, 0, W, H);
  const { l, a, m, rho, r } = bench(), x0 = 40, len = 118 * l, th = 9 * Math.sqrt(a) + 5, y = 118;
  text(c, `R = ${m === 3 ? 'at least ' : ''}${num(r)} Ω`, x0, 26, OHM, { a: 'left', s: 20, w: 700 });
  // the length, marked above the wire
  poly(c, [[x0, 76], [x0 + len, 76]], INK2, 1.5); poly(c, [[x0, 70], [x0, 82]], INK2, 1.5); poly(c, [[x0 + len, 70], [x0 + len, 82]], INK2, 1.5);
  text(c, `l = ${num(l)} m`, x0 + len / 2, 60, INK);
  // the wire, and its cut end
  c.fillStyle = TINT[m]; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.rect(x0, y - th / 2, len, th); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x0 + len, y, th / 4, th / 2, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.stroke();
  text(c, `A = ${num(a)} mm²`, x0 + len, y + th / 2 + 16, INK, { a: 'right' });
  text(c, `${MAT[m]}: ρ = ${rhoText(m)}`, x0, 176, INK, { a: 'left' });
  if ($('rule').checked) {
    text(c, 'R = ρ·l ÷ A', x0, 208, OHM, { a: 'left' });
    text(c, `= ${rhoNum(m)} Ω·m × ${num(l)} m ÷ (${num(a * 1e-6)} m²)`, x0, 232, INK, { a: 'left', s: 13 });
  }
}
function say2b() {
  const { l, a, m, r } = bench();
  $('lo').textContent = `${num(l)} m`; $('ao').textContent = `${num(a)} mm²`;
  $('cap2b').textContent = `A ${MAT[m]} wire ${num(l)} m long with a cross-section of ${num(a)} mm² (${num(a * 1e-6)} m²) has a resistance of ${m === 3 ? 'at least ' : ''}${num(r)} Ω. Resistivity of ${MAT[m]}: ${rhoText(m)}.`;
}
for (const id of ['len', 'area', 'mat', 'rule']) $(id).addEventListener('input', () => { say2b(); draw2b(); });
say2b(); draw2b();
guessFirst($('guess2b'), {
  prompt: 'You swap the 1 m wire for one twice as long: same metal, same thickness. Its resistance will…',
  options: ['Halve', 'Stay the same', 'Double'],
  ctl: $('len').closest('.ctl'), hides: [$('told2b')],
  todo: 'drag Length to 2 m, leave Area at 1 mm², and compare R.',
  seen: () => +$('len').value === 2 && +$('area').value === 1,
  reveal: 'It doubles: the charge has twice as far to push through. Now try the area.',
});

lowStakesCheck($('check2'), {
  prompt: 'You pull a wire through a die so that it becomes twice as long, and it gets thinner as it stretches. What happens to its resistance?',
  options: [
    { label: 'It stays the same: same metal', why: 'The metal, and so ρ, is the same. But R = ρ·l ÷ A also depends on the shape, and both l and A have changed.' },
    { label: 'It goes up', right: true, why: 'Longer raises R and thinner raises R again. Both changes push the same way.' },
    { label: 'It goes down', why: 'A longer path and a narrower one both make it harder for charge to get through, so R rises.' },
  ],
});
pausePredict($('pp2'), {
  prompt: 'Three resistors are joined one after another across a battery. Compared with just one of them, the current will be…',
  options: ['Smaller', 'The same', 'Bigger'],
  reveal: 'Smaller: each one adds to the squeeze on the single path. The board in part 3 lets you measure by how much.',
});

// =====================================================================================================
// 3  Series against parallel: the resistor board
// =====================================================================================================
const VB = 12, s3 = setup('c3', 560, 330);
const board = () => ({ par: $('mode3s').value === 'p', r: [+$('r31').value, +$('r32').value, +$('r33').value], am: +$('amAt').value, vm: +$('vmAt').value });
function draw3(t) {
  const { c, W, H } = s3; c.clearRect(0, 0, W, H);
  const { par, r, am, vm } = board(), Im = R.board_current(par, VB, r, 0), Ia = R.board_current(par, VB, r, am), Vv = R.board_voltage(par, VB, r, vm);
  const lead = (p) => poly(c, p, VOLT, 1.5);
  if (!par) {
    const path = [[50, 270], [50, 90], [510, 90], [510, 270], [50, 270]], xs = [160, 290, 420];
    poly(c, path, INK, 2); flow(c, path, Im, t);
    xs.forEach((x, k) => { wipe(c, x - 30, 80, 60, 20); zigzag(c, x - 30, 90, x + 30, 90); text(c, `R${k + 1} = ${r[k]} Ω`, x, 62, OHM); });
    const ax = am ? xs[am - 1] - 66 : 290, ay = am ? 90 : 270;
    meter(c, ax, ay, 'A', AMP); text(c, `${num(Ia)} A`, ax, ay + 30, AMP);
    if (vm) { const x = xs[vm - 1]; lead([[x - 30, 90], [x - 30, 150], [x - 14, 150]]); lead([[x + 30, 90], [x + 30, 150], [x + 14, 150]]); meter(c, x, 150, 'V', VOLT); text(c, `${num(Vv)} V`, x, 180, VOLT); }
  } else {
    const xs = [180, 300, 420], ib = xs.map((_, k) => R.board_current(true, VB, r, k + 1));
    const segs = [[[[50, 270], [50, 90], [180, 90]], Im], [[[180, 90], [300, 90]], ib[1] + ib[2]], [[[300, 90], [420, 90]], ib[2]],
      [[[420, 270], [300, 270]], ib[2]], [[[300, 270], [180, 270]], ib[1] + ib[2]], [[[180, 270], [50, 270]], Im]];
    xs.forEach((x, k) => segs.push([[[x, 90], [x, 270]], ib[k]]));
    for (const [p] of segs) poly(c, p, INK, 2);
    for (const [p, i] of segs) flow(c, p, i, t);
    xs.forEach((x, k) => { wipe(c, x - 10, 150, 20, 60); zigzag(c, x, 150, x, 210); text(c, `R${k + 1} = ${r[k]} Ω`, x + 12, 238, OHM, { a: 'left' }); });
    const ax = am ? xs[am - 1] : 115, ay = am ? 118 : 270;
    meter(c, ax, ay, 'A', AMP);
    if (am) text(c, `${num(Ia)} A`, ax + 20, ay, AMP, { a: 'left' }); else text(c, `${num(Ia)} A`, ax, ay + 30, AMP);
    if (vm) { const x = xs[vm - 1]; lead([[x, 148], [x - 36, 148], [x - 36, 166]]); lead([[x, 212], [x - 36, 212], [x - 36, 194]]); meter(c, x - 36, 180, 'V', VOLT); text(c, `${num(Vv)} V`, x - 56, 180, VOLT, { a: 'right' }); }
  }
  // the battery, and the voltmeter when it is across the battery
  wipe(c, 38, 160, 24, 40);
  for (let k = 0; k < 3; k++) { const y = 167 + k * 12; poly(c, [[39, y], [61, y]], VOLT, 1.5); poly(c, [[44, y + 5], [56, y + 5]], VOLT, 4); }
  text(c, '+', 30, 160, VOLT, { s: 13 }); text(c, '−', 30, 202, VOLT, { s: 13 });
  text(c, `${VB} V`, 12, 62, VOLT, { a: 'left' });
  if (!vm) { lead([[50, 130], [100, 130], [100, 166]]); lead([[50, 230], [100, 230], [100, 194]]); meter(c, 100, 180, 'V', VOLT); text(c, `${num(Vv)} V`, 120, 180, VOLT, { a: 'left' }); }
}
const found = { s: false, p: false };
function say3() {
  const { par, r, am, vm } = board(), Im = R.board_current(par, VB, r, 0);
  r.forEach((v, k) => { $(`r3${k + 1}o`).textContent = `${v} Ω`; });
  const total = par ? R.parallel_total(r) : R.series_total(r);
  $('cap3').textContent = `${par ? 'Parallel' : 'Series'}: ${r.join(' Ω, ')} Ω on ${VB} V. The ammeter ${am ? `beside R${am}` : 'in the main wire'} reads ${num(R.board_current(par, VB, r, am))} A. The voltmeter across ${vm ? `R${vm}` : 'the battery'} reads ${num(R.board_voltage(par, VB, r, vm))} V. All three together act as ${num(total)} Ω.`;
  if (Math.abs(Im - 4) < 1e-9) found[par ? 'p' : 's'] = true;
  $('goal3').innerHTML = `In series: <b class="${found.s ? 'got' : ''}">${found.s ? 'found ✓' : 'not yet'}</b> · In parallel: <b class="${found.p ? 'got' : ''}">${found.p ? 'found ✓' : 'not yet'}</b>${found.s && found.p ? '. Notice: series needed the smallest resistors, parallel the large ones.' : ''}`;
}
for (const id of ['mode3s', 'amAt', 'vmAt', 'r31', 'r32', 'r33']) $(id).addEventListener('input', () => { say3(); draw3(T); });
say3(); animate(s3, draw3);
guessFirst($('guess3'), {
  prompt: 'In series, the ammeter in the main wire reads 1 A. You move it along to sit beside R3, after the charge has been through R1 and R2. It will read…',
  options: ['Less than 1 A: some is used up', 'Exactly 1 A', 'More than 1 A'],
  ctl: $('mode3s').closest('.ctl'), hides: [$('told3'), $('told3x')],
  todo: 'keep it in series and set the ammeter to "beside R3".',
  seen: () => $('mode3s').value === 's' && $('amAt').value === '3',
  reveal: 'It reads the same as in the main wire. Current is not used up on the way round: there is one path, so whatever enters it must come out. What each resistor takes a share of is the voltage.',
});

// worked → completion → on your own, each computed by the same Rust functions as the board
const showBtn = (mode, r, what = 'this') => `<button type="button" class="secondary outline" data-board="${mode}:${r.join(',')}">Show ${what} on the board</button>`;
const r2 = v => +v.toFixed(2);   // answers shown to two decimal places
fadedProblem($('faded3'), { stages: [
  { kind: 'worked', title: 'A 12 V battery with 2 Ω, 4 Ω and 6 Ω', intro: `First in series, then the same three in parallel. ${showBtn('s', [2, 4, 6], 'the series one')} ${showBtn('p', [2, 4, 6], 'the parallel one')}`,
    steps: () => {
      const r = [2, 4, 6], Is = R.board_current(false, 12, r, 0), ib = r.map((_, k) => R.board_current(true, 12, r, k + 1)), It = R.board_current(true, 12, r, 0);
      return [
        { text: `<strong>Series.</strong> One path, so the resistances add: ${R_('Rs')} = 2 Ω + 4 Ω + 6 Ω =`, answer: R.series_total(r), unit: 'Ω' },
        { text: `The one current everywhere, from Ohm's law: ${I_('I')} = ${V_('V')} ÷ ${R_('Rs')} = 12 V ÷ 12 Ω =`, answer: Is, unit: 'A' },
        { text: `The voltage splits. Across each resistor ${V_('V')} = ${I_('I')}·${R_('R')}: 1 A × 2 Ω = 2 V, 1 A × 4 Ω = 4 V, and across the 6 Ω`, answer: R.board_voltage(false, 12, r, 3), unit: 'V', explain: 'Check: 2 V + 4 V + 6 V = 12 V, the whole battery. The biggest resistor takes the biggest share.' },
        { text: `<strong>Parallel.</strong> Each branch gets the full 12 V, so each has its own current ${I_('I')} = ${V_('V')} ÷ ${R_('R')}: 12 V ÷ 2 Ω = ${num(ib[0])} A, 12 V ÷ 4 Ω = ${num(ib[1])} A, and through the 6 Ω`, answer: ib[2], unit: 'A' },
        { text: `The current splits, so the main wire carries the sum: 6 A + 3 A + 2 A =`, answer: It, unit: 'A', explain: 'The smallest resistor carries the biggest share.' },
        { text: `The one resistor that would draw the same current: ${R_('Rp')} = ${V_('V')} ÷ ${I_('I')} = 12 V ÷ 11 A =`, answer: r2(R.parallel_total(r)), unit: 'Ω', explain: 'The same as 1 ÷ Rp = 1 ÷ 2 + 1 ÷ 4 + 1 ÷ 6 = 11 ÷ 12. It is less than 2 Ω, the smallest branch: every extra branch is one more road for the current.' },
      ];
    } },
  { kind: 'completion', title: 'Finish two: one in series, one in parallel', intro: `First 1 Ω, 2 Ω and 3 Ω in series, then 4 Ω, 6 Ω and 12 Ω in parallel, each on 12 V. ${showBtn('s', [1, 2, 3], 'the series one')} ${showBtn('p', [4, 6, 12], 'the parallel one')}`,
    steps: () => {
      const q = [1, 2, 3], r = [4, 6, 12], ib = r.map((_, k) => R.board_current(true, 12, r, k + 1)), It = R.board_current(true, 12, r, 0);
      return [
        { text: `<strong>Series.</strong> ${R_('Rs')} = 1 Ω + 2 Ω + 3 Ω =`, answer: R.series_total(q), unit: 'Ω', given: true },
        { text: 'The one current everywhere:', answer: R.board_current(false, 12, q, 0), unit: 'A', hint: 'Ohm\'s law, with the total resistance.', explain: 'I = 12 V ÷ 6 Ω = 2 A.',
          slips: [[72, 'You multiplied. V = I·R, so I = V ÷ R.'], [0.5, 'That is R ÷ V, upside down. I = V ÷ R.'], [22, 'That adds branch currents, as in parallel. In series there is one path.']] },
        { text: 'The voltage across the 3 Ω resistor:', answer: R.board_voltage(false, 12, q, 3), unit: 'V', hint: 'V = I·R, using this resistor and the current you just found.', explain: '2 A × 3 Ω = 6 V. The other two get 2 V and 4 V, and the three add up to 12 V.',
          slips: [[12, 'That is the whole battery. In series the resistors share it.'], [4, 'That shares 12 V equally. The share goes with the resistance, so the 3 Ω gets the most.']] },
        { text: `<strong>Parallel.</strong> Through the 4 Ω branch: ${I_('I')} = 12 V ÷ 4 Ω =`, answer: ib[0], unit: 'A', given: true },
        { text: `Through the 6 Ω branch: ${I_('I')} = 12 V ÷ 6 Ω =`, answer: ib[1], unit: 'A', given: true },
        { text: 'Through the 12 Ω branch:', answer: ib[2], unit: 'A', hint: 'This branch also has the full 12 V across it. Use I = V ÷ R.', explain: '12 V ÷ 12 Ω = 1 A.',
          slips: [[144, 'You multiplied. I = V ÷ R.'], [12, 'That is the voltage. Divide it by the resistance of this branch.']] },
        { text: `Total current in the main wire: 3 A + 2 A + 1 A =`, answer: It, unit: 'A', given: true },
        { text: `The single resistance ${R_('Rp')} that could replace all three:`, answer: R.parallel_total(r), unit: 'Ω', hint: 'What one resistor would draw 6 A from 12 V? Or add up 1 ÷ 4 + 1 ÷ 6 + 1 ÷ 12 and turn it over.', explain: 'Rp = 12 V ÷ 6 A = 2 Ω. Check: 1 ÷ 4 + 1 ÷ 6 + 1 ÷ 12 = 6 ÷ 12 = 1 ÷ 2.',
          slips: [[22, 'You added them, which is the series rule. In parallel the total is less than the smallest branch.'], [0.5, 'That is 1 ÷ Rp. Turn it over.'], [72, 'You multiplied. R = V ÷ I.']] },
      ];
    } },
  { kind: 'independent', title: 'A 12 V battery with 2 Ω, 3 Ω and 6 Ω', intro: 'Nothing is filled in. Work each answer out on paper first, then set the board above to check yourself.',
    steps: () => {
      const r = [2, 3, 6];
      return [
        { text: 'Joined in series: the total resistance Rs.', answer: R.series_total(r), unit: 'Ω', hint: 'One path: add them.', explain: '2 Ω + 3 Ω + 6 Ω = 11 Ω.', slips: [[1, 'That is the parallel total. In series the resistances simply add.'], [36, 'You multiplied them. In series they add.']] },
        { text: 'In series: the current from the battery.', answer: r2(R.board_current(false, 12, r, 0)), unit: 'A', tol: 0.02, hint: 'Ohm\'s law with the total resistance.', explain: 'I = 12 V ÷ 11 Ω = 1.09 A.', slips: [[132, 'You multiplied. I = V ÷ R.'], [11 / 12, 'That is R ÷ V, upside down.'], [12, 'That is the current in parallel. In series there is one path, through all 11 Ω.']] },
        { text: 'In series: the potential difference across the 6 Ω resistor.', answer: r2(R.board_voltage(false, 12, r, 3)), unit: 'V', tol: 0.1, hint: 'The same current flows through every resistor. V = I·R for this one.', explain: 'V = 1.09 A × 6 Ω = 6.55 V, the biggest share for the biggest resistor.', slips: [[12, 'That is the whole battery. In series it is shared.'], [4, 'That shares 12 V equally. The share goes with the resistance.']] },
        { text: 'Now joined in parallel: the total current from the battery.', answer: R.board_current(true, 12, r, 0), unit: 'A', hint: 'Each branch has 12 V. Find the three branch currents and add.', explain: '12 ÷ 2 + 12 ÷ 3 + 12 ÷ 6 = 6 A + 4 A + 2 A = 12 A.', slips: [[r2(12 / 11), 'That is the series current. In parallel each branch gets the full 12 V.'], [132, 'You added the resistances and multiplied. Find each branch current first.']] },
        { text: 'In parallel: the single resistance Rp.', answer: R.parallel_total(r), unit: 'Ω', hint: 'Rp = V ÷ total current.', explain: 'Rp = 12 V ÷ 12 A = 1 Ω, less than the smallest branch.', slips: [[11, 'That is the series total. In parallel it must be less than the smallest branch, 2 Ω.'], [144, 'You multiplied. R = V ÷ I.']] },
      ];
    } },
], onStep: (_, right) => noteStep(BANK, 'sp', right) });
$('faded3').addEventListener('click', e => {
  const b = e.target.closest('[data-board]'); if (!b) return;
  const [mode, list] = b.dataset.board.split(':');
  $('mode3s').value = mode; list.split(',').forEach((v, k) => { $(`r3${k + 1}`).value = v; });
  say3(); draw3(T); $('c3').scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
});
// ---- the blank circuit: three resistors to place, in the main wire or on branches ----
{
  const host = $('build'); host.setAttribute('data-local', ''); host.className = 'nk build';
  // places: two in the main wire (empty = plain wire) and three branches (empty = a gap)
  const PLACES = { m1: [92, 34, 'main wire, top'], m2: [92, 206, 'main wire, bottom'], b1: [176, 120, 'branch 1'], b2: [246, 120, 'branch 2'], b3: [316, 120, 'branch 3'] };
  const PARTS = [2, 3, 6];
  const TASKS = [
    { ask: 'Use all three so that the battery gives the <strong>smallest</strong> current it can.', want: R.board_current(false, 12, PARTS, 0),
      say: 'All three one after another: 2 Ω + 3 Ω + 6 Ω = 11 Ω, so 12 V drives only 1.09 A.', hint: 'Smallest current means largest resistance. How do resistances add up to the most?', low: '', high: 'A smaller current is possible: some of the charge still has a choice of roads.' },
    { ask: 'Use all three so that <strong>each one</strong> gets the full 12 V.', want: R.board_current(true, 12, PARTS, 0),
      say: 'Three branches, each straight across the battery: 6 A + 4 A + 2 A = 12 A.', hint: 'Anything in the main wire takes a share of the voltage before the branches get theirs.', low: 'At least one of them is sharing the 12 V with another.', high: '' },
    { ask: 'Use all three so that the battery gives <strong>exactly 3 A</strong>.', want: 3,
      say: '3 Ω and 6 Ω side by side act as 2 Ω. With the 2 Ω in the main wire that makes 4 Ω, and 12 V ÷ 4 Ω = 3 A.', hint: '3 A from 12 V needs 4 Ω in all. Work out what a side-by-side pair amounts to, then add the one in the main wire.', low: 'Too little current: the total resistance has to come down to 4 Ω.', high: 'Too much current: the total resistance has to go up to 4 Ω.' },
  ];
  let task = 0, at = {}, held = null;
  host.innerHTML = `<p class="nk-prompt" id="bask"></p><p class="hint" id="bhint"></p>
    <div class="tray" role="group" aria-label="Resistors to place"></div>
    <div class="bench"><svg viewBox="0 0 360 240" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"></svg>
      ${Object.entries(PLACES).map(([k, [x, y]]) => `<button type="button" class="place" data-place="${k}" style="left:${x / 3.6}%;top:${y / 2.4}%"></button>`).join('')}</div>
    <div class="acts"><button type="button" id="btest">Close the key and test</button> <button type="button" id="bclear" class="secondary outline">Clear</button></div>
    <p class="nk-say" id="bsay" aria-live="polite"></p>`;
  const tray = host.querySelector('.tray'), svg = host.querySelector('svg'), say = $('bsay');
  const branches = () => ['b1', 'b2', 'b3'].filter(k => at[k]), mains = () => ['m1', 'm2'].filter(k => at[k]);
  const note = (cls, html) => { say.className = 'nk-say ' + cls; say.innerHTML = html; };
  function drawBuild() {
    const T = TASKS[task], wire = (d, x = '') => `<path d="${d}" ${x}/>`;
    $('bask').innerHTML = `Task ${task + 1} of ${TASKS.length}. ${T.ask}`; $('bhint').innerHTML = `<strong>Hint:</strong> ${T.hint}`;
    svg.innerHTML = wire('M30 98V34H316M30 142V206H316')
      + ['b1', 'b2', 'b3'].map(k => { const x = PLACES[k][0]; return at[k] ? wire(`M${x} 34V206`) : wire(`M${x} 34V206`, 'stroke="#a8a29e" stroke-dasharray="3 7"'); }).join('')
      + `<g stroke="${VOLT}">${[102, 114, 126].map(y => `<path d="M18 ${y}H42"/><path d="M24 ${y + 6}H36" stroke-width="5"/>`).join('')}</g>
        <text x="50" y="126" fill="${VOLT}" stroke="none" font-size="16" font-weight="700">12 V</text>`;
    const used = Object.values(at);
    tray.innerHTML = PARTS.map(r => `<button type="button" class="part" data-part="${r}" aria-pressed="${held === r}" ${used.includes(r) ? 'disabled' : ''}>${r} Ω</button>`).join('');
    for (const b of host.querySelectorAll('.place')) {
      const k = b.dataset.place; b.textContent = at[k] ? `${at[k]} Ω` : held ? 'here?' : ''; b.classList.toggle('full', !!at[k]);
      b.setAttribute('aria-label', `${PLACES[k][2]}: ${at[k] ? at[k] + ' ohms, press to take it out' : 'empty'}`);
    }
  }
  function test() {
    const T = TASKS[task], left = PARTS.length - Object.keys(at).length;
    if (left) return note('notyet', `<strong>Not yet.</strong> ${left === 1 ? 'One resistor is' : `${left} resistors are`} still on the bench. This task uses all three.`);
    // two parts always fit in the main wire, so with all three placed there is at least one branch and the path is complete
    const total = R.series_total([...mains().map(k => at[k]), R.parallel_total(branches().map(k => at[k]))]), I = R.circuit_current(12, total);
    if (Math.abs(I - T.want) < 1e-6) {
      note('right', `<strong>Yes: ${num(I)} A.</strong> ${T.say}`);
      if (task < TASKS.length - 1) { const n = document.createElement('button'); n.type = 'button'; n.className = 'nk-next'; n.textContent = 'Next task →'; n.addEventListener('click', () => { task++; at = {}; held = null; note('', ''); drawBuild(); tray.querySelector('button').focus(); }); say.append(document.createElement('br'), n); }
      return;
    }
    note('notyet', `<strong>Not yet.</strong> Your circuit acts as ${num(total)} Ω, so the battery gives ${num(I)} A. ${I < T.want ? T.low : T.high}`);
  }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'btest') return test();
    if (b.id === 'bclear') { at = {}; held = null; }
    else if (b.dataset.part) held = held === +b.dataset.part ? null : +b.dataset.part;
    else if (b.dataset.place) { const k = b.dataset.place; if (at[k]) delete at[k]; else if (held) { at[k] = held; held = null; } else return note('', 'Pick a resistor first, then a place for it.'); }
    else return;
    const again = b.dataset.part; note('', ''); drawBuild();
    if (again) tray.querySelector(`[data-part="${again}"]`)?.focus();
  });
  drawBuild();
}
pausePredict($('pp3'), {
  prompt: 'A bulb, a fan and an iron are wired in series in a house. The bulb\'s filament breaks. What does the fan do?',
  options: ['Keeps running as before', 'Stops', 'Runs faster'],
  reveal: 'It stops: a series circuit has one path, and the broken filament has cut it. Wire the house in part 4 and see.',
});

// =====================================================================================================
// 4  The house: series against parallel, power, the fuse and the bill
// =====================================================================================================
const MAINS = 220, APPS = [{ name: 'Bulb', p: 60 }, { name: 'Fan', p: 80 }, { name: 'Iron', p: 1000 }], RATINGS = [1, 2, 3, 5, 10], WIRE_R = 0.2;
const RES = APPS.map(a => R.rated_resistance(MAINS, a.p));
// what each appliance gets: { v, i, p } for the three, and the current in the main wire
function house(par = $('wire4').value === 'p') {
  const on = [1, 2, 3].map(k => $(`on${k}`).checked);
  let each, total;
  if (par) {
    each = RES.map((r, k) => (on[k] ? { v: MAINS, i: R.circuit_current(MAINS, r) } : { v: 0, i: 0 }));
    total = each.reduce((s, e) => s + e.i, 0);
  } else {
    total = on.every(Boolean) ? R.board_current(false, MAINS, RES, 0) : 0;
    each = RES.map((r, k) => ({ v: total ? R.board_voltage(false, MAINS, RES, k + 1) : 0, i: total }));
  }
  for (const e of each) e.p = R.power_vi(e.v, e.i);
  return { par, on, each, total, watts: each.reduce((s, e) => s + e.p, 0) };
}
const s4 = setup('c4', 560, 340);
function draw4(t) {
  const { c, W, H } = s4; c.clearRect(0, 0, W, H);
  const h = house(), X0 = [90, 244, 398], xs = X0.map(x => x + 33);
  X0.forEach((x, k) => { c.strokeStyle = LINE; c.lineWidth = 1.5; c.setLineDash([]); c.strokeRect(x, 28, 146, 294); text(c, `${APPS[k].name}, ${APPS[k].p} W`, x + 73, 46, INK); });
  let segs;
  if (h.par) {
    const [i1, i2, i3] = h.each.map(e => e.i);
    segs = [[[[36, 68], [xs[0], 68]], h.total], [[[xs[0], 68], [xs[1], 68]], i2 + i3], [[[xs[1], 68], [xs[2], 68]], i3],
      [[[xs[2], 300], [xs[1], 300]], i3], [[[xs[1], 300], [xs[0], 300]], i2 + i3], [[[xs[0], 300], [36, 300]], h.total]];
    xs.forEach((x, k) => segs.push([[[x, 68], [x, 300]], h.each[k].i]));
  } else {
    segs = [[[[36, 68], [xs[0], 68], [xs[0], 280], [xs[1], 280], [xs[1], 88], [xs[2], 88], [xs[2], 300], [36, 300]], h.total]];
  }
  for (const [p] of segs) poly(c, p, INK, 2);
  for (const [p, i] of segs) flow(c, p, i * 30, t);     // house currents are small beside the board's: drawn 30 times faster
  disc(c, 36, 68, 4, VOLT); disc(c, 36, 300, 4, VOLT);
  text(c, 'mains', 8, 170, VOLT, { a: 'left', s: 13 }); text(c, `${MAINS} V`, 8, 190, VOLT, { a: 'left' });
  text(c, `I = ${num(h.total)} A`, 8, 324, AMP, { a: 'left' });
  xs.forEach((x, k) => {
    const e = h.each[k], frac = Math.min(1, e.p / APPS[k].p);
    // the switch
    wipe(c, x - 6, 101, 12, 22); disc(c, x, 102, 3, INK); disc(c, x, 122, 3, INK);
    poly(c, h.on[k] ? [[x, 102], [x, 122]] : [[x, 122], [x + 14, 105]], INK, 2.5);
    // the appliance: filled in step with the share of its rated power it is getting
    disc(c, x, 180, 19, '#fff', INK, 2);
    c.globalAlpha = 0.12 + 0.6 * frac; disc(c, x, 180, 18, e.p > 0 ? WATT : '#fff'); c.globalAlpha = 1;
    if (k === 0) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, 188); c.quadraticCurveTo(x - 7, 170, x, 170); c.quadraticCurveTo(x + 7, 170, x + 7, 188); c.stroke(); }
    else if (k === 1) for (let b = 0; b < 3; b++) { const a = t * 9 * frac + b * 2.094; poly(c, [[x, 180], [x + 13 * Math.cos(a), 180 + 13 * Math.sin(a)]], INK, 3); }
    else poly(c, [[x - 11, 186], [x - 6, 174], [x - 1, 186], [x + 4, 174], [x + 9, 186]], INK, 2);
    if (h.on[k] || !h.par) {
      text(c, `${num(e.v)} V`, x + 28, 158, VOLT, { a: 'left' });
      text(c, `${num(e.i)} A`, x + 28, 182, AMP, { a: 'left' });
      text(c, `${num(e.p)} W`, x + 28, 206, WATT, { a: 'left' });
    } else text(c, 'off', x + 28, 182, INK2, { a: 'left' });
  });
}
function say4() {
  const h = house(), parts = h.each.map((e, k) => `${APPS[k].name.toLowerCase()} ${num(e.v)} V, ${num(e.i)} A, ${num(e.p)} W of its ${APPS[k].p} W`).join('; ');
  $('cap4').textContent = (h.par
    ? `In parallel on ${MAINS} V: ${parts}. Main wire: ${num(h.total)} A.`
    : h.total ? `In series on ${MAINS} V, each treated as a plain resistor: ${parts}. One current everywhere: ${num(h.total)} A.`
      : `In series with a switch open: the single path is broken, so nothing runs.`);
  drawFuse();
}
for (const id of ['wire4', 'on1', 'on2', 'on3']) $(id).addEventListener('input', () => { say4(); draw4(T); });

fadedProblem($('faded4'), { stages: [
  { kind: 'completion', title: 'Bulb 60 W, fan 80 W, iron 1000 W, all on 220 V', intro: 'Two are done for you.',
    steps: () => {
      const i = RES.map(r => R.circuit_current(MAINS, r));
      return [
        { text: `Bulb: ${I_('I')} = ${P_('P')} ÷ ${V_('V')} = 60 W ÷ 220 V =`, answer: +i[0].toFixed(3), unit: 'A', given: true },
        { text: `Fan: ${I_('I')} = 80 W ÷ 220 V =`, answer: +i[1].toFixed(3), unit: 'A', given: true },
        { text: 'Iron, 1000 W:', answer: r2(i[2]), unit: 'A', tol: 0.06, hint: 'The same step again: watts ÷ volts.', explain: 'I = 1000 W ÷ 220 V = 4.55 A. The iron alone draws far more than the other two together.', slips: [[0.22, 'That is V ÷ P, upside down. I = P ÷ V.'], [220000, 'You multiplied. P = V·I, so I = P ÷ V.']] },
        { text: 'The whole house, in the main wire:', answer: r2(i[0] + i[1] + i[2]), unit: 'A', tol: 0.06, hint: 'In parallel the branch currents add.', explain: '0.273 A + 0.364 A + 4.545 A = 5.18 A. The same as the total power over the voltage: 1140 W ÷ 220 V.', slips: [[r2(i[0] + i[1]), 'That is the bulb and the fan. The iron runs through the main wire too.']] },
      ];
    } },
], onStep: (_, right) => noteStep(BANK, 'power', right) });

// ---- the fuse and the bill ----
const s4b = setup('c4b', 560, 172);
function fuseState() {
  const h = house(true), F = +$('fuse').value, best = R.fuse_choice(h.total, RATINGS);
  return { h, F, best, blown: h.total > F, big: h.total > 0 && F > best };
}
function drawFuse() {
  const { c, W, H } = s4b; c.clearRect(0, 0, W, H);
  const { h, F, blown, big } = fuseState(), I = blown ? 0 : h.total;
  poly(c, [[20, 66], [230, 66]], INK, 2); poly(c, [[330, 66], [540, 66]], INK, 2);
  c.strokeStyle = INK2; c.lineWidth = 1.5; c.setLineDash([]); c.strokeRect(230, 48, 100, 36);
  if (blown) { poly(c, [[230, 66], [262, 66], [268, 72]], INK, 1.2); poly(c, [[330, 66], [298, 66], [292, 60]], INK, 1.2); }
  else poly(c, [[230, 66], [330, 66]], INK, 1.2);
  text(c, `fuse ${F} A${blown ? ': melted' : ''}`, 280, 30, INK);
  text(c, `${MAINS} V mains`, 20, 30, VOLT, { a: 'left' });
  text(c, `I = ${num(I)} A`, 125, 92, AMP);
  text(c, 'to the rooms', 540, 30, INK2, { a: 'right', s: 13 });
  // heat in the house wiring each minute, and how much this fuse would let through before melting
  const Hn = R.joule_heat(I, WIRE_R, 60), Hmax = R.joule_heat(10, WIRE_R, 60), Hf = R.joule_heat(F, WIRE_R, 60), bw = v => 520 * v / Hmax;
  c.fillStyle = '#f5f3ff'; c.fillRect(20, 146, 520, 14);
  c.fillStyle = WATT; c.fillRect(20, 146, bw(Hn), 14);
  if (big) { c.strokeStyle = WATT; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.strokeRect(20, 146, bw(Hf), 14); c.setLineDash([]); }
  text(c, `heat in the wiring: ${num(Hn)} J a minute`, 20, 128, WATT, { a: 'left' });
}
const rupees = v => '₹' + v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function sayFuse() {
  const { h, F, best, blown, big } = fuseState(), hours = +$('hours').value, price = Math.max(0, Math.min(50, +$('price').value || 0));
  $('ho').textContent = `${hours} h`;
  const I = h.total, Hn = R.joule_heat(I, WIRE_R, 60), Hf = R.joule_heat(F, WIRE_R, 60);
  const verdict = !I ? 'Nothing is switched on, so no current flows. Switch something on above.'
    : blown ? `<strong>Not this one.</strong> The house draws ${I_(num(I) + ' A')}, more than ${F} A, so this fuse melts in ordinary use and everything goes off.`
      : big ? `<strong>It holds, but it is too big.</strong> The house draws only ${I_(num(I) + ' A')}. If a fault pushed the current up, this fuse would let as much as ${F} A through: ${P_(num(Hf) + ' J')} a minute in the wiring instead of ${P_(num(Hn) + ' J')}, ${num(Hf / Hn, 2)} times the heat. ${best} A would protect it.`
        : `<strong>The right fuse.</strong> ${F} A is the smallest rating that carries the normal ${I_(num(I) + ' A')}, and it melts soon after the current climbs above that.`;
  const kwh = R.energy_kwh(h.watts, hours * 30);
  const heat = blown || !I ? '' : `<p>${P_('H')} = ${I_('I')}²·${R_('R')}·t = (${num(I)} A)² × ${WIRE_R} Ω × 60 s = ${P_(num(Hn) + ' J')} each minute, taking the house wiring as ${WIRE_R} Ω.</p>`;
  $('work4').innerHTML = `<p>${verdict}</p>${heat}
    <p>Bill: ${P_(num(h.watts, 4) + ' W')} × ${hours} h a day × 30 days = ${P_(num(kwh, 4) + ' kW h')} = ${P_(num(R.kwh_to_joules(kwh)) + ' J')}</p>
    <p class="big">${num(kwh, 4)} units × ${rupees(price)} = ${rupees(kwh * price)} for the month</p>`;
  $('cap4b').textContent = `Main wire, house in parallel: ${num(blown ? 0 : I)} A through a ${F} A fuse${blown ? ', which has melted' : ''}.`;
  drawFuse();
}
for (const id of ['fuse', 'hours', 'price', 'on1', 'on2', 'on3']) $(id).addEventListener('input', sayFuse);
say4(); animate(s4, draw4); sayFuse();
guessFirst($('guess4'), {
  prompt: 'With all three switched on in series, the main wire carries about 0.15 A. You rewire the same three in parallel. The current in the main wire will be…',
  options: ['Smaller: it is shared out', 'The same: same appliances', 'Much bigger'],
  ctl: $('wire4').closest('.ctl'), hides: [$('told4')],
  todo: 'leave everything on and change Wired in to parallel.',
  seen: () => $('wire4').value === 'p' && [1, 2, 3].every(k => $(`on${k}`).checked),
  reveal: () => `Much bigger: ${num(house(true).total)} A. Each appliance now has the full 220 V and its own path, and the main wire carries all three currents added together.`,
});

lowStakesCheck($('check4'), {
  prompt: 'A heater coil and the copper wire leading to it carry exactly the same current. Why does only the coil glow?',
  options: [
    { label: 'More current flows in the coil', why: 'They are in series, one path, so the current is the same in both.' },
    { label: 'The coil has far more resistance', right: true, why: 'H = I²·R·t: with the same I and t, the heat goes with R. The coil is an alloy of high resistivity; the copper wire has very little resistance.' },
    { label: 'Copper cannot get hot', why: 'Copper heats too, by the same law. Its resistance is just very small, so little heat is produced in it.' },
  ],
});

// =====================================================================================================
// 5  The circuit clinic: six mixed problems, nothing saying which rule applies
// =====================================================================================================
const POOL = [
  { k: 'flow', text: 'A current of 0.5 A flows through a lamp for 2 minutes. How much charge passes through it?', answer: () => R.circuit_charge(0.5, 120), unit: 'C',
    hint: 'What is current, in words? Mind the minutes.', explain: 'Charge = current × time: Q = I·t = 0.5 A × 120 s = 60 C.',
    slips: [[1, 'You used 2 minutes. An ampere is a coulomb each second, so the time must be in seconds.'], [240, 'You divided. Current is charge per second, so over more seconds more charge passes: multiply.']] },
  { k: 'flow', text: 'How much work is done in moving 4 C of charge across a potential difference of 9 V?', answer: () => R.circuit_work(9, 4), unit: 'J',
    hint: 'A volt is a joule for each coulomb.', explain: 'V = W ÷ Q, so W = V·Q = 9 V × 4 C = 36 J.',
    slips: [[2.25, 'You divided. Each coulomb is given 9 J, and there are 4 of them.'], [13, 'Volts and coulombs do not add. Each coulomb is given 9 J.']] },
  { k: 'ohm', text: 'A torch bulb draws 0.5 A from a 3 V battery. What is the resistance of its filament?', answer: () => R.circuit_resistance(3, 0.5), unit: 'Ω',
    hint: 'You know the push and the flow. Which rule ties them to the squeeze?', explain: 'Ohm\'s law, V = I·R, turned round: R = V ÷ I = 3 V ÷ 0.5 A = 6 Ω.',
    slips: [[1.5, 'You multiplied. V = I·R, so R = V ÷ I.'], [1 / 6, 'That is I ÷ V, upside down. R = V ÷ I.']] },
  { k: 'ohm', text: 'A heater coil of resistance 44 Ω is connected to the 220 V mains. What current does it draw?', answer: () => R.circuit_current(220, 44), unit: 'A',
    hint: 'Push and squeeze are given. Find the flow.', explain: 'I = V ÷ R = 220 V ÷ 44 Ω = 5 A.',
    slips: [[9680, 'You multiplied. V = I·R, so I = V ÷ R.'], [0.2, 'That is R ÷ V, upside down. I = V ÷ R.']] },
  { k: 'ohm', text: 'A current of 0.2 A flows through a 15 Ω resistor. What is the potential difference across it?', answer: () => R.circuit_voltage(0.2, 15), unit: 'V',
    hint: 'Flow and squeeze are given. Find the push.', explain: 'V = I·R = 0.2 A × 15 Ω = 3 V.',
    slips: [[75, 'You divided. V = I·R: multiply the current by the resistance.']] },
  { k: 'rho', text: 'A wire has a resistance of 6 Ω. It is replaced by a wire of the same metal and the same thickness, but twice as long. What is the new resistance?', answer: () => R.wire_resistance(1, 2, 1) / R.wire_resistance(1, 1, 1) * 6, unit: 'Ω',
    hint: 'Think of the workbench: what did stretching the wire do?', explain: 'R = ρ·l ÷ A: with ρ and A unchanged, R goes with l. Twice the length gives 2 × 6 Ω = 12 Ω.',
    slips: [[3, 'You halved it. A longer wire is harder to get through, not easier.'], [6, 'The metal is the same, but the length is not, and R depends on length.'], [24, 'That is four times. Only the length doubled; the thickness did not change.']] },
  { k: 'rho', text: 'A 10 Ω wire is swapped for one of the same metal and length, with twice the area of cross-section. What is the new resistance?', answer: () => R.wire_resistance(1, 1, 2) / R.wire_resistance(1, 1, 1) * 10, unit: 'Ω',
    hint: 'Think of the workbench: what did a fatter wire do?', explain: 'R = ρ·l ÷ A: with ρ and l unchanged, twice the area halves R. 10 Ω ÷ 2 = 5 Ω.',
    slips: [[20, 'You doubled it. A fatter wire is a wider road, so it is easier to get through.'], [10, 'The metal is the same, but the thickness is not, and R depends on the area.'], [2.5, 'That halves it twice. It is the area that doubled, not the width.']] },
  { k: 'rho', text: `A copper wire is 2 m long with a cross-section of 1 mm², which is ${pow10(-6)} m². The resistivity of copper is 1.62 × ${pow10(-8)} Ω·m. What is its resistance?`, answer: () => R.wire_resistance(R.wire_resistivity(0), 2, 1), unit: 'Ω', tol: 0.0007,
    hint: 'Material, length and area are given. One rule uses exactly those three.', explain: `R = ρ·l ÷ A = 1.62 × ${pow10(-8)} Ω·m × 2 m ÷ ${pow10(-6)} m² = 0.0324 Ω.`,
    slips: [[0.0081, 'You divided by the length. A longer wire has more resistance: multiply by l, divide by A.'], [0.0162, 'That is for 1 m. The wire is 2 m long.']] },
  { k: 'sp', text: 'Resistors of 2 Ω, 3 Ω and 5 Ω are joined one after another across a 6 V battery. What current flows?', answer: () => R.board_current(false, 6, [2, 3, 5], 0), unit: 'A',
    hint: 'One path. First find what the three amount to together.', explain: 'In series they add: Rs = 2 + 3 + 5 = 10 Ω. Then I = V ÷ Rs = 6 V ÷ 10 Ω = 0.6 A.',
    slips: [[10, 'That is the total resistance. Now use Ohm\'s law to find the current.'], [6.2, 'That adds three separate branch currents, as in parallel. One after another means one path.'], [60, 'You multiplied. I = V ÷ R.']] },
  { k: 'sp', text: 'A 6 Ω resistor and a 3 Ω resistor are connected side by side, each straight across a 6 V battery. What total current leaves the battery?', answer: () => R.board_current(true, 6, [6, 3], 0), unit: 'A',
    hint: 'Each branch gets the whole 6 V. Find each branch current.', explain: 'Parallel: 6 V ÷ 6 Ω = 1 A and 6 V ÷ 3 Ω = 2 A. The currents add: 3 A.',
    slips: [[2 / 3, 'You added the resistances, which is the series rule. Side by side, each gets the full 6 V.'], [1, 'That is one branch only. The battery feeds both.'], [2, 'That is one branch only, or the combined resistance. The question asks for the total current.']] },
  { k: 'sp', text: 'Two 10 Ω resistors are connected in parallel. What single resistance could replace them?', answer: () => R.parallel_total([10, 10]), unit: 'Ω',
    hint: 'Two equal roads side by side. Is the pair harder or easier to get through than one?', explain: '1 ÷ Rp = 1 ÷ 10 + 1 ÷ 10 = 2 ÷ 10, so Rp = 5 Ω: half of one of them.',
    slips: [[20, 'You added them, which is the series rule. A second road makes it easier, so the total is less than 10 Ω.'], [0.2, 'That is 1 ÷ Rp. Turn it over.'], [10, 'That is one of them alone. A second road makes it easier.']] },
  { k: 'heat', text: 'A current of 4 A flows through a 10 Ω heating coil for 20 seconds. How much heat is produced?', answer: () => R.joule_heat(4, 10, 20), unit: 'J',
    hint: 'Heating depends on the current (twice over), the resistance and the time.', explain: 'Joule\'s law: H = I²·R·t = (4 A)² × 10 Ω × 20 s = 16 × 10 × 20 = 3200 J.',
    slips: [[800, 'The current is not squared yet: use 4 × 4 = 16.'], [160, 'That is the heat in one second. It ran for 20.'], [8000, 'You squared the resistance. It is the current that is squared.'], [1600, 'You doubled the current. Squared means 4 × 4 = 16.']] },
  { k: 'heat', text: 'The current through a heater is doubled. Its resistance and the time stay the same. The heat produced becomes how many times as much?', answer: () => R.joule_heat(2, 1, 1) / R.joule_heat(1, 1, 1), unit: 'times',
    hint: 'In the law of heating, the current appears squared.', explain: 'H = I²·R·t: doubling I multiplies I² by 2 × 2 = 4. Four times the heat.',
    slips: [[2, 'That would be right if heat went as I. It goes as I squared.']] },
  { k: 'power', text: 'A lamp on the 220 V mains draws 0.5 A. What is its power?', answer: () => R.power_vi(220, 0.5), unit: 'W',
    hint: 'Push times flow.', explain: 'P = V·I = 220 V × 0.5 A = 110 W.',
    slips: [[440, 'You divided. P = V·I: multiply.']] },
  { k: 'power', text: 'A geyser is rated 1100 W at 220 V. What current does it draw?', answer: () => R.circuit_current(220, R.rated_resistance(220, 1100)), unit: 'A',
    hint: 'Power and voltage are given. Turn P = V·I round.', explain: 'I = P ÷ V = 1100 W ÷ 220 V = 5 A.',
    slips: [[242000, 'You multiplied. P = V·I, so I = P ÷ V.'], [0.2, 'That is V ÷ P, upside down. I = P ÷ V.']] },
  { k: 'power', text: 'A 2 kW room heater runs for 3 hours. How many units (kW h) of energy does it use?', answer: () => R.energy_kwh(2000, 3), unit: 'kW h',
    hint: 'Energy is power × time. Keep the power in kilowatts and the time in hours.', explain: 'Energy = 2 kW × 3 h = 6 kW h, which is 6 units on the meter.',
    slips: [[6000, 'That is in watt hours. A unit is 1000 of them.'], [1.5, 'You divided. Energy = power × time.'], [2 / 3, 'You divided. Energy = power × time.']] },
  { k: 'power', text: 'A 400 W fridge runs 10 hours a day. At ₹7 per unit, what does it cost to run for 30 days, in rupees?', answer: () => R.energy_kwh(400, 300) * 7, unit: 'rupees',
    hint: 'First the units: kilowatts × hours. Then the price.', explain: 'Energy = 0.4 kW × 10 h × 30 = 120 kW h. Cost = 120 × ₹7 = ₹840.',
    slips: [[120, 'That is the number of units. Each costs ₹7.'], [28, 'That is one day. The question asks for 30.'], [840000, 'You used watts. A unit is a kilowatt hour, so 400 W is 0.4 kW.']] },
];
const mix = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
let lastDeal = [];
function deal() {
  // one of each kind, then one more, never two of a kind side by side where that can be helped, and not the last set again
  const fresh = mix(POOL.filter(q => !lastDeal.includes(q))), picked = [];
  for (const k of ['flow', 'ohm', 'rho', 'sp', 'heat', 'power']) picked.push(fresh.find(q => q.k === k && !picked.includes(q)) || POOL.find(q => q.k === k));
  let six = mix(picked);
  for (let n = 0; n < 20 && six.some((q, i) => i && q.k === six[i - 1].k); n++) six = mix(picked);
  lastDeal = six;
  fadedProblem($('clinic'), { stages: [{ kind: 'independent', title: 'Six from the whole chapter', intro: 'Type each answer and press Check. The reason comes straight away, and a miss costs nothing.',
    steps: six.map(q => ({ text: q.text, answer: q.answer(), unit: q.unit, tol: q.tol, hint: q.hint, explain: q.explain, slips: q.slips, part: q.k === 'rho' ? 'ohm' : q.k })) }],
    onStep: (s, right) => noteStep(BANK, s.part, right) });
}
deal();
$('deal').addEventListener('click', () => { deal(); $('clinic').scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); });

// ---------- hints switch, exit ticket ----------
for (const id of ['mode0', 'mode3', 'mode5']) modeToggle($(id));
exitTicket($('ticket'), BANK);
whyModal($('why'));

requestAnimationFrame(frame);
addEventListener('resize', () => { draw1(T); draw2(); draw2b(); draw3(T); draw4(T); drawFuse(); });

// Together: the sliders, selects and tick boxes are shared by the site. The readings plotted in part 2 live only
// here, so they are handed over; what arrives from another browser is checked before it is used.
const redraw = () => { say1(); say2(); draw2(); say2b(); draw2b(); say3(); say4(); sayFuse(); };
share(() => ({ pts: [pts.X, pts.Y, pts.Z] }), s => {
  if (!Array.isArray(s?.pts) || s.pts.length !== 3) return;
  const clean = s.pts.map(a => (nums(a, 8) || []).filter(v => STEPS.includes(v)));
  pts = { X: [...new Set(clean[0])], Y: [...new Set(clean[1])], Z: [...new Set(clean[2])] };
  redraw();
});
