// Print Culture and the Modern World (NCERT Class 10 History, India and the Contemporary World – II, chapter 5).
// Five parts: then and now, make a book three ways, three regions, the 1878 debate, from memory.
// Every fact, name and number on this page was checked against the chapter; the bars in part 2 are driven by the
// learner's own clicks and are labelled as a sketch, with the chapter's own figures shown separately.
//
// The shared pieces (kit.js) carry the reasons for the design: a few new things per part and hints that can be
// switched off (Sweller, van Merriënboer & Paas 1998; Kalyuga et al. 2003), a worked example fading into the
// learner's own work (Renkl & Atkinson 2003: the first debate board has two cards placed, the second none),
// words on the picture (Mayer 2009), recall with the reason straight away (Roediger & Butler 2011).
// The flashcard deck in part 5 is this page's own: the kit has no "write, then turn" card.
import { modeToggle, mode, lowStakesCheck, pausePredict, matchBoard, spatialDiagram, exitTicket, whyModal, store } from '../../kit.js';
import { share } from '../../../together/share.js';
import { BANK } from './bank.js';

const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
// one colour, one meaning (declared in page.css)
const C = { tech: css('--tech') || '#1d4ed8', voice: css('--voice') || '#15803d', fear: css('--fear') || '#be185d', cost: css('--cost') || '#92400e', reach: css('--reach') || '#0f766e', ink: '#44403c', faint: '#d6d3d1' };
const press = (group, on) => { for (const b of group) b.setAttribute('aria-pressed', String(on(b))); };

modeToggle($('mode1'));
modeToggle($('mode4'));

// ---------- 1. Then and now ----------
const CASES = {
  de: {
    tech: 'The printing press, about seventy years after Gutenberg perfected it.',
    voice: 'Martin Luther, a religious reformer. His Ninety Five Theses criticised practices of the Roman Catholic Church, and were reproduced in vast numbers.',
    fear: 'The Roman Church, troubled by people reading and questioning the faith for themselves. From 1558 it kept an Index of Prohibited Books.',
  },
  fr: {
    tech: 'Presses pouring out books, newspapers and journals for a public where many more people could now read.',
    voice: 'Thinkers such as Voltaire and Rousseau, widely read, and the makers of cartoons about the court.',
    fear: 'The monarchy. By the 1780s writing that mocked the royalty circulated underground.',
  },
  in: {
    tech: 'Presses printing newspapers and cheap books in Indian languages.',
    voice: 'Editors of vernacular newspapers, and writers such as Rashsundari Debi (Amar Jiban, 1876) and Jyotiba Phule (Gulamgiri, 1871).',
    fear: 'The colonial government. After the revolt of 1857 it grew wary of the "native" press, and in 1878 passed the Vernacular Press Act.',
  },
  online: {
    tech: 'A phone and a connection. Posting costs almost nothing and reaches thousands.',
    voice: 'Almost anyone, including people no newspaper or publisher would have printed.',
    fear: 'Rumours and false stories travel as fast as true ones. People in power, and ordinary readers too, argue over what should be taken down, and who decides.',
  },
};
let era = 'print', pcase = 'de';
function eraPicture() {
  const online = era === 'online', n = online ? 40 : 12, sx = 62, sy = 78;
  let s = '';
  for (let i = 0; i < n; i++) {
    const col = online ? i % 5 : i % 3, row = online ? Math.floor(i / 5) : Math.floor(i / 3);
    const x = online ? 190 + col * 34 + (row % 2) * 12 : 210 + col * 50 + (row % 2) * 18, y = online ? 16 + row * 17 : 24 + row * 34;
    s += `<line x1="${sx + 26}" y1="${sy}" x2="${x - 6}" y2="${y}" stroke="${C.faint}" stroke-width="1"/>`;
    s += online ? `<rect x="${x - 4}" y="${y - 6}" width="8" height="12" rx="2" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/>`
      : `<rect x="${x - 7}" y="${y - 9}" width="14" height="18" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/><path d="M${x - 4} ${y - 4}h8M${x - 4} ${y}h8M${x - 4} ${y + 4}h5" stroke="${C.ink}" stroke-width="1"/>`;
  }
  // the source: a small screw press, or a phone
  s += online
    ? `<rect x="${sx - 16}" y="${sy - 30}" width="32" height="60" rx="6" fill="#fff" stroke="${C.tech}" stroke-width="3"/><path d="M${sx - 9} ${sy - 14}h18M${sx - 9} ${sy - 5}h18M${sx - 9} ${sy + 4}h11" stroke="${C.tech}" stroke-width="2.5" stroke-linecap="round"/><circle cx="${sx}" cy="${sy + 21}" r="2.5" fill="${C.tech}"/>`
    : `<path d="M${sx - 26} ${sy + 32}V${sy - 32}H${sx + 26}V${sy + 32}" fill="none" stroke="${C.tech}" stroke-width="4"/><path d="M${sx} ${sy - 32}V${sy + 2}M${sx - 20} ${sy - 18}H${sx + 12}" stroke="${C.tech}" stroke-width="3" stroke-linecap="round"/><rect x="${sx - 18}" y="${sy + 2}" width="36" height="7" fill="${C.tech}"/><rect x="${sx - 20}" y="${sy + 14}" width="40" height="5" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/><rect x="${sx - 22}" y="${sy + 20}" width="44" height="8" fill="${C.ink}"/>`;
  const host = $('eraPic');
  host.innerHTML = `<svg viewBox="0 0 360 156" role="img" aria-label="${online ? 'One phone sending a post to forty screens' : 'One printing press sending copies of a page to twelve readers'}">${s}</svg>`;
  spatialDiagram(host, [
    { x: 17, y: 92, text: online ? 'one phone' : 'one press', color: C.tech },
    { x: 70, y: 94, text: online ? 'thousands of screens' : 'many copies, many readers' },
  ]);
}
function showEra() {
  press([$('eraPrint'), $('eraOnline')], b => (b.id === 'eraOnline') === (era === 'online'));
  press($('caseRow').children, b => b.dataset.case === pcase);
  $('caseRow').hidden = era === 'online';
  const d = CASES[era === 'online' ? 'online' : pcase];
  $('eraTech').textContent = d.tech; $('eraVoice').textContent = d.voice; $('eraFear').textContent = d.fear;
  eraPicture();
}
$('eraPrint').addEventListener('click', () => { era = 'print'; showEra(); });
$('eraOnline').addEventListener('click', () => { era = 'online'; showEra(); });
for (const b of $('caseRow').children) b.addEventListener('click', () => { pcase = b.dataset.case; showEra(); });

lowStakesCheck($('check1'), {
  prompt: 'You switched between four situations. What stayed the same in all of them?',
  options: [
    { label: 'The same machine was used', why: 'The machine was the one thing that changed: a press in three of them, a phone in the fourth.' },
    { label: 'Cheap copying gave new people a voice, and alarmed someone with power', right: true, why: 'That is the pattern the chapter follows through every country it visits.' },
    { label: 'The rulers always managed to stop the new ideas', why: 'They tried. The chapter shows the ideas kept moving: Luther was read in vast numbers, and India\'s nationalist papers grew in spite of the 1878 Act.' },
  ],
});

// ---------- 2. Make a book three ways ----------
const WORDS = ['A', 'book', 'for', 'every', 'reader'], NW = WORDS.length;
// what one click stands for: a word written, half a word carved (cut, then cleared), a word set, a sheet printed
const SETUP = { hand: 0, block: 2 * NW, type: NW };
const fresh = () => ({ hand: { w: 0, c: 0 }, block: { w: 0, c: 0 }, type: { w: 0, c: 0 } });
let method = 'hand', sand = fresh(), pulled = false, real = false;
const effort = m => { const s = sand[m]; return !s.c ? null : m === 'hand' ? NW : (SETUP[m] + s.c) / s.c; };

function pile(n) {
  let s = '';
  const k = Math.min(n, 12);
  for (let i = 0; i < k; i++) s += `<rect x="${262 + (i % 2) * 3}" y="${150 - i * 9}" width="78" height="7" fill="#fff" stroke="${C.reach}" stroke-width="1.5"/>`;
  return s + `<text x="302" y="178" text-anchor="middle" font-size="14" font-weight="700" fill="${C.reach}">${n} ${n === 1 ? 'copy' : 'copies'}</text>`;
}
const line = (words, x, y, attrs) => `<text x="${x}" y="${y}" ${attrs}>${words}</text>`;
function benchPicture() {
  const s = sand[method], host = $('bench');
  let g = '', labels = [], alt = '';
  if (method === 'hand') {
    g += `<rect x="18" y="14" width="214" height="150" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>`;
    for (let i = 0; i < 4; i++) g += `<path d="M34 ${58 + i * 30}H216" stroke="${C.faint}" stroke-width="1"/>`;
    const done = WORDS.slice(0, s.w).join(' ');
    g += line(WORDS.slice(0, Math.min(s.w, 3)).join(' '), 36, 54, `font-size="24" font-style="italic" font-family="cursive, serif" fill="${C.ink}"`);
    if (s.w > 3) g += line(WORDS.slice(3, s.w).join(' '), 36, 84, `font-size="24" font-style="italic" font-family="cursive, serif" fill="${C.ink}"`);
    labels = [{ x: 35, y: 80, text: s.w === NW ? 'one copy finished' : s.w ? 'still writing…' : 'a blank page', color: C.tech }];
    alt = `A page written by hand. Words written so far: ${done || 'none'}. Copies finished: ${s.c}.`;
  } else if (method === 'block') {
    const cut = Math.floor(s.w / 2), part = s.w % 2;
    // the sheet above shows the last print; the block below is carved back to front
    g += `<rect x="18" y="12" width="214" height="56" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>`;
    if (s.c) g += line(WORDS.join(' '), 125, 47, `font-size="17" font-weight="700" text-anchor="middle" fill="${C.ink}"`);
    g += `<rect x="18" y="92" width="214" height="62" rx="3" fill="#efeae2" stroke="${C.tech}" stroke-width="3"/>`;
    const shown = WORDS.slice(0, cut).join(' '), next = part ? WORDS[cut] : '';
    g += `<g transform="translate(250 0) scale(-1 1)"><text x="125" y="130" font-size="17" font-weight="700" text-anchor="middle"><tspan fill="${C.tech}">${shown}</tspan>${next ? `<tspan fill="none" stroke="${C.tech}" stroke-width=".8"> ${next}</tspan>` : ''}</text></g>`;
    labels = [{ x: 35, y: 9, text: s.c ? 'paper: the print' : 'paper', color: C.ink }, { x: 35, y: 88, text: s.w < 2 * NW ? 'woodblock: carving…' : 'woodblock, inked', color: C.tech }];
    alt = `A woodblock with ${cut} of ${NW} words carved, back to front, and a sheet of paper above it. Copies printed: ${s.c}.`;
  } else {
    const py = pulled ? 116 : 84;
    g += `<path d="M22 172V16H228V172" fill="none" stroke="${C.tech}" stroke-width="6"/>`;                       // frame
    g += `<path d="M125 16V${py}" stroke="${C.tech}" stroke-width="5"/>`;                                          // screw
    for (let y = 26; y < py - 4; y += 7) g += `<path d="M117 ${y}l16 4" stroke="${C.tech}" stroke-width="2"/>`;
    g += `<path d="M125 44H${pulled ? 70 : 186}" stroke="${C.tech}" stroke-width="4" stroke-linecap="round"/><circle cx="${pulled ? 70 : 186}" cy="44" r="5" fill="${C.tech}"/>`; // handle
    g += `<rect x="52" y="${py}" width="146" height="12" fill="${C.tech}"/>`;                                      // platen
    g += `<rect x="40" y="130" width="170" height="4" fill="#fff" stroke="${C.ink}" stroke-width="1.2"/>`;         // paper
    g += `<rect x="34" y="150" width="182" height="12" fill="${C.ink}"/>`;                                         // bed
    let x = 40;
    WORDS.slice(0, s.w).forEach(w => { for (const ch of w) { g += `<rect x="${x}" y="136" width="7.5" height="14" fill="#fff" stroke="${C.tech}" stroke-width="1.3"/><text transform="translate(${x + 3.75} 147) scale(-1 1)" font-size="9" font-weight="700" text-anchor="middle" fill="${C.tech}">${ch}</text>`; x += 8.2; } x += 4; });
    labels = [{ x: 38, y: 13, text: 'screw', color: C.tech, align: 'left' }, pulled ? { x: 17, y: 23, text: 'handle', color: C.tech, align: 'right' } : { x: 54, y: 23, text: 'handle', color: C.tech, align: 'left' }, { x: 56, y: pulled ? 64 : 47, text: 'platen', color: C.tech, align: 'left' }, { x: 35, y: 93, text: s.w < NW ? 'metal type: setting…' : 'metal type', color: C.tech }];
    alt = `A screw press. ${s.w} of ${NW} words are set in metal type on the bed. Copies printed: ${s.c}.`;
  }
  host.innerHTML = `<svg viewBox="0 0 360 190" aria-hidden="true">${g}${pile(s.c)}</svg>`;
  host.setAttribute('aria-label', alt);
  spatialDiagram(host, labels);
}
const NAMES = { hand: 'By hand', block: 'Woodblock', type: 'Movable type' };
function chart() {
  const most = Math.max(12, ...Object.values(sand).map(s => s.c));
  $('chart').innerHTML = Object.keys(NAMES).map(m => {
    const e = effort(m), c = sand[m].c;
    return `<div class="pc-row${m === method ? ' on' : ''}"><b>${NAMES[m]}</b>
      <span class="pc-bar cost"><i style="width:${e ? Math.min(e, 15) / 15 * 100 : 0}%"></i><em>${e ? `effort per copy ${+e.toFixed(1)}` : 'effort per copy: none yet'}</em></span>
      <span class="pc-bar reach"><i style="width:${c / most * 100}%"></i><em>copies ${c}</em></span></div>`;
  }).join('');
}
function benchText() {
  const s = sand[method], e = effort(method), b = $('act');
  if (method === 'hand') {
    b.textContent = s.w === NW ? 'Start the next copy' : 'Write the next word';
    $('benchSay').textContent = !s.c && !s.w ? 'Five words to write. Each press writes one.'
      : s.w === NW ? `Copy ${s.c} done: ${NW} presses, like every copy before it and every copy after.` : `${NW - s.w} more ${NW - s.w === 1 ? 'word' : 'words'} to finish this copy.`;
  } else if (method === 'block') {
    b.textContent = s.w < 2 * NW ? (s.w % 2 ? 'Clear the wood around it' : 'Cut the next word') : 'Ink the block and rub a sheet';
    $('benchSay').textContent = s.w < 2 * NW ? `Carving: ${Math.floor(s.w / 2)} of ${NW} words cut. No copies yet, however hard you work.`
      : !s.c ? 'The block is cut. Now every press is a whole copy.' : `${SETUP.block} presses to carve, then ${s.c} to print: ${+e.toFixed(1)} per copy, and falling.`;
  } else {
    b.textContent = s.w < NW ? 'Set the next word in type' : 'Pull the handle';
    $('benchSay').textContent = s.w < NW ? `Setting: ${s.w} of ${NW} words in place, letter by letter.`
      : !s.c ? 'The type is set. Pull the handle: the screw presses the platen down on the paper.' : `${SETUP.type} presses to set, then ${s.c} to print: ${+e.toFixed(1)} per copy, and falling.`;
  }
}
function showBench() {
  press($('methodRow').children, b => b.dataset.method === method);
  benchPicture(); benchText(); chart();
  $('real').hidden = !real; $('realBtn').setAttribute('aria-expanded', String(real));
  $('realBtn').textContent = real ? 'Hide the chapter\'s numbers' : 'Show the chapter\'s numbers';
}
let pullTimer = 0;
$('act').addEventListener('click', () => {
  const s = sand[method];
  if (method === 'hand') { if (s.w === NW) s.w = 0; s.w++; if (s.w === NW) s.c++; }
  else if (s.w < (method === 'block' ? 2 * NW : NW)) s.w++;
  else {
    s.c++;
    if (method === 'type') { pulled = true; clearTimeout(pullTimer); pullTimer = setTimeout(() => { pulled = false; benchPicture(); }, 350); }
  }
  showBench();
});
$('again').addEventListener('click', () => { sand = fresh(); pulled = false; showBench(); });
for (const b of $('methodRow').children) b.addEventListener('click', () => { method = b.dataset.method; pulled = false; showBench(); });
$('realBtn').addEventListener('click', () => { real = !real; showBench(); });

pausePredict($('pause2'), {
  prompt: 'Books are suddenly cheap and plentiful, and people who never owned one can read or listen to one. Who do you think will be least pleased?',
  options: ['The readers', 'The printers', 'Those whose word used to be final'],
  reveal: 'The chapter\'s answer: religious authorities and monarchs, and many writers and artists too. They feared that if nobody controlled what was printed and read, rebellious and irreligious thoughts would spread. Part 3 shows who they were in each place.',
});

// ---------- 3. Three regions ----------
const ROWS = [['tech', 'The technology'], ['voice', 'Who gained a voice'], ['fear', 'Who feared it']];
const CELLS = {
  tech: [
    ['Woodblock, by hand', 'China printed from AD 594 by rubbing paper on an inked woodblock. Japan\'s oldest book, the Buddhist Diamond Sutra, was printed in AD 868. Machines came late: Western presses arrived in the late 1800s, and Shanghai became the hub of the new print culture.'],
    ['Movable metal type', 'Gutenberg\'s press, perfected by 1448. By the mid-1800s Richard M. Hoe of New York had a power-driven cylindrical press printing 8,000 sheets an hour. In the late nineteenth century the offset press printed up to six colours at a time.'],
    ['Presses by sea, then cheap litho', 'Portuguese missionaries brought the press to Goa in the mid-sixteenth century. From 1780 James Augustus Hickey edited the Bengal Gazette, a weekly. In the nineteenth century cheap lithographic presses flooded north Indian markets with religious texts.'],
  ],
  voice: [
    ['Scholars, then merchants and women', 'At first China\'s state printed textbooks for its civil service examinations. By the 1600s merchants used print for trade, and women published poetry and plays. In Japan, Kitagawa Utamaro, born in Edo in 1753, made prints of ordinary city life in the style called ukiyo.'],
    ['Reformers, citizens, then women and workers', 'Martin Luther\'s challenge to the Roman Catholic Church in 1517 began the Protestant Reformation. Voltaire and Rousseau were widely read before the French Revolution. In the 1800s children, women and workers became readers, and women and workers began to write too.'],
    ['Reformers, women, writers against caste', 'Rammohun Roy published the Sambad Kaumudi from 1821. Rashsundari Debi, who learnt to read in secret in her kitchen, wrote Amar Jiban (1876). Jyotiba Phule wrote Gulamgiri (1871) on the injustices of the caste system; later B.R. Ambedkar and Periyar wrote powerfully on caste.'],
  ],
  fear: [
    ['Nobody the chapter names', 'The chapter names no one in East Asia who feared print. For a very long time China\'s imperial state was itself the major producer of printed material. Here the power did the printing.'],
    ['The Roman Church; the monarchy', 'The Roman Church kept an Index of Prohibited Books from 1558. Menocchio, an Italian miller who read the Bible his own way, was tried twice by its Inquisition and executed. In France, writing that mocked the royalty went underground.'],
    ['Orthodoxy; the colonial state', 'The Hindu orthodoxy answered Rammohun Roy with its own paper, the Samachar Chandrika. Many conservative families feared what reading would do to women. After 1857 the colonial government feared the "native" press: the Vernacular Press Act, 1878.'],
  ],
};
const REGIONS = ['East Asia', 'Europe', 'India'];
let cell = [0, 0];
$('matrix').querySelector('tbody').innerHTML = ROWS.map(([key, name], r) =>
  `<tr class="${key}"><th scope="row">${name}</th>${CELLS[key].map(([short], c) => `<td><button type="button" data-r="${r}" data-c="${c}" aria-pressed="false">${short}</button></td>`).join('')}</tr>`).join('');
function showCell() {
  const [r, c] = cell, [key, name] = ROWS[r], [short, long] = CELLS[key][c];
  press($('matrix').querySelectorAll('button'), b => +b.dataset.r === r && +b.dataset.c === c);
  $('detail').className = 'pc-detail ' + key;
  $('detail').innerHTML = `<b>${REGIONS[c]} · ${name}: ${short}</b><span>${long}</span>`;
}
$('matrix').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cell = [+b.dataset.r, +b.dataset.c]; showCell(); });

const SORT_WHY = {
  luther: ['His writings were reproduced in vast numbers and read widely. He called printing the ultimate gift of God.', 'Luther was the one being printed. It was the Church he criticised that had reason to worry.'],
  rash: ['She learnt to read in secret, and her autobiography Amar Jiban was published in 1876.', 'She was one of the people print let speak: Amar Jiban was the first full-length autobiography published in Bengali.'],
  phule: ['In Gulamgiri (1871) he wrote about the injustices of the caste system.', 'Phule used print to protest. It was the defenders of the old order who had reason to worry.'],
  poets: ['By the seventeenth century rich women in China were reading, and many published their poetry and plays.', 'They were new writers. The chapter names nobody in China who feared print.'],
  index: ['A list of books Catholics were not to read, kept from 1558, is a way of controlling print.', 'The Index was the Roman Church\'s answer to readers it could not control.'],
  raj: ['After 1857 it wanted control of the "native" press, and passed the Vernacular Press Act.', 'The Act of 1878 was written to censor, not to publish.'],
};
const SORT_FITS = { luther: 'voice', rash: 'voice', phule: 'voice', poets: 'voice', index: 'fear', raj: 'fear' };
matchBoard($('sort3'), {
  cards: [
    { id: 'index', label: 'The Index of Prohibited Books, 1558' }, { id: 'rash', label: 'Rashsundari Debi' }, { id: 'luther', label: 'Martin Luther' },
    { id: 'raj', label: 'The colonial government, 1878' }, { id: 'poets', label: 'Women poets in 17th-century China' }, { id: 'phule', label: 'Jyotiba Phule' },
  ],
  slots: [
    { id: 'voice', label: '<span class="k voice">Gained a voice through print</span>', accepts: ['luther', 'rash', 'phule', 'poets'] },
    { id: 'fear', label: '<span class="k fear">Feared print, or tried to control it</span>', accepts: ['index', 'raj'] },
  ],
  why: (c, s) => SORT_WHY[c][SORT_FITS[c] === s ? 0 : 1],
});

pausePredict($('pause3'), {
  prompt: 'India, 1878. Twenty-one years after the revolt of 1857, newspapers in Indian languages are growing bolder. What do you think the colonial government does?',
  options: ['Leaves them alone', 'Starts its own newspapers to answer them', 'Passes a law to censor them'],
  reveal: 'It passed a law: the Vernacular Press Act. (A hundred years earlier Warren Hastings had tried the second idea too, encouraging officially approved papers against Hickey\'s Bengal Gazette.) Part 4 puts you on both sides of the 1878 law.',
});

// ---------- 4. The 1878 debate ----------
const STEPS = [
  'A vernacular newspaper prints a report or an editorial. The government now keeps regular track of such papers in the different provinces.',
  'The report is judged seditious. The newspaper is warned.',
  'The warning is ignored. The press can be seized and the printing machinery confiscated.',
];
function actPicture() {
  const k = +$('step').value, on = i => (i <= k ? 1 : 0.22);
  let g = '';
  // the newspaper
  g += `<g opacity="${on(0)}"><rect x="22" y="30" width="78" height="96" fill="#fff" stroke="${C.voice}" stroke-width="3"/><rect x="30" y="38" width="62" height="10" fill="${C.voice}"/>`;
  for (let i = 0; i < 7; i++) g += `<path d="M30 ${58 + i * 9}h${i % 3 === 2 ? 40 : 62}" stroke="${C.ink}" stroke-width="1.6"/>`;
  g += '</g>';
  g += `<path d="M106 78h28m-7 -6l7 6l-7 6" fill="none" stroke="${C.ink}" stroke-width="2" opacity="${on(1)}"/>`;
  // the warning
  g += `<g opacity="${on(1)}"><rect x="142" y="44" width="76" height="68" fill="#fff" stroke="${C.fear}" stroke-width="3"/><path d="M180 56v30" stroke="${C.fear}" stroke-width="6" stroke-linecap="round"/><circle cx="180" cy="99" r="4" fill="${C.fear}"/></g>`;
  g += `<path d="M224 78h28m-7 -6l7 6l-7 6" fill="none" stroke="${C.ink}" stroke-width="2" opacity="${on(2)}"/>`;
  // the press, with a bar across it once it is seized
  g += `<g opacity="${on(2)}"><path d="M266 128V30H338V128" fill="none" stroke="${C.tech}" stroke-width="5"/><path d="M302 30V78M278 46H318" stroke="${C.tech}" stroke-width="4" stroke-linecap="round"/><rect x="278" y="78" width="48" height="9" fill="${C.tech}"/><rect x="272" y="108" width="60" height="9" fill="${C.ink}"/>`;
  if (k === 2) g += `<path d="M258 124L346 34" stroke="${C.fear}" stroke-width="7" stroke-linecap="round"/>`;
  g += '</g>';
  const host = $('actPic');
  host.innerHTML = `<svg viewBox="0 0 360 150" role="img" aria-label="Step ${k + 1} of 3. ${STEPS[k]}">${g}</svg>`;
  spatialDiagram(host, [
    { x: 17, y: 9, text: 'a vernacular paper', color: C.voice },
    ...(k >= 1 ? [{ x: 50, y: 18, text: 'warning', color: C.fear }] : []),
    ...(k >= 2 ? [{ x: 84, y: 9, text: 'press seized', color: C.fear }] : []),
  ]);
  $('stepVal').textContent = k + 1;
  $('actSay').textContent = STEPS[k];
}
$('step').addEventListener('input', actPicture);

const SLOTS = side => [
  { id: 'use', label: `Use it: it supports the ${side}'s case` },
  { id: 'aside', label: 'Set it aside: it cannot support this case' },
];
const LATE = 'Tilak wrote in Kesari about the deportations of 1907 and was imprisoned in 1908. That is thirty years after the Act. Nobody arguing in 1878 can know it. It belongs to what happened next.';
const A = {
  revolt: { label: 'The revolt of 1857', use: 'After the revolt the attitude to freedom of the press changed, and enraged Englishmen demanded a clamp-down on the "native" press. This is the chapter\'s first reason.', line: 'After the revolt of 1857, the "native" press cannot be left unchecked.' },
  nat: { label: 'Vernacular papers are turning nationalist', use: 'The chapter says vernacular newspapers became assertively nationalist, and that this is when the government began to debate stringent control.', line: 'Newspapers in Indian languages are becoming assertively nationalist.' },
  irish: { label: 'The Irish Press Laws', use: 'The Act was modelled on the Irish Press Laws. For an official, a law that already exists is a ready pattern.', line: 'A law of this kind already exists: the Irish Press Laws give the pattern.' },
  hickey: { label: 'Hastings against Hickey\'s Bengal Gazette, 1780s', use: 'It can be used as a precedent: Governor-General Warren Hastings persecuted Hickey for printing gossip about Company officials. Notice its limit, though. Hickey\'s was an English weekly, so it says nothing about Indian-language papers.', aside: 'Fair. Hickey\'s Bengal Gazette was an English weekly run by an Englishman, a century earlier. It shows the Company disliked criticism from the start, but it is no evidence about the vernacular press of 1878.', line: 'Government has acted against a troublesome newspaper before, as Hastings did with Hickey\'s Gazette.' },
  kesari: { label: 'Tilak\'s Kesari and the protests of 1908', aside: LATE },
  luther: { label: 'Luther\'s Ninety Five Theses, 1517', aside: 'Germany, 1517: a challenge to the Roman Catholic Church, more than three centuries earlier. It shows how far a printed challenge can travel, but it is no evidence about India\'s newspapers.' },
};
const B = {
  rules35: { label: 'The press rules of 1835', use: 'In 1835, after petitions from editors of English and vernacular papers, Bentinck agreed to revise the press laws, and Macaulay\'s new rules restored the earlier freedoms. The government itself had accepted the principle.', line: 'This government restored the freedom of the press in 1835. The Act takes back what it once granted.' },
  kaumudi: { label: 'Sambad Kaumudi, from 1821', use: 'Rammohun Roy\'s paper carried arguments about religious and social reform in the everyday language of ordinary people. Vernacular papers had been doing public work for half a century.', line: 'For more than fifty years papers such as the Sambad Kaumudi have carried public debate in the language people actually speak.' },
  gulam: { label: 'Gulamgiri, Jyotiba Phule, 1871', use: 'Seven years before the Act, a book in an Indian language wrote about the injustices of the caste system. An honest limit: it is a book, and the Act censored newspaper reports and editorials. It shows what print in Indian languages was making possible.', line: 'Print in our own languages is where injustice is being named, as Gulamgiri named the injustices of caste.' },
  amar: { label: 'Amar Jiban, Rashsundari Debi, 1876', use: 'Two years before the Act, a woman who had learnt to read in secret published her life story in Bengali. Like Gulamgiri it is a book, not a newspaper: it shows who print in Indian languages was reaching.', line: 'Print in our own languages is letting people speak who were never heard, as Amar Jiban shows.' },
  kesari: { label: 'Tilak\'s Kesari and the protests of 1908', aside: LATE },
  luther: { label: 'Luther\'s Ninety Five Theses, 1517', aside: 'An editor might point to it as a comparison: printed ideas were not stopped in Europe either. But a comparison from another continent and century is not evidence about India\'s press. Keep it out of the case and in your head.' },
};
function board(hostId, caseId, set, side, opener, preplace) {
  const ids = Object.keys(set), say = $(caseId);
  const b = matchBoard($(hostId), {
    cards: ids.map(id => ({ id, label: set[id].label })),
    slots: SLOTS(side).map(s => ({ ...s, accepts: ids.filter(id => set[id][s.id]) })),
    why: (c, s) => set[c][s] || (s === 'use' ? set[c].aside : `This one is a reason the chapter gives. ${set[c].use}`),
    onChange(placed) {
      const used = ids.filter(id => placed[id] === 'use' && set[id].line);
      say.innerHTML = used.length ? `<p class="nk-tag">The ${side}'s case so far</p><p>${opener}</p><ol>${used.map(id => `<li>${set[id].line}</li>`).join('')}</ol>${Object.keys(placed).length === ids.length ? '<p class="pc-done">Every card is placed. That is a case built only from what the chapter supports.</p>' : ''}` : '';
    },
  });
  if (preplace) b.set(preplace);
  return b;
}
// worked example → on your own: in Novice mode two cards of the first board are already placed, with the reason
board('boardA', 'caseA', A, 'official', 'A composite speaker, not a real person. An official of 1878 could have argued:', mode() === 'novice' ? { revolt: 'use', luther: 'aside' } : null);
if (mode() === 'novice') $('boardA').querySelector('.nk-say').innerHTML = `<strong>Placed for you.</strong> ${A.revolt.use} And Luther's Theses are set aside: ${A.luther.aside}`;
board('boardB', 'caseB', B, 'editor', 'A composite speaker, not a real person. An editor of 1878 could have argued:', null);

// ---------- 5. From memory ----------
const CARDS = [
  { id: 'manuscripts', q: 'Why could handwritten manuscripts not satisfy the growing demand for books?', a: 'Copying by hand was expensive, laborious and slow. Manuscripts were fragile, awkward to handle, and could not be carried around or read easily. So they never circulated widely.' },
  { id: 'luther', q: 'What did print have to do with the Protestant Reformation?', a: 'In 1517 Martin Luther wrote his Ninety Five Theses criticising practices of the Roman Catholic Church. Print reproduced his writings in vast numbers and they were read widely. The result was a division within the Church: the beginning of the Protestant Reformation.' },
  { id: 'unity', q: 'How did print in India create both new debate and a new sense of connection?', a: 'Religious texts and opinions now reached a wide public, so arguments within and between religions were fought in print (the Sambad Kaumudi against the Samachar Chandrika). At the same time newspapers carried news from one place to another, creating pan-Indian identities.' },
  { id: 'voices', q: 'Name two people in India whom print let speak, and what each wrote.', a: 'Any two of: Rashsundari Debi, Amar Jiban (1876), her autobiography. Jyotiba Phule, Gulamgiri (1871), on the injustices of caste. Tarabai Shinde and Pandita Ramabai, on the lives of upper-caste Hindu women, especially widows. Kashibaba, a Kanpur millworker, Chhote Aur Bade Ka Sawal (1938).' },
  { id: 'act', q: 'What changed for Indian-language newspapers after 1857, and what did the Act of 1878 allow?', a: 'After the revolt, Englishmen demanded a clamp-down on the "native" press as vernacular papers turned nationalist. The Vernacular Press Act, modelled on the Irish Press Laws, let the government censor reports and editorials: a warning first, then the press seized and its machinery confiscated.' },
];
const RATE = [['had', 'I had it', 'Good. It will come back in a few days to see if it stayed.'], ['part', 'I had part of it', 'Note the piece you missed. Seeing the gap is what makes the next try better.'], ['notyet', 'Not yet', 'That is fine. Read the back once more, then turn the card over and write it again from memory.']];
{
  const host = $('deck'), saved = store.read().decks?.[BANK.id]?.cards || {};
  const state = Object.fromEntries(CARDS.map(c => { const s = saved[c.id]; return [c.id, { text: typeof s?.text === 'string' ? s.text.slice(0, 2000) : '', turned: !!s?.turned, rate: RATE.some(r => r[0] === s?.rate) ? s.rate : '' }]; }));
  const status = document.createElement('p'); status.className = 'pc-saved'; status.setAttribute('aria-live', 'polite');
  const save = () => {
    store.write(s => { (s.decks ??= {})[BANK.id] = { saved: Date.now(), cards: state }; });
    const n = CARDS.filter(c => state[c.id].turned).length;
    status.textContent = n ? `${n} of ${CARDS.length} cards answered and saved in this browser. Come back and try them again any day.` : 'Your answers are saved in this browser as you go.';
  };
  CARDS.forEach((c, i) => {
    const st = state[c.id], box = document.createElement('article'); box.className = 'pc-card';
    box.innerHTML = `<p class="nk-tag">Card ${i + 1} of ${CARDS.length}</p><h3 id="q-${c.id}">${c.q}</h3>
      <label for="a-${c.id}">Your answer, from memory</label><textarea id="a-${c.id}" rows="3" data-local></textarea>
      <button type="button" class="pc-turn" data-local>Turn the card</button><p class="pc-nudge" aria-live="polite"></p>
      <div class="pc-back" hidden><p class="nk-tag">The other side</p><p class="pc-answer">${c.a}</p>
        <p class="pc-how" id="h-${c.id}">How close were you?</p><div class="pc-rate" role="group" aria-labelledby="h-${c.id}">${RATE.map(([id, label]) => `<button type="button" class="secondary outline" data-rate="${id}" data-local aria-pressed="false">${label}</button>`).join('')}</div>
        <p class="pc-rated" aria-live="polite"></p><button type="button" class="pc-again secondary outline" data-local>Hide the answer and write it again</button></div>`;
    const ta = box.querySelector('textarea'), turn = box.querySelector('.pc-turn'), back = box.querySelector('.pc-back'), nudge = box.querySelector('.pc-nudge'), rated = box.querySelector('.pc-rated');
    const draw = () => {
      back.hidden = !st.turned; turn.hidden = st.turned;
      press(box.querySelectorAll('[data-rate]'), b => b.dataset.rate === st.rate);
      rated.textContent = RATE.find(r => r[0] === st.rate)?.[2] || '';
    };
    ta.value = st.text;
    ta.addEventListener('input', () => { st.text = ta.value.slice(0, 2000); nudge.textContent = ''; });
    ta.addEventListener('change', save);
    turn.addEventListener('click', () => {
      if (!st.text.trim()) { nudge.textContent = 'Write something first, even a rough guess. A guess you then check sticks better than an answer you only read.'; ta.focus(); return; }
      st.turned = true; draw(); save();
    });
    box.querySelector('.pc-rate').addEventListener('click', e => { const b = e.target.closest('[data-rate]'); if (!b) return; st.rate = b.dataset.rate; draw(); save(); });
    box.querySelector('.pc-again').addEventListener('click', () => { st.turned = false; st.rate = ''; st.text = ta.value = ''; draw(); save(); ta.focus(); });
    draw(); host.append(box);
  });
  host.append(status);
  status.textContent = CARDS.some(c => state[c.id].turned) ? `${CARDS.filter(c => state[c.id].turned).length} of ${CARDS.length} cards answered and saved in this browser. Come back and try them again any day.` : 'Your answers are saved in this browser as you go.';
}

lowStakesCheck($('check5a'), {
  prompt: 'Did print cause the French Revolution? Pick the answer closest to the chapter\'s.',
  options: [
    { label: 'Yes: people read Voltaire and Rousseau and then rebelled', why: 'Too simple. People also read monarchist and Church propaganda, and they accepted some ideas and rejected others.' },
    { label: 'No: books had nothing to do with it', why: 'The chapter gives three ways print mattered: it spread the Enlightenment thinkers, it built a habit of debate, and it carried writing that mocked the royalty.' },
    { label: 'Print did not shape minds directly, but it opened up the possibility of thinking differently', right: true, why: 'That is the chapter\'s careful conclusion.' },
  ],
  justify: {
    prompt: 'And why is "print made them do it" too strong?',
    options: [
      { label: 'Because readers met all kinds of writing, and chose what to accept', right: true, why: 'Readers were not blank pages. The same presses printed the king\'s side and the Church\'s side too.' },
      { label: 'Because hardly anything was printed in France', why: 'A great deal was printed. By the 1780s there was an outpouring of literature mocking the royalty.' },
      { label: 'Because the thinkers wrote in favour of the monarchy', why: 'They did the opposite: they argued for reason over custom and attacked the authority of the Church and the despotic power of the state.' },
    ],
  },
});
lowStakesCheck($('check5b'), {
  prompt: 'Put yourself in a village in Europe in the 1700s. A pedlar arrives with small, cheap books in his pack. What were they called in England?',
  options: [
    { label: 'Almanacs', why: 'An almanac is a yearly publication with the movements of the sun and moon, tides and eclipses. Villagers read those too, but it is not the name for the little books.' },
    { label: 'Chapbooks', right: true, why: 'Pocket-size books sold for a penny by travelling pedlars called chapmen. France had its own cheap books in blue covers, the Bibliothèque Bleue.' },
    { label: 'Manuscripts', why: 'A manuscript is written by hand, the costly thing print replaced.' },
  ],
});

exitTicket($('ticket'), BANK);
whyModal($('why'));

showEra(); showBench(); showCell(); actPicture();

// Together: buttons and the slider are shared as controls; what they have added up to lives here, for someone
// who joins later. The debate boards, the flashcards and every check stay each person's own (data-local).
const count = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
share(() => ({ era, pcase, method, sand, cell, real }), s => {
  if (!s || typeof s !== 'object') return;
  if (s.era === 'print' || s.era === 'online') era = s.era;
  if (['de', 'fr', 'in'].includes(s.pcase)) pcase = s.pcase;
  if (Object.hasOwn(NAMES, s.method)) method = s.method;
  if (s.sand && typeof s.sand === 'object') {
    const next = fresh(); let ok = true;
    for (const m of Object.keys(next)) { const v = s.sand[m]; if (v && count(v.w, m === 'block' ? 2 * NW : NW) && count(v.c, 100000)) next[m] = { w: v.w, c: v.c }; else ok = false; }
    if (ok) sand = next;
  }
  if (Array.isArray(s.cell) && count(s.cell[0], 2) && count(s.cell[1], 2)) cell = [s.cell[0], s.cell[1]];
  if (typeof s.real === 'boolean') real = s.real;
  showEra(); showBench(); showCell();
});
