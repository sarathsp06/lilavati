// Nationalism in India (NCERT Class 10 History, India and the Contemporary World – II, Chapter 2).
// Five parts: the war years on a map, four lives through four turning points, who held back, the symbols,
// and recall from memory. No simulation maths here, so no Rust: plain DOM and inline SVG drawn in this file.
//
// Why it is built this way (full list in the kit's whyModal):
//   - a few new things per part, overview first, and a causal chain that fades from worked to your own
//     (Sweller, van Merriënboer & Paas 1998; Renkl & Atkinson 2003); hints that Confident mode hides
//     (Kalyuga, Ayres, Chandler & Sweller 2003);
//   - names and labels on the map and on the pictures, changing with the control (Mayer 2009);
//   - taking a person's place and choosing (Crone & Dahl 2012; Ryan & Deci 2000), with the outcome shown at once;
//   - recall with the reason straight away and no score (Roediger & Butler 2011).
//
// Accuracy rules for this chapter: the four people are composites and say nothing; every outcome is what the
// chapter says happened to that group; a choice never changes history. Jallianwalla Bagh, the Poona Pact and
// communal relations are plain text with no reward, sound or animation. Every picture is drawn here.
import { modeToggle, lowStakesCheck, pausePredict, matchBoard, spatialDiagram, exitTicket, whyModal } from '../../kit.js';
import { share } from '../../../together/share.js';
import { BANK } from './bank.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// the lesson's colours, declared once in page.css
const PRESS = 'var(--press)', MOVE = 'var(--move)', MEAN = 'var(--mean)';

for (const id of ['mode0', 'mode2', 'mode5']) modeToggle($(id));

// ---------- the outline map ----------------------------------------------------------------------------------
// A hand-made sketch of India's outline (as on Survey of India maps: the whole of Jammu and Kashmir and Ladakh,
// and Arunachal Pradesh, inside it; no internal lines). Points are rough longitude and latitude, joined straight.
const K = 15.4, MX = lon => (lon - 67.3) * 0.93 * K, MY = lat => (37.6 - lat) * K, MW = 440, MH = 486;
const OUTLINE = [
  [74.6, 37.05], [75.6, 36.75], [76.6, 35.9], [78.0, 35.5], [79.3, 35.9], [80.3, 35.4], [80.1, 34.4], [79.6, 33.6], [79.5, 32.6], [78.8, 32.4],
  [78.9, 31.4], [79.9, 30.9], [81.0, 30.2], [80.1, 28.9], [81.3, 28.2], [82.7, 27.7], [84.0, 27.45], [85.2, 26.8], [86.6, 26.45], [88.1, 26.4],
  [88.1, 27.9], [88.8, 28.05], [88.9, 27.3], [88.9, 26.85], [90.4, 26.8], [92.0, 26.85], [92.1, 27.45], [91.65, 27.8], [92.6, 27.9], [93.6, 28.7],
  [94.7, 29.3], [95.5, 29.1], [96.3, 29.4], [97.35, 28.25], [97.0, 27.7], [97.1, 27.1], [96.1, 27.3], [95.4, 26.7], [95.1, 26.0], [94.6, 25.2],
  [94.7, 24.4], [94.2, 23.9], [93.4, 23.9], [93.2, 22.3], [92.6, 21.95], [92.25, 22.9], [91.6, 22.95], [91.15, 23.7], [91.5, 24.1], [92.2, 24.6],
  [92.4, 25.0], [90.4, 25.15], [89.85, 25.3], [89.8, 26.0], [89.1, 26.1], [88.6, 26.45], [88.1, 25.8], [88.9, 25.2], [88.1, 24.6], [88.7, 24.1],
  [88.6, 23.2], [89.0, 22.2], [88.9, 21.6], [88.0, 21.65], [87.1, 21.4], [86.8, 20.7], [86.5, 20.1], [85.6, 19.7], [84.9, 19.1], [84.1, 18.3],
  [83.3, 17.7], [82.3, 16.6], [81.2, 16.2], [80.6, 15.8], [80.1, 15.0], [80.15, 13.6], [80.3, 13.1], [79.9, 12.0], [79.85, 10.3], [79.2, 9.3],
  [78.2, 8.9], [77.55, 8.08], [76.9, 8.6], [76.3, 9.9], [75.8, 11.3], [74.9, 12.8], [74.4, 14.5], [73.8, 15.6], [73.3, 17.0], [72.85, 18.9],
  [72.75, 20.1], [72.75, 20.95], [72.8, 21.5], [72.55, 22.25], [72.2, 21.6], [72.1, 21.1], [71.0, 20.75], [70.3, 20.95], [69.3, 21.9], [69.0, 22.3],
  [70.2, 22.95], [69.2, 22.85], [68.6, 23.3], [68.2, 23.7], [68.75, 24.3], [71.0, 24.4], [70.7, 25.7], [70.1, 26.5], [69.5, 27.1], [70.4, 27.95],
  [71.9, 27.95], [72.4, 28.8], [72.95, 29.05], [73.4, 29.95], [73.95, 30.3], [74.6, 31.1], [74.55, 32.0], [75.35, 32.3], [74.7, 32.8], [74.0, 33.0],
  [73.6, 33.6], [73.45, 34.4], [73.0, 35.2], [72.6, 36.0], [73.6, 36.9],
];
const LAND = 'M' + OUTLINE.map(([lon, lat]) => `${MX(lon).toFixed(1)} ${MY(lat).toFixed(1)}`).join('L') + 'Z';
// the island groups, as small marks: Andaman and Nicobar, Lakshadweep
const ISLES = [[92.8, 13.3, 3, 9], [92.7, 11.6, 3, 7], [92.5, 10.6, 2.5, 3], [93.0, 8.9, 2.5, 3], [93.8, 7.1, 2.5, 4], [72.7, 11.2, 2, 2], [72.7, 10.3, 2, 2], [73.0, 8.3, 2, 2]]
  .map(([lon, lat, rx, ry]) => `<ellipse class="land" cx="${MX(lon).toFixed(1)}" cy="${MY(lat).toFixed(1)}" rx="${rx}" ry="${ry}"/>`).join('');

// approximate positions; Ahmedabad and Kheda are nudged apart so that both can be seen
const PLACE = {
  amritsar: [74.87, 31.63], champaran: [84.9, 26.65], chauri: [83.4, 26.45], calcutta: [88.36, 22.57], nagpur: [79.09, 21.15],
  ahmedabad: [72.4, 23.25], kheda: [73.15, 22.45], dandi: [72.85, 20.9], bombay: [72.85, 18.95], madras: [80.27, 13.08],
};
// dots: [{ id, text, color, at: 'left' | 'right' | 'above' | 'below' }]
function buildMap(host, title, dots) {
  host.innerHTML = `<svg viewBox="0 0 ${MW} ${MH}" role="img" aria-label="${title}"><path class="land" d="${LAND}"/>${ISLES}${
    dots.map(d => `<circle class="dot" data-id="${d.id}" cx="${MX(PLACE[d.id][0]).toFixed(1)}" cy="${MY(PLACE[d.id][1]).toFixed(1)}" r="6" style="fill:${d.color}"/>`).join('')}</svg>`;
  const dia = spatialDiagram(host, dots.map(d => {
    const x = MX(PLACE[d.id][0]) / MW * 100, y = MY(PLACE[d.id][1]) / MH * 100, at = d.at || 'left';
    return { id: d.id, text: d.text, color: d.color, x: x + (at === 'left' ? 2.6 : at === 'right' ? -2.6 : 0), y: y + (at === 'above' ? -4.6 : at === 'below' ? 4.6 : 0),
      align: at === 'left' ? 'left' : at === 'right' ? 'right' : undefined };
  }));
  const dot = id => host.querySelector(`.dot[data-id="${id}"]`);
  return { dia, dot, show(id, on) { dia.show(id, on); dot(id).style.display = on ? '' : 'none'; } };
}

// ---------- 1. the war years -----------------------------------------------------------------------------------
const WEIGHTS = [
  { from: 1914, kind: 'press', text: 'War loans' },
  { from: 1914, kind: 'press', text: 'Customs duties raised' },
  { from: 1914, kind: 'press', text: 'Income tax introduced' },
  { from: 1915, kind: 'press', text: 'Forced recruitment' },
  { from: 1916, kind: 'hard', text: y => y >= 1918 ? 'Prices: double those of 1913' : 'Prices rising' },
  { from: 1918, kind: 'hard', text: 'Crops fail, 1918–19' },
  { from: 1918, kind: 'hard', text: 'Influenza epidemic' },
  { from: 1919, kind: 'press', text: 'Rowlatt Act' },
  { from: 1920, kind: 'hard', text: 'Crops fail again, 1920–21' },
];
const WAR_DOTS = [   // the name only: the year is the big number above the map, and the caption says what happened
  { id: 'champaran', from: 1917, text: 'Champaran', color: MOVE, at: 'above' },
  { id: 'kheda', from: 1917, text: 'Kheda', color: MOVE, at: 'left' },
  { id: 'ahmedabad', from: 1918, text: 'Ahmedabad', color: MOVE, at: 'above' },
  { id: 'amritsar', from: 1919, text: 'Amritsar', color: PRESS, at: 'left' },
  { id: 'bombay', from: 1919, text: 'Bombay', color: MOVE, at: 'left' },
  { id: 'calcutta', from: 1920, text: 'Calcutta', color: MOVE, at: 'above' },
  { id: 'nagpur', from: 1920, text: 'Nagpur', color: MOVE, at: 'left' },
];
const WAR_CAP = {
  1914: 'War begins. Defence spending shoots up, paid for with war loans, higher customs duties and a new income tax.',
  1915: 'Villages are called on to supply soldiers, and forced recruitment angers the countryside. In January, Gandhiji returns from South Africa.',
  1916: 'The war goes on, and prices keep climbing.',
  1917: 'Two answers appear on the map. Gandhiji backs the peasants of Champaran against the plantation system, and the peasants of Kheda, who cannot pay revenue after crop failure and plague.',
  1918: 'Prices are now double those of 1913. Crops fail and influenza spreads. In Ahmedabad, Gandhiji organises a satyagraha among cotton mill workers.',
  1919: 'The Rowlatt Act. A hartal on 6 April; on 13 April, Jallianwalla Bagh in Amritsar. In March a Khilafat Committee forms in Bombay.',
  1920: 'Crops fail again in 1920–21. At Calcutta in September Gandhiji wins leaders over to non-cooperation; at Nagpur in December the Congress adopts it.',
};
const map1 = buildMap($('map1'), 'Sketch map of India. Places appear as the year moves forward; the text under the map names them.', WAR_DOTS);
const stack = $('stack');
for (const w of WEIGHTS) { const li = el('li', w.kind); w.li = li; stack.append(li); }
function drawWar() {
  const y = +$('year').value;
  $('yearVal').textContent = y;
  for (const w of WEIGHTS) { w.li.hidden = y < w.from; w.li.textContent = typeof w.text === 'function' ? w.text(y) : w.text; }
  for (const d of WAR_DOTS) map1.show(d.id, y >= d.from);
  $('warCap').innerHTML = `<strong>${y}.</strong> ${WAR_CAP[y]}`;
  $('year').setAttribute('aria-valuetext', `${y}. ${WAR_CAP[y]}`);
}
$('year').addEventListener('input', drawWar);

pausePredict($('pause1'), {
  prompt: 'Gandhiji\u2019s next plan grew from a question in his 1909 book <em>Hind Swaraj</em>. Why had British rule in India lasted?',
  options: ['Its army was too strong to resist', 'Indians cooperated with it', 'Indians did not want freedom'],
  reveal: 'His answer: British rule was set up with the cooperation of Indians and survived only because of it. Refuse to cooperate and it would collapse within a year. So the plan had stages: give up titles, then boycott the civil services, army, police, courts, councils, schools and foreign goods. Next, see what that call meant to four very different people.',
});

// ---------- 2. four lives ---------------------------------------------------------------------------------------
const TURNS = [['1921', 'Non-Cooperation begins'], ['1922', 'Chauri Chaura'], ['1930', 'The Dandi march'], ['1931', 'The Gandhi–Irwin Pact']];
// the same moment for everyone: the withdrawal of February 1922
const HALT = {
  scene: 'February 1922. At Chauri Chaura in Gorakhpur a peaceful demonstration in a bazaar has turned into a violent clash with the police. Gandhiji calls a halt to the whole movement.',
  ask: 'What do you think should happen now?',
  opts: [
    { label: 'Stop, and prepare properly', then: 'That was Gandhiji\u2019s view. He felt the movement was turning violent in many places, and that satyagrahis needed to be properly trained before they were ready for mass struggles.' },
    { label: 'Keep the struggle going', then: 'Leaders disagreed about how. C. R. Das and Motilal Nehru formed the Swaraj Party to argue inside the councils. Younger leaders like Jawaharlal Nehru and Subhas Chandra Bose pressed for more radical mass agitation and full independence.' },
  ],
};
const PACT = '5 March 1931. Gandhiji calls off the movement and signs a pact with the Viceroy, Lord Irwin: he will attend a Round Table Conference in London, and the government will release the political prisoners.';
const AFTER = 'In December 1931 Gandhiji went to London; the talks broke down and he came back disappointed. Ghaffar Khan and Jawaharlal Nehru were in jail and the Congress had been declared illegal. He relaunched Civil Disobedience. By 1934 it had lost momentum.';
const PEOPLE = [
  { id: 'tenant', name: 'Tenant farmer', full: 'a tenant farmer in Awadh',
    labels: [['talukdar: very high rent, extra cesses', 74, 14], ['begar: work with no pay', 30, 44]],
    mean: 'Swaraj = no begar, lighter dues, land for the poor',
    nodes: [
      { scene: 'Your landlord, a talukdar, asks rent you cannot pay and sends you to his fields for begar, work without wages. He can evict you when he likes. A sanyasi, Baba Ramchandra, is organising tenants like you.',
        ask: 'What do you do?',
        opts: [
          { label: 'Join the Oudh Kisan Sabha and its boycott', then: 'Many did. The Oudh Kisan Sabha, set up by October 1920 and headed by Jawaharlal Nehru, Baba Ramchandra and a few others, had over 300 branches within a month. Panchayats organised nai-dhobi bandhs, so that harsh landlords got no barber and no washerman.' },
          { label: 'Go further: take the talukdar\u2019s grain', then: 'Some did. As the movement spread in 1921, houses of talukdars and merchants were attacked, bazaars were looted and grain hoards taken over. Local leaders said Gandhiji had declared that no taxes need be paid and land would be shared among the poor. The Congress leadership was unhappy with this.' },
        ],
        why: 'Either way, your Swaraj was about the landlord in your own village. The Congress wanted to fit your struggle into its wider one.' },
      { ...HALT, why: 'The chapter does not say how tenants in Awadh took the news. The decision was made far from your village.' },
      { scene: '1930. Farm prices have been falling since 1926 and have now collapsed. Your cash income has dwindled and you cannot pay the rent to your landlord. (The chapter now speaks of poor tenants in general, not of Awadh by name.)',
        ask: 'What do you do?',
        opts: [
          { label: 'Join the Congress campaign', then: 'In the villages that meant refusing revenue and chaukidari taxes. But your trouble was rent owed to a landlord, and you wanted the unpaid rent remitted. The Congress, wary of upsetting rich peasants and landlords, was unwilling to support \u2018no rent\u2019 campaigns in most places.' },
          { label: 'Join a \u2018no rent\u2019 campaign', then: 'Poor tenants joined a variety of radical movements, often led by Socialists and Communists. The Congress kept away from \u2018no rent\u2019 campaigns in most places, so the relationship between poor peasants and the Congress remained uncertain.' },
        ],
        why: 'Lower revenue helped those who owned land. A tenant\u2019s Swaraj needed something else: the rent forgiven.' },
      { scene: PACT, ask: 'Will this settle your rent?',
        opts: [
          { label: 'Yes, surely', then: 'Not by the chapter\u2019s account. The pact it describes is about the conference and the prisoners, not rent. ' + AFTER },
          { label: 'No', then: 'That is how the chapter tells it. The pact was about the conference and the prisoners, not rent. ' + AFTER },
        ],
        why: 'Poor peasants and the Congress stayed uneasy partners.' },
    ] },
  { id: 'worker', name: 'Tea-garden worker', full: 'a tea-garden worker in Assam',
    labels: [['Inland Emigration Act, 1859: no leaving without permission', 34, 20], ['your village, far away', 82, 44]],
    mean: 'Swaraj = walk out freely, keep the link with your village',
    nodes: [
      { scene: 'You work on a tea garden far from your village. Under the Inland Emigration Act of 1859 you may not leave without permission, and permission is rarely given. News of Non-Cooperation arrives: people say Gandhi Raj is coming, and everyone will get land at home.',
        ask: 'What do you do?',
        opts: [
          { label: 'Leave the garden and head home', then: 'Thousands did. They defied the authorities, left the plantations and set out for their villages. They never arrived. A railway and steamer strike left them stranded on the way, and the police caught them and beat them brutally.' },
          { label: 'Stay inside the garden', then: 'Then the Act goes on holding you where you are. The chapter tells of the thousands who walked out, not of those who stayed.' },
        ],
        why: 'For you, freedom meant the right to move in and out of the place that enclosed you. No Congress programme said that. Workers read Swaraj in their own way.' },
      { ...HALT, why: 'Movements like yours, the chapter says, were not defined by the Congress programme. Yet by acting in Gandhiji\u2019s name people joined a struggle far wider than their own locality.' },
      { scene: '1930. The chapter does not return to the tea gardens. For workers in these years it turns to mills, railways, docks and mines, so stand with them now. Mill owners are moving closer to the Congress.',
        ask: 'What do you do?',
        opts: [
          { label: 'Join the boycotts and rallies', then: 'Some workers did, taking parts of the Gandhian programme, such as the boycott of foreign goods, into their own fights against low wages and poor conditions. Railway workers struck in 1930 and dockworkers in 1932. In 1930 thousands of workers in the Chotanagpur tin mines wore Gandhi caps and joined rallies.' },
          { label: 'Stay aloof', then: 'Most did. Industrial workers did not join Civil Disobedience in large numbers, except in the Nagpur region. As the industrialists came closer to the Congress, workers stayed away.' },
        ],
        why: 'A worker\u2019s quarrel was often with the mill owner, and the mill owner was now the Congress\u2019s ally.' },
      { scene: '1931. You want better wages and working conditions written into the struggle.', ask: 'Will the Congress take up workers\u2019 demands?',
        opts: [
          { label: 'Yes, it will', then: 'Not by the chapter\u2019s account. The Congress was reluctant to make workers\u2019 demands part of its programme. It felt this would alienate the industrialists and divide the forces against imperial rule.' },
          { label: 'No, it will hold back', then: 'That is what the chapter records. The Congress was reluctant to make workers\u2019 demands part of its programme. It felt this would alienate the industrialists and divide the forces against imperial rule.' },
        ],
        why: 'Keeping one group in the movement could mean keeping another\u2019s demands out.' },
    ] },
  { id: 'student', name: 'Town student', full: 'a middle-class student in a town',
    labels: [['government-controlled college', 30, 12], ['foreign cloth', 80, 42]],
    mean: 'Swaraj = British rule gone, once Indians stop cooperating',
    nodes: [
      { scene: 'January 1921. The Non-Cooperation-Khilafat Movement begins. Gandhiji asks people to stop cooperating: leave government schools, courts and councils, and give up foreign goods. You study in a government-controlled college.',
        ask: 'What do you do?',
        opts: [
          { label: 'Walk out, and burn your foreign cloth', then: 'Thousands of students left government-controlled schools and colleges. Headmasters and teachers resigned; lawyers gave up their practice. Foreign cloth went into huge bonfires and liquor shops were picketed. Imports of foreign cloth halved between 1921 and 1922, from Rs 102 crore to Rs 57 crore.' },
          { label: 'Stay in college', then: 'Many who left came back. Indian institutions to replace the British ones were slow to come up, so students and teachers trickled back, and lawyers returned to the courts. Khadi was often dearer than mill cloth, too dear for the poor.' },
        ],
        why: 'In the towns the movement began with the middle class, and it slowed for a practical reason: a boycott lasts only if there is something to use instead.' },
      { ...HALT, why: 'In the towns the movement had already been slowing down.' },
      { scene: 'April 1930. Gandhiji has walked to Dandi and made salt from sea water, against the law. (The chapter does not single out students this time; it tells what thousands of people did.)',
        ask: 'What do you do?',
        opts: [
          { label: 'Break the salt law yourself', then: 'That was the new step. People were asked not only to refuse cooperation, as in 1921–22, but to break colonial laws. Thousands broke the salt law, made salt and demonstrated in front of government salt factories. About 100,000 people were arrested.' },
          { label: 'Boycott foreign cloth, as in 1921', then: 'That happened again: foreign cloth was boycotted and liquor shops were picketed. But boycott was the method of 1921–22. What made 1930 different was breaking the law: making salt, refusing revenue and chaukidari taxes, entering Reserved Forests.' },
        ],
        why: 'Non-Cooperation said: do not help the rulers. Civil Disobedience added: do not obey their unjust laws.' },
      { scene: PACT, ask: 'What do you expect next?',
        opts: [
          { label: 'The struggle is over', then: 'Not for long. ' + AFTER },
          { label: 'It will start again', then: 'It did. ' + AFTER },
        ],
        why: 'Twice now a movement had been called off before Swaraj came.' },
    ] },
  { id: 'owner', name: 'Mill owner', full: 'an Indian mill owner in a city',
    labels: [['colonial limits on Indian business', 22, 13], ['imports of foreign goods', 78, 36]],
    mean: 'Swaraj = trade and industry free of colonial restrictions',
    nodes: [
      { scene: '1921. The war years brought merchants and industrialists like you huge profits, and in 1920 business people formed the Indian Industrial and Commercial Congress. Now the boycott of foreign cloth has begun.',
        ask: 'What do you do?',
        opts: [
          { label: 'Refuse to deal in foreign goods', then: 'In many places merchants and traders refused to trade in foreign goods or to finance foreign trade. As people gave up imported clothes and wore only Indian ones, production of Indian textile mills and handlooms went up.' },
          { label: 'Carry on importing', then: 'The boycott cut the trade all the same. Imports of foreign cloth halved between 1921 and 1922, from Rs 102 crore to Rs 57 crore, while Indian mills and handlooms produced more.' },
        ],
        why: 'Business had its own quarrel with colonial rule: it wanted protection against imports, and a rupee-sterling exchange ratio that would discourage them.' },
      { ...HALT, why: 'The chapter says nothing about business at this moment.' },
      { scene: '1930. Business now has its own body, the Federation of the Indian Chamber of Commerce and Industries (FICCI), formed in 1927. Civil Disobedience has just been launched.',
        ask: 'What do you do?',
        opts: [
          { label: 'Back it with money', then: 'Led by industrialists like Purshottamdas Thakurdas and G. D. Birla, business attacked colonial control over the Indian economy and supported Civil Disobedience when it was first launched. They gave financial assistance and refused to buy or sell imported goods.' },
          { label: 'Keep out of it', then: 'Not at first, by the chapter\u2019s account. When the movement was launched, industrialists supported it with money and by refusing to buy or sell imported goods. The doubts came later.' },
        ],
        why: 'Most business people saw Swaraj as a time when trade and industry would flourish without colonial constraints.' },
      { scene: '1931. The pact with Irwin is signed in March, and in December the Round Table Conference in London fails.', ask: 'Do you keep backing the movement?',
        opts: [
          { label: 'Yes, keep backing it', then: 'Some did, but business was no longer uniformly enthusiastic. Business groups feared the spread of militant activities, a long disruption of business, and the growing influence of socialism among the younger members of the Congress.' },
          { label: 'Pull back', then: 'Many cooled. After the conference failed, business groups were no longer uniformly enthusiastic. They feared the spread of militant activities, a long disruption of business, and the growing influence of socialism among the younger members of the Congress.' },
        ],
        why: 'Support that came for business reasons could leave for business reasons.' },
    ] },
];

// four plain pictures, one per person: what holds them in place
const INK = 'stroke="#1c1917" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const SCENES = {
  tenant: `<g ${INK}><path d="M10 150H390"/><path d="M30 150v-26l22-16 22 16v26"/><path d="M96 150l40-22M120 150l40-22M144 150l40-22M168 150l40-22"/>
    <path d="M250 150V84h110v66M242 84l63-30 63 30M268 150V100M290 150V100M320 150V100M342 150V100"/></g>`,
  worker: `<g ${INK}><path d="M10 150H390"/><path d="M40 150V96M40 104H250M40 124H250M250 150V96"/><path d="M90 150V96M140 150V96M190 150V96"/>
    <path d="M250 100l26 10M250 128l26 10M276 106v38" stroke-width="3"/><path d="M290 150c20-6 40-4 56-10" stroke-dasharray="3 6"/><path d="M350 136v-14l12-9 12 9v14"/></g>
    <g fill="#1c1917" opacity=".35"><ellipse cx="65" cy="142" rx="14" ry="7"/><ellipse cx="115" cy="142" rx="14" ry="7"/><ellipse cx="165" cy="142" rx="14" ry="7"/><ellipse cx="220" cy="142" rx="14" ry="7"/></g>`,
  student: `<g ${INK}><path d="M10 150H390"/><path d="M50 150V86h150v64M40 86l85-34 85 34M74 150V98M100 150V98M150 150V98M176 150V98M116 150v-30h18v30"/>
    <path d="M280 150v-34h78v34M280 128h78M280 139h78M292 116c8-10 46-10 54 0"/></g>`,
  owner: `<g ${INK}><path d="M10 150H390"/><path d="M40 150V100l34-20v20l34-20v20l34-20v70M150 150V50h20v100"/><path d="M160 44c4-8-4-10 0-18"/>
    <path d="M262 150v-24h32v24M294 150v-24h32v24M278 126v-24h32v24M330 150h50M338 150l6-18h30l6 18M359 132v-22"/></g>`,
};
const lives = $('lives');
lives.innerHTML = `
  <div class="who" role="group" aria-label="Choose a person">${PEOPLE.map((p, i) => `<button type="button" data-who="${i}">${p.name}</button>`).join('')}</div>
  <div class="scene" id="scene"><svg viewBox="0 0 400 160" role="img" aria-labelledby="sceneAlt"></svg><p class="means" id="means"></p></div>
  <p class="nk-vh" id="sceneAlt"></p>
  <div class="turns" role="group" aria-label="Choose a turning point">${TURNS.map(([y, n], i) => `<button type="button" data-turn="${i}"><b>${y}</b><span>${n}</span></button>`).join('')}</div>
  <div class="node">
    <p class="sc" id="nodeScene"></p>
    <p class="ask" id="nodeAsk"></p>
    <div class="opts"><button type="button" class="outline" data-opt="0"></button><button type="button" class="outline" data-opt="1"></button></div>
    <div class="out" id="nodeOut" aria-live="polite"></div>
  </div>`;
const sceneDia = spatialDiagram($('scene'), [{ id: 'a', x: 50, y: 10, text: '', color: PRESS }, { id: 'b', x: 50, y: 30, text: '', color: PRESS }]);
let who = 0, turn = 0;
const picks = PEOPLE.map(() => [-1, -1, -1, -1]);
function drawLife() {
  const p = PEOPLE[who], n = p.nodes[turn], pick = picks[who][turn];
  for (const b of lives.querySelectorAll('[data-who]')) b.setAttribute('aria-pressed', String(+b.dataset.who === who));
  for (const b of lives.querySelectorAll('[data-turn]')) { const i = +b.dataset.turn; b.setAttribute('aria-pressed', String(i === turn)); b.classList.toggle('seen', picks[who][i] >= 0); }
  $('scene').querySelector('svg').innerHTML = SCENES[p.id];
  p.labels.forEach(([text, x, y], i) => { const id = 'ab'[i]; sceneDia.set(id, text); sceneDia.move(id, x, y); });
  $('means').textContent = p.mean;
  $('sceneAlt').textContent = `A plain drawing for ${p.full}. On it: ${p.labels.map(l => l[0]).join('; ')}. ${p.mean}.`;
  $('nodeScene').innerHTML = `<strong>As ${p.full}.</strong> ${n.scene}`;
  $('nodeAsk').textContent = n.ask;
  lives.querySelectorAll('[data-opt]').forEach((b, i) => { b.textContent = n.opts[i].label; b.setAttribute('aria-pressed', String(pick === i)); });
  $('nodeOut').innerHTML = pick < 0 ? '' : `<p class="outh">What the chapter says happened</p><p>${n.opts[pick].then}</p><p class="mean">${n.why}</p>${
    turn < 3 ? '<p class="onward">Now try the next turning point, or the same moment as someone else.</p>' : '<p class="onward">That is this person\u2019s story as far as the chapter tells it. Try another person.</p>'}`;
}
lives.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.who) who = +b.dataset.who;
  else if (b.dataset.turn) turn = +b.dataset.turn;
  else if (b.dataset.opt) picks[who][turn] = +b.dataset.opt;
  else return;
  drawLife();
});

pausePredict($('pause2'), {
  prompt: 'In 1930 rich peasants, such as the Patidars of Gujarat and the Jats of Uttar Pradesh, were keen supporters of Civil Disobedience. It was called off in 1931 and restarted in 1932. What do you think many of them did then?',
  options: ['Joined again, keener than before', 'Refused to take part', 'Switched to \u2018no rent\u2019 campaigns'],
  reveal: 'Many refused to take part. For them Swaraj was a fight against high revenue, and in 1931 the movement had been called off without the revenue rates being revised. Each group weighed the movement by its own hopes. The next part looks at four more groups.',
});

// ---------- 3. who joined, who held back ------------------------------------------------------------------------
// Plain panels. No choices, no reward: what each group wanted, what happened, what came of it.
const GROUPS = [
  { name: 'Rich peasants', who: 'The Patidars of Gujarat and the Jats of Uttar Pradesh, growers of commercial crops.', boxes: [
    ['mean', 'Wanted', 'Lower revenue. The trade depression and falling prices wiped out their cash income, and the government refused to reduce its revenue demand.'],
    ['move', 'Did', 'Became enthusiastic supporters of Civil Disobedience, organising their communities and at times forcing reluctant members to join the boycotts.'],
    ['', 'Then', 'The movement was called off in 1931 without revenue rates being revised. Deeply disappointed, many refused to take part when it restarted in 1932.']] },
  { name: 'Women', who: 'In towns, mostly from high-caste families; in villages, from rich peasant households.', boxes: [
    ['mean', 'Why they came', 'Moved by Gandhiji\u2019s call, they began to see service to the nation as a sacred duty of women.'],
    ['move', 'Did', 'Thousands came out of their homes to hear him during the salt march. They marched, made salt and picketed foreign cloth and liquor shops. Many went to jail.'],
    ['', 'Then', 'The public role did not change how women\u2019s position was seen. Gandhiji held that their duty was home and hearth. For a long time the Congress was reluctant to give women any position of authority, keen only on their symbolic presence.']] },
  { name: 'Dalits', who: 'People treated as \u2018untouchable\u2019, who from around the 1930s began to call themselves dalit, the oppressed.', boxes: [
    ['mean', 'Wanted', 'Many Dalit leaders sought a political answer: reserved seats in educational institutions, and a separate electorate to choose Dalit members of the legislative councils. Political power, they believed, would end their social disabilities.'],
    ['', 'The Congress and Gandhiji', 'The Congress had long ignored Dalits for fear of offending conservative high-caste Hindus. Gandhiji said swaraj would not come for a hundred years unless untouchability ended, and organised satyagraha for entry into temples and access to public wells, tanks, roads and schools.'],
    ['', 'The clash', 'Dr B. R. Ambedkar organised Dalits into the Depressed Classes Association in 1930 and demanded separate electorates at the second Round Table Conference. The British government conceded. Gandhiji began a fast unto death, believing separate electorates would slow Dalits\u2019 integration into society.'],
    ['', 'The Poona Pact, September 1932', 'Ambedkar ultimately accepted Gandhiji\u2019s position. The Depressed Classes got reserved seats in provincial and central legislative councils, voted in by the general electorate. Dalit participation in Civil Disobedience stayed limited, and the Dalit movement remained apprehensive of the Congress-led national movement.']],
    extra: 'electorate' },
  { name: 'Muslim political organisations', who: 'Some were lukewarm in their response to Civil Disobedience.', boxes: [
    ['mean', 'The worry', 'Many Muslim leaders and intellectuals were concerned about the status of Muslims as a minority. They feared that the culture and identity of minorities would be submerged under the domination of a Hindu majority.'],
    ['', 'What had happened', 'After Non-Cooperation-Khilafat declined, a large section of Muslims felt alienated from the Congress, which from the mid-1920s was more visibly associated with openly Hindu religious nationalist groups like the Hindu Mahasabha. Processions by each community provoked clashes and riots in various cities. Every riot deepened the distance.'],
    ['', 'A chance, 1927–28', 'In 1927 unity seemed possible. Muhammad Ali Jinnah was willing to give up separate electorates if Muslims were assured reserved seats in the Central Assembly and representation in proportion to population in Bengal and Punjab. Hope ended at the All Parties Conference of 1928, when M. R. Jayakar of the Hindu Mahasabha strongly opposed compromise.'],
    ['', 'So', 'Civil Disobedience began in an atmosphere of suspicion and distrust between communities. Alienated from the Congress, large sections of Muslims could not respond to the call for a united struggle.']] },
];
// the two ways of choosing a member, drawn as voters and a seat
function electorate(host) {
  const voters = (x0, all) => Array.from({ length: 10 }, (_, i) => {
    const x = x0 + 14 + i * 17, dalit = i < 3;
    return `<circle cx="${x}" cy="172" r="6" fill="${dalit ? 'var(--mean)' : '#a8a29e'}"/>${dalit || all ? `<path d="M${x} 164L${x0 + 92} 102" stroke="${dalit ? 'var(--mean)' : '#78716c'}" stroke-width="1.5"/>` : ''}`;
  }).join('');
  const seat = x0 => `<rect x="${x0 + 42}" y="70" width="100" height="32" rx="6" fill="#fff" stroke="var(--mean)" stroke-width="2.5"/>`;
  const box = el('div', 'elect');
  box.innerHTML = `<svg viewBox="0 0 400 210" role="img" aria-label="Two diagrams. Separate electorate: only Dalit voters choose the Dalit member. Poona Pact: the seat is reserved for a Dalit member, but all voters choose who fills it."><path d="M200 6V204" stroke="#d6d3d1"/>${voters(8, false)}${seat(8)}${voters(208, true)}${seat(208)}</svg>`;
  host.append(box);
  spatialDiagram(box, [
    { x: 25, y: 13, text: 'Separate electorate (Ambedkar\u2019s demand)', color: MEAN }, { x: 75, y: 13, text: 'Poona Pact, 1932: reserved seat', color: MEAN },
    { x: 25, y: 41, text: 'Dalit member' }, { x: 75, y: 41, text: 'Dalit member' },
    { x: 25, y: 94, text: 'only Dalit voters choose' }, { x: 75, y: 94, text: 'all voters choose' },
  ]);
}
const limits = $('limits');
limits.innerHTML = `<div class="who" role="group" aria-label="Choose a group">${GROUPS.map((g, i) => `<button type="button" data-g="${i}">${g.name}</button>`).join('')}</div><div class="panel" id="panel" aria-live="polite"></div>`;
let group = 0;
function drawGroup() {
  const g = GROUPS[group];
  for (const b of limits.querySelectorAll('[data-g]')) b.setAttribute('aria-pressed', String(+b.dataset.g === group));
  const panel = $('panel');
  panel.innerHTML = `<p class="gwho"><strong>${g.name}.</strong> ${g.who}</p>${g.boxes.map(([k, h, t]) => `<div class="gbox ${k}"><h4>${h}</h4><p>${t}</p></div>`).join('')}`;
  if (g.extra === 'electorate') electorate(panel);
}
limits.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { group = +b.dataset.g; drawGroup(); } });

// ---------- 4. the symbols --------------------------------------------------------------------------------------
// Every picture is a diagram made for this page from the chapter's words. None is a copy of the original.
const RED = '#b91c1c', GREEN = '#15803d', YELLOW = '#eab308';
const charkha = `<g stroke="#1c1917" stroke-width="2.5" fill="none" stroke-linecap="round"><circle cx="128" cy="100" r="27"/><circle cx="128" cy="100" r="3" fill="#1c1917"/>
  ${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M128 100L${(128 + 27 * Math.cos(a)).toFixed(1)} ${(100 + 27 * Math.sin(a)).toFixed(1)}"/>`; }).join('')}
  <circle cx="186" cy="112" r="5"/><path d="M128 73L186 107M128 127L186 117M96 132H198M198 132V112"/></g>`;
const lotus = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff"><ellipse rx="3.5" ry="8"/><ellipse rx="3.5" ry="8" transform="rotate(-40 0 6)"/><ellipse rx="3.5" ry="8" transform="rotate(40 0 6)"/></g>`;
const FLAGS = [
  { name: 'Swaraj flag, 1921',
    svg: `<rect x="10" y="34" width="280" height="44" fill="#fff"/><rect x="10" y="78" width="280" height="44" fill="${GREEN}"/><rect x="10" y="122" width="280" height="44" fill="${RED}"/>
      <rect x="10" y="34" width="280" height="132" fill="none" stroke="#1c1917" stroke-width="2"/>${charkha}`,
    alt: 'Diagram of the Swaraj flag: three bands, white, green and red, with a spinning wheel in the centre.',
    labels: [{ x: 84, y: 27, text: 'white' }, { x: 84, y: 49, text: 'green' }, { x: 84, y: 71, text: 'red' }, { x: 50, y: 91, text: 'spinning wheel: the Gandhian ideal of self-help', color: MOVE }],
    cap: 'The Swaraj flag, which Gandhiji had designed by 1921: a tricolour of red, green and white with a spinning wheel in the centre, standing for the Gandhian ideal of self-help. Carrying it and holding it up during marches became a symbol of defiance.',
    note: 'The chapter names the three colours and the wheel, not the order of the bands. The order here is this sketch\u2019s.' },
  { name: 'Swadeshi flag, Bengal',
    svg: `<rect x="10" y="34" width="280" height="44" fill="${GREEN}"/><rect x="10" y="78" width="280" height="44" fill="${YELLOW}"/><rect x="10" y="122" width="280" height="44" fill="${RED}"/>
      <rect x="10" y="34" width="280" height="132" fill="none" stroke="#1c1917" stroke-width="2"/>${Array.from({ length: 8 }, (_, i) => lotus(36 + i * 32.5, 52)).join('')}
      <circle cx="230" cy="144" r="13" fill="#fff"/><circle cx="236" cy="141" r="11" fill="${RED}"/>`,
    alt: 'Diagram of the Swadeshi flag: three bands, green, yellow and red, with eight lotuses on one band and a crescent moon on another.',
    labels: [{ x: 50, y: 9, text: 'eight lotuses: eight provinces of British India', color: MOVE }, { x: 30, y: 49, text: 'red, green and yellow' }, { x: 50, y: 91, text: 'crescent moon: Hindus and Muslims', color: MOVE }],
    cap: 'An earlier flag, designed during the Swadeshi movement in Bengal: a tricolour of red, green and yellow. It had eight lotuses for the eight provinces of British India, and a crescent moon, representing Hindus and Muslims.',
    note: 'Only what the chapter names is drawn. The order of the bands and the places of the lotuses and the moon are this sketch\u2019s.' },
];
const mala = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(240 + 12 * Math.cos(a)).toFixed(1)}" cy="${(222 + 12 * Math.sin(a)).toFixed(1)}" r="2.4" fill="#1c1917"/>`; }).join('');
const SYMBOLS = [
  { name: 'The flag' },
  { name: 'Bharat Mata',
    svg: `<g stroke="#1c1917" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="150" cy="60" r="34" stroke-dasharray="2 5"/><circle cx="150" cy="62" r="17"/>
      <path d="M124 92h52l30 204H94z"/><path d="M128 98L78 122M172 98l50 24M122 124L78 206M178 124l44 82"/>
      <circle cx="60" cy="126" r="20" fill="#fff"/><circle cx="240" cy="126" r="20" fill="#fff"/><circle cx="60" cy="222" r="20" fill="#fff"/><circle cx="240" cy="222" r="20" fill="#fff"/>
      <path d="M49 119h22v15H49zM60 119v15"/><path d="M240 138v-22M233 136l-3-18M247 136l3-18"/><path d="M48 216c6-6 10 6 16 0s6-2 8 0v12c-4-4-6 2-10 2s-8-6-14 0z"/></g>${mala}`,
    view: '0 0 300 310',
    alt: 'A plain line diagram, not the painting: a standing figure with a halo and four hands. The four hands are labelled learning, food, clothing and a mala.',
    labels: [{ x: 20, y: 30, text: 'learning' }, { x: 80, y: 30, text: 'food' }, { x: 20, y: 82, text: 'clothing' }, { x: 78, y: 82, text: 'mala: her ascetic quality', color: MOVE }, { x: 50, y: 4, text: 'diagram of the painting, not the painting' }],
    cap: 'Bharat Mata, painted by Abanindranath Tagore in 1905. She is an ascetic figure: calm, composed, divine and spiritual. The chapter points out that she is shown dispensing learning, food and clothing, and that the mala in one hand emphasises her ascetic quality. Devotion to this mother figure came to be seen as evidence of one\u2019s nationalism.',
    note: 'Which hand holds what, and the little objects (a book, grain, cloth), are this sketch\u2019s shorthand. Later artists painted her very differently, for example with a trishul, beside a lion and an elephant, symbols of power and authority.' },
  { name: 'Folklore',
    cap: 'The revival of folklore. In Bengal, Rabindranath Tagore himself collected ballads, nursery rhymes and myths, and led the movement for folk revival. In Madras, Natesa Sastri published The Folklore of Southern India, four volumes of Tamil folk tales. He believed folklore was national literature, the truest record of what people really thought and were like.',
    note: 'The map is a sketch, not to scale.' },
];
const gallery = $('gallery');
gallery.innerHTML = `<div class="who" role="group" aria-label="Choose a symbol">${SYMBOLS.map((s, i) => `<button type="button" data-sym="${i}">${s.name}</button>`).join('')}</div>
  <div class="who flagpick" role="group" aria-label="Choose a flag">${FLAGS.map((f, i) => `<button type="button" data-flag="${i}">${f.name}</button>`).join('')}</div>
  <div class="frame" id="frame"></div>
  <p class="cap" id="symCap" aria-live="polite"></p>
  <p class="hint mapnote" id="symNote"></p>
  <button type="button" class="secondary outline speak" id="speak" data-local hidden>Read the caption aloud</button>`;
let sym = 0, flag = 0;
const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const hush = () => { if (canSpeak) speechSynthesis.cancel(); $('speak').textContent = 'Read the caption aloud'; };
function drawSymbol() {
  hush();
  for (const b of gallery.querySelectorAll('[data-sym]')) b.setAttribute('aria-pressed', String(+b.dataset.sym === sym));
  for (const b of gallery.querySelectorAll('[data-flag]')) b.setAttribute('aria-pressed', String(+b.dataset.flag === flag));
  gallery.querySelector('.flagpick').classList.toggle('off', sym !== 0);
  const s = sym === 0 ? FLAGS[flag] : SYMBOLS[sym], frame = $('frame');
  const pic = el('div', 'pic pic' + sym);
  frame.replaceChildren(pic);
  if (sym === 2) {
    buildMap(pic, 'Sketch map of India with two places marked: Bengal, where Rabindranath Tagore collected folklore, and Madras, where Natesa Sastri published Tamil folk tales.', [
      { id: 'calcutta', text: 'Bengal: Rabindranath Tagore', color: MOVE, at: 'right' }, { id: 'madras', text: 'Madras: Natesa Sastri', color: MOVE, at: 'right' }]);
  } else {
    pic.innerHTML = `<svg viewBox="${s.view || '0 0 300 200'}" role="img" aria-label="${s.alt}">${s.svg}</svg>`;
    spatialDiagram(pic, s.labels);
  }
  $('symCap').textContent = s.cap;
  $('symNote').textContent = s.note;
}
gallery.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sym) sym = +b.dataset.sym; else if (b.dataset.flag) flag = +b.dataset.flag; else return;
  drawSymbol();
});
// the browser's own voice, only where there is one; each person starts and stops it for themselves
if (canSpeak) {
  $('speak').hidden = false;
  $('speak').addEventListener('click', () => {
    if (speechSynthesis.speaking) return hush();
    const u = new SpeechSynthesisUtterance($('symCap').textContent);
    u.lang = 'en-IN'; u.rate = 0.95; u.onend = u.onerror = () => { $('speak').textContent = 'Read the caption aloud'; };
    speechSynthesis.speak(u); $('speak').textContent = 'Stop reading';
  });
  addEventListener('pagehide', () => speechSynthesis.cancel());
}

// ---------- 5. from memory --------------------------------------------------------------------------------------
// completion: the first two links of the chain are placed, the learner places the other three
const SALT_WHY = {
  c1: 'It starts with the demand itself: full independence, made at Lahore.',
  c2: 'The celebrations fell flat, which is the problem Gandhiji had to solve.',
  c3: 'An abstract idea needed an everyday thing. Salt touched every kitchen, and the tax and monopoly showed British rule at its most oppressive.',
  c4: 'Only once salt was chosen could the letter name the salt tax among its eleven demands, with 11 March as the deadline.',
  c5: 'Irwin would not negotiate, so the march began: the act that opened Civil Disobedience.',
};
const SALT_ORDER = ['c1', 'c2', 'c3', 'c4', 'c5'];
const salt = matchBoard($('chainSalt'), {
  cards: [
    { id: 'c5', label: 'The march: 78 volunteers, over 240 miles in 24 days; salt made at Dandi on 6 April' },
    { id: 'c3', label: 'Gandhiji looks for something everyday to stand for freedom: salt, eaten by rich and poor, taxed, a government monopoly' },
    { id: 'c1', label: 'December 1929, Lahore: the Congress demands Purna Swaraj' },
    { id: 'c4', label: '31 January 1930: a letter to Viceroy Irwin with eleven demands, to be met by 11 March' },
    { id: 'c2', label: '26 January 1930: Independence Day attracts very little attention' },
  ],
  slots: [{ id: 's1', label: '1. First', accepts: 'c1' }, { id: 's2', label: '2. But', accepts: 'c2' }, { id: 's3', label: '3. So', accepts: 'c3' }, { id: 's4', label: '4. Then', accepts: 'c4' }, { id: 's5', label: '5. Finally', accepts: 'c5' }],
  why: (c, s) => SALT_ORDER.indexOf(c) === +s[1] - 1 ? SALT_WHY[c] : `That link belongs ${SALT_ORDER.indexOf(c) > +s[1] - 1 ? 'later' : 'earlier'} in the chain. Ask: what had to happen just before it?`,
});
salt.set({ c1: 's1', c2: 's2' });
{ const say = $('chainSalt').querySelector('.nk-say'); say.textContent = ''; say.className = 'nk-say'; }

// independent: the two movements on three things
const CMP = {
  m1: ['nc', 'In 1921–22 the method was to withdraw cooperation.'], m2: ['cd', 'Breaking colonial laws was the new step of 1930.'],
  s1: ['nc', 'Non-Cooperation was adopted at Nagpur and joined to the Khilafat issue.'], s2: ['cd', 'Civil Disobedience began when salt was made at Dandi.'],
  u1: ['nc', 'Khilafat brought Muslims and the Congress into one movement.'], u2: ['cd', 'By 1930 there was suspicion and distrust between communities, and large sections of Muslims stayed away.'],
};
matchBoard($('compare'), {
  cards: [
    { id: 'm2', label: '<b>Method:</b> also break colonial laws: make salt, refuse revenue and chaukidari taxes, enter Reserved Forests' },
    { id: 'u1', label: '<b>Muslim participation:</b> Khilafat leaders and the Congress act together' },
    { id: 's2', label: '<b>Start:</b> a march from Sabarmati to Dandi' },
    { id: 'm1', label: '<b>Method:</b> refuse to cooperate: leave schools, courts and councils, boycott foreign goods' },
    { id: 'u2', label: '<b>Muslim participation:</b> large sections, alienated from the Congress, do not respond' },
    { id: 's1', label: '<b>Start:</b> adopted at Nagpur, December 1920, together with the Khilafat issue' },
  ],
  slots: [{ id: 'nc', label: 'Non-Cooperation, 1921–22', accepts: ['m1', 's1', 'u1'] }, { id: 'cd', label: 'Civil Disobedience, from 1930', accepts: ['m2', 's2', 'u2'] }],
  why: (c, s) => CMP[c][0] === s ? CMP[c][1] : `That one belongs to the other movement. ${CMP[c][1]}`,
});

lowStakesCheck($('check5'), {
  prompt: 'A tea-garden worker in 1921 and a mill owner in 1930 both wanted Swaraj. Which sentence is true of both?',
  options: [
    { label: 'Both wanted protection against imports', why: 'Only business wanted that. The worker wanted to leave the tea garden and go home.' },
    { label: 'Each joined for a reason of their own', right: true, why: 'The worker wanted to walk out and go home; the mill owner wanted colonial limits on business gone. One word carried different hopes.' },
    { label: 'Both followed the Congress programme exactly', why: 'Walking out of the tea gardens was no part of the Congress programme. Each group read Swaraj in its own way.' },
  ],
  justify: {
    prompt: 'And what did that mean for the movement?',
    options: [
      { label: 'Every group got what it wanted', why: 'The tenants\u2019 rent, the workers\u2019 wages and the rich peasants\u2019 revenue rates were all left unsettled.' },
      { label: 'Wide support, but a unity that often broke down', right: true, why: 'Many groups joining made the movement huge. But the Congress held back whenever one group\u2019s demand might drive another away, and high points of unity were followed by disunity.' },
      { label: 'The groups never acted together', why: 'They did, at the high points of 1921 and 1930. The trouble was keeping them together afterwards.' },
    ],
  },
});

// the map recall: the clue names the event, the learner points at the dot by its number. No score is kept.
const SPOTS = [
  { id: 'amritsar', name: 'Amritsar', where: 'in Punjab, in the north-west', at: 'left' },
  { id: 'champaran', name: 'Champaran', where: 'in Bihar, in the north', at: 'above' },
  { id: 'chauri', name: 'Chauri Chaura', where: 'in Gorakhpur, in the north, west of Champaran', at: 'below' },
  { id: 'calcutta', name: 'Calcutta', where: 'in Bengal, in the east', at: 'right' },
  { id: 'nagpur', name: 'Nagpur', where: 'near the middle of the country', at: 'left' },
  { id: 'ahmedabad', name: 'Ahmedabad', where: 'in Gujarat, inland', at: 'above' },
  { id: 'kheda', name: 'Kheda', where: 'in Gujarat, close to Ahmedabad', at: 'left' },
  { id: 'dandi', name: 'Dandi', where: 'on the coast of Gujarat', at: 'below' },
  { id: 'madras', name: 'Madras', where: 'on the south-east coast', at: 'right' },
];
const CLUES = [
  ['dandi', 'On 6 April 1930 Gandhiji broke the salt law here, boiling sea water.'],
  ['champaran', 'In 1917 Gandhiji came here to back peasants against an oppressive plantation system.'],
  ['amritsar', 'Jallianwalla Bagh, 13 April 1919.'],
  ['nagpur', 'Congress session, December 1920: the Non-Cooperation programme was adopted.'],
  ['kheda', 'In 1917 peasants here, hit by crop failure and plague, asked for revenue collection to be relaxed.'],
  ['chauri', 'February 1922: a clash here led Gandhiji to halt Non-Cooperation.'],
  ['calcutta', 'Congress session, September 1920: Gandhiji convinced other leaders to start non-cooperation.'],
  ['ahmedabad', 'In 1918 Gandhiji organised a satyagraha among cotton mill workers here.'],
  ['madras', 'Congress session of 1927. (This one is on the CBSE map list for the chapter; the chapter\u2019s own text does not describe it.)'],
];
{
  const host = $('recall'); host.setAttribute('data-local', ''); host.classList.add('nk');
  host.innerHTML = `<div class="rmap" id="rmap"></div>
    <div class="rside"><p class="nk-tag" id="rcount"></p><p class="nk-prompt" id="rclue"></p>
      <div class="nums" role="group" aria-label="Dot numbers">${SPOTS.map((s, i) => `<button type="button" class="nk-opt" data-n="${i}">${i + 1}</button>`).join('')}</div>
      <p class="nk-say" id="rsay" aria-live="polite"></p>
      <button type="button" class="nk-next" id="rnext" hidden>Next place →</button>
      <p class="hint">The map is a sketch, not to scale, and the dots are approximate. Ahmedabad and Kheda are drawn a little further apart than they really are.</p></div>`;
  const rmap = buildMap($('rmap'), 'Sketch map of India with nine numbered dots. The clue asks which dot is the place; choose with the number buttons.', SPOTS.map((s, i) => ({ id: s.id, text: String(i + 1), color: PRESS, at: s.at })));
  let k = 0, solved = false;
  const found = new Set();
  const ask = () => {
    solved = false;
    $('rcount').textContent = `Place ${k + 1} of ${CLUES.length}`;
    $('rclue').textContent = CLUES[k][1];
    $('rsay').textContent = ''; $('rsay').className = 'nk-say'; $('rnext').hidden = true;
    for (const b of host.querySelectorAll('[data-n]')) { b.disabled = false; b.classList.remove('picked', 'right', 'notyet'); }
  };
  const point = i => {
    if (solved || k >= CLUES.length) return;
    const s = SPOTS[i], want = SPOTS.find(x => x.id === CLUES[k][0]), b = host.querySelector(`[data-n="${i}"]`), say = $('rsay');
    for (const x of host.querySelectorAll('[data-n]')) x.classList.remove('picked', 'right', 'notyet');
    if (s === want) {
      solved = true; found.add(s.id);
      b.classList.add('picked', 'right'); for (const x of host.querySelectorAll('[data-n]')) x.disabled = true;
      rmap.dia.set(s.id, `${i + 1} ${s.name}`); rmap.dot(s.id).style.fill = MOVE;
      say.className = 'nk-say right';
      const last = k === CLUES.length - 1;
      say.innerHTML = `<strong>Yes.</strong> Dot ${i + 1} is ${s.name}, ${s.where}.${last ? ' That is all nine. Come back to this map in a few days and see which ones you still know.' : ''}`;
      $('rnext').textContent = last ? 'Start again' : 'Next place \u2192'; $('rnext').hidden = false; $('rnext').focus();
    } else {
      b.classList.add('picked', 'notyet');
      say.className = 'nk-say notyet';
      say.innerHTML = `<strong>Not yet.</strong> Dot ${i + 1} is ${found.has(s.id) ? s.name : 'somewhere else'}. Look for a place ${want.where}. <span class="nk-again">Have another go: a miss you understand is what makes the answer stick.</span>`;
    }
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('[data-n]'); if (b) return point(+b.dataset.n);
    const d = e.target.closest('.dot'); if (d) return point(SPOTS.findIndex(s => s.id === d.dataset.id));
    if (e.target.id === 'rnext') {
      if (++k >= CLUES.length) { k = 0; found.clear(); SPOTS.forEach((s, i) => { rmap.dia.set(s.id, String(i + 1)); rmap.dot(s.id).style.fill = PRESS; }); }
      ask(); host.querySelector('[data-n]').focus();
    }
  });
  ask();
}

exitTicket($('ticket'), BANK);
whyModal($('why'));

drawWar(); drawLife(); drawGroup(); drawSymbol();

// Together (together/share.js): the year slider and every button are shared as controls. What lives only here
// (who, which turning point, the choices made as each person, the group and the symbol on show) is handed over
// too, so that someone who joins late sees the same picture. Answers to the checks stay each person's own.
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
share(() => ({ who, turn, picks, group, sym, flag }), s => {
  if (!s || !int(s.who, 3) || !int(s.turn, 3) || !int(s.group, 3) || !int(s.sym, 2) || !int(s.flag, 1)) return;
  if (!Array.isArray(s.picks) || s.picks.length !== 4 || !s.picks.every(r => Array.isArray(r) && r.length === 4 && r.every(v => v === -1 || v === 0 || v === 1))) return;
  who = s.who; turn = s.turn; group = s.group; sym = s.sym; flag = s.flag;
  s.picks.forEach((r, i) => r.forEach((v, j) => { picks[i][j] = v; }));
  drawLife(); drawGroup(); drawSymbol();
});
