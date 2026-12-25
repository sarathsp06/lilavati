// Regression to the mean: a hundred players, each season's score = hidden skill + fresh luck. The ten best of
// season 1 fall back in season 2 and the ten worst rise, with no change in skill.
// Maths: pkg/lilavati.js (regression.rs). Play: season 1 joined to season 2 by lines, and a scatter. Steps, from the
// reader's players and luck: skill + luck as stacked bars, the top 10 split into skill and luck, the luck taken away
// and handed out fresh (Back/Next), how much of the lead is kept for each amount of luck (= r), Galton's 1886
// heights, and praise versus scolding for cadets. Going further: expected = mean + r × (x − mean) on the scatter.
import init, { rtm_players, rtm_scores, rtm_rank, rtm_mean, rtm_corr, rtm_line, rtm_expect, rtm_galton } from '../pkg/lilavati.js';
import { share, nums } from '../together/share.js';
import { predictGate, fadedProblem, modeToggle, exitTicket } from '../learn/learn.js';
import { BANK } from './bank.js';

await init();
const $ = id => document.getElementById(id);
const TOP = '#ea580c', BOT = '#2563eb', SKILL = '#94a3b8', SKILLD = '#64748b', GOOD = '#16a34a', BAD = '#dc2626';
const INK = '#1c1917', INK2 = '#57534e', LINE = '#d6d3d1', MID = 'rgba(87,83,78,.22)';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const lerp = (a, b, t) => a + (b - a) * t;
const arr = a => Array.from(a);
const f1 = v => Number.isFinite(v) ? v.toFixed(1) : '–';
const sg = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
const pc = v => `${Math.round(v * 100) < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))} %`;
const N = 100, K = 10, MEAN = 50, SD = 10, PLAYERS = 70;  // a crowd whose seasons correlate close to 1 − luck, so the default picture is typical
const ord = k => { const s = ['th', 'st', 'nd', 'rd'], v = k % 100; return k + (s[(v - 20) % 10] || s[v] || s[0]); };

// ---------- drawing helpers ----------
function fig(id) {
  const e = $(id), g = e.getContext('2d'), w = e.width, h = e.height;
  g.clearRect(0, 0, w, h);
  const z = clamp(0.75 * w / (e.clientWidth || w), 1, 1.9);
  return [g, w, h, z];
}
function text(g, s, x, y, col, size, z, weight = 600, align = 'left') {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left';
}
function tag(g, s, x, y, col, size, z, align = 'left', weight = 600) {
  g.font = `${weight} ${Math.round(size * z)}px system-ui`;
  const w = g.measureText(s).width, lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(lx - 3, y - size * z, w + 6, size * z * 1.32);
  text(g, s, x, y, col, size, z, weight, align);
}
const textW = (g, s, size, z, weight = 600) => { g.font = `${weight} ${Math.round(size * z)}px system-ui`; return g.measureText(s).width; };
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function seg(g, x0, y0, x1, y1, col, lw = 1.5, dash = null) {
  g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); if (dash) g.setLineDash([]);
}
// a filled bar between two values along one direction, drawn as a rectangle from a to b
function hbar(g, a, b, y, h, col) { g.fillStyle = col; g.fillRect(Math.min(a, b), y, Math.abs(b - a), h); }
function vbar(g, x, w, a, b, col) { g.fillStyle = col; g.fillRect(x, Math.min(a, b), w, Math.abs(b - a)); }
const avg = (v, ix) => rtm_mean(Float64Array.from(ix, i => v[i]));

// ---------- the reader's players ----------
let luck = 0.5, seasons = 1, showSkill = false;
let skill, s1, s2, top, bot, r;
const zPlayers = arr(rtm_players(N, PLAYERS));
function crowd(l, seed = seasons, n = N, pseed = PLAYERS) {
  const zp = n === N && pseed === PLAYERS ? zPlayers : arr(rtm_players(n, pseed)), zs = arr(rtm_players(n, 7919 * seed + 13));
  const z = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) { z[3 * i] = zp[3 * i]; z[3 * i + 1] = zs[3 * i + 1]; z[3 * i + 2] = zs[3 * i + 2]; }
  const s = arr(rtm_scores(z, l, MEAN, SD)), a = [], b = [], c = [];
  for (let i = 0; i < n; i++) { a.push(s[3 * i]); b.push(s[3 * i + 1]); c.push(s[3 * i + 2]); }
  const f = Float64Array.from(b);
  return { skill: a, s1: b, s2: c, top: arr(rtm_rank(f, K, true)), bot: arr(rtm_rank(f, K, false)), r: rtm_corr(f, Float64Array.from(c)) };
}
function read() {
  luck = clamp(Math.round(+$('luck').value) / 100, 0, 1);
  showSkill = $('showSkill').checked;
  ({ skill, s1, s2, top, bot, r } = crowd(luck));
}

// ---------- Play ----------
const CYCLE = 9;
const phaseU = sec => still ? 1 : ease(((sec % CYCLE) - 1.2) / 2.6);
function drawStage(sec = performance.now() / 1000) {
  const [g, , , z] = fig('stage'), u = phaseU(sec), narrow = z > 1.35;   // on a phone the text is twice as big: shorter labels
  const lo = 15, hi = 85, YT = 104, YB = 560, Y = v => YB - (clamp(v, lo, hi) - lo) / (hi - lo) * (YB - YT);
  const A1 = narrow ? 110 : 120, A2 = narrow ? 390 : 420, AM = (A1 + A2) / 2;
  // axes and the average
  text(g, 'score', 14, 40, INK2, 14, z, 600);
  const gm = [avg(s1, top), avg(s1, bot)];
  for (const v of [20, 35, 50, 65, 80]) { if (gm.some(m => Math.abs(m - v) < 4.5)) continue; text(g, String(v), 46, Y(v) + 5, INK2, 13, z, 600, 'right'); seg(g, 52, Y(v), 60, Y(v), LINE, 1.5); }
  seg(g, A1, Y(50), A2, Y(50), 'rgba(28,25,23,.35)', 1.5, [6, 5]);
  for (const [x, s] of [[A1, 'Season 1'], [A2, 'Season 2']]) { seg(g, x, YT - 10, x, YB + 6, LINE, 2); text(g, s, x, 84, INK, 17, z, 700, 'center'); }
  if (showSkill) { seg(g, AM, YT - 10, AM, YB + 6, 'rgba(100,116,139,.45)', 2, [3, 4]); text(g, 'Skill', AM, 84, SKILLD, 15, z, 700, 'center'); }
  // a player's line, grown to u of the way from season 1 to season 2 (through the skill line if shown)
  const path = (i, col, lw) => {
    const y1 = Y(s1[i]), y2 = Y(s2[i]), ym = Y(skill[i]);
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(A1, y1);
    let x, y;
    if (showSkill) {
      const a = clamp(u * 2), b = clamp(u * 2 - 1);
      x = lerp(A1, AM, a); y = lerp(y1, ym, a); g.lineTo(x, y);
      if (b > 0) { x = lerp(AM, A2, b); y = lerp(ym, y2, b); g.lineTo(x, y); }
    } else { x = lerp(A1, A2, u); y = lerp(y1, y2, u); g.lineTo(x, y); }
    g.stroke();
    return [x, y];
  };
  const group = new Set([...top, ...bot]);
  for (let i = 0; i < N; i++) if (!group.has(i)) { const [x, y] = path(i, MID, 1.2); dot(g, A1, Y(s1[i]), 3, 'rgba(87,83,78,.5)'); if (u > 0) dot(g, x, y, 3, 'rgba(87,83,78,.5)'); }
  for (const [ix, col] of [[top, TOP], [bot, BOT]]) for (const i of ix) {
    const [x, y] = path(i, col + 'b0', 2); dot(g, A1, Y(s1[i]), 4, col); if (u > 0) dot(g, x, y, 4, col);
    if (showSkill) dot(g, AM, Y(skill[i]), 2.5, '#fff');
  }
  // the groups' averages: a thick mark on each axis with its number
  const labs = [{ y: Y(50), s: narrow ? 'avg' : 'average 50', col: INK2, size: 14, wt: 600 }];
  for (const [ix, col, name] of [[top, TOP, 'top 10'], [bot, BOT, 'bottom 10']]) {
    const m1 = avg(s1, ix), m2 = avg(s2, ix);
    seg(g, A1 - 16, Y(m1), A1 + 16, Y(m1), col, 5);
    text(g, f1(m1), A1 - 22, Y(m1) + 6, col, 16, z, 800, 'right');
    if (showSkill && u >= 0.5) seg(g, AM - 14, Y(avg(skill, ix)), AM + 14, Y(avg(skill, ix)), col, 5);
    if (u >= 1) {
      seg(g, A2 - 16, Y(m2), A2 + 16, Y(m2), col, 5);
      labs.push({ y: Y(m2), s: narrow ? f1(m2) : `${name}: ${f1(m2)}`, col, size: 16, wt: 800 });
    }
  }
  // the labels beside season 2, pushed apart so they never overlap (top 10 above, bottom 10 below the average)
  labs.sort((a, b) => a.y - b.y);
  const gap = 19 * z;
  for (let k = 1; k < labs.length; k++) labs[k].y = Math.max(labs[k].y, labs[k - 1].y + gap);
  for (let k = labs.length - 2; k >= 0; k--) labs[k].y = Math.min(labs[k].y, labs[k + 1].y - gap);
  for (const o of labs) tag(g, o.s, A2 + 22, o.y + 6, o.col, o.size, z, 'left', o.wt);
  // the scatter: season 1 across, season 2 up; every dot starts on the "same score again" line and drops to its season 2
  const X0 = narrow ? 560 : 590, X1 = 880, SY0 = 110, SY1 = narrow ? 430 : 400, SX = v => X0 + (clamp(v, lo, hi) - lo) / (hi - lo) * (X1 - X0), SYv = v => SY1 - (clamp(v, lo, hi) - lo) / (hi - lo) * (SY1 - SY0);
  g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(X0, SY0, X1 - X0, SY1 - SY0);
  seg(g, SX(lo), SYv(lo), SX(hi), SYv(hi), 'rgba(28,25,23,.4)', 1.5, [6, 5]);
  tag(g, 'same score again', X1 - 6, SY0 + 20, INK2, 13, z, 'right');
  for (const v of [20, 50, 80]) { text(g, String(v), SX(v), SY1 + 18, INK2, 13, z, 600, 'center'); if (v > 20) text(g, String(v), X0 - 6, SYv(v) + 5, INK2, 13, z, 600, 'right'); }
  text(g, 'season 1 →', (X0 + X1) / 2, SY1 + 40, INK, 14, z, 700, 'center');
  text(g, '↑ season 2', X0 - 30, SY0 - 14, INK, 14, z, 700);
  for (let i = 0; i < N; i++) if (!group.has(i)) dot(g, SX(s1[i]), SYv(lerp(s1[i], s2[i], u)), 3, 'rgba(87,83,78,.45)');
  for (const [ix, col] of [[top, TOP], [bot, BOT]]) for (const i of ix) dot(g, SX(s1[i]), SYv(lerp(s1[i], s2[i], u)), 4.5, col);
  // the result, large
  const t1 = avg(s1, top), t2 = avg(s2, top), b1 = avg(s1, bot), b2 = avg(s2, bot);
  if (u >= 1) {
    text(g, `top 10: ${f1(t1)} → ${f1(t2)}`, X0 - 30, narrow ? 512 : 482, TOP, 19, z, 800);
    text(g, `bottom 10: ${f1(b1)} → ${f1(b2)}`, X0 - 30, narrow ? 550 : 516, BOT, 19, z, 800);
    text(g, `luck ${pc(luck)}, skill unchanged`, X0 - 30, narrow ? 584 : 548, INK2, 15, z, 600);
  } else text(g, 'season 2 is being played…', X0 - 30, narrow ? 512 : 482, INK2, 16, z, 600);
}
function panel() {
  $('lVal').textContent = pc(luck);
  const cells = { t: top, b: bot, a: [...Array(N).keys()] };
  for (const [k, ix] of Object.entries(cells)) { $(k + '1').textContent = f1(avg(s1, ix)); $(k + '2').textContent = f1(avg(s2, ix)); $(k + 's').textContent = f1(avg(skill, ix)); }
  $('rVal').textContent = r.toFixed(2);
  const D = avg(s1, top) - MEAN, d = avg(s2, top) - MEAN;
  $('kept').innerHTML = `The top 10 were <b>${f1(D)}</b> points above average in season 1 and <b>${f1(d)}</b> in season 2: they kept <b>${pc(D > 0 ? d / D : 0)}</b> of their lead.`;
  $('say').innerHTML = luck === 0 ? 'No luck: each score is pure skill, so season 2 is the same as season 1.'
    : `The best 10 of season 1 averaged <b>${f1(avg(s1, top))}</b>; the same players averaged <b>${f1(avg(s2, top))}</b> in season 2.`;
  $('f2').textContent = `r = (spread of skill)² ÷ (spread of score)² = ${f1(SD * Math.sqrt(1 - luck))}² ÷ ${SD}² = ${(1 - luck).toFixed(2)}   (your players: r = ${r.toFixed(2)})`;
  const x = avg(s1, top);
  $('f3').textContent = `expected next = 50 + ${r.toFixed(2)} × (${f1(x)} − 50) = ${f1(rtm_expect(MEAN, r, x))}   (top 10 actually: ${f1(avg(s2, top))})`;
}

// ---------- step 1: a score is skill plus luck ----------
function ex1(sec) {
  const [g, w, , z] = fig('ex1');
  const order = arr(rtm_rank(Float64Array.from(s1), N, true)), ranks = [0, 24, 49, 74, 99], pick = ranks.map(k => order[k]);
  const T = still ? 99 : sec % 9;
  const X0 = 330, maxDev = Math.max(12, ...pick.map(i => Math.max(Math.abs(s1[i] - MEAN), Math.abs(skill[i] - MEAN)))) * 1.08, k = 270 / maxDev, X = v => X0 + (v - MEAN) * k;
  text(g, 'Five of your players in season 1', 12, 28, INK, 17, z, 700);
  const lg = [[SKILL, 'skill'], [GOOD, 'good luck'], [BAD, 'bad luck']];
  let lx = 12; for (const [c, s] of lg) { g.fillStyle = c; g.fillRect(lx, 44, 16, 12); text(g, s, lx + 22, 55, INK2, 14, z, 600); lx += 30 + textW(g, s, 14, z) + 18; }
  seg(g, X0, 70, X0, 392, 'rgba(28,25,23,.45)', 1.5, [5, 4]);
  tag(g, 'average 50', X0 + 6, 82, INK2, 13, z);
  pick.forEach((i, j) => {
    const y0 = 96 + j * 60, a = still ? 1 : ease((T - j * 0.35) / 0.8), b = still ? 1 : ease((T - 2 - j * 0.35) / 0.8);
    const sk = skill[i], sc = s1[i], lu = sc - sk;
    text(g, j === 0 ? 'best' : j === 4 ? 'worst' : `${ord(ranks[j] + 1)}`, 12, y0 + 34, INK, 15, z, 700);
    const xs = lerp(X0, X(sk), a), xe = lerp(X(sk), X(sc), b);
    hbar(g, X0, xs, y0 + 20, 20, SKILL);
    if (b > 0 && Math.abs(lu) > 0.05) {
      // luck is a thinner bar laid on from the end of the skill, so skill stays visible where luck runs back over it
      hbar(g, X(sk), xe, y0 + 24, 12, lu > 0 ? GOOD : BAD);
    }
    if (b >= 1) {
      seg(g, X(sc), y0 + 14, X(sc), y0 + 46, INK, 3);
      const s = `${f1(sk)} ${lu >= 0 ? '+' : '−'} ${f1(Math.abs(lu))} = ${f1(sc)}`;
      const right = X(sc) > X0;
      // the sum sits on the side away from the bars, so it never covers them
      const tx = right ? Math.min(X(Math.min(sk, sc)) - 8, X0 - 8) : Math.max(X(Math.max(sk, sc)) + 8, X0 + 8);
      tag(g, s, tx, y0 + 36, INK, 14, z, right ? 'right' : 'left', 700);
    } else if (a >= 1) tag(g, `skill ${f1(sk)}`, X(sk) > X0 ? X0 - 8 : X0 + 8, y0 + 36, SKILLD, 14, z, X(sk) > X0 ? 'right' : 'left');
  });
  text(g, 'skill + luck = score', w - 12, 28, INK2, 14, z, 600, 'right');
  const best = pick[0];
  $('cap1').textContent = luck === 0
    ? 'With luck at 0 % there is no luck at all: each bar is pure skill, and the score is the skill.'
    : `Your best player of season 1 scored ${f1(s1[best])}: skill ${f1(skill[best])} plus luck ${sg(s1[best] - skill[best])}. The black mark is the score; the grey bar is skill, the green or red piece the luck that season.`;
}

// ---------- steps 2 and 3: the top 10 as skill + luck bars ----------
// stage 0: season 1; stage 1: luck taken away; stage 2: fresh luck, season 2. tr is how far into the stage (0 to 1).
function topBars(id, stage, tr, sec) {
  const [g, w, , z] = fig(id);
  const ix = top, sk = ix.map(i => skill[i]), a = ix.map(i => s1[i]), b = ix.map(i => s2[i]);
  const ms = rtm_mean(Float64Array.from(sk)), ma = rtm_mean(Float64Array.from(a)), mb = rtm_mean(Float64Array.from(b));
  const all = [...sk, ...a, ...b, MEAN];
  const lo = Math.min(...all) - 2, hi = Math.max(...all) + 3, YT = 128, YB = 340, Y = v => YB - (v - lo) / (hi - lo) * (YB - YT);
  const base = Y(MEAN), L = 58, bw = 38, gap = 4, SX = L + K * (bw + gap) + 30, sw = 64;
  // axis: points from the average
  for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) { text(g, String(v), L - 10, Y(v) + 5, INK2, 13, z, 600, 'right'); seg(g, L - 6, Y(v), L, Y(v), LINE); }
  seg(g, L, base, SX + sw + 8, base, 'rgba(28,25,23,.45)', 1.5, [5, 4]);
  text(g, 'score (dashed: the average, 50)', 8, YT - 14, INK2, 13, z, 600);
  const bars = [];
  ix.forEach((i, j) => {
    const x = L + 6 + j * (bw + gap), appear = id === 'ex2' && !still ? ease(((sec % 10) - j * 0.18) / 0.6) : 1;
    if (appear <= 0) return;
    const skH = lerp(MEAN, sk[j], appear);
    vbar(g, x, bw, base, Y(skH), SKILL);
    // which luck is on the bar, and how far it has come in
    let lu = 0, alpha = 1, lift = 0;
    if (stage === 0) { lu = a[j] - sk[j]; alpha = id === 'ex2' && !still ? ease(((sec % 10) - 2.2 - j * 0.12) / 0.5) : 1; }
    else if (stage === 1) { lu = a[j] - sk[j]; alpha = 1 - tr; lift = -40 * tr; }
    else { lu = b[j] - sk[j]; alpha = tr; lift = -40 * (1 - tr); }
    if (alpha > 0 && Math.abs(lu) > 0.05) {
      g.globalAlpha = alpha;
      const y0 = Y(sk[j]) + lift, y1 = Y(sk[j] + lu) + lift;
      vbar(g, x + bw * 0.22, bw * 0.56, y0, y1, lu > 0 ? GOOD : BAD);
      seg(g, x - 1, y1, x + bw + 1, y1, INK, 2.5);
      g.globalAlpha = 1;
    }
    // where season 1 ended, kept as a mark once its luck is gone
    if (stage > 0) { seg(g, x - 2, Y(a[j]), x + bw + 2, Y(a[j]), 'rgba(28,25,23,.55)', 2, [4, 3]); }
    bars.push([x, lu]);
  });
  // the average of the 10, built the same way
  const done = id === 'ex2' && !still ? ease(((sec % 10) - 4) / 0.8) : 1;
  const luA = stage === 2 ? mb - ms : ma - ms, alA = stage === 0 ? 1 : stage === 1 ? 1 - tr : tr;
  if (done > 0) {
    g.globalAlpha = done;
    vbar(g, SX, sw, base, Y(ms), SKILLD);
    if (alA > 0) { g.globalAlpha = done * alA; vbar(g, SX + sw * 0.22, sw * 0.56, Y(ms), Y(ms + luA), luA >= 0 ? GOOD : BAD); seg(g, SX - 1, Y(ms + luA), SX + sw + 1, Y(ms + luA), INK, 2.5); }
    g.globalAlpha = 1;
    if (stage > 0) seg(g, SX - 4, Y(ma), SX + sw + 4, Y(ma), INK, 2.5, [5, 4]);
    text(g, 'average', SX + sw / 2, YB + 22, INK, 14, z, 700, 'center');
    text(g, 'of the 10', SX + sw / 2, YB + 22 + 17 * z, INK, 14, z, 700, 'center');
  }
  text(g, id === 'ex2' || stage === 0 ? 'the top 10 of season 1, best first' : stage === 1 ? 'the same 10, luck taken away' : 'the same 10 in season 2', L + 6, YB + 26, INK2, 14, z, 600);
  // the sum for the average, written out
  const lucky = ix.filter((i, j) => a[j] - sk[j] > 0).length, lucky2 = ix.filter((i, j) => b[j] - sk[j] > 0).length;
  let line1, line2, c1 = INK;
  if (stage === 0) { line1 = `average ${f1(ma)} = skill ${f1(ms)} + luck ${sg(ma - ms)}`; line2 = lucky === K ? 'all 10 had good luck' : `${lucky} of the 10 had good luck`; }
  else if (stage === 1) { line1 = `skill alone: ${f1(ms)}`; line2 = `season 1 was ${f1(ma)} (dashed)`; }
  else { line1 = `season 2: ${f1(mb)} = skill ${f1(ms)} + new luck ${sg(mb - ms)}`; line2 = `${lucky2} of 10 lucky this time; down ${f1(ma - mb)} from ${f1(ma)}`; c1 = TOP; }
  if (done >= 1 || stage > 0) { tag(g, line1, 10, 28, c1, 16, z, 'left', 800); tag(g, line2, 10, 54, INK2, 14, z); }
  const lg = [[SKILL, 'skill'], [GOOD, 'good luck'], [BAD, 'bad luck']];
  let lx = 10; for (const [c, s] of lg) { g.fillStyle = c; g.fillRect(lx, 74, 14, 11); text(g, s, lx + 20, 85, INK2, 13, z, 600); lx += 20 + textW(g, s, 13, z) + 18; }
  return { ms, ma, mb, lucky, lucky2 };
}
function ex2(sec) {
  const s = topBars('ex2', 0, 0, sec);
  $('cap2').textContent = luck === 0
    ? 'With no luck, the top 10 are simply the 10 most skilled players, and their scores are their skills.'
    : `${s.lucky === K ? 'All' : s.lucky} of your top 10 had good luck in season 1. Their average score ${f1(s.ma)} is their average skill ${f1(s.ms)} plus average luck ${sg(s.ma - s.ms)}.`;
}
let st3 = 0, st3t = -1;
const SAY3 = [
  s => `Season 1: the top 10 averaged <b>${f1(s.ma)}</b>, which is skill <b>${f1(s.ms)}</b> plus luck <b>${sg(s.ma - s.ms)}</b>.`,
  s => `Take the season 1 luck away. Their skill stays: <b>${f1(s.ms)}</b> on average. The dashed marks are where season 1 ended.`,
  s => `Hand out fresh luck: <b>${s.lucky2}</b> of 10 lucky this time, average <b>${sg(s.mb - s.ms)}</b>. Season 2: <b>${f1(s.mb)}</b>, down from ${f1(s.ma)}.`,
];
function ex3(sec) {
  const tr = still || st3t < 0 ? 1 : ease((sec - st3t) / 1.1);
  const s = topBars('ex3', st3, st3 === 0 ? 0 : tr, sec);
  $('say3').innerHTML = SAY3[st3](s);
  $('no3').textContent = `${st3 + 1} of 3`;
  $('back3').disabled = st3 === 0; $('next3').disabled = st3 === 2;
  $('cap3').textContent = luck === 0 ? 'With no luck there is nothing to take away or hand out: season 2 is the same as season 1.'
    : `The same 10 players, with the same skill. Only the luck changed, and the average fell by ${f1(s.ma - s.mb)} points.`;
}

// ---------- step 4: how much of the lead is kept, for each amount of luck ----------
function ex4(sec) {
  const [g, w, , z] = fig('ex4');
  const ls = [0, 0.25, 0.5, 0.75, 1];
  if (!ls.some(v => Math.abs(v - luck) < 1e-9)) ls.push(luck);
  ls.sort((a, b) => a - b);
  const rows = ls.map(l => {
    const c = l === luck ? { s1, s2, top, r } : crowd(l);
    const D = avg(c.s1, c.top) - MEAN, d = avg(c.s2, c.top) - MEAN;
    return { l, D, d, r: c.r };
  });
  const T = still ? 99 : sec % 10, X0 = 110, maxD = Math.max(...rows.map(o => o.D)), k = 290 / maxD;
  text(g, 'How far above average the top 10 were', 12, 28, INK, 17, z, 700);
  g.strokeStyle = INK2; g.lineWidth = 2; g.strokeRect(12, 44, 18, 12); text(g, 'season 1', 36, 55, INK2, 14, z, 600);
  const lx2 = 36 + textW(g, 'season 1', 14, z) + 22;
  g.fillStyle = TOP; g.fillRect(lx2, 44, 18, 12); text(g, 'season 2 (kept)', lx2 + 24, 55, INK2, 14, z, 600);
  text(g, 'luck', 12, 82, INK2, 14, z, 700);
  text(g, 'kept   r', w - 12, 82, INK2, 14, z, 700, 'right');
  const rh = Math.min(50, 270 / rows.length);
  seg(g, X0, 90, X0, 96 + rows.length * rh, 'rgba(28,25,23,.45)', 1.5, [5, 4]);
  rows.forEach((o, j) => {
    const y = 96 + j * rh, mine = o.l === luck, grow = still ? 1 : ease((T - 0.5 - j * 0.45) / 0.9);
    if (mine) { g.fillStyle = 'rgba(234,88,12,.08)'; g.fillRect(4, y - 2, w - 8, rh - 4); }
    text(g, pc(o.l), 12, y + rh / 2 + 4, mine ? TOP : INK, 15, z, mine ? 800 : 600);
    const bh = Math.min(22, rh * 0.45), by = y + (rh - 4 - bh) / 2;
    const dd = lerp(o.D, o.d, grow);
    hbar(g, X0, X0 + dd * k, by + 3, bh - 6, TOP);
    g.strokeStyle = INK2; g.lineWidth = 2; g.strokeRect(X0, by, o.D * k, bh);
    text(g, `+${f1(o.D)}`, X0 + o.D * k + 8, by + bh - 5, mine ? TOP : INK2, 13, z, mine ? 700 : 600);
    if (grow >= 1) text(g, `${pc(o.D > 0 ? o.d / o.D : 0)}   ${(o.r < 0 ? '−' : '') + Math.abs(o.r).toFixed(2)}`, w - 12, by + bh - 5, mine ? TOP : INK, 15, z, 800, 'right');
  });
  const me = rows.find(o => o.l === luck);
  $('cap4').textContent = `Your amount of luck is the shaded row. Grey outline: the top 10's lead over the average in season 1. Orange: what is left of it in season 2. With your luck (${pc(luck)}) they keep ${pc(me.D > 0 ? me.d / me.D : 0)} of a ${f1(me.D)}-point lead, close to the correlation r = ${me.r.toFixed(2)} between the seasons.`;
}

// ---------- step 5: Galton's heights ----------
const GAL = (() => { const g = arr(rtm_galton()), out = []; for (let i = 0; i < g.length; i += 3) out.push({ p: g[i], n: g[i + 1], c: g[i + 2] / g[i + 1] }); return out; })();
const GXS = Float64Array.from(GAL.flatMap(o => Array(o.n).fill(o.p))), GYS = Float64Array.from(GAL.flatMap(o => Array(o.n).fill(o.c)));
const GLINE = arr(rtm_line(GXS, GYS)), GMP = rtm_mean(GXS), GMC = rtm_mean(GYS);
function ex5(sec) {
  const [g, w, , z] = fig('ex5');
  const lo = 63.5, hi = 73.5, L = 96, R = 610, T = 70, B = 350, X = v => L + (v - lo) / (hi - lo) * (R - L), Y = v => B - (v - lo) / (hi - lo) * (B - T);
  const tt = still ? 99 : sec % 11;
  g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(L, T, R - L, B - T);
  for (let v = 64; v <= 73; v += 2) { text(g, String(v), X(v), B + 20, INK2, 13, z, 600, 'center'); text(g, String(v), L - 8, Y(v) + 5, INK2, 13, z, 600, 'right'); }
  text(g, "parents' height (mid-parent, inches)", (L + R) / 2, B + 44, INK, 14, z, 700, 'center');
  text(g, "children's average height (inches)", 12, 28, INK, 15, z, 700);
  text(g, 'Galton, 1886: 928 children of 205 couples', 12, 50, INK2, 13, z, 600);
  // children exactly as tall as their parents: the diagonal
  seg(g, X(lo), Y(lo), X(hi), Y(hi), 'rgba(28,25,23,.4)', 1.5, [6, 5]);
  tag(g, 'as tall as their parents', X(65.4) + 4, Y(65.4) + 22, INK2, 13, z, 'left');
  seg(g, L, Y(GMC), R, Y(GMC), 'rgba(28,25,23,.2)', 1.2, [2, 4]);
  // the groups, appearing in turn; circle area grows with the number of children
  GAL.forEach((o, j) => {
    const a = still ? 1 : ease((tt - j * 0.25) / 0.4); if (a <= 0) return;
    g.globalAlpha = a; dot(g, X(o.p), Y(o.c), 2.5 + Math.sqrt(o.n) * 0.9, 'rgba(87,83,78,.55)'); g.globalAlpha = 1;
  });
  // Galton's line: two-thirds of the way
  const ln = still ? 1 : ease((tt - 3.3) / 1);
  if (ln > 0) {
    const x0 = 64, x1 = lerp(64, 73, ln);
    seg(g, X(x0), Y(GLINE[1] + GLINE[0] * x0), X(x1), Y(GLINE[1] + GLINE[0] * x1), TOP, 3);
    if (ln >= 1) tag(g, `best line: slope ${GLINE[0].toFixed(2)}, about ⅔`, X(66.2), Y(GLINE[1] + GLINE[0] * 66.2) + 34, TOP, 14, z, 'left', 700);
  }
  // one group, followed: tall parents, children less tall
  const hl = still ? 1 : ease((tt - 4.8) / 0.8);
  if (hl > 0) {
    const o = GAL.find(v => v.p === 71.5);
    g.globalAlpha = hl;
    dot(g, X(o.p), Y(o.c), 2.5 + Math.sqrt(o.n) * 0.9, TOP);
    seg(g, X(o.p), Y(o.p), X(o.p), Y(o.c) - 10, INK, 2);
    g.fillStyle = INK; g.beginPath(); g.moveTo(X(o.p) - 5, Y(o.c) - 14); g.lineTo(X(o.p) + 5, Y(o.c) - 14); g.lineTo(X(o.p), Y(o.c) - 6); g.fill();
    tag(g, `parents ${o.p}: ${f1(o.p - GMP)} above average`, X(o.p) - 10, Y(o.p) - 30, INK, 14, z, 'right', 700);
    tag(g, `children ${f1(o.c)}: ${f1(o.c - GMC)} above`, X(o.p) + 12, Y(o.c) + 26, TOP, 14, z, 'right', 700);
    g.globalAlpha = 1;
  }
  $('cap5').textContent = `Galton's own numbers, not your players. Each circle is a group of children with the same mid-parent height (the average of the father and 1.08 × the mother); its size is how many children. The dotted line is the children's average, ${f1(GMC)} inches.`;
}

// ---------- step 6: praise and scolding ----------
function ex6(sec) {
  const [g, w, , z] = fig('ex6');
  const c = crowd(luck, 4242, 100, 777), tt = still ? 99 : sec % 9, u = still ? 1 : ease((tt - 1) / 1.8);
  const lo = 15, hi = 85, YT = 90, YB = 330, Y = v => YB - (clamp(v, lo, hi) - lo) / (hi - lo) * (YB - YT);
  const out = [];
  [[c.top, TOP, 'Praised: the 10 best', 30], [c.bot, BOT, 'Scolded: the 10 worst', 340]].forEach(([ix, col, name, x0]) => {
    const A1 = x0 + 60, A2 = x0 + 230;
    text(g, name, x0 + 4, 28, col, 16, z, 800);
    text(g, 'first landings', x0 + 4, 48, INK2, 13, z, 600);
    seg(g, A1, YT - 6, A1, YB + 4, LINE, 2); seg(g, A2, YT - 6, A2, YB + 4, LINE, 2);
    text(g, 'landing 1', A1, YB + 24, INK, 14, z, 700, 'center'); text(g, 'landing 2', A2, YB + 24, INK, 14, z, 700, 'center');
    seg(g, A1, Y(MEAN), A2, Y(MEAN), 'rgba(28,25,23,.35)', 1.5, [5, 4]);
    for (const i of ix) { const y1 = Y(c.s1[i]), y2 = Y(c.s2[i]); seg(g, A1, y1, lerp(A1, A2, u), lerp(y1, y2, u), col + '90', 1.8); dot(g, A1, y1, 3.5, col); if (u > 0) dot(g, lerp(A1, A2, u), lerp(y1, y2, u), 3.5, col); }
    const m1 = avg(c.s1, ix), m2 = avg(c.s2, ix);
    seg(g, A1 - 14, Y(m1), A1 + 14, Y(m1), col, 5);
    text(g, f1(m1), A1 - 20, Y(m1) + 5, col, 15, z, 800, 'right');
    if (u >= 1) {
      seg(g, A2 - 14, Y(m2), A2 + 14, Y(m2), col, 5);
      text(g, f1(m2), A2 + 20, Y(m2) + 5, col, 15, z, 800);
      text(g, `next landing: ${sg(m2 - m1)} points`, (A1 + A2) / 2, YB + 56, col, 16, z, 800, 'center');
    }
    out.push(m2 - m1);
  });
  text(g, 'average 50', 485, Y(MEAN) - 8, INK2, 13, z, 600, 'center');
  $('cap6').textContent = luck === 0
    ? 'With no luck every landing equals the cadet’s skill, so nothing changes after praise or scolding. Turn the luck up above.'
    : `100 cadets, each landing = skill + luck (${pc(luck)} luck). The feedback has no effect at all here, yet after praise the next landing averages ${sg(out[0])} points and after scolding ${sg(out[1])}.`;
}

// ---------- going further: expected = mean + r × distance ----------
function ex7() {
  const [g, w, , z] = fig('ex7');
  const lo = 15, hi = 85, L = 60, R = 400, T = 50, B = 380, X = v => L + (clamp(v, lo, hi) - lo) / (hi - lo) * (R - L), Y = v => B - (clamp(v, lo, hi) - lo) / (hi - lo) * (B - T);
  g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(L, T, R - L, B - T);
  for (const v of [20, 50, 80]) { text(g, String(v), X(v), B + 18, INK2, 13, z, 600, 'center'); text(g, String(v), L - 6, Y(v) + 5, INK2, 13, z, 600, 'right'); }
  text(g, 'season 1 →', (L + R) / 2, B + 38, INK, 14, z, 700, 'center');
  text(g, '↑ season 2', L - 40, T - 14, INK, 14, z, 700);
  seg(g, X(lo), Y(lo), X(hi), Y(hi), 'rgba(28,25,23,.35)', 1.5, [6, 5]);
  seg(g, L, Y(MEAN), R, Y(MEAN), 'rgba(28,25,23,.2)', 1, [2, 4]); seg(g, X(MEAN), T, X(MEAN), B, 'rgba(28,25,23,.2)', 1, [2, 4]);
  const set = new Set([...top, ...bot]);
  for (let i = 0; i < N; i++) dot(g, X(s1[i]), Y(s2[i]), set.has(i) ? 4 : 3, top.includes(i) ? TOP : bot.includes(i) ? BOT : 'rgba(87,83,78,.45)');
  // the regression line: mean + r × (x − mean)
  seg(g, X(lo), Y(rtm_expect(MEAN, r, lo)), X(hi), Y(rtm_expect(MEAN, r, hi)), INK, 2.5);
  // the top 10's centre: distance, r × distance
  const x = avg(s1, top), y = avg(s2, top), e = rtm_expect(MEAN, r, x);
  seg(g, X(MEAN), Y(MEAN), X(x), Y(MEAN), TOP, 3);
  seg(g, X(x), Y(MEAN), X(x), Y(e), TOP, 3);
  dot(g, X(x), Y(e), 6, INK); dot(g, X(x), Y(y), 5, '#fff'); g.strokeStyle = TOP; g.lineWidth = 2.5; g.beginPath(); g.arc(X(x), Y(y), 6, 0, 7); g.stroke();
  // the working, to the right of the scatter
  const RX = 430, D = x - MEAN;
  const lines = [
    ['top 10, season 1:', TOP, 700], [f1(x), INK, 800], [`distance ${f1(D)}`, INK, 700], [`r = ${r.toFixed(2)}`, INK, 700],
    [`r × ${f1(D)} = ${f1(r * D)}`, INK, 700], [`expected ${f1(e)}`, INK, 800], [`actual ${f1(y)}`, TOP, 800],
  ];
  lines.forEach(([s, c, wt], j) => text(g, s, RX, 70 + j * 44, c, 15, z, wt));
  $('cap7').textContent = `Black line: expected = 50 + ${r.toFixed(2)} × (season 1 − 50). Dashed: the same score again. The orange arm across is the top 10's distance from the average; the arm up is r times it; the black dot is the expected season 2 and the orange ring their actual average.`;
}

// ---------- figures: only what is on screen ----------
const onScreen = new Set();
const io = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? onScreen.add(e.target.id) : onScreen.delete(e.target.id); }, { rootMargin: '80px' });
const FIGS = { ex1, ex2, ex3, ex4, ex5, ex6, ex7 };
for (const id of ['stage', ...Object.keys(FIGS)]) io.observe($(id));
function drawAll(sec = performance.now() / 1000) { drawStage(sec); for (const id in FIGS) FIGS[id](sec); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 33 || still) return;
  last = now;
  const sec = now / 1000;
  if (onScreen.has('stage')) drawStage(sec);
  for (const id in FIGS) if (onScreen.has(id) && id !== 'ex7') FIGS[id](sec);
}

function changed() { read(); panel(); drawAll(); }
$('luck').addEventListener('input', changed);
$('showSkill').addEventListener('change', changed);
$('again').addEventListener('click', () => { seasons++; changed(); });
$('back3').addEventListener('click', () => { st3 = Math.max(0, st3 - 1); st3t = performance.now() / 1000; ex3(st3t); });
$('next3').addEventListener('click', () => { st3 = Math.min(2, st3 + 1); st3t = performance.now() / 1000; ex3(st3t); });
document.querySelector('details.deeper').addEventListener('toggle', () => ex7());

// ---------- Try this ----------
function setLuck(v) { $('luck').value = v; changed(); }
const TRY = [
  () => setLuck(50),
  () => setLuck(0),
  () => setLuck(100),
  () => { if (+$('luck').value === 0) $('luck').value = 50; seasons++; changed(); },
  () => { $('showSkill').checked = true; if (+$('luck').value === 0) $('luck').value = 50; changed(); },
];
for (const btn of document.querySelectorAll('[data-try]')) btn.addEventListener('click', () => { TRY[+btn.dataset.try](); $('play').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); });

read(); panel(); drawAll();
requestAnimationFrame(frame);
new ResizeObserver(() => drawAll()).observe($('stage'));

// ---- learning pieces (web/learn/learn.js) ----------------------------------------------------------------------
// A guess before each "Try this": the result stays hidden until the reader has committed to one.
const GUESS = [
  { prompt: 'The ten best players of season 1 play season 2 with exactly the same skill. Their average score will…', options: [
    { label: 'stay where it was', why: 'Their skill stays, but part of their season 1 score was good luck, and luck is handed out afresh.' },
    { label: 'slide down towards 50', right: true, why: 'They were picked for a score that was skill plus good luck. The skill stays; the new luck averages out near 0.' },
    { label: 'go up further', why: 'Nothing adds to their skill, and the good luck that helped put them on top does not repeat.' }] },
  { prompt: 'Set luck to 0 %, so a score is pure skill. In season 2 the top 10 will…', options: [
    { label: 'still fall back a little', why: 'They fall back by losing their good luck. With no luck in the score there is nothing to lose.' },
    { label: 'score exactly what they scored before', right: true, why: 'Skill does not change from season to season, and here the score is nothing else.' },
    { label: 'fall all the way to 50', why: 'That happens when the score is all luck. Here it is all skill.' }] },
  { prompt: 'Set luck to 100 %, so skill plays no part. Where does the top 10’s season 2 average land?', options: [
    { label: 'Near 50, the average of everyone', right: true, why: 'Their great season was luck and nothing else, and new luck does not know who was lucky before.' },
    { label: 'About halfway back to 50', why: 'Halfway would mean half their lead was skill. Here none of it was.' },
    { label: 'Still at the top', why: 'Nothing lasting put them there, so nothing keeps them there.' }] },
  { prompt: 'Play season after season. The top 10 fall back every time. Does the whole crowd bunch up closer and closer to 50?', options: [
    { label: 'Yes, a little more each season', why: 'The fallers are replaced: each season other players get lucky and take the top places.' },
    { label: 'No, the crowd stays just as spread out', right: true, why: 'Each season has the same skill and the same amount of fresh luck, so the same spread. Only who is at the top changes.' },
    { label: 'No, it spreads out more', why: 'The amount of skill and of luck is the same every season, so the spread is too.' }] },
  { prompt: 'Turn on the hidden skill. Where is the top 10’s skill, compared with their season 1 scores?', options: [
    { label: 'Mostly below their scores', right: true, why: 'To get into the top 10 you usually need good luck on top of your skill, so the score overstates the skill.' },
    { label: 'Mostly above their scores', why: 'That is the bottom 10: bad luck pushed their scores below their skill.' },
    { label: 'Level with their scores', why: 'Only with no luck at all. Otherwise the top 10 are the ones whose luck was good.' }] },
];
document.querySelectorAll('#try ol.try > li').forEach((li, i) => { if (GUESS[i]) predictGate(li, GUESS[i]); });

// Worked example → you finish it → on your own. The numbers come from regression.rs.
{
  const r2 = v => Math.round(v * 100) / 100;
  // someone scored x where the average is `mean` and the correlation between the two goes is r
  const next = (mean, r, x) => ({ d: Math.abs(x - mean), keep: r2(Math.abs(rtm_expect(0, r, x - mean))), exp: r2(rtm_expect(mean, r, x)), back: r2(Math.abs(x - rtm_expect(mean, r, x))) });
  const A = next(50, 0.5, 80), B = next(50, 0.5, 20), C = next(170, 2 / 3, 185);
  modeToggle($('mode'));
  fadedProblem($('faded'), { stages: [
    { kind: 'worked', title: 'A player scores 80 in season 1. The average is 50 and the correlation between seasons is r = 0.5.', steps: [
      { text: 'How far above the average was the score? 80 − 50 =', answer: A.d, explain: 'This lead is part skill, part luck.' },
      { text: 'On average a player keeps the share r of the lead: 0.5 × 30 =', answer: A.keep, explain: 'r is about the share of the score’s spread that comes from skill.' },
      { text: 'Add it back to the average. The expected season 2 score is 50 + 15 =', answer: A.exp, explain: 'Still well above average, but not 80.' },
      { text: 'So the expected fall is 80 − 65 =', answer: A.back, explain: 'Nothing pulled the player back. The luck in the 80 was simply not handed out again.' }] },
    { kind: 'completion', title: 'A player scores 20 in season 1. Same league: average 50, r = 0.5.', intro: 'The first step is done. You make the other two.', steps: [
      { text: 'How far below the average was the score? 50 − 20 =', answer: B.d, given: true },
      { text: 'How far below the average do you expect the player next season?', answer: B.keep, hint: 'The player keeps the share r = 0.5 of the distance, below the average just as above.', explain: '0.5 × 30.' },
      { text: 'The expected season 2 score:', answer: B.exp, hint: 'This player is below the average, so take the distance kept away from 50.', explain: `50 − 15. The worst rise by ${B.back} for the same reason the best fall: their bad luck does not repeat. They rise towards their skill, not above the average.` }] },
    { kind: 'independent', title: 'Parents’ heights average 185 cm. The average for everyone is 170 cm, and children come out about two-thirds as far from the average as their parents (r = ⅔).', intro: 'All four answers are yours.', steps: [
      { text: 'How far above the average are the parents, in cm?', answer: C.d, unit: 'cm', hint: 'Their height minus the average.', explain: '185 − 170.' },
      { text: 'How far above the average do you expect their grown-up children to be?', answer: C.keep, unit: 'cm', tol: 0.1, hint: 'Two-thirds of the parents’ distance.', explain: '⅔ × 15.' },
      { text: 'The children’s expected height:', answer: C.exp, unit: 'cm', tol: 0.1, hint: 'The average plus the distance kept.', explain: '170 + 10: tall, but not as tall as their parents.' },
      { text: 'How far back towards the average is that, compared with the parents?', answer: C.back, unit: 'cm', tol: 0.1, hint: 'The parents’ height minus the children’s expected height.', explain: 'Height is part inherited and part the luck of the draw, and the luck is drawn again for each child.' }] },
  ] });
}
exitTicket($('ticket'), BANK);

// Together (together/share.js): the luck slider, the skill box and the buttons are shared as controls. Which seasons
// are being played (the luck handed out) and the step 3 stage are handed over too, so everyone sees the same players.
share(() => ({ seasons, st3 }), s => {
  const v = nums([s?.seasons, s?.st3], 2);
  if (!v || v[0] < 1 || v[0] > 1e6 || ![0, 1, 2].includes(v[1])) return;
  seasons = Math.round(v[0]); st3 = v[1]; st3t = -1; changed();
});
