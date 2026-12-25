// Life Processes (NCERT Class 10 Science). Every picture is inline SVG drawn here, redrawn whole whenever its
// control changes, so the labels on it change at the same moment. Colours come from page.css (one colour, one
// meaning: --fuel, --rich, --poor, --energy, --waste, --water, --leaf) through the classes f-*, s-* and t-*.
//
// How the page is laid out follows the track's rules (kit.js lists the research): the whole loop first, then one
// piece at a time with two or three new names in each beat (cognitive load: Sweller, van Merriënboer & Paas 1998);
// names are on the pictures, not in a legend (Mayer 2009); every check gives its reason and keeps no score
// (Roediger & Butler 2011); the last part is recall on a blank map.
// Facts follow the NCERT chapter. It gives no count of ATP per glucose, so the page prints none; the one energy
// figure used (30.5 kJ/mol for ATP's end phosphate) is the chapter's own.
import { modeToggle, lowStakesCheck, pausePredict, fadedProblem, matchBoard, spatialDiagram, exitTicket, whyModal } from '../../kit.js';
import { share } from '../../../together/share.js';
import { BANK } from './bank.js';

const $ = id => document.getElementById(id);
const on = (id, f) => { for (const ev of ['input', 'change']) $(id).addEventListener(ev, f); };
const picked = id => $(id).querySelector('input:checked').value;
const draw = (host, w, h, label, inner) => { host.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`; };
const T = (x, y, s, cls = '', anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}" ${extra}>${s}</text>`;
const dot = (x, y, r, cls, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}" ${extra}/>`;
const line = (pts, cls, w, extra = '') => `<polyline points="${pts.map(p => p.join(',')).join(' ')}" class="f-none ${cls}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
function arrow(x1, y1, x2, y2, c, w = 2.5, s = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1), p = k => `${(x2 - s * Math.cos(a + k)).toFixed(1)},${(y2 - s * Math.sin(a + k)).toFixed(1)}`;
  const bx = x2 - s * .8 * Math.cos(a), by = y2 - s * .8 * Math.sin(a);
  return `<line x1="${x1}" y1="${y1}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" class="s-${c}" stroke-width="${w}" stroke-linecap="round"/><polygon points="${x2},${y2} ${p(.5)} ${p(-.5)}" class="f-${c}"/>`;
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

for (const id of ['mode0', 'mode2', 'mode4', 'mode5']) modeToggle($(id));

// ---------- 1. the loop ----------------------------------------------------------------------------------------
const JOBS = [['Nutrition', 'fuel'], ['Transportation', 'delivery'], ['Respiration', 'energy: ATP'], ['Excretion', 'waste out']];
const HAND = {
  you: [
    ['Food is broken down into small molecules, such as glucose, and absorbed.', 'Hands glucose to Transportation →'],
    ['Blood carries glucose and oxygen to every cell of the body.', 'Hands both to Respiration →'],
    ['Each cell breaks glucose down, using oxygen, and keeps the energy as ATP.', 'Leaves carbon dioxide. Cell work also leaves urea. Both go to Excretion →'],
    ['The kidneys filter urea out of the blood. The lungs breathe out carbon dioxide.', 'With the wastes gone, the cells are ready for more fuel: back to Nutrition →'],
  ],
  leaf: [
    ['Photosynthesis builds carbohydrate from carbon dioxide and water, using sunlight.', 'Hands sugar to Transportation →'],
    ['Phloem carries the sugar to roots, buds and fruits. Xylem brings up water.', 'Hands sugar to the cells for Respiration →'],
    ['Every plant cell breaks sugar down to release energy, by day and by night.', 'Leaves carbon dioxide and other wastes for Excretion →'],
    ['Oxygen and spare water leave through the stomata. Other wastes sit in leaves that fall.', 'And the leaf keeps making food: back to Nutrition →'],
  ],
};
let node = 0;
const loop = $('loop');
// the four arrows: top, right, bottom, left; arrow k leaves job k
const ARCS = [[170, 36, 230, 36], [380, 86, 380, 214], [230, 264, 170, 264], [20, 214, 20, 86]];
loop.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">${ARCS.map(([a, b, c, d], k) => {
  const ang = Math.atan2(d - b, c - a), p = q => `${c - 11 * Math.cos(ang + q)},${d - 11 * Math.sin(ang + q)}`;
  return `<line class="arc" data-k="${k}" x1="${a}" y1="${b}" x2="${c - 8 * Math.cos(ang)}" y2="${d - 8 * Math.sin(ang)}"/><polygon class="head" data-k="${k}" points="${c},${d} ${p(.5)} ${p(-.5)}"/>`;
}).join('')}</svg>
  ${JOBS.map(([n, tag], k) => `<button type="button" class="n${k}" data-k="${k}" aria-pressed="false">${n}<small>${tag}</small></button>`).join('')}
  <div class="loop-mid" aria-live="polite"></div>`;
function drawLoop() {
  const who = picked('who'), [does, gives] = HAND[who][node];
  for (const b of loop.querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.k === node));
  for (const a of loop.querySelectorAll('.arc, .head')) a.classList.toggle('on', +a.dataset.k === node);
  loop.querySelector('.loop-mid').innerHTML = `<p><strong>${JOBS[node][0]}</strong> ${who === 'you' ? 'in you' : 'in a leaf'}</p><p>${does}</p><p class="gives">${gives}</p>`;
}
loop.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { node = +b.dataset.k; drawLoop(); } });
on('who', drawLoop);

// the small copy that opens each later part, with that part's job lit
for (const p of document.querySelectorAll('.here')) {
  const k = +p.dataset.here, at = [[10, 8], [48, 8], [48, 36], [10, 36]];
  p.innerHTML = `<svg viewBox="0 0 58 44" aria-hidden="true"><polygon points="${at.map(a => a.join(',')).join(' ')}" fill="none" stroke="#a8a29e" stroke-width="2"/>${at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === k ? 7 : 4.5}" fill="${i === k ? 'var(--accent)' : '#fff'}" stroke="${i === k ? 'var(--accent)' : '#78716c'}" stroke-width="2"/>`).join('')}</svg>
    <span>On the loop you are at <b>${JOBS[k][0]}</b> (${JOBS[k][1]}). ${k === 0 ? 'It hands fuel on to Transportation.' : k === 1 ? 'It links the other three.' : k === 2 ? 'It gets its glucose and oxygen from Transportation.' : 'It clears what the other jobs leave behind.'}</span>`;
}

// ---------- 2a. the leaf ---------------------------------------------------------------------------------------
function drawLeaf() {
  const sun = $('sun').checked, co2 = $('co2').checked, open = $('guard').checked;
  const e1 = sun, e2 = sun, e3 = sun && co2 && open, gx = open ? 14 : 7;
  let s = '';
  // the sun and its light (energy)
  s += sun ? dot(44, 42, 18, 'f-energy') + arrow(64, 52, 150, 86, 'energy') + arrow(60, 62, 146, 110, 'energy') + T(44, 82, 'sunlight', 't-energy')
    : `<circle cx="44" cy="42" r="18" class="f-none s-energy" stroke-width="2" stroke-dasharray="4 4"/>` + T(44, 82, 'no light', 't-soft');
  // one leaf cell with chlorophyll
  s += `<rect x="150" y="50" width="210" height="112" rx="18" fill="#f4faf4" class="s-leaf" stroke-width="2.5"/>`;
  for (const [x, y] of [[185, 78], [232, 70], [282, 80], [328, 72], [176, 134]]) s += `<ellipse cx="${x}" cy="${y}" rx="13" ry="7" class="f-leaf" ${e1 ? '' : 'opacity=".45"'}/>`;
  s += T(255, 44, 'leaf cell, with chlorophyll', 't-leaf');
  if (e3) s += `<polygon points="212,100 223,106 223,118 212,124 201,118 201,106" class="f-fuel"/>` + T(230, 110, 'glucose', 't-fuel big', 'start') + T(230, 125, 'spare is stored as starch', 't-fuel sm', 'start');
  else if (e2) s += T(262, 108, 'energy captured,', 't-energy', 'middle') + T(262, 123, 'nothing to build with', 't-energy', 'middle');
  // water coming up from the roots
  s += arrow(392, 122, 364, 108, 'water') + T(391, 138, 'water', 't-water') + T(391, 152, 'from roots', 't-water sm');
  // the stoma: two guard cells and the pore between them
  s += `<ellipse cx="${250 - gx}" cy="186" rx="${open ? 9 : 7}" ry="17" fill="${open ? '#cfeef5' : '#f4faf4'}" class="s-leaf" stroke-width="2.5"/><ellipse cx="${250 + gx}" cy="186" rx="${open ? 9 : 7}" ry="17" fill="${open ? '#cfeef5' : '#f4faf4'}" class="s-leaf" stroke-width="2.5"/>`;
  s += T(222, 184, open ? 'guard cells,' : 'guard cells,', 't-leaf', 'end') + T(222, 198, open ? 'swollen with water' : 'shrunk', open ? 't-water' : 't-soft', 'end');
  s += T(278, 190, open ? 'pore open' : 'pore shut', '', 'start');
  // carbon dioxide outside, and whether it gets in
  if (co2) {
    for (const x of [228, 250, 272]) s += dot(x, open ? 232 : 236, 4.5, 'f-waste');
    s += T(250, 256, open ? 'carbon dioxide goes in' : 'carbon dioxide cannot get in', 't-waste');
    if (open) s += arrow(250, 224, 250, 168, 'waste');
  } else s += T(250, 244, 'no carbon dioxide outside', 't-soft');
  if (e2) s += dot(318, 146, 4, 'f-rich') + dot(330, 150, 4, 'f-rich') + (open ? arrow(342, 166, 358, 204, 'rich') + T(412, 222, 'oxygen out', 't-rich', 'end') : T(300, 150, 'oxygen', 't-rich', 'end'));
  draw($('leaf'), 420, 264, `A leaf cell with a stomatal pore. Sunlight ${sun ? 'on' : 'off'}, carbon dioxide ${co2 ? 'present' : 'absent'}, pore ${open ? 'open' : 'shut'}. ${e3 ? 'Glucose is being made.' : 'No glucose is being made.'}`, s);
  const why3 = e3 ? 'running' : !sun ? 'waiting: events 1 and 2 have not run' : !co2 ? 'waiting: there is no carbon dioxide' : 'waiting: the pore is shut, so carbon dioxide cannot get in';
  $('events').innerHTML = `<li class="${e1 ? 'on' : ''}">Chlorophyll absorbs light energy <span>(${e1 ? 'running' : 'waiting for sunlight'})</span></li>
    <li class="${e2 ? 'on' : ''}">Light energy becomes chemical energy; water splits into hydrogen and oxygen <span>(${e2 ? 'running' : 'waiting for event 1'})</span></li>
    <li class="${e3 ? 'on' : ''}">Carbon dioxide is reduced to carbohydrate <span>(${why3})</span></li>`;
}
for (const id of ['sun', 'co2', 'guard']) on(id, drawLeaf);

// ---------- 2b. three ways to eat ready-made food ----------------------------------------------------------------
const AMOEBA = ['A food particle drifts near the Amoeba.', 'Temporary finger-like bulges of the cell surface reach round the food.', 'They join up around it. The food now sits inside the cell in a food vacuole.', 'Inside the vacuole the food is broken into simpler substances, which spread into the cell. What cannot be digested is moved to the surface and thrown out.'];
function drawEat() {
  const k = picked('eat'), st = +$('amoeba').value;
  $('amoebaCtl').hidden = k !== 'in'; $('amoebaVal').textContent = st + 1;
  let s = '', cap = '';
  if (k === 'out') {
    s += `<rect x="120" y="70" width="180" height="62" rx="14" class="s-edge" fill="var(--tube)" stroke-width="2"/>` + T(210, 124, 'bread', 't-soft');
    for (const x of [150, 180, 210, 240, 270]) s += line([[x, 70], [x - 6, 48], [x + 4, 30]], 's-ink', 2) + dot(x + 4, 27, 4, 'f-ink');
    s += T(210, 16, 'bread mould', '') + arrow(165, 62, 165, 92, 'ink', 2, 6) + T(116, 86, 'juices out', 't-soft', 'end') + arrow(255, 96, 255, 64, 'fuel', 2.5, 7) + T(306, 86, 'food in', 't-fuel', 'start');
    cap = 'Bread moulds, yeast and mushrooms break the food down <strong>outside</strong> their bodies and then absorb it. You may see this called saprophytic nutrition.';
  } else if (k === 'host') {
    s += `<rect x="198" y="8" width="22" height="134" rx="8" fill="#f4faf4" class="s-leaf" stroke-width="2.5"/>` + T(232, 136, 'host plant', 't-leaf', 'start');
    s += `<path d="M150 128 C 250 120, 260 100, 209 92 S 160 66, 209 56 S 262 34, 190 18" class="f-none s-edge" stroke-width="5" stroke-linecap="round"/>` + T(142, 124, 'Cuscuta (amar-bel)', '', 'end');
    s += arrow(214, 74, 244, 74, 'fuel', 2.5, 7) + T(250, 78, 'food taken from the host', 't-fuel', 'start');
    cap = 'Cuscuta (amar-bel), ticks, lice, leeches and tapeworms feed on a living plant or animal <strong>without killing it</strong>. This is parasitic nutrition.';
  } else {
    const fx = [318, 292, 232, 232][st];
    s += `<path d="M130 76 C 120 30, 190 24, 220 34 S 290 30, 290 76 S 250 128, 205 122 S 138 120, 130 76 Z" fill="#f7f2ea" class="s-ink" stroke-width="2"/>`;
    if (st === 1) s += `<path d="M282 56 C 300 46, 316 56, 312 66" class="s-ink" fill="#f7f2ea" stroke-width="2"/><path d="M282 98 C 300 108, 316 98, 312 88" class="s-ink" fill="#f7f2ea" stroke-width="2"/>` + T(330, 44, 'bulges reach round', '', 'middle');
    if (st >= 2) s += `<circle cx="${fx}" cy="77" r="17" fill="#fff" class="s-ink" stroke-width="1.5" stroke-dasharray="3 3"/>` + T(232, 112, 'food vacuole', '', 'middle');
    if (st < 3) s += dot(fx, 77, 8, 'f-fuel') + (st === 0 ? T(318, 104, 'food', 't-fuel') : '');
    else { for (const [x, y] of [[226, 72], [238, 80], [206, 58], [180, 84], [258, 58]]) s += dot(x, y, 3.2, 'f-fuel'); s += dot(120, 84, 4.5, 'f-waste') + T(124, 108, 'undigested bit out', 't-waste', 'end') + T(158, 52, 'simpler food spreads', 't-fuel', 'start'); }
    s += T(206, 16, 'Amoeba, one cell', '');
    cap = `${AMOEBA[st]} ${st === 3 ? 'Taking food in whole and digesting it inside is your way too. You may see it called holozoic nutrition.' : ''}`;
  }
  draw($('eatfig'), 420, 148, cap.replace(/<[^>]+>/g, ''), s);
  $('eatcap').innerHTML = cap;
}
on('eat', drawEat); on('amoeba', drawEat);

// ---------- 2c. the alimentary canal -----------------------------------------------------------------------------
const STN = [['mouth', 40, 40], ['oesophagus', 118, 40], ['stomach', 215, 64], ['small intestine', 150, 146], ['large intestine', 120, 236], ['anus', 34, 236]];
const GUTCAP = [
  'Mouth: the food is crushed and wetted. Its starch starts turning to sugar.',
  'Oesophagus: nothing is digested here. Peristalsis squeezes the bite along to the stomach.',
  'Stomach: the food is churned with the gastric juices. Its protein starts to break.',
  'Small intestine: fat is broken into tiny droplets and digested; protein and starch are finished off. Villi absorb the products into the blood.',
  'Large intestine: more water is taken back from what was not absorbed.',
  'Anus: the remainder leaves the body.',
];
const found = { mouth: false, stomach: false, si: false };   // what the learner has worked out; theirs alone
function drawGut() {
  const k = +$('gutpos').value;
  $('gutVal').textContent = STN[k][0];
  let s = '';
  const tube = (pts, w) => line(pts, 's-edge', w + 4) + line(pts, 's-tube', w);
  s += `<path d="M14 26 L52 34 L52 46 L14 54 Z" fill="var(--tube)" class="s-edge" stroke-width="2"/>`;
  s += tube([[52, 40], [180, 40]], 12);
  s += tube([[215, 92], [215, 112], [300, 112], [300, 146], [90, 146], [90, 180], [300, 180]], 12);
  s += tube([[300, 180], [348, 180], [348, 236], [50, 236]], 22);
  s += `<ellipse cx="215" cy="64" rx="42" ry="30" fill="var(--tube)" class="s-edge" stroke-width="2"/>`;
  s += `<path d="M330 30 h70 a8 8 0 0 1 8 8 v8 a12 12 0 0 1 -12 12 h-66 a8 8 0 0 1 -8 -8 v-12 a8 8 0 0 1 8 -8 Z" fill="#fff" class="s-edge" stroke-width="2"/>` + T(368, 48, 'liver', 't-soft');
  s += `<rect x="338" y="84" width="72" height="20" rx="10" fill="#fff" class="s-edge" stroke-width="2"/>` + T(374, 98, 'pancreas', 't-soft');
  s += line([[340, 58], [306, 108]], 's-edge', 2) + line([[338, 96], [308, 110]], 's-edge', 2);
  for (let x = 110; x <= 280; x += 12) s += line([[x, 187], [x + 3, 195], [x + 6, 187]], 's-edge', 1.5);   // villi
  s += T(34, 18, 'mouth') + T(118, 24, 'oesophagus') + T(215, 22, 'stomach') + T(196, 132, 'small intestine') + T(196, 210, 'villi line its inner wall', 't-soft sm') + T(236, 240, 'large intestine', 'plain') + T(34, 262, 'anus');
  // the names appear on the picture once the learner has worked them out
  s += T(60, 66, found.mouth ? 'salivary amylase' : '?', found.mouth ? 't-fuel sm' : 't-soft big', 'start');
  s += found.stomach ? T(215, 62, 'acid, pepsin,', 'sm plain') + T(215, 76, 'mucus', 'sm plain') : T(215, 68, '?', 't-soft big');
  s += T(196, 166, found.si ? 'bile, then trypsin and lipase' : '?', found.si ? 'sm' : 't-soft big');
  // the bite
  s += dot(STN[k][1], STN[k][2], 9, 'f-fuel', 'stroke="#fff" stroke-width="2"');
  // what has happened to the three foods in it so far
  const food = [['starch', k >= 3 ? 'glucose' : k === 0 ? 'starts to break' : 'partly sugar'], ['protein', k >= 3 ? 'amino acids' : k >= 2 ? 'starts to break' : 'untouched'], ['fat', k >= 3 ? 'fatty acids + glycerol' : 'untouched']];
  draw($('gut'), 420, 272, `The alimentary canal from mouth to anus, with the liver and pancreas. The bite is at the ${STN[k][0]}.`, s);
  $('gutcap').innerHTML = `<strong>${GUTCAP[k].split(':')[0]}:</strong>${GUTCAP[k].slice(GUTCAP[k].indexOf(':') + 1)}${k <= 3 ? ` <span class="c-fuel">In the bite now: ${food.map(([n, st]) => `${n} (${st})`).join(', ')}.</span>` : ''}`;
}
on('gutpos', drawGut);
$('gutgo').addEventListener('click', () => { const r = $('gutpos'); r.value = (+r.value + 1) % 6; drawGut(); });

lowStakesCheck($('chk-mouth'), { prompt: 'Your bite of roti holds starch, protein and a little fat. Which one does salivary amylase start on, right in the mouth?', options: [
  { label: 'Starch', right: true, why: 'Salivary amylase breaks starch, a complex carbohydrate, into simple sugar. The other two wait for later stations.' },
  { label: 'Protein', why: 'Protein is not touched in the mouth. Its first enzyme is further down, in the stomach.' },
  { label: 'Fat', why: 'Fat passes through the mouth and stomach unchanged. Its turn comes in the small intestine.' }] }, () => { found.mouth = true; drawGut(); });
lowStakesCheck($('chk-stomach'), { prompt: 'Acid, pepsin, mucus. Which of the three digests protein?', options: [
  { label: 'Hydrochloric acid', why: 'The acid does not cut protein itself. It has a helping job; you will meet it in a moment.' },
  { label: 'Pepsin', right: true, why: 'Pepsin is the stomach\'s protein-digesting enzyme.' },
  { label: 'Mucus', why: 'Mucus digests nothing. It coats the stomach\'s inner lining.' }],
  justify: { prompt: 'And why? What are the other two there for?', options: [
    { label: 'Acid makes it acidic so pepsin can work; mucus shields the lining from the acid', right: true, why: 'The acid gives pepsin the acidic surroundings it needs, and mucus protects the stomach wall from that acid.' },
    { label: 'Acid digests fat; mucus digests starch', why: 'Neither is an enzyme. Fat waits for the small intestine, and starch was started by salivary amylase.' },
    { label: 'Acid shields the lining; mucus helps pepsin', why: 'It is the other way round: mucus is the shield, and acid is pepsin\'s helper.' }] } }, () => { found.stomach = true; drawGut(); });
lowStakesCheck($('chk-si'), { prompt: 'Fat arrives in the small intestine as large globules, and enzymes can only work on their surface. What has to act on the fat first?', options: [
  { label: 'Lipase', why: 'Lipase does digest fat, but on big globules it has little surface to work on. Something must break them up first.' },
  { label: 'Bile', right: true, why: 'Bile salts break large fat globules into small ones, so the enzyme has far more surface to act on.' },
  { label: 'Trypsin', why: 'Trypsin is the pancreatic enzyme for protein, not fat.' }],
  justify: { prompt: 'Good. Now the pancreatic juice arrives. Which enzyme takes which food?', options: [
    { label: 'Trypsin: fat. Lipase: protein.', why: 'Swap them. "Lip-" is an old word for fat: lipase is the fat one.' },
    { label: 'Trypsin: protein. Lipase: the broken-up fat.', right: true, why: 'Trypsin digests proteins and lipase digests the emulsified fats.' },
    { label: 'Both work on starch', why: 'Neither does. Trypsin is for protein and lipase for fat.' }] } }, () => { found.si = true; drawGut(); });

lowStakesCheck($('chk-alive'), { prompt: 'A neem tree does not walk, bark or breathe so that you can see it. What is the best evidence that it is alive?', options: [
  { label: 'It is green', why: 'Colour is no test: some living plants have leaves that are not green, and green paint is not alive.' },
  { label: 'You can see it move if you wait', why: 'Visible movement is not a reliable test. A sleeping animal hardly moves and is fully alive.' },
  { label: 'Inside it, molecules keep being moved, built and repaired', right: true, why: 'Life means constant upkeep at the scale of molecules. The jobs that do this upkeep are the life processes.' }] });
lowStakesCheck($('chk-leaf'), { prompt: 'Bright noon. Plenty of carbon dioxide in the air. But the guard cells have lost their water. Which event stalls?', options: [
  { label: 'Chlorophyll absorbing light', why: 'The light is still falling on the chlorophyll, so this event carries on.' },
  { label: 'Carbon dioxide being reduced to carbohydrate', right: true, why: 'Shrunken guard cells shut the pore, so carbon dioxide cannot enter and there is nothing to build carbohydrate from.' },
  { label: 'None: sunlight is all a leaf needs', why: 'Light supplies the energy, but the carbon in the carbohydrate has to come from carbon dioxide.' }] });

// ---------- between 2 and 3 --------------------------------------------------------------------------------------
pausePredict($('pause1'), { prompt: 'The glucose from your lunch has reached a muscle cell in your leg. You break into a flat-out sprint, and oxygen cannot arrive fast enough. What do you think the cell does?',
  options: ['Stops releasing energy until oxygen comes', 'Gets a little energy out another way', 'Makes alcohol, the way yeast does'],
  reveal: 'It keeps going by another route. That route gives only a little energy and leaves something behind in the muscle. The next part shows all three roads glucose can take.' });

// ---------- 3a. the pyruvate fork --------------------------------------------------------------------------------
const ROADS = { plenty: 0, short: 1, none: 2 };
const FORKCAP = [
  'With oxygen: pyruvate enters the mitochondria and is broken down completely, to carbon dioxide and water. This aerobic road releases a lot more energy than the other two.',
  'Short of oxygen, in your own muscle: pyruvate is turned into lactic acid, which still has three carbons. Only a little energy comes out, and the lactic acid building up causes cramps.',
  'No oxygen, in yeast: pyruvate becomes ethanol and carbon dioxide. Only a little energy comes out. This is fermentation.',
];
let atp = true;
function drawFork() {
  const r = ROADS[picked('oxy')];
  let s = '';
  for (let i = 0; i < 6; i++) s += dot(185 + i * 10, 24, 5, 'f-fuel');
  s += T(250, 28, 'glucose: 6 carbons', 't-fuel', 'start') + arrow(210, 34, 210, 70, 'ink', 2.5) + T(220, 56, 'in the cytoplasm', 't-soft', 'start') + T(200, 56, '+ a little energy', 't-energy', 'end');
  for (let i = 0; i < 3; i++) s += dot(200 + i * 10, 80, 5, 'f-fuel');
  s += T(232, 84, 'pyruvate: 3 carbons', 't-fuel', 'start');
  const col = [
    [78, 'oxygen present', 'in the mitochondria', 'carbon dioxide', '+ water', 96, 'a lot more energy'],
    [210, 'short of oxygen', 'in your muscle cells', 'lactic acid', '(3 carbons)', 22, 'a little energy'],
    [342, 'no oxygen', 'in yeast', 'ethanol', '+ carbon dioxide', 22, 'a little energy'],
  ];
  col.forEach(([x, a, b, p1, p2, w, e], i) => {
    s += `<g class="${i === r ? '' : 'off'}">${arrow(210, 92, x, 134, i === r ? 'ink' : 'edge', i === r ? 3.5 : 2)}${T(x, 152, a, 'big')}${T(x, 168, b, 't-soft')}${arrow(x, 176, x, 198, 'ink', 2, 6)}${T(x, 216, p1, 't-waste big')}${T(x, 232, p2, i === 0 ? 't-water' : 't-waste')}
      <rect x="${x - w / 2}" y="246" width="${w}" height="16" rx="4" class="f-energy"/>${T(x, 280, e, 't-energy')}</g>`;
  });
  draw($('fork'), 420, 290, `Glucose is broken to pyruvate in the cytoplasm. ${FORKCAP[r]}`, s);
  $('forkcap').textContent = FORKCAP[r];
}
function drawAtp() {
  let s = `<rect x="14" y="14" width="64" height="26" rx="8" fill="#fff" class="s-ink" stroke-width="2"/>` + T(46, 31, 'adenosine', 'sm plain');
  const ps = atp ? [104, 136, 168] : [104, 136, 196];
  s += line([[78, 27], [ps[1], 27]], 's-ink', 2) + (atp ? line([[136, 27], [168, 27]], 's-energy', 4) : '');
  for (const x of ps) s += `<circle cx="${x}" cy="27" r="11" fill="#fff" class="s-ink" stroke-width="2"/>` + T(x, 31, 'P', 'plain');
  s += atp ? T(222, 24, 'ATP', 'big', 'start') + T(222, 39, 'charged', 't-energy sm', 'start')
    : T(166, 14, 'energy out', 't-energy sm') + T(222, 24, 'ADP + phosphate', 'big', 'start') + T(222, 39, 'spent', 't-soft sm', 'start');
  s += T(14, 62, atp ? 'The last link holds the energy.' : 'Spent on: muscle contraction, building', 't-soft sm', 'start') + T(14, 76, atp ? 'Break it off to spend it.' : 'proteins, nerve impulses. Respiration recharges it.', 't-soft sm', 'start');
  draw($('atp'), 340, 84, atp ? 'ATP: adenosine with three phosphates, charged.' : 'ADP and a free phosphate: the energy has been spent.', s);
  $('atpgo').textContent = atp ? 'Spend it' : 'Charge it again';
}
on('oxy', drawFork);
$('atpgo').addEventListener('click', () => { atp = !atp; drawAtp(); });

// ---------- 3b. one alveolus -------------------------------------------------------------------------------------
const hex = v => getComputedStyle(document.body).getPropertyValue(v).trim();
const mix = (a, b, t) => { const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = n(a), y = n(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
function drawAlv() {
  const u = +$('alvpos').value / 100, p = clamp((u - .3) / .4);
  const bx = (1 - u) ** 2 * 20 + 2 * u * (1 - u) * 210 + u * u * 400, by = (1 - u) ** 2 * 212 + 2 * u * (1 - u) * 132 + u * u * 212;
  let s = `<defs><linearGradient id="alvg" x1="0" x2="1" y1="0" y2="0"><stop offset=".3" stop-color="${hex('--poor')}"/><stop offset=".7" stop-color="${hex('--rich')}"/></linearGradient></defs>`;
  s += `<path d="M20 212 Q210 132 400 212" fill="none" stroke="url(#alvg)" stroke-width="24" stroke-linecap="round" opacity=".3"/>`;
  s += `<path d="M196 14 L196 30 C 120 36, 118 158, 210 158 S 300 36, 224 30 L224 14" fill="#fff" class="s-ink" stroke-width="2.5"/>`;
  s += T(210, 60, 'alveolus', 'big') + T(210, 76, 'air', 't-soft sm');
  for (let i = 0; i < 5; i++) { const moved = i < Math.round(p * 5); s += dot(moved ? bx - 16 + i * 8 : 178 + i * 16, moved ? by - 20 : 104 + (i % 2) * 12, 4, 'f-rich'); }
  s += arrow(192, 130, 192, 164, 'rich') + T(138, 158, 'oxygen in', 't-rich', 'end') + arrow(228, 166, 228, 132, 'waste') + T(284, 158, 'carbon dioxide out', 't-waste', 'start');
  s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="11" fill="${mix(hex('--poor'), hex('--rich'), p)}" stroke="#fff" stroke-width="2.5"/>`;
  s += T(24, 244, 'from the body: little oxygen', 't-poor', 'start') + T(396, 244, 'back to the heart: oxygen-rich', 't-rich', 'end');
  s += T(210, 212, 'blood capillary', 't-soft sm');
  draw($('alv'), 420, 254, `An alveolus with a blood capillary under it. The red blood cell has picked up ${Math.round(p * 100)} percent of its oxygen load.`, s);
  $('alvcap').textContent = p <= 0 ? 'The red blood cell arrives from the body with little oxygen. The plasma around it carries dissolved carbon dioxide.'
    : p < 1 ? 'Across the thin walls oxygen moves into the blood, where haemoglobin picks it up, and carbon dioxide moves out into the air of the alveolus.'
      : 'Haemoglobin is loaded. This oxygen-rich blood goes to the heart, which pumps it to the whole body. The carbon dioxide leaves with your next breath out.';
}
on('alvpos', drawAlv);
lowStakesCheck($('chk-alv'), { prompt: 'Why does the body carry oxygen and carbon dioxide in two different ways?', options: [
  { label: 'Oxygen dissolves poorly, so it needs a carrier; carbon dioxide dissolves well', right: true, why: 'Haemoglobin, in the red blood cells, has a very strong pull on oxygen. Carbon dioxide is more soluble in water, so most of it simply travels dissolved in the blood.' },
  { label: 'Carbon dioxide is too heavy for a red blood cell', why: 'Weight has nothing to do with it. What matters is how well each gas dissolves in water.' },
  { label: 'Oxygen would otherwise leak out of the capillaries', why: 'Oxygen is meant to leave the capillaries, at the cells. The reason is that too little of it dissolves in the blood by itself.' }] });

// ---------- 4a. the heart: one red blood cell, one lap -------------------------------------------------------------
const STOPS = [
  [248, 311, 0, 'Body capillaries', 'The walls here are one cell thick. The cell hands its oxygen to the body cells and turns from oxygen-rich to oxygen-poor.'],
  [70, 220, 0, 'Vein from the body', 'A thin-walled vein carries it back towards the heart. The pressure is low now, so valves in the vein stop it sliding back.'],
  [152, 137, 0, 'Right atrium', 'The upper right chamber relaxes and collects the oxygen-poor blood. First time into the heart on this lap.'],
  [162, 204, 0, 'Right ventricle', 'The atrium squeezes and the cell drops into the ventricle below. The valve between them shuts behind it, so nothing flows back.'],
  [195, 82, 0, 'Artery to the lungs', 'The right ventricle pumps it out. It is leaving the heart, so this tube is an artery with a thick wall, although the blood in it is oxygen-poor.'],
  [246, 30, 1, 'Lung capillaries', 'Wrapped round the alveoli. The cell picks up oxygen and the blood gives up carbon dioxide.'],
  [255, 82, 1, 'Vein from the lungs', 'Back towards the heart, so this is a vein, although the blood in it is oxygen-rich.'],
  [268, 137, 1, 'Left atrium', 'The upper left chamber collects the oxygen-rich blood. Second time into the heart on this lap.'],
  [258, 204, 1, 'Left ventricle', 'Down past another valve. This chamber pumps the blood out to the whole body.'],
  [258, 262, 1, 'Artery to the body', 'Out under high pressure, in an artery with a thick, elastic wall. It branches smaller and smaller until it reaches capillaries.'],
  [248, 311, 0, 'Body capillaries again', 'One full lap, and the cell went through the heart twice: once for the lungs, once for the body. That is double circulation.'],
];
function drawHeart() {
  const k = +$('heartpos').value, [cx, cy, rich, name, text] = STOPS[k], passes = k >= 7 ? 2 : k >= 2 ? 1 : 0;
  $('heartVal').textContent = k + 1;
  let s = '';
  s += line([[150, 309], [70, 309], [70, 125], [120, 125]], 's-poor', 3) + line([[195, 160], [195, 54]], 's-poor', 8) + line([[255, 54], [255, 92]], 's-rich', 3) + line([[258, 225], [258, 288]], 's-rich', 8);
  s += line([[62, 262], [70, 252], [78, 262]], 's-poor', 2);   // a valve in the vein
  s += `<rect x="150" y="6" width="120" height="48" rx="14" fill="#fff" class="s-ink" stroke-width="2"/>` + T(186, 28, 'lungs', 'big') + T(186, 44, 'oxygen in', 't-rich sm');
  s += `<rect x="150" y="288" width="120" height="46" rx="14" fill="#fff" class="s-ink" stroke-width="2"/>` + T(190, 308, 'body cells', 'big') + T(190, 324, 'take oxygen', 't-poor sm');
  s += `<rect x="120" y="92" width="65" height="60" rx="8" fill="#e8eefc" class="s-poor" stroke-width="2.5"/><rect x="120" y="162" width="85" height="64" rx="8" fill="#e8eefc" class="s-poor" stroke-width="4"/>`;
  s += `<rect x="235" y="92" width="65" height="60" rx="8" fill="#fde8e8" class="s-rich" stroke-width="2.5"/><rect x="215" y="162" width="85" height="64" rx="8" fill="#fde8e8" class="s-rich" stroke-width="4"/>`;
  s += T(152, 106, 'right', 't-poor sm') + T(152, 118, 'atrium', 't-poor sm') + T(162, 180, 'right ventricle', 't-poor sm');
  s += T(268, 106, 'left', 't-rich sm') + T(268, 118, 'atrium', 't-rich sm') + T(258, 180, 'left ventricle', 't-rich sm');
  for (const x of [152, 268]) s += line([[x - 11, 152], [x, 162], [x + 11, 152]], 's-ink', 2.5);
  s += T(112, 160, 'valve', 'sm', 'end') + T(308, 160, 'valve', 'sm', 'start');
  s += T(178, 72, 'artery to the lungs', 't-poor sm', 'end') + T(272, 72, 'vein from the lungs', 't-rich sm', 'start') + T(270, 252, 'artery to the body', 't-rich sm', 'start') + T(270, 266, '(thick wall)', 't-soft sm', 'start');
  s += T(60, 190, 'vein from the body (thin wall)', 't-poor sm', 'middle', 'transform="rotate(-90 60 190)"') + T(84, 266, 'valve', 'sm', 'start');
  s += T(412, 20, 'Through the heart', 't-soft sm', 'end') + T(412, 36, `this lap: ${passes} of 2`, 'big', 'end');
  s += `<circle cx="${cx}" cy="${cy}" r="10" class="${rich ? 'f-rich' : 'f-poor'}" stroke="#fff" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="12" class="f-none s-ink" stroke-width="1.5"/>`;
  draw($('heart'), 420, 340, `The heart with its four chambers, the lungs above and the body below. The red blood cell is at: ${name}. It is oxygen-${rich ? 'rich' : 'poor'}.`, s);
  $('heartcap').innerHTML = `<strong>${name}.</strong> ${text}`;
}
on('heartpos', drawHeart);
$('heartgo').addEventListener('click', () => { const r = $('heartpos'); r.value = +r.value >= 10 ? 1 : +r.value + 1; drawHeart(); });
lowStakesCheck($('chk-heart'), { prompt: 'The blood in the artery that runs from the heart to the lungs is…', options: [
  { label: 'Oxygen-rich, because all arteries carry oxygen-rich blood', why: 'An artery is named for its direction, away from the heart, not for what its blood holds. This one leaves the right ventricle.' },
  { label: 'Oxygen-poor: it is on its way to collect oxygen', right: true, why: 'It comes from the right side of the heart, which holds blood back from the body. It is an artery only because it carries blood away from the heart.' },
  { label: 'A mix of the two', why: 'The two sides of the heart are separated so that oxygen-rich and oxygen-poor blood never mix.' }] });

// ---------- 4b. artery, vein, capillary ----------------------------------------------------------------------------
const VCAP = {
  artery: 'Artery: carries blood away from the heart. The blood comes out under high pressure, so the wall is thick and elastic.',
  vein: 'Vein: brings blood back to the heart. The pressure is low by now, so the wall is thin, and valves keep the blood moving one way only.',
  cap: 'Capillary: the smallest vessel, with a wall one cell thick. Oxygen and food pass out to the cells through it, and wastes pass in.',
};
function drawVessel() {
  const k = picked('vessel'), w = k === 'artery' ? 15 : k === 'vein' ? 5 : 2, r = k === 'cap' ? 14 : 36;
  let s = `<circle cx="84" cy="70" r="${r}" fill="#fff" class="s-edge" stroke-width="${w}"/>` + T(84, 134, 'cut across', 't-soft sm');
  const top = 70 - r, bot = 70 + r;
  s += `<rect x="180" y="${top}" width="220" height="${2 * r}" fill="#fff"/>` + line([[180, top], [400, top]], 's-edge', w) + line([[180, bot], [400, bot]], 's-edge', w);
  if (k === 'artery') s += arrow(200, 70, 380, 70, 'ink', 4, 11) + T(290, 60, 'high pressure, away from the heart', 'sm') + T(290, 18, 'thick, elastic wall');
  if (k === 'vein') s += line([[270, top + 3], [292, 70]], 's-edge', 3) + line([[270, bot - 3], [292, 70]], 's-edge', 3) + arrow(196, 70, 262, 70, 'ink', 2.5) + arrow(304, 70, 384, 70, 'ink', 2.5) + T(290, 22, 'thin wall, with a valve') + T(290, 124, 'low pressure, back to the heart', 'sm');
  if (k === 'cap') s += arrow(240, 66, 240, 30, 'rich', 2.5, 7) + arrow(270, 66, 270, 30, 'fuel', 2.5, 7) + arrow(330, 104, 330, 76, 'waste', 2.5, 7) + T(255, 22, 'oxygen and food out', '', 'middle') + T(330, 120, 'wastes in', 't-waste') + T(200, 120, 'wall one cell thick', 'sm');
  draw($('vesselfig'), 420, 140, VCAP[k], s);
  $('vesselcap').textContent = VCAP[k];
}
on('vessel', drawVessel);

// ---------- 4c. xylem and phloem -----------------------------------------------------------------------------------
const PCAP = {
  xylem: 'Xylem: water and minerals, one way only, upwards. Water evaporating from the leaf (transpiration) pulls the whole column up from the roots.',
  phloem: 'Phloem: food made in the leaf, both ways, down to the roots and up to the growing bud. Loading the sugar uses energy from ATP.',
};
function drawPlant() {
  const x = picked('pipe') === 'xylem';
  let s = line([[20, 232], [400, 232]], 's-edge', 2) + T(28, 226, 'soil', 't-soft sm', 'start');
  for (const [a, b] of [[150, 284], [205, 292], [262, 284]]) s += line([[207, 236], [a, b]], 's-edge', 5);
  s += `<g class="${x ? '' : 'off'}">${line([[198, 250], [198, 64]], 's-edge', 15)}${line([[198, 250], [198, 64]], 's-tube', 11)}</g><g class="${x ? 'off' : ''}">${line([[216, 250], [216, 64]], 's-edge', 15)}${line([[216, 250], [216, 64]], 's-tube', 11)}</g>`;
  s += line([[222, 118], [262, 104]], 's-leaf', 5) + `<ellipse cx="312" cy="96" rx="54" ry="22" fill="#f4faf4" class="s-leaf" stroke-width="2.5"/>` + T(312, 100, 'leaf', 't-leaf');
  s += `<circle cx="207" cy="46" r="15" fill="#f4faf4" class="s-leaf" stroke-width="2.5"/>` + T(207, 22, 'growing bud', 't-leaf');
  s += T(186, 214, 'xylem', x ? 'big' : 't-soft', 'end') + T(228, 214, 'phloem', x ? 't-soft' : 'big', 'start');
  if (x) {
    s += arrow(198, 228, 198, 176, 'water', 3) + arrow(198, 164, 198, 112, 'water', 3) + arrow(204, 112, 258, 98, 'water', 3);
    s += arrow(120, 272, 160, 262, 'water', 2.5) + T(114, 262, 'water and minerals', 't-water', 'end') + T(114, 276, 'enter the roots', 't-water', 'end');
    for (const a of [290, 312, 334]) s += arrow(a, 70, a + 6, 44, 'water', 2, 6);
    s += T(318, 20, 'transpiration:', 't-water') + T(318, 34, 'water vapour leaves', 't-water sm') + T(186, 150, 'suction pulls', '', 'end') + T(186, 164, 'the column up', '', 'end');
  } else {
    s += arrow(262, 104, 224, 116, 'fuel', 3) + arrow(216, 110, 216, 70, 'fuel', 3) + arrow(216, 130, 216, 182, 'fuel', 3) + arrow(216, 192, 216, 246, 'fuel', 3);
    s += T(312, 60, 'food made here', 't-fuel') + T(184, 92, 'up to the bud', 't-fuel', 'end') + T(236, 262, 'down to the roots', 't-fuel', 'start');
    s += T(236, 146, 'sugar loaded using', 't-energy', 'start') + T(236, 160, 'energy from ATP', 't-energy', 'start');
  }
  draw($('plant'), 420, 300, PCAP[x ? 'xylem' : 'phloem'], s);
  $('plantcap').textContent = PCAP[x ? 'xylem' : 'phloem'];
}
on('pipe', drawPlant);
lowStakesCheck($('chk-plant'), { prompt: 'It is spring. Sugar stored in a root all winter is needed by the buds at the top. Which pipe carries it?', options: [
  { label: 'Xylem, because the sugar has to go up', why: 'Direction does not decide it. Xylem carries water and minerals, and only upwards.' },
  { label: 'Phloem, which moves food wherever it is needed', right: true, why: 'Phloem carries food in both directions. Here it runs upward, from storage in the root or stem to the growing buds.' },
  { label: 'Neither: sugar only moves down from leaves', why: 'Phloem can move food up as well as down. It goes from where there is plenty to where it is needed.' }] });

// ---------- between 4 and 5 ----------------------------------------------------------------------------------------
pausePredict($('pause2'), { prompt: 'Your kidneys filter about 180 litres of fluid out of your blood every day. You pass only a litre or two of urine. Where do you think the rest goes?',
  options: ['It is lost as sweat', 'It goes back into the blood', 'It is stored in the bladder'],
  reveal: 'Almost all of it is taken straight back into the blood, a little further along the same tiny tube. The next part lets you do that taking back by hand.' });

// ---------- 5. the nephron ---------------------------------------------------------------------------------------
const TUB = [[100, 70], [300, 70], [300, 130], [120, 130], [120, 190], [350, 190]], TLEN = [];
{ let L = 0; TUB.forEach((p, i) => { if (i) L += Math.hypot(p[0] - TUB[i - 1][0], p[1] - TUB[i - 1][1]); TLEN.push(L); }); }
const along = L => { for (let i = 1; i < TUB.length; i++) if (L <= TLEN[i]) { const f = (L - TLEN[i - 1]) / (TLEN[i] - TLEN[i - 1]); return [TUB[i - 1][0] + f * (TUB[i][0] - TUB[i - 1][0]), TUB[i - 1][1] + f * (TUB[i][1] - TUB[i - 1][1])]; } return TUB.at(-1); };
const GATES = [['rg', 150, 'glucose'], ['ra', 215, 'amino acids'], ['rw', 278, 'water']];
const tok = (kind, x, y) => kind === 'g' ? `<polygon points="${x - 4},${y} ${x - 2},${y - 3.6} ${x + 2},${y - 3.6} ${x + 4},${y} ${x + 2},${y + 3.6} ${x - 2},${y + 3.6}" class="f-fuel"/>` : kind === 'a' ? `<rect x="${x - 3.2}" y="${y - 3.2}" width="6.4" height="6.4" class="f-fuel"/>`
  : kind === 'w' ? dot(x, y, 3.2, 'f-water') : `<polygon points="${x},${y - 4} ${x + 4},${y + 3} ${x - 4},${y + 3}" class="f-waste"/>`;
const nephHost = $('neph');
function drawNeph() {
  const t = +$('nephpos').value, total = TLEN.at(-1);
  const L = t <= 18 ? -1 : t >= 88 ? total + 1 : (t - 18) / 70 * total;
  const pos = t <= 8 ? [66, 70] : t <= 18 ? [66 + (t - 8) / 10 * 34, 70] : t >= 88 ? [350, 190 + (t - 88) / 12 * 96] : along(L);
  const openG = GATES.map(([id]) => $(id).checked), took = GATES.map(([, x], i) => openG[i] && L >= TLEN[4] + (x - 120));
  let s = '';
  s += line([[70, 90], [70, 222], [320, 222], [320, 262]], 's-rich', 5) + arrow(320, 258, 320, 276, 'rich', 5, 9) + T(310, 262, 'blood goes on', 't-rich sm', 'end');
  s += line([[350, 26], [350, 310]], 's-edge', 26) + line([[350, 26], [350, 310]], 's-tube', 22);
  s += line(TUB, 's-edge', 26) + line(TUB, 's-tube', 22);
  s += `<path d="M58 40 A 32 32 0 1 1 58 100" fill="var(--tube)" class="s-edge" stroke-width="3"/>`;
  s += arrow(6, 40, 50, 62, 'rich', 5, 9) + T(4, 84, 'blood in', 't-rich sm', 'start');
  s += `<path d="M52 62 C 88 50, 88 74, 60 70 S 84 92, 70 90" class="f-none s-rich" stroke-width="5" stroke-linecap="round"/>`;
  GATES.forEach(([id, x, name], i) => {
    s += tok('gaw'[i], x, 153) + T(x, 172, name, 'sm', 'middle');
    s += openG[i] ? `<rect x="${x - 9}" y="200" width="18" height="6" fill="#fff"/>` + arrow(x, 198, x, 216, i === 2 ? 'water' : 'fuel', 2.5, 7) + T(x, 240, 'door open', 't-soft sm')
      : `<rect x="${x - 9}" y="199" width="18" height="7" rx="2" class="f-ink"/>` + T(x, 240, 'door shut', 't-soft sm');
  });
  s += tok('u', 392, 250) + T(388, 268, 'urea', 't-waste sm', 'middle') + T(388, 282, 'goes on', 't-waste sm', 'middle') + T(340, 326, 'urine, on to the ureter', 'sm', 'end');
  // what the droplet still holds, and what has gone back into the blood
  const inDrop = [['g', -5, -5, !took[0]], ['a', 5, -5, !took[1]], ['w', -6, 4, !took[2]], ['w', 6, 5, !took[2]], ['w', 0, 7, true], ['u', 0, 0, true]];
  s += `<circle cx="${pos[0].toFixed(1)}" cy="${pos[1].toFixed(1)}" r="${t <= 8 ? 0 : 11}" fill="#fff" class="s-ink" stroke-width="1.5"/>`;
  for (const [k, dx, dy, here] of inDrop) if (here) s += tok(k, pos[0] + dx, pos[1] + dy);
  GATES.forEach(([, x], i) => { if (took[i]) s += i === 2 ? tok('w', x + 10, 222) + tok('w', 320, 238) : tok('ga'[i], x + 14, 222); });
  const lost = GATES.filter((g, i) => !took[i]).map(g => g[2]), back = GATES.filter((g, i) => took[i]).map(g => g[2]);
  const cap = t <= 8 ? '<strong>In the glomerulus.</strong> Blood arrives in a knot of very thin-walled capillaries.'
    : t <= 18 ? '<strong>Filtration.</strong> Water, and the small things dissolved in it, pass out of the blood into Bowman\'s capsule: glucose, amino acids, salts and urea together.'
      : t < 88 ? `<strong>Along the tubule.</strong> ${back.length ? `Back in the blood so far: ${back.join(', ')}.` : 'Nothing has been taken back yet.'} ${openG.every(Boolean) ? '' : 'A door that is shut lets nothing through: open it before the droplet passes.'}`
        : `<strong>In the collecting duct.</strong> What arrives is urine: urea and some water${lost.length ? `, and with it ${lost.join(' and ').replace('water', 'far too much water')}, which the body needed. Open ${lost.length > 1 ? 'those doors' : 'that door'} and run the droplet again.` : '. Glucose, amino acids and most of the water are back in the blood. That is selective reabsorption.'}`;
  nephHost.querySelector('svg')?.remove();
  nephHost.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 420 334" role="img" aria-label="${cap.replace(/<[^>]+>/g, '')}">${s}</svg>`);
  $('nephcap').innerHTML = cap;
}
spatialDiagram(nephHost, [
  { x: 16, y: 5, text: 'glomerulus' }, { x: 26.5, y: 11, text: 'Bowman\'s capsule', align: 'left' }, { x: 50, y: 30, text: 'tubule' },
  { x: 30, y: 78, text: 'capillary', color: 'var(--rich)' }, { x: 80, y: 4.5, text: 'collecting duct' },
]);
for (const id of ['nephpos', 'rg', 'ra', 'rw']) on(id, drawNeph);

// worked → you finish it → on your own (Renkl & Atkinson 2003). The 180 L and "a litre or two" are the chapter's.
fadedProblem($('faded'), { stages: [
  { kind: 'worked', title: 'A day with 2 litres of urine', intro: 'First filtrate in a day: about 180 L. Urine passed: 2 L.', steps: [
    { text: 'Litres taken back = filtrate − urine = 180 − 2 =', answer: 178, unit: 'L', explain: 'Whatever was filtered and did not leave as urine went back into the blood.' },
    { text: 'Share taken back = 178 ÷ 180 × 100 =', answer: 98.9, unit: '%', explain: 'Nearly all of it. The filter is generous; the tubule is careful.' }] },
  { kind: 'completion', title: 'A day with 1 litre of urine', intro: 'Same 180 L of filtrate, but only 1 L of urine.', steps: [
    { text: 'Litres taken back = 180 − 1 =', answer: 179, unit: 'L', given: true, explain: 'Filtrate minus urine, as before.' },
    { text: 'Share taken back = 179 ÷ 180 × 100 = ? (to one decimal place)', answer: 99.4, unit: '%', tol: 0.06, hint: 'Divide 179 by 180, then multiply by 100.', explain: 'With less spare water in the body, even more is taken back.' }] },
  { kind: 'independent', title: 'A day with 1.5 litres of urine', intro: 'Filtrate 180 L, urine 1.5 L. Both steps are yours.', steps: [
    { text: 'Litres taken back =', answer: 178.5, unit: 'L', tol: 0.01, hint: 'Filtrate minus urine.', explain: '180 − 1.5.' },
    { text: 'Share taken back (to one decimal place) =', answer: 99.2, unit: '%', tol: 0.06, hint: 'Litres taken back ÷ 180 × 100.', explain: '178.5 ÷ 180 × 100. A dialysis machine cannot do this step, which is why it works differently from a nephron.' }] },
] });

// ---------- from memory: the clinic --------------------------------------------------------------------------------
const TF = (host, prompt, truth, whyT, whyF, justify) => lowStakesCheck($(host), { prompt, options: [
  { label: 'True', right: truth, why: whyT }, { label: 'False', right: !truth, why: whyF }], justify: { prompt: 'Why?', options: justify } });
TF('clinic1', 'A textbook patient has very few platelets. "So oxygen can no longer reach the cells." True or false?', false,
  'Think about which part of the blood carries oxygen, and what platelets are for.', 'Oxygen transport does not depend on platelets.', [
    { label: 'Oxygen is carried by haemoglobin in red blood cells; platelets help blood clot at a leak', right: true, why: 'Few platelets means a leak is plugged more slowly. The red blood cells go on carrying oxygen.' },
    { label: 'Oxygen is carried dissolved in plasma, so no cells are needed', why: 'It is carbon dioxide that travels mostly dissolved. Oxygen needs haemoglobin in the red blood cells.' },
    { label: 'Platelets carry carbon dioxide, not oxygen', why: 'Platelets carry neither gas. Their job is to help the blood clot.' }]);
TF('clinic2', 'Bile contains no digestive enzyme, yet if too little bile reaches the small intestine, fat digestion suffers. True or false?', true,
  'Bile matters to fat digestion without being an enzyme.', 'It does suffer. Think about what bile does to the fat before any enzyme arrives.', [
    { label: 'Bile itself splits fat into fatty acids and glycerol', why: 'That last cut is made by enzymes, lipase and then the intestinal juice. Bile prepares the fat for them.' },
    { label: 'Bile salts break fat into small globules for lipase, and bile makes the acidic food alkaline', right: true, why: 'Small globules give lipase far more surface, and the pancreatic enzymes need alkaline surroundings. Without bile both are missing.' },
    { label: 'Bile carries the fat to the liver for digestion', why: 'Bile flows the other way, from the liver into the intestine. Fat is digested in the intestine.' }]);
TF('clinic3', 'After a sudden hard sprint a runner\'s calf cramps. "The muscle cells ran short of oxygen and made ethanol." True or false?', false,
  'The first half is right. Check the product.', 'Short of oxygen, yes. But ethanol is not what a muscle makes.', [
    { label: 'Muscle short of oxygen turns pyruvate into lactic acid; ethanol is what yeast makes', right: true, why: 'Lactic acid building up in the muscle causes the cramp. Ethanol and carbon dioxide come from yeast.' },
    { label: 'Muscle never works without oxygen', why: 'It can, for a short while, by turning pyruvate into lactic acid. It gets only a little energy that way.' },
    { label: 'The cramp comes from carbon dioxide trapped in the mitochondria', why: 'With oxygen short, pyruvate is not going through the mitochondria. It is turned into lactic acid instead.' }]);
TF('clinic4', 'An artificial kidney does everything a nephron does: it filters the blood and then reabsorbs what is useful. True or false?', false,
  'One of those two steps does not happen in the machine.', 'The machine and the nephron differ in one important way.', [
    { label: 'The machine filters nothing; it only stores urine', why: 'It does clean the blood: nitrogen wastes diffuse out into the dialysing fluid.' },
    { label: 'In dialysis the wastes diffuse into a fluid that has none, and nothing is reabsorbed', right: true, why: 'The dialysing fluid matches blood except that it holds no nitrogen wastes, so only those leave. There is no reabsorption step at all.' },
    { label: 'The machine reabsorbs glucose but not water', why: 'There is no reabsorption of anything in haemodialysis.' }]);
TF('clinic5', 'A potted plant stands in good light with its stomata shut all day. It goes on making carbohydrate as usual. True or false?', false,
  'Light is one input. What is the other one that comes in from the air?', 'With the pores shut, something it needs cannot get in.', [
    { label: 'With the pores shut no carbon dioxide gets in, so there is nothing to reduce to carbohydrate', right: true, why: 'Chlorophyll can still absorb light, but the third event needs carbon dioxide, which enters through open stomata.' },
    { label: 'With the pores shut no light gets in', why: 'Light does not come in through the stomata. It is absorbed by chlorophyll in the leaf cells.' },
    { label: 'With the pores shut the roots stop taking up minerals', why: 'What stalls first is the supply of carbon dioxide through the stomata.' }]);

// ---------- from memory: the blank map -----------------------------------------------------------------------------
const MAP = [
  ['mouth', 'Mouth', 'Salivary amylase starts on the starch here.', 'This is where food is crushed and wetted with saliva.'],
  ['stomach', 'Stomach', 'Acid, pepsin and mucus: protein digestion starts.', 'This is the acid bag where pepsin works on protein.'],
  ['si', 'Small intestine', 'Bile, trypsin and lipase finish the digestion, and the villi absorb the glucose.', 'This is the longest part of the canal, where digestion is finished and villi absorb food.'],
  ['plasma', 'Blood plasma', 'Dissolved glucose is carried to every cell.', 'This is the fluid that carries dissolved food round the body.'],
  ['cyto', 'Cytoplasm of a cell', 'Glucose is split into pyruvate here, in every kind of cell.', 'This is where glucose (6 carbons) becomes pyruvate (3 carbons).'],
  ['mito', 'Mitochondria', 'With oxygen, pyruvate is broken down to carbon dioxide and water, and the energy goes into ATP.', 'This is where pyruvate is broken down using oxygen.'],
  ['neph', 'Nephron', 'Urea from the cell\'s work is filtered out of the blood and leaves as urine.', 'This is the kidney\'s filter, where wastes leave the blood.'],
];
const SLOTJOB = ['Nutrition', 'Nutrition', 'Nutrition', 'Transportation', 'Respiration', 'Respiration', 'Excretion'], PART = { Nutrition: 'seg2', Transportation: 'seg4', Respiration: 'seg3', Excretion: 'seg5' };
const mapHost = $('map');
const board = matchBoard(mapHost, {
  cards: [3, 6, 0, 5, 2, 4, 1].map(i => ({ id: MAP[i][0], label: MAP[i][1] })),
  slots: MAP.map((m, i) => ({ id: 's' + i, label: `Stop ${i + 1}${i === 0 ? ' · the bite goes in' : i === 6 ? ' · a waste leaves' : ''}`, accepts: m[0] })),
  why: (c, sl) => { const m = MAP.find(m => m[0] === c), k = +sl.slice(1); return MAP[k][0] === c ? m[2] : `${m[3]} Does that come ${MAP.indexOf(m) < k ? 'earlier' : 'later'} on the journey?`; },
  onChange: () => { if (mapHost.classList.contains('laid')) lay(); },
}, () => { if (mapHost.classList.contains('laid')) lay(); else $('mapcap').textContent = 'All seven stops, from memory. Now lay the loop over it.'; });
function lay() {
  const placed = Object.values(board.placed()), gaps = new Set();
  mapHost.classList.add('laid');
  mapHost.querySelectorAll('.nk-slot').forEach((d, i) => { d.dataset.job = SLOTJOB[i]; const gap = !placed.includes('s' + i); d.classList.toggle('gap', gap); if (gap) gaps.add(SLOTJOB[i]); });
  $('mapcap').innerHTML = gaps.size ? `The four jobs of the loop now sit over your seven stops. The dashed stops are still empty. Before you fill them, you may want another look at ${[...gaps].map(j => `<a href="#${PART[j]}">${j}</a>`).join(', ')}.`
    : 'The loop fits your map with no gaps: three stops of Nutrition, one of Transportation, two of Respiration, one of Excretion. Transportation is really every arrow in between as well.';
}
$('overlay').addEventListener('click', lay);
$('mapreset').addEventListener('click', () => { board.reset(); mapHost.classList.remove('laid'); mapHost.querySelectorAll('.nk-slot').forEach(d => d.classList.remove('gap')); $('mapcap').textContent = ''; });

exitTicket($('ticket'), BANK);
whyModal($('why'));

drawLoop(); drawLeaf(); drawEat(); drawGut(); drawFork(); drawAtp(); drawAlv(); drawHeart(); drawVessel(); drawPlant(); drawNeph();

// Together: sliders, radio buttons and checkboxes are shared by themselves. What lives only here is which job
// of the loop is lit and whether the ATP is charged. Answers to the checks stay each person's own (data-local).
share(() => ({ node, atp }), st => {
  if (!st || typeof st !== 'object') return;
  if (Number.isInteger(st.node) && st.node >= 0 && st.node < 4) { node = st.node; drawLoop(); }
  if (typeof st.atp === 'boolean') { atp = st.atp; drawAtp(); }
});
