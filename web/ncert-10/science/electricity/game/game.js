// Electricity, the game (Phaser 4, with its built-in Matter physics).
// Five stages at dusk: a lake on a hill, a pipe down to a mill wheel, and a village whose windows light up.
// The water is hundreds of small discs moved by the physics engine, and the lights run on the power that is
// measured in it (how much falls each second × how fast). Pictures and icons carry the game; there is little to read.
// Amber is the push, cyan is what flows, coral is what holds it back, in every stage.
/* global Phaser */
const M = Phaser.Physics.Matter.Matter;
const clamp = Phaser.Math.Clamp;

const VW = 600, VH = 960, F = 2;                      // the game is laid out on 600 × 960 and drawn twice as fine
const OX = 20, OY = 180, BW = 560, BH = 620;          // the board
const X = v => v + OX, Y = v => v + OY;
const R = 3;                                          // a drop
const ROOF = Y(110), GROUND = Y(566), BOT = Y(620), PX = X(350);
const FLOOR_Y = [470, 395, 320, 245, 170].map(Y);     // where the tap sits on floors 1 to 5
const TR = { x1: X(70), y1: Y(170), x2: X(490), y2: Y(530), w: 22 };   // the loop of wire
const ROUGH0 = TR.x2 - 40, BULB = [X(280), Y(92)], GOOD = 15;

const NAVY = 0x0f1630, PAPER = 0xf7f3e8, INK = 0x1d2230, VOLT = 0xe5a019, AMP = 0x13a3be, OHM = 0xe2603f, GREEN = 0x3fa672, SOFT = 0x8d96b3;
const hex = n => '#' + n.toString(16).padStart(6, '0');
const KEY = 'lilavati.electricity.game.v3';
const STONE = 0x4a4463, DUSK = 0x241f45, LIT = 0xffd75a;

// Each stage: what can be dragged (`can`), where things start, `ref` = the water power that lights all five houses,
// `over` = the power at which the bulbs pop, `guess` = the three settings offered as a guess, `good` = which settings work.
const STAGES = [
  { kind: 'water', can: ['floor'], start: { floor: 5, bore: 40, noz: 0.33, open: 1 }, ref: 165, hold: 3,
    guess: [{ floor: 5 }, { floor: 3 }, { floor: 1 }], good: s => s.floor <= 2,
    found: 'A longer fall pushes harder.', word: 'Voltage', pair: ['fall', 'battery'],
    r: { text: 'The mill lights more houses lower down the hill. Why?', opts: ['The pipe is wider there', 'There is more water there', 'The water falls further, so it pushes harder'], ans: 2, note: 'That push is the voltage.' } },
  { kind: 'water', can: ['bore'], start: { floor: 4, bore: 24, open: 1 }, ref: 320, hold: 3,
    guess: [{ bore: 24 }, { bore: 32 }, { bore: 40 }], good: s => s.bore >= 40,
    found: 'A wider pipe lets more through.', word: 'Current', pair: ['stream', 'amps'],
    r: { text: 'Same fall, wider pipe. What changes?', opts: ['The push gets bigger', 'More water passes each second', 'Nothing changes'], ans: 1, note: 'What passes each second is the current.' } },
  { kind: 'water', can: ['open'], start: { floor: 1, bore: 40, open: 1 }, ref: 200, over: 2, hold: 3,
    guess: [{ open: 1 }, { open: 0.7 }, { open: 0.5 }], good: s => s.open <= 0.7 && s.open >= 0.6,
    found: 'A gate holds the flow back.', word: 'Resistance', pair: ['gate', 'resistor'],
    r: { text: 'What does a half-closed gate do to the water?', opts: ['Holds the flow back', 'Pushes it harder', 'Adds more water'], ans: 0, note: 'Holding the flow back is resistance.' } },
  { kind: 'water', can: [], start: { floor: 2, bore: 28, open: 1 }, ref: 50, hold: 8, loop: true,
    found: 'The pump lifts the same water again.', word: 'Circuit', pair: ['loop', 'circuit'],
    r: { text: 'What does the pump do in the loop?', opts: ['Makes new water', 'Slows the water down', 'Lifts the same water back up'], ans: 2, note: 'A battery does this in a circuit.' } },
  { kind: 'wire', can: ['rough'], start: { rough: 0 }, ref: 11.25, over: 1.73, hold: 4,
    guess: [{ rough: 0 }, { rough: 160 }, { rough: 300 }], good: s => s.rough >= 100 && s.rough <= 240,
    found: 'Flow = push ÷ holding back.', word: 'I = V ÷ R', pair: null,
    r: { text: 'The push stays the same and the resistance doubles. The current…', opts: ['doubles', 'halves', 'stays the same'], ans: 1, note: 'I = V ÷ R.' } },
];

const save = { done: 0, mute: false, stars: [], seen: [] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { save.done = clamp(s.done | 0, 0, STAGES.length); save.mute = !!s.mute; if (Array.isArray(s.stars)) save.stars = s.stars.slice(0, STAGES.length).map(n => clamp(n | 0, 0, 3));
  if (s && Array.isArray(s.seen)) save.seen = s.seen.slice(0, STAGES.length).map(v => v && /^\d{4}-\d\d-\d\d$/.test(v.at) ? { at: v.at, step: clamp(v.step | 0, 0, 3) } : null); } } catch { /* first visit */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };

// ---------- small things every screen uses ----------
function fit(scene) { scene.cameras.main.setZoom(F).centerOn(VW / 2, VH / 2).setBackgroundColor(NAVY); }
function txt(scene, x, y, s, size = 18, color = '#ffffff', o = {}) {
  return scene.add.text(x, y, s, { fontFamily: o.serif ? 'Georgia, "Times New Roman", serif' : 'system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: size + 'px', color, fontStyle: o.bold ? 'bold' : 'normal', align: o.align || 'center', wordWrap: o.wrap ? { width: o.wrap } : undefined, lineSpacing: 3 })
    .setOrigin(o.ox ?? 0.5, o.oy ?? 0.5).setResolution(F).setDepth(o.depth ?? 10);
}
function beep(scene, f, d = 0.09, type = 'sine', v = 0.07, slide = 0) {
  const ctx = scene.sound.context; if (!ctx || save.mute || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
}
const tune = (scene, notes, gap = 110) => notes.forEach((f, k) => scene.time.delayedCall(k * gap, () => beep(scene, f, 0.16, 'triangle', 0.08)));

// a rounded button; returns its container, with .label(text) to change what it says
function button(scene, x, y, w, h, label, act, { fill = 0xffffff, ink = '#1d2230', size = 20, depth = 10 } = {}) {
  const g = scene.add.graphics(), t = txt(scene, 0, 0, label, size, ink, { bold: true, depth: 0 });
  const paint = () => { g.clear(); g.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, Math.min(h / 2, 26)); };
  paint();
  const c = scene.add.container(x, y, [g, t]).setDepth(depth).setSize(w, h).setInteractive({ useHandCursor: true });
  c.on(Phaser.Input.Events.POINTER_DOWN, () => { beep(scene, 520, 0.05, 'square', 0.03); scene.tweens.add({ targets: c, scale: 0.94, duration: 70, yoyo: true }); act(); });
  c.label = s => { t.setText(s); return c; };
  return c;
}

// a card with a question and its answers as buttons; `pick(k)` is told which was pressed
function panel(scene, eyebrow, text, opts, pick) {
  const w = 500, h = 200 + opts.length * 66;
  const shade = scene.add.rectangle(VW / 2, VH / 2, VW, VH, 0x0a0f22, 0.62).setDepth(29).setInteractive();
  const g = scene.add.graphics(); g.fillStyle(PAPER).fillRoundedRect(-w / 2, -h / 2, w, h, 26);
  const c = scene.add.container(VW / 2, VH / 2, [g, txt(scene, 0, -h / 2 + 36, eyebrow, 15, hex(GREEN), { bold: true, depth: 0 }), txt(scene, 0, -h / 2 + 100, text, 21, hex(INK), { wrap: w - 70, depth: 0, bold: true })]).setDepth(30).setScale(0.9);
  scene.tweens.add({ targets: c, scale: 1, duration: 180, ease: 'Back.out' });
  let picked = false;
  opts.forEach((o, k) => c.add(button(scene, 0, -h / 2 + 186 + k * 66, w - 70, 54, o, () => {
    if (picked) return; picked = true;
    scene.time.delayedCall(120, () => { shade.destroy(); c.destroy(); pick(k); });
  }, { fill: 0xe9e1cc, size: 17, depth: 0 })));
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysSince = at => Math.round((Date.parse(today()) - Date.parse(at)) / 864e5);

// a small house: 0 dark, 1 lit, 2 too bright
function house(g, x, y, s, state, wall = 0x3d3566, roof = 0x2a2350) {
  g.fillStyle(wall).fillRect(x - 10 * s, y - 8 * s, 20 * s, 18 * s);
  g.fillStyle(roof).fillTriangle(x - 13 * s, y - 8 * s, x + 13 * s, y - 8 * s, x, y - 20 * s);
  g.fillStyle(state === 2 ? 0xffffff : state ? LIT : 0x15122e).fillRect(x - 4 * s, y - 3 * s, 8 * s, 8 * s);
}
// the little pictures on the card at the end of a stage: the water thing, and the electric thing it stands for
function icon(g, kind, x, y) {
  const zig = () => { g.lineStyle(5, OHM).beginPath(); g.moveTo(x - 34, y); [[-22, -14], [-10, 14], [2, -14], [14, 14], [24, 0], [34, 0]].forEach(([a, b]) => g.lineTo(x + a, y + b)); g.strokePath(); };
  if (kind === 'fall') { g.lineStyle(6, VOLT).lineBetween(x, y - 30, x, y + 22); g.fillStyle(VOLT).fillTriangle(x - 12, y + 16, x + 12, y + 16, x, y + 34); g.fillStyle(AMP).fillCircle(x + 22, y - 18, 6).fillCircle(x + 22, y + 4, 6); }
  if (kind === 'battery') { g.fillStyle(VOLT).fillRoundedRect(x - 26, y - 18, 52, 36, 6); g.fillRect(x + 26, y - 7, 6, 14); g.lineStyle(4, INK).lineBetween(x - 16, y, x - 6, y).lineBetween(x + 6, y, x + 16, y).lineBetween(x + 11, y - 5, x + 11, y + 5); }
  if (kind === 'stream') for (let k = -1; k < 2; k++) g.fillStyle(AMP).fillCircle(x + k * 20, y + (k ? 4 : -4), 8);
  if (kind === 'amps') { g.lineStyle(5, SOFT).lineBetween(x - 34, y, x + 34, y); for (let k = -1; k < 2; k++) g.fillStyle(AMP).fillCircle(x + k * 20, y, 6); g.fillStyle(AMP).fillTriangle(x + 28, y - 16, x + 28, y - 4, x + 40, y - 10); }
  if (kind === 'gate') { g.fillStyle(OHM).fillRect(x - 32, y - 8, 26, 16).fillRect(x + 6, y - 8, 26, 16); g.fillStyle(AMP).fillCircle(x, y - 18, 6).fillCircle(x, y + 18, 5); }
  if (kind === 'resistor') zig();
  if (kind === 'loop') { g.lineStyle(6, AMP).beginPath(); g.arc(x, y, 24, 0.6, 5.6); g.strokePath(); g.fillStyle(AMP).fillTriangle(x + 12, y - 22, x + 30, y - 20, x + 22, y - 4); }
  if (kind === 'circuit') { g.lineStyle(5, SOFT).strokeRect(x - 30, y - 20, 60, 40); g.fillStyle(VOLT).fillRect(x - 36, y - 10, 12, 20); g.fillStyle(LIT).fillCircle(x + 30, y, 9); }
}

// ---------- start: make the few pictures the game needs ----------
class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    const disc = (key, r, draw) => { const g = this.make.graphics({ add: false }); draw(g); g.generateTexture(key, r * 2, r * 2); g.destroy(); };
    disc('drop', 16, g => { g.fillStyle(AMP).fillCircle(16, 16, 16); g.fillStyle(0xffffff, 0.35).fillCircle(11, 10, 5); });
    disc('blob', 16, g => g.fillStyle(0x35c3e0).fillCircle(16, 16, 16));
    disc('star', 24, g => {
      const pts = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 10 : 23, a = -Math.PI / 2 + k * Math.PI / 5; pts.push(new Phaser.Math.Vector2(24 + r * Math.cos(a), 24 + r * Math.sin(a))); }
      g.fillStyle(0xffffff).fillPoints(pts, true);
    });
    disc('spark', 8, g => g.fillStyle(0xffffff).fillCircle(8, 8, 8));
    disc('knob', 24, g => { g.fillStyle(0x000000, 0.25).fillCircle(24, 26, 21); g.fillStyle(0xffffff).fillCircle(24, 24, 20); g.lineStyle(3.5, INK).strokeCircle(24, 24, 19); });
    const c = this.textures.createCanvas('glow', 256, 256), x = c.getContext(), gr = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,214,90,1)'); gr.addColorStop(0.45, 'rgba(255,200,60,.45)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256); c.refresh();
    this.scene.start('title');
  }
}

// the dusk sky that every screen sits on
function sky(scene, x, y, w, h) {
  const g = scene.add.graphics(), a = [0x1a, 0x18, 0x40], b = [0x6a, 0x45, 0x86], c = [0xf0, 0x9a, 0x5c], n = 40;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), [p, q, u] = t < 0.6 ? [a, b, t / 0.6] : [b, c, (t - 0.6) / 0.4];
    g.fillStyle((Math.round(p[0] + (q[0] - p[0]) * u) << 16) | (Math.round(p[1] + (q[1] - p[1]) * u) << 8) | Math.round(p[2] + (q[2] - p[2]) * u)).fillRect(x, y + h * k / n, w, h / n + 1);
  }
  for (let k = 0; k < 40; k++) g.fillStyle(0xffffff, 0.25 + 0.6 * ((k * 37) % 10) / 10).fillCircle(x + (k * 151) % w, y + (k * 89) % (h * 0.5), k % 5 ? 1 : 1.8);
  return g;
}

class Title extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    fit(this); sky(this, 0, 0, VW, VH);
    const g = this.add.graphics();
    g.fillStyle(0x2a2350).fillTriangle(0, 700, 220, 430, 440, 700).fillTriangle(260, 700, 470, 500, 680, 700);
    g.fillStyle(DUSK).fillRect(0, 690, VW, 270);
    const lit = [];
    for (let k = 0; k < 5; k++) { const hx = 130 + k * 85, r = this.add.graphics(); house(r, hx, 672, 2.4, 0, 0x4b4380, 0x6a60b0); lit.push(this.add.rectangle(hx, 680, 19, 19, LIT).setAlpha(0)); this.add.image(hx, 680, 'glow').setScale(0.35).setAlpha(0).setName('g' + k); }
    lit.forEach((r, k) => this.tweens.add({ targets: [r, this.children.getByName('g' + k)], alpha: 1, duration: 300, delay: 500 + k * 350 }));
    txt(this, VW / 2, 250, 'Electricity', 66, '#ffffff', { serif: true, bold: true });
    txt(this, VW / 2, 316, 'Light up the village', 22, '#e9d9ff');
    const go = () => this.scene.start(save.done ? 'map' : 'level', { i: 0 });
    const b = button(this, VW / 2, 820, 150, 96, '▶', go, { fill: VOLT, size: 44 });
    this.tweens.add({ targets: b, scale: 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.input.keyboard.on('keydown-SPACE', go); this.input.keyboard.on('keydown-ENTER', go);
  }
}

class StageMap extends Phaser.Scene {
  constructor() { super('map'); }
  create() {
    fit(this); sky(this, 0, 0, VW, VH);
    txt(this, VW / 2, 70, 'Electricity', 40, '#ffffff', { serif: true, bold: true });
    const due = STAGES.findIndex((s, k) => save.seen[k] && save.seen[k].step < 3 && daysSince(save.seen[k].at) >= [1, 3, 7][save.seen[k].step]);
    if (due >= 0) button(this, VW / 2, 132, 240, 48, 'Remember?', () => {
      const r = STAGES[due].r;
      panel(this, 'FROM MEMORY', r.text, r.opts, k => panel(this, k === r.ans ? 'YES' : 'HERE IT IS', `${r.opts[r.ans]}. ${r.note}`, ['OK'], () => {
        save.seen[due] = { at: today(), step: save.seen[due].step + 1 }; keep(); this.scene.restart();
      }));
    }, { fill: VOLT, size: 18 });
    const at = k => [k % 2 ? 400 : 200, 850 - k * 150], g = this.add.graphics();
    g.lineStyle(8, 0xffffff, 0.25);
    for (let k = 0; k < STAGES.length - 1; k++) { const [a, b] = at(k), [c, d] = at(k + 1); g.lineBetween(a, b, c, d); }
    STAGES.forEach((s, k) => {
      const [x, y] = at(k), done = k < save.done, open = k <= save.done, now = k === Math.min(save.done, STAGES.length - 1);
      const c = this.add.circle(x, y, 46, done ? GREEN : open ? VOLT : 0x2a2350).setStrokeStyle(5, open ? 0xffffff : 0x4b4380);
      txt(this, x, y, open ? String(k + 1) : '🔒', open ? 36 : 26, '#10162c', { bold: true });
      if (done) {
        const side = k % 2 ? -1 : 1, n = save.stars[k] || 1;
        txt(this, x + side * 66, y - 13, s.word, 24, '#ffffff', { ox: side > 0 ? 0 : 1, serif: true, bold: true });
        txt(this, x + side * 66, y + 17, '★'.repeat(n) + '☆'.repeat(3 - n), 20, hex(LIT), { ox: side > 0 ? 0 : 1 });
      }
      if (!open) return;
      c.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.POINTER_DOWN, () => { beep(this, 520, 0.05, 'square', 0.03); this.scene.start('level', { i: k }); });
      if (now) this.tweens.add({ targets: c, scale: 1.1, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    this.input.keyboard.on('keydown-SPACE', () => this.scene.start('level', { i: Math.min(save.done, STAGES.length - 1) }));
  }
}

// ---------- a stage ----------
class Level extends Phaser.Scene {
  constructor() { super('level'); }
  init(d) { this.i = d.i ?? 0; this.tries = d.tries || 0; this.guess = d.guess || null; }

  create() {
    fit(this);
    const st = this.st = STAGES[this.i], wire = st.kind === 'wire';
    this.S = { ...st.start, tap: false, pump: false };
    this.run = { t: 0, state: 'ready', held: 0, dry: false, was: false, low: 0, pop: 0, flow: 0, raw: 0, pw: 0, spin: 0 };
    this.drops = []; this.statics = []; this.knobs = []; this.acc = 0; this.wheel = null; this.phase = 0; this.asking = false; this.hand = this.handT = null; this.noise = null;
    this.matter.world.setGravity(0, wire ? 0 : 0.3);
    this.scenery();
    this.water = this.add.layer().setDepth(2);            // the drops; blurred and sharpened together they read as liquid
    this.goo = !wire && this.renderer.type === Phaser.WEBGL;
    if (this.goo) { this.water.enableFilters(); this.water.filters.internal.addBlur(0, 2, 2, 1); this.water.filters.internal.addThreshold([0, 0, 0, 0.3], [1, 1, 1, 0.5]); }
    this.lane = this.add.graphics().setDepth(3);          // stage 5: the village lane inside the loop of wire
    this.wallG = this.add.graphics().setDepth(3);
    this.live = this.add.graphics().setDepth(4);
    this.hud = this.add.graphics().setDepth(10);
    this.splash = this.add.particles(0, 0, 'spark', { speed: { min: 30, max: 130 }, angle: { min: 225, max: 315 }, lifespan: 380, gravityY: 520, scale: { start: 0.24, end: 0 }, tint: 0xe6f8fc, emitting: false }).setDepth(4);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { if (this.noise) { try { this.noise.src.stop(); } catch { /* never started */ } this.noise = null; } });

    // the top of the screen: back, which stage, sound, start again
    const dark = { fill: 0x2a2350, ink: '#ffffff', size: 24 };
    button(this, 46, 42, 56, 48, '‹', () => this.scene.start('map'), dark);
    button(this, VW - 46, 42, 56, 48, '↻', () => this.scene.restart({ i: this.i, tries: this.tries, guess: this.guess }), dark);
    this.muteB = button(this, VW - 110, 42, 56, 48, '♪', () => { save.mute = !save.mute; keep(); this.muteB.setAlpha(save.mute ? 0.4 : 1); }, dark).setAlpha(save.mute ? 0.4 : 1);
    // the one button under the board: let the water go, or stop it
    this.tapB = button(this, VW / 2, 884, 130, 96, '▶', () => this.tap(), { fill: AMP, ink: '#ffffff', size: 44 }).setVisible(!wire);
    this.input.keyboard.on('keydown-SPACE', () => { if (this.run.dry && !this.S.pump) this.pump(); else this.tap(); });

    if (wire) {
      const n = 132;
      for (let k = 0; k < n; k++) for (const u of [-0.25, 0.25]) { const p = along(k / n, u); this.drop(p[0], p[1], 4.9); }
      this.glow = this.add.image(BULB[0], BULB[1], 'glow').setDepth(1).setAlpha(0);
    } else {
      const n = st.loop ? 120 : 440; let k = 0;
      for (let y = Y(102); y > Y(22) && k < n; y -= 7) for (let x = X(77); x < X(388) && k < n; x += 7, k++) this.drop(x + (y % 2), y);
      this.wheelG = this.add.graphics().setDepth(3);
      this.wheelG.lineStyle(6, 0xe9d9ff); for (let a = 0; a < 3; a++) { const c = 39 * Math.cos(a * Math.PI / 3), s = 39 * Math.sin(a * Math.PI / 3); this.wheelG.lineBetween(-c, -s, c, s); }
      this.wheelG.lineStyle(4, 0xe9d9ff).strokeCircle(0, 0, 30); this.wheelG.fillStyle(VOLT).fillCircle(0, 0, 9);
      if (st.loop) this.pumpB = button(this, X(426), GROUND - 120, 56, 56, '↑', () => this.pump(), { fill: VOLT, size: 30, depth: 6 }).setVisible(false);
    }
    this.layout(); this.makeKnobs();
    if (!this.guess) this.ask(); else this.hint();
  }

  // ----- what never moves: sky, hills, the lake's hill, the village -----
  scenery() {
    const g = sky(this, OX, OY, BW, BH);
    if (this.st.kind === 'wire') return;
    g.fillStyle(0xfff3d0).fillCircle(X(505), Y(60), 22); g.fillStyle(0x1a1840, 0.0);
    g.fillStyle(0x3a2f6b).fillTriangle(X(300), GROUND, X(470), Y(300), X(560), Y(420)).fillTriangle(X(300), GROUND, X(560), Y(420), X(560), GROUND);
    g.fillStyle(0x24563f).fillRect(X(0), Y(64), 62, GROUND - Y(64)).fillRect(X(60), ROOF + 8, 262, GROUND - ROOF);        // the hill the lake sits on
    g.fillStyle(0x1b4533).fillRect(X(300), ROOF + 8, 22, GROUND - ROOF);
    for (const [tx, ty] of [[40, 210], [120, 300], [220, 240], [80, 430], [190, 480], [250, 380]]) g.fillStyle(0x16382a).fillTriangle(X(tx) - 16, Y(ty) + 30, X(tx) + 16, Y(ty) + 30, X(tx), Y(ty) - 14);
    g.fillStyle(DUSK).fillRect(OX, GROUND, BW, BOT - GROUND);
    g.fillStyle(0x2c2755).fillRect(X(412), GROUND - 16, 148, 16);                                                        // the rise the village stands on
    g.fillStyle(0x1e6f8a).fillRect(X(322), GROUND - 5, 82, 5);                                                           // the stream
  }
  houseAt(k) { return [X(452 + 23 * k), GROUND - 26]; }

  // ----- the world -----
  drop(x, y, r = R * (0.9 + 0.2 * Math.random())) {
    const b = this.matter.add.circle(x, y, r, { friction: 0, frictionStatic: 0, frictionAir: 0, restitution: 0 });
    const d = this.goo ? r * 2 + 6 : r * 2 + 1.6;
    b.img = this.add.image(x, y, this.goo ? 'blob' : 'drop').setDisplaySize(d, d); this.water.add(b.img);
    this.drops.push(b); return b;
  }
  gone(b) { this.matter.world.remove(b); b.img.destroy(); b.gone = true; }
  box(x1, y1, x2, y2, col = STONE) {
    const b = this.matter.add.rectangle((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1, y2 - y1, { isStatic: true, friction: 0 });
    this.statics.push(b); if (col !== null) this.wallG.fillStyle(col).fillRect(x1, y1, x2 - x1, y2 - y1);
  }
  gap() { return this.S.bore * (this.S.noz || 0.55) * this.S.open; }
  tapY() { return FLOOR_Y[this.S.floor - 1]; }
  hub() { return [PX - 24, this.tapY() + 62]; }

  // the fixed parts follow what the player has set; `flush` takes away water that is now in the wrong place
  layout(flush) {
    const { S, st } = this, g = this.wallG;
    this.matter.world.remove(this.statics); this.statics = []; g.clear();
    if (st.kind === 'wire') {
      const { x1, y1, x2, y2, w } = TR;
      this.box(x1 - 8, y1 - 8, x2 + 8, y1, SOFT); this.box(x1 - 8, y2, x2 + 8, y2 + 8, SOFT); this.box(x1 - 8, y1, x1, y2, SOFT); this.box(x2, y1, x2 + 8, y2, SOFT);
      this.box(x1 + w, y1 + w, x2 - w, y2 - w, null);
      g.fillStyle(VOLT).fillRoundedRect(x1 + w + 12, Y(280), 40, 140, 8).fillRect(x1 + w + 24, Y(270), 16, 10);                 // the battery: + on top
      g.lineStyle(4, INK).lineBetween(x1 + w + 22, Y(300), x1 + w + 42, Y(300)).lineBetween(x1 + w + 32, Y(290), x1 + w + 32, Y(310)).lineBetween(x1 + w + 22, Y(400), x1 + w + 42, Y(400));
      if (S.rough) {                                                                                                           // the rough stretch, drawn as a zigzag
        g.fillStyle(OHM, 0.35).fillRect(ROUGH0 - S.rough, y2 - w, S.rough, w);
        g.lineStyle(4, OHM).beginPath(); g.moveTo(ROUGH0, y2 - w - 14);
        for (let x = ROUGH0 - 10, k = 0; x >= ROUGH0 - S.rough; x -= 10, k++) g.lineTo(x, y2 - w - 14 + (k % 2 ? 9 : -9));
        g.strokePath();
      }
      g.lineStyle(3, SOFT).lineBetween(BULB[0] - 12, BULB[1] + 28, BULB[0] - 12, TR.y1).lineBetween(BULB[0] + 12, BULB[1] + 28, BULB[0] + 12, TR.y1);
      return;
    }
    const y = this.tapY(), b = S.bore, gp = this.gap(), L = PX - b / 2, Rt = PX + b / 2;
    this.box(X(60), Y(15), X(70), Y(120)); this.box(X(390), Y(15), X(400), Y(120));
    this.box(X(60), ROOF, L, ROOF + 10); this.box(Rt, ROOF, X(400), ROOF + 10);
    this.box(L - 10, ROOF, L, y); this.box(Rt, ROOF, Rt + 10, y);
    this.box(L - 10, y - 5, PX - gp / 2, y + 5, OHM); this.box(PX + gp / 2, y - 5, Rt + 10, y + 5, OHM);
    if (!S.tap) this.box(PX - gp / 2 - 1, y - 4, PX + gp / 2 + 1, y + 4, OHM);
    this.box(X(0), GROUND, X(560), GROUND + 10, null); this.box(X(404), GROUND - 34, X(412), GROUND);
    if (st.loop) {                                       // a pond catches the water, and a pipe leads back up to the lake
      this.box(X(262), GROUND - 34, X(270), GROUND);
      g.lineStyle(10, 0x6f6a94).beginPath(); g.moveTo(X(426), GROUND - 12); g.lineTo(X(426), Y(4)); g.lineTo(X(384), Y(4)); g.lineTo(X(384), Y(26)); g.strokePath();
    }
    const ax = X(540);                                   // the fall from the lake to the mill, in amber
    g.lineStyle(4, VOLT).lineBetween(ax - 9, ROOF, ax + 9, ROOF).lineBetween(ax, ROOF, ax, y - 10).lineBetween(ax - 9, y, ax + 9, y);
    g.fillStyle(VOLT).fillTriangle(ax - 8, y - 12, ax + 8, y - 12, ax, y);
    const [hx, hy] = this.hub();                         // the wheel sits under the mouth of the pipe
    if (!this.wheel) {
      this.wheel = M.Body.create({ parts: [0, 1, 2].map(a => M.Bodies.rectangle(hx, hy, 78, 5, { angle: a * Math.PI / 3 })), frictionAir: 0, friction: 0, density: 0.01 });
      this.matter.world.add(this.wheel);
      this.pin = this.matter.add.worldConstraint(this.wheel, 0, 1, { pointA: { x: hx, y: hy } });
    }
    M.Body.setPosition(this.wheel, { x: hx, y: hy }); M.Body.setVelocity(this.wheel, { x: 0, y: 0 }); this.pin.pointA.x = hx; this.pin.pointA.y = hy;
    this.wheelG.setPosition(hx, hy);
    if (flush) for (const d of this.drops) if (!d.gone && d.position.y > (flush === 'pipe' ? ROOF : y - 6)) this.gone(d);
  }

  // ----- knobs that are dragged -----
  makeKnobs() {
    const defs = this.defs = {
      floor: { v: true, at: s => [PX + s.bore / 2 + 44, FLOOR_Y[s.floor - 1]], to: (x, y) => ({ floor: 1 + FLOOR_Y.reduce((b, f, k) => Math.abs(f - y) < Math.abs(FLOOR_Y[b] - y) ? k : b, 0) }), step: (s, d) => ({ floor: clamp(s.floor + d, 1, 5) }) },
      bore: { at: s => [PX + s.bore / 2 + 5, ROOF + 40], to: x => ({ bore: clamp(Math.round(x - PX - 5), 12, 20) * 2 }), step: (s, d) => ({ bore: clamp(s.bore + d * 4, 24, 40) }) },
      open: { at: s => [PX - s.bore / 2 - 66 + s.open * 40, FLOOR_Y[s.floor - 1]], to: (x, y, s) => ({ open: clamp(Math.round((x - (PX - s.bore / 2 - 66)) / 4) / 10, 0.5, 1) }), step: (s, d) => ({ open: clamp(Math.round((s.open + d * 0.1) * 10) / 10, 0.5, 1) }) },
      rough: { at: s => [ROUGH0 - s.rough, TR.y2 + 30], to: x => ({ rough: clamp(Math.round((ROUGH0 - x) / 20) * 20, 0, 300) }), step: (s, d) => ({ rough: clamp(s.rough - d * 20, 0, 300) }) },
    };
    this.knobs = this.st.can.map(k => {
      const d = defs[k], [x, y] = d.at(this.S), arrows = this.add.graphics().lineStyle(2.6, INK), tip = (a, b, c, e) => arrows.lineBetween(a, b, c, e);
      if (d.v) { tip(0, -9, 0, 9); tip(-5, -4, 0, -9); tip(5, -4, 0, -9); tip(-5, 4, 0, 9); tip(5, 4, 0, 9); }
      else { tip(-9, 0, 9, 0); tip(-4, -5, -9, 0); tip(-4, 5, -9, 0); tip(4, -5, 9, 0); tip(4, 5, 9, 0); }
      const c = this.add.container(x, y, [this.add.image(0, 0, 'knob'), arrows]).setDepth(6).setSize(76, 76).setInteractive({ useHandCursor: true, draggable: true });
      c.on(Phaser.Input.Events.DRAG, (p, dx, dy) => { this.unhint(); c.setScale(1.12); this.change(d.to(dx, dy, this.S)); });
      c.on(Phaser.Input.Events.DRAG_END, () => c.setScale(1));
      c.def = d; return c;
    });
    const nudge = dir => { const c = this.knobs[0]; if (c) { this.unhint(); this.change(c.def.step(this.S, dir)); } };
    this.input.keyboard.on('keydown-UP', () => nudge(1)); this.input.keyboard.on('keydown-RIGHT', () => nudge(1));
    this.input.keyboard.on('keydown-DOWN', () => nudge(-1)); this.input.keyboard.on('keydown-LEFT', () => nudge(-1));
  }
  // a hand that shows the knob can be dragged, until it is
  hint() {
    const c = this.knobs[0]; if (!c || this.hand) return;
    const v = c.def.v, h = this.hand = txt(this, c.x + (v ? 30 : 0), c.y + (v ? 0 : 34), '👆', 34, '#ffffff', { depth: 7 });
    this.handT = this.tweens.add({ targets: h, x: h.x + (v ? 0 : -46), y: h.y + (v ? 60 : 0), duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  unhint() { if (this.hand) { this.handT.stop(); this.hand.destroy(); this.hand = this.handT = null; } }
  change(c) {
    const { S, run } = this;
    if (this.asking || run.state === 'won' || Object.keys(c).every(k => c[k] === S[k])) return;
    Object.assign(S, c); beep(this, 300 + 40 * (S.floor || 0) + (S.bore || 0) * 4 + (S.rough || 0), 0.03, 'triangle', 0.03);
    if (this.st.kind === 'wire') { run.held = 0; this.layout(); }
    else { S.tap = false; run.state = 'ready'; run.held = 0; this.layout('bore' in c ? 'pipe' : true); this.tapB.label('▶'); }
    this.knobs.forEach(k => k.setPosition(...k.def.at(S)));
  }

  // ----- a guess before anything is tried: tap where you think it has to go, then how sure you are -----
  ask() {
    const { st } = this, made = [];
    this.asking = true;
    made.push(this.add.rectangle(VW / 2, VH / 2, VW, VH, 0x0a0f22, 0.45).setDepth(28).setInteractive());
    made.push(this.add.rectangle(VW / 2, 112, 330, 84, NAVY).setDepth(29));
    const cap = txt(this, VW / 2, 112, 'Your guess?', 30, '#ffffff', { serif: true, bold: true, depth: 30 }); made.push(cap);
    const sure = a => {
      made.splice(3).forEach(o => o.destroy()); cap.setText('How sure?');
      ['🤔', '🙂', '😎'].forEach((f, k) => made.push(button(this, VW / 2 + (k - 1) * 130, VH / 2, 100, 100, f, () => this.time.delayedCall(120, () => {
        made.forEach(o => o.destroy()); this.guess = { a, sure: k }; this.asking = false; this.hint();
      }), { fill: PAPER, size: 46, depth: 30 })));
    };
    const pick = (x, y, label, k, size = 30) => { const b = button(this, x, y, 64, 64, label, () => this.time.delayedCall(120, () => sure(k)), { fill: VOLT, size, depth: 30 }); this.tweens.add({ targets: b, scale: 1.15, duration: 600, yoyo: true, repeat: -1, delay: k * 150 }); made.push(b); };
    if (st.guess) st.guess.forEach((s, k) => { const [x, y] = this.defs[st.can[0]].at({ ...this.S, ...s }); pick(x, y, '?', k); });
    else { pick(VW / 2 - 90, VH / 2, '💡', 0, 34); pick(VW / 2 + 90, VH / 2, '🌑', 1, 34); }      // will the village stay lit, or go dark?
  }

  // ----- buttons -----
  tap() {
    const { S, run, st } = this;
    if (this.asking || st.kind === 'wire' || run.state === 'won') return;
    S.tap = !S.tap;
    if (S.tap) { this.tries++; run.state = 'running'; run.held = 0; run.since = 0; }
    beep(this, S.tap ? 660 : 330, 0.12, 'sine', 0.06, S.tap ? 1.4 : 0.7);
    this.layout(); this.tapB.label(S.tap ? '■' : '▶');
  }
  pump() { if (this.asking || !this.run.dry || this.run.state === 'won') return; this.S.pump = !this.S.pump; beep(this, 180, 0.25, 'sawtooth', 0.04, 1.6); }

  // ----- one sixtieth of a second -----
  tick() {
    const { S, st, run } = this, dt = 1 / 60;
    if (this.asking) return;
    if (st.kind === 'wire') {
      const { x1, y1, x2, y2, w } = TR; let crossed = 0;
      for (let k = 0; k < 2; k++) {
        for (const d of this.drops) {                 // the battery's push is felt all along the wire; the rough stretch drags
          const { x, y } = d.position, f = 0.0004 * d.mass; d.px = x;
          d.frictionAir = y > y2 - w && x < ROUGH0 && x > ROUGH0 - S.rough ? 0.3 : 0.004;
          if (y < y1 + w && x < x2 - w) M.Body.applyForce(d, d.position, { x: f, y: 0 });
          else if (x > x2 - w && y < y2 - w) M.Body.applyForce(d, d.position, { x: 0, y: f });
          else if (y > y2 - w && x > x1 + w) M.Body.applyForce(d, d.position, { x: -f, y: 0 });
          else M.Body.applyForce(d, d.position, { x: 0, y: -f });
        }
        this.matter.step(1000 / 120);
        for (const d of this.drops) if (d.position.y < y1 + w && d.px < BULB[0] && d.position.x >= BULB[0]) crossed++;
      }
      run.flow += (crossed / dt - run.flow) * dt * 1.1; run.t += dt;
      run.pw = run.t < 1.5 ? 0 : run.flow / st.ref;
    } else {
      let tank = 0; const line = this.tapY() + 8;
      for (const d of this.drops) {
        const p = d.position; d.py = p.y;
        if (p.y < ROOF) tank++;
        else if (p.x < X(-20) || p.x > X(580) || p.y > BOT + 20) this.gone(d);
        else if (!st.loop && p.y > GROUND - 7) { if (Math.random() < 0.25) this.splash.emitParticleAt(p.x, GROUND - 6, 1); this.gone(d); }
      }
      if (!st.loop) for (let k = 0; k < 6 && tank + k < 440; k++) this.drop(X(85) + Math.random() * 290, Y(24) + Math.random() * 8);
      if (S.pump) {                                    // the pump lifts what lies in the pond back to the lake
        let lift = 2;
        for (const d of this.drops) if (lift && !d.gone && d.position.y > GROUND - 30 && d.speed < 1.5) {
          M.Body.setPosition(d, { x: X(250) + Math.random() * 120, y: Y(30) }); M.Body.setVelocity(d, { x: 0, y: 1 }); lift--;
        }
      }
      this.drops = this.drops.filter(d => !d.gone);
      M.Body.setAngularVelocity(this.wheel, run.spin); this.matter.step(1000 / 120);
      M.Body.setAngularVelocity(this.wheel, run.spin); this.matter.step(1000 / 120);
      let e = 0;                                       // the power in the water: how much passes the mouth of the pipe × how fast it goes
      for (const d of this.drops) if (d.py < line && d.position.y >= line) e += d.velocity.y * d.velocity.y;
      run.raw += (e * 60 - run.raw) * dt * 1.2; run.t += dt;
      run.pw = run.raw / st.ref;
      run.spin += (Math.max(S.tap ? 0.014 : 0, 0.05 * clamp(run.pw, 0, 1.7)) - run.spin) * dt * 3;   // the wheel turns with the power, and never blocks the pipe
    }
    if (run.state === 'won') return;
    const over = run.pw > (st.over || Infinity), full = run.pw >= 1 && !over;
    run.since = (run.since || 0) + dt;                // the first splash when the gate opens doesn't count
    if (st.kind === 'water' && over && run.state === 'running' && run.since > 2 && (run.pop += dt) > 0.7) return this.blow();
    if (!over) run.pop = 0;
    if (st.loop) {                                     // the lake runs dry, and then a pump is offered
      if (run.pw >= 1) run.was = true;
      run.low = run.pw < 0.6 ? run.low + dt : 0;
      if (run.was && run.low > 1.2 && !run.dry) { run.dry = true; this.pumpB.setVisible(true); this.tweens.add({ targets: this.pumpB, scale: 1.2, duration: 500, yoyo: true, repeat: -1 }); beep(this, 200, 0.3, 'sine', 0.05, 0.6); }
      run.held = full && S.pump ? run.held + dt : Math.max(0, run.held - 2 * dt);
    } else run.held = full ? run.held + dt : Math.max(0, run.held - 2 * dt);
    if (run.held >= st.hold) this.win();
  }
  // too much: the bulbs pop, and the water is shut off
  blow() {
    const { S, run } = this;
    run.pop = 0; run.state = 'ready'; run.flash = 40; S.tap = false; this.layout(); this.tapB.label('▶');
    this.cameras.main.shake(260, 0.008); this.cameras.main.flash(120, 255, 255, 255); beep(this, 900, 0.08, 'square', 0.06); beep(this, 140, 0.35, 'sawtooth', 0.06, 0.5);
    for (let k = 0; k < 5; k++) this.splash.emitParticleAt(...this.houseAt(k), 6);
  }

  update(time, delta) {
    this.acc = Math.min(this.acc + delta, 50);
    while (this.acc >= 1000 / 60) { this.acc -= 1000 / 60; this.tick(); }
    for (const d of this.drops) d.img.setPosition(d.position.x, d.position.y);
    const { st, run, S } = this, g = this.live, h = this.hud; g.clear(); h.clear();
    const over = run.pw > (st.over || Infinity) || run.flash > 0, lit = over ? 5 : clamp(Math.floor(run.pw * 5 + 0.02), 0, 5), state = over ? 2 : 1;
    if (run.flash > 0) run.flash--;
    // the goal, in pictures: five houses to light, and a bar that fills while they all stay lit
    for (let k = 0; k < 5; k++) house(h, VW / 2 + (k - 2) * 66, 112, 1.7, k < lit ? state : 0, 0x4b4380);
    h.fillStyle(0x2a2350).fillRoundedRect(VW / 2 - 160, 150, 320, 8, 4);
    if (run.held > 0) h.fillStyle(GREEN).fillRoundedRect(VW / 2 - 160, 150, Math.max(8, 320 * clamp(run.held / st.hold, 0, 1)), 8, 4);
    for (let k = 0; k < STAGES.length; k++) h.fillStyle(k === this.i ? VOLT : k < save.done ? GREEN : 0x4b4380).fillCircle(VW / 2 + (k - 2) * 22, 42, k === this.i ? 8 : 5);
    if (st.kind === 'wire') {
      const b = clamp(run.pw, 0, 2.6);
      this.glow.setAlpha(clamp(b * 0.6, 0, 1)).setScale(0.45 + b * 0.5);
      // the lane under the street lamp: the lamp's light falls on it, and the windows light with it
      const l = this.lane, { x1, y1, x2, y2, w } = TR, top = y1 + w, lane = y2 - w - 38, cx = BULB[0], warm = over ? 0xffffff : LIT;
      l.clear(); l.fillStyle(0x1c1a44).fillRect(x1 + w, top, x2 - x1 - 2 * w, y2 - y1 - 2 * w);
      for (let k = 0; k < 14; k++) l.fillStyle(0xffffff, 0.5).fillCircle(x1 + w + 14 + (k * 97) % (x2 - x1 - 2 * w - 28), top + 10 + (k * 53) % 150, 1.2);
      l.fillStyle(0x2a2350).fillTriangle(X(150), lane, X(330), Y(330), X(468), lane);
      if (b > 0.08) {
        l.fillStyle(warm, clamp(b * 0.16, 0, 0.4)).fillTriangle(cx, top, cx - 130, lane, cx + 130, lane);
        l.fillStyle(warm, clamp(b * 0.3, 0, 0.7)).fillEllipse(cx, lane + 6, 260, 16);
      }
      l.fillStyle(0x15122e).fillRect(x1 + w, lane, x2 - x1 - 2 * w, 38);
      l.fillStyle(0x6f6a94).fillRect(cx - 3, top, 6, lane - top).fillRect(cx - 9, lane - 8, 18, 8);          // the lamp post
      [185, 232, 328, 375, 425].forEach((hx, k) => { if (k < lit) l.fillStyle(warm, 0.25).fillCircle(X(hx), lane - 16, 24); house(l, X(hx), lane - 18, 1.8, k < lit ? state : 0, 0x3d3566, 0x4b4380); });
      g.fillStyle(b > 0.15 ? (over ? 0xffffff : 0xffe27a) : 0x56608a).fillCircle(BULB[0], BULB[1], 30); g.lineStyle(3, 0xffffff).strokeCircle(BULB[0], BULB[1], 30);
      g.fillStyle(0x6f6a94).fillTriangle(cx - 44, BULB[1] - 22, cx + 44, BULB[1] - 22, cx, BULB[1] - 50).fillRect(cx - 44, BULB[1] - 24, 88, 6);   // the lamp's hood
      return;
    }
    this.wheelG.setRotation(this.wheel.angle);
    const pouring = (S.tap || S.pump) && run.state !== 'won'; this.pour(pouring);
    // the village, and the cable from the mill; what runs along the cable is what lights the windows
    const [hx, hy] = this.hub(), cable = [[hx, hy], [hx, hy - 52], [X(426), hy - 52], [X(440), GROUND - 52], [X(552), GROUND - 52]];
    g.lineStyle(2.5, 0xb9b2e0, 0.9).beginPath(); g.moveTo(...cable[0]); cable.slice(1).forEach(p => g.lineTo(...p)); g.strokePath();
    for (let k = 0; k < 5; k++) {
      const [x, y] = this.houseAt(k); g.lineStyle(2, 0xb9b2e0, 0.9).lineBetween(x, GROUND - 52, x, y - 18);
      if (k < lit) g.fillStyle(over ? 0xffffff : LIT, 0.28).fillCircle(x, y + 1, 15);
      house(g, x, y, 1, k < lit ? state : 0);
    }
    if (run.pw > 0.08) {                                  // dots run along the cable, faster for more power
      this.phase = (this.phase + delta * 0.05 * clamp(run.pw, 0.2, 1.7)) % 26;
      g.fillStyle(0x8fe9ff);
      for (let k = 0; k < cable.length - 1; k++) { const [a, b] = cable[k], [c, d] = cable[k + 1], len = Math.hypot(c - a, d - b); for (let s = this.phase; s < len; s += 26) g.fillCircle(a + (c - a) * s / len, b + (d - b) * s / len, 2.6); }
    }
    if (st.loop && S.pump) { g.fillStyle(0x8fe9ff); const p = (time * 0.06) % 22; for (let y = GROUND - 20 - p; y > Y(8); y -= 22) g.fillCircle(X(426), y, 3.2); }
  }

  // the sound of water: hissing noise, louder while it pours
  pour(on) {
    const ctx = this.sound.context; if (!ctx || ctx.state !== 'running') return;
    if (!this.noise) {
      if (!on) return;
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.5; g.gain.value = 0;
      src.connect(bp).connect(g).connect(ctx.destination); src.start(); this.noise = { src, g };
    }
    this.noise.g.gain.setTargetAtTime(on && !save.mute ? 0.05 : 0, ctx.currentTime, 0.12);
  }

  // ----- the end of a stage -----
  win() {
    const { st, run } = this;
    run.state = 'won'; this.unhint();
    this.stars = st.loop ? (run.t < 50 ? 3 : run.t < 80 ? 2 : 1) : st.kind === 'wire' ? (run.t < 25 ? 3 : run.t < 50 ? 2 : 1) : Math.max(1, 4 - this.tries);
    save.done = Math.max(save.done, this.i + 1); save.stars[this.i] = Math.max(save.stars[this.i] || 0, this.stars); save.seen[this.i] = save.seen[this.i] || { at: today(), step: 0 }; keep();
    tune(this, [523, 659, 784, 1047]); this.cameras.main.flash(180, 255, 240, 200);
    const [cx, cy] = st.kind === 'wire' ? BULB : this.houseAt(2);
    this.add.particles(cx, cy, 'spark', { speed: { min: 140, max: 420 }, angle: { min: 200, max: 340 }, lifespan: 1100, gravityY: 600, scale: { start: 0.7, end: 0 }, tint: [VOLT, AMP, OHM, GREEN, 0xffffff], emitting: false }).setDepth(15).explode(70);
    this.time.delayedCall(900, () => this.card());
  }
  card() {
    const { st } = this, last = this.i + 1 >= STAGES.length, w = 480, h = 470;
    const gs = this.guess, right = gs && (st.guess ? st.good({ ...this.S, ...st.guess[gs.a] }) : gs.a === 1);
    const shade = this.add.rectangle(VW / 2, VH / 2, VW, VH, 0x0a0f22, 0).setDepth(19).setInteractive();
    this.tweens.add({ targets: shade, fillAlpha: 0.6, duration: 250 });
    const g = this.add.graphics(); g.fillStyle(PAPER).fillRoundedRect(-w / 2, -h / 2, w, h, 26); g.lineStyle(5, VOLT).strokeRoundedRect(-w / 2, -h / 2, w, h, 26);
    if (st.pair) { icon(g, st.pair[0], -90, -70); icon(g, st.pair[1], 90, -70); }
    const next = () => this.scene.start(last ? 'map' : 'level', { i: this.i + 1 });
    const parts = [g,
      st.pair ? txt(this, 0, -70, '=', 40, hex(INK), { bold: true, depth: 0 }) : txt(this, 0, -70, '⚡', 54, hex(VOLT), { depth: 0 }),
      txt(this, 0, 14, st.word, 54, hex(INK), { serif: true, bold: true, depth: 0 }),
      txt(this, 0, 68, st.found, 18, '#6a7183', { wrap: w - 60, depth: 0 }),
      txt(this, 0, 112, gs ? `Your guess ${right ? '✓' : '≠'}  ${['🤔', '🙂', '😎'][gs.sure]}` : '', 18, right ? hex(GREEN) : '#9a6a00', { bold: true, depth: 0 }),
      button(this, last ? 0 : 80, 176, last ? 180 : 180, 70, last ? '★' : '▶', next, { fill: INK, ink: '#ffffff', size: 32, depth: 0 }),
    ];
    if (!last) parts.push(button(this, -110, 176, 110, 70, '☰', () => this.scene.start('map'), { fill: 0xe3dcc8, size: 28, depth: 0 }));
    for (let k = 0; k < 3; k++) {
      const on = k < this.stars, star = this.add.image((k - 1) * 70, -176 - (k === 1 ? 10 : 0), 'star').setTint(on ? VOLT : 0xd9d2bf).setScale(on ? 0 : 1);
      parts.push(star);
      if (on) this.tweens.add({ targets: star, scale: 1.15, duration: 320, delay: 600 + k * 260, ease: 'Back.out', onStart: () => beep(this, 700 + k * 180, 0.12, 'triangle', 0.07) });
    }
    const c = this.add.container(VW / 2, VH + h, parts).setDepth(20);
    this.tweens.add({ targets: c, y: VH / 2 + 20, duration: 520, ease: 'Back.out' });
    this.input.keyboard.once('keydown-ENTER', next);
  }
}

// a point on the loop of wire, u from 0 to 1 clockwise from the top left; off = how far across the wire
function along(u, off = 0) {
  const { x1, y1, x2, y2, w } = TR, a = x1 + w * (0.5 + off), b = y1 + w * (0.5 + off), c = x2 - w * (0.5 + off), d = y2 - w * (0.5 + off), lw = c - a, lh = d - b;
  let s = u * 2 * (lw + lh);
  if (s < lw) return [a + s, b]; s -= lw;
  if (s < lh) return [c, b + s]; s -= lh;
  if (s < lw) return [c - s, d]; s -= lw;
  return [a, d - s];
}

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: NAVY,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: VW * F, height: VH * F },
  physics: { default: 'matter', matter: { autoUpdate: false, gravity: { x: 0, y: 0.3 }, positionIterations: 8, velocityIterations: 6 } },
  scene: [Boot, Title, StageMap, Level],
});
window.__game = { game, save, get level() { return game.scene.getScene('level'); }, go: i => game.scene.getScenes(true).forEach(s => s.scene.start('level', { i })) };
