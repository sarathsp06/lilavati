// The shared learning pieces of Lilavati, used by the concept pages and by the NCERT Class 10 lessons (which
// reach them through web/ncert-10/kit.js). Each one is a small function that fills a host element, so a page
// only writes its own pictures and its question bank.
//
//   predictGate(item, spec)             commit to a guess before a "Try this" shows its result
//   modeToggle(host)                    [Novice | Confident]: Confident hides every .hint on the page
//   lowStakesCheck(host, spec)          one question, answered from memory, with the reason straight away
//   pausePredict(host, spec)            "what do you think happens?" before the page shows it
//   fadedProblem(host, spec)            worked example → you finish it → on your own
//   matchBoard(host, spec)              put cards into slots, by drag, tap-tap or keyboard
//   spatialDiagram(host, labels)        labels placed on a picture, next to the part they name
//   synthesis(host, banks)             end of a chapter: which page's idea fits this situation?
//   exitTicket(host, bank)              how sure are you + what to be asked about next; schedules the recall
//   spacedReviewBanner(host, banks)     on the hub: the questions that are due today
//   whyModal(host)                      "Why we teach it this way"
//
// Why they are shaped like this (the research is listed in whyModal):
//   - a few new things at a time, the overview first, worked examples that fade into your own work
//     (cognitive load theory: Sweller, van Merriënboer & Paas 1998; Renkl & Atkinson 2003), and hints that can be
//     switched off once they get in the way (expertise reversal: Kalyuga, Ayres, Chandler & Sweller 2003);
//   - words placed on the picture and changed with it (multimedia learning: Mayer 2009);
//   - recalling from memory with the reason given at once, and again after 1, 3 and 7 days
//     (Roediger & Butler 2011; Cepeda et al. 2006); questions never carry a score;
//   - judging your own understanding before leaving (Flavell 1979).
//
// Everything a learner does here is theirs alone: it is kept in this browser's localStorage and nowhere else, and
// every host is marked data-local so a Together session does not copy one person's answers to another.

const KEY = 'lilavati.learn.v1', DAY = 864e5;
// "?days=3" opens the page as if it were three days later, to see the recall questions come due
const shift = typeof location === 'undefined' ? 0 : (Number(new URLSearchParams(location.search).get('days')) || 0) * DAY;
export const now = () => Date.now() + shift;

export const store = {
  read() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { mode: 'novice', chapters: {}, reviews: [], ...s }; } catch { /* nothing saved, or storage is off */ }
    return { mode: 'novice', chapters: {}, reviews: [] };
  },
  write(change) { const s = this.read(); change(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: carry on without saving */ } return s; },
};

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const own = host => { host.setAttribute('data-local', ''); host.classList.add('nk'); return host; };
let uid = 0;

// ---- predict before you look ---------------------------------------------------------------------------------
// item: one <li> of a page's "Try this" list, holding <strong>what to do</strong>, a <span> saying what to
// notice, and the button that sets the picture up. spec: { prompt, options: [{ label, right?, why }] }.
// The "notice" text and the button stay hidden until the learner has picked a guess (or pressed "Just show me"):
// a guess made first turns watching into checking. Any guess opens it; the reason shows either way.
export function predictGate(item, spec) {
  const notice = item.querySelector(':scope > span'), go = item.querySelector(':scope > button');
  const box = own(el('div', 'nk-gate'));
  box.innerHTML = `<p class="nk-tag">Guess first</p><p class="nk-prompt">${spec.prompt}</p>`;
  const list = el('div', 'nk-options'), say = el('p', 'nk-say'); say.setAttribute('aria-live', 'polite');
  const openUp = () => { for (const x of [notice, go]) if (x) x.hidden = false; if (go) go.textContent = 'See it happen'; skip.remove(); };
  for (const o of spec.options) {
    const b = el('button', 'nk-opt', o.label); b.type = 'button';
    b.addEventListener('click', () => {
      for (const x of list.children) { x.disabled = true; }
      b.classList.add('picked', o.right ? 'right' : 'notyet');
      say.className = 'nk-say ' + (o.right ? 'right' : 'notyet');
      say.innerHTML = `<strong>${o.right ? 'Yes.' : 'Not quite.'}</strong> ${o.why || ''} Now watch it happen.`;
      openUp();
    });
    list.append(b);
  }
  const skip = el('button', 'nk-skip secondary outline', 'Just show me'); skip.type = 'button'; skip.addEventListener('click', openUp);
  box.append(list, say, skip);
  for (const x of [notice, go]) if (x) x.hidden = true;
  (notice || go || item.lastChild).before(box);
}

// ---- guess before you drag -----------------------------------------------------------------------------------
// For a picture with sliders. spec: { prompt, options: [label, ...], ctl: the element holding the controls,
//   todo: what to move to find out, seen: () => true once the picture shows the answer, reveal: text or
//   (index) => text, hides: [elements that give the answer away] }.
// The controls wait until a guess is made (or skipped); the learner then finds the answer by moving them, and only
// then are the reason and the explanation in the text shown.
export function guessFirst(host, spec) {
  own(host).classList.add('nk-pause', 'nk-guess');
  host.innerHTML = `<p class="nk-tag">Guess before you drag</p><p class="nk-prompt">${spec.prompt}</p>`;
  const list = el('div', 'nk-options'), say = el('p', 'nk-say'), hides = spec.hides || []; say.setAttribute('aria-live', 'polite');
  let guess = -1, over = false;
  spec.ctl.inert = true; spec.ctl.classList.add('nk-wait');
  for (const h of hides) h.hidden = true;
  const free = () => { spec.ctl.inert = false; spec.ctl.classList.remove('nk-wait'); };
  const end = () => { over = true; free(); if (guess < 0) host.hidden = true; skip.remove(); for (const h of hides) h.hidden = false; };
  const look = () => {
    if (over || !spec.seen()) return;
    if (guess >= 0) { say.className = 'nk-say shown'; say.innerHTML = `<strong>You said:</strong> ${spec.options[guess]}. ${typeof spec.reveal === 'function' ? spec.reveal(guess) : spec.reveal}`; }
    end();
  };
  spec.options.forEach((label, i) => {
    const b = el('button', 'nk-opt', label); b.type = 'button';
    b.addEventListener('click', () => {
      for (const x of list.children) x.disabled = true;
      b.classList.add('picked'); guess = i; free();
      say.className = 'nk-say shown'; say.innerHTML = `Now find out: ${spec.todo}`;
      skip.textContent = 'Show me the explanation';
    });
    list.append(b);
  });
  const skip = el('button', 'nk-skip secondary outline', 'Skip the guess'); skip.type = 'button';
  skip.addEventListener('click', () => { for (const x of list.children) x.disabled = true; if (guess >= 0) { say.innerHTML = `<strong>You said:</strong> ${spec.options[guess]}. ${typeof spec.reveal === 'function' ? spec.reveal(guess) : spec.reveal}`; } end(); });
  // the page's own listeners redraw the picture first; this one only looks at the result
  spec.ctl.addEventListener('input', () => queueMicrotask(look));
  host.append(list, say, skip);
}

// ---- Novice | Confident -------------------------------------------------------------------------------------
export function modeToggle(host) {
  own(host).classList.add('nk-mode');
  const name = 'nk-mode-' + (++uid);
  host.innerHTML = `<fieldset><legend>Hints</legend>
    <label><input type="radio" name="${name}" value="novice"> Novice</label>
    <label><input type="radio" name="${name}" value="confident"> Confident</label></fieldset>
    <span class="nk-note"></span>`;
  const apply = m => {
    document.body.dataset.mode = m;
    for (const r of document.querySelectorAll('.nk-mode input')) r.checked = r.value === m;
    for (const n of document.querySelectorAll('.nk-mode .nk-note')) n.textContent = m === 'novice' ? 'Hints and step guides are showing.' : 'Hints are hidden and every step is open. Switch back any time.';
    document.dispatchEvent(new CustomEvent('nk-mode', { detail: m }));
  };
  host.addEventListener('change', e => { if (e.target.name === name) apply(store.write(s => { s.mode = e.target.value; }).mode); });
  apply(store.read().mode === 'confident' ? 'confident' : 'novice');
}
export const mode = () => document.body.dataset.mode || 'novice';

// ---- one low-stakes question ---------------------------------------------------------------------------------
// spec: { prompt, options: [{ label, right?, why }], justify?: { prompt, options: [{ label, right?, why }] } }
// Every option carries its own "why", shown the moment it is picked. A miss is never marked as a failure: the
// reason appears and the question stays open. With justify, a right answer opens "and why?" as a second pick.
export function lowStakesCheck(host, spec, done) {
  own(host).classList.add('nk-check');
  host.innerHTML = '';
  const ask = (q, after) => {
    const box = el('div', 'nk-q'), name = 'nk-q-' + (++uid);
    box.append(el('p', 'nk-prompt', q.prompt));
    const list = el('div', 'nk-options'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Answers');
    const say = el('p', 'nk-say'); say.setAttribute('aria-live', 'polite');
    let tries = 0;
    q.options.forEach((o, i) => {
      const b = el('button', 'nk-opt', o.label); b.type = 'button'; b.name = name;
      b.addEventListener('click', () => {
        tries++;
        for (const x of list.children) x.classList.remove('picked');
        b.classList.add('picked', o.right ? 'right' : 'notyet');
        say.className = 'nk-say ' + (o.right ? 'right' : 'notyet');
        say.innerHTML = `<strong>${o.right ? 'Yes.' : 'Not yet.'}</strong> ${o.why || ''}${o.right ? '' : ' <span class="nk-again">Have another go: a miss you understand is what makes the answer stick.</span>'}`;
        if (o.right) { for (const x of list.children) x.disabled = true; after?.(tries, i); }
      });
      list.append(b);
    });
    box.append(list, say); host.append(box);
  };
  ask(spec, tries => { if (spec.justify) ask(spec.justify, t2 => done?.(tries + t2)); else done?.(tries); });
}

// ---- pause and predict ---------------------------------------------------------------------------------------
// spec: { prompt, options: [label, ...], reveal: text or (index) => text }. There is no wrong answer to a guess;
// committing to one before seeing the result is the point.
export function pausePredict(host, spec) {
  own(host).classList.add('nk-pause');
  host.innerHTML = `<p class="nk-tag">Pause and predict</p><p class="nk-prompt">${spec.prompt}</p>`;
  const list = el('div', 'nk-options'), say = el('p', 'nk-say'); say.setAttribute('aria-live', 'polite');
  spec.options.forEach((label, i) => {
    const b = el('button', 'nk-opt', label); b.type = 'button';
    b.addEventListener('click', () => {
      for (const x of list.children) { x.classList.remove('picked'); x.disabled = true; }
      b.classList.add('picked');
      say.className = 'nk-say shown';
      say.innerHTML = `<strong>You said:</strong> ${label}. ${typeof spec.reveal === 'function' ? spec.reveal(i) : spec.reveal}`;
    });
    list.append(b);
  });
  host.append(list, say);
}

// ---- worked example → completion → independent ---------------------------------------------------------------
// spec: { stages: [ { kind: 'worked' | 'completion' | 'independent', title, intro, steps } ] }
// steps: [{ text, answer?: number, unit?, tol?, given?: true, hint?, explain? }], or a function returning them.
//   worked       every step is shown solved, with its explanation
//   completion   steps marked given are shown solved; the learner fills in the rest
//   independent  every step with an answer is an empty box; hints show only in Novice mode
// A stage opens when the one before it is finished (or straight away with "Skip ahead").
const STAGE = { worked: ['1', 'Worked example', 'Read each step. Nothing to fill in yet.'], completion: ['2', 'You finish it', 'The first steps are done. You do the rest.'], independent: ['3', 'On your own', 'Same kind of problem, no scaffolding.'] };
const close = (v, a, tol) => Number.isFinite(v) && Math.abs(v - a) <= (tol ?? Math.max(Math.abs(a) * 0.02, 0.005));
const show = (a, unit) => `${String(+Number(a).toFixed(4)).replace('-', '−')}${unit ? ' ' + unit : ''}`;
// What a wrong number most likely means. step.slips: [[the number that slip gives, what to say], ...]; otherwise a
// power of ten off, or too big / too small. Pure, so it can be tested.
export function misread(v, step) {
  const a = step.answer;
  for (const [x, text] of step.slips || []) if (close(v, x, Math.abs(x) * 0.02)) return text;
  if (a && v / a > 0) {
    const k = Math.log10(v / a), n = Math.round(k);
    if (n && Math.abs(k - n) < 0.005) return `The digits are right, but the size is ${10 ** Math.abs(n)} times too ${n > 0 ? 'big' : 'small'}. Check the units and the decimal point.`;
  }
  if (a && v === -a) return 'The size is right. Look at the sign again.';
  return `That is too ${v > a ? 'big' : 'small'}.`;
}
export function fadedProblem(host, spec, done) {
  own(host).classList.add('nk-faded');
  host.innerHTML = '';
  const cards = [];
  const open = k => { if (cards[k]) { cards[k].classList.remove('locked'); cards[k].querySelector('.nk-skip')?.remove(); } };
  spec.stages.forEach((st, k) => {
    const [n, name, sub] = STAGE[st.kind], card = el('div', `nk-stage ${st.kind}${k ? ' locked' : ''}`);
    card.append(el('p', 'nk-tag', `<span class="nk-n">${n}</span> ${name} <span class="nk-sub">${sub}</span>`));
    if (st.title) card.append(el('h4', '', st.title));
    if (st.intro) card.append(el('p', 'nk-intro', st.intro));
    const steps = typeof st.steps === 'function' ? st.steps() : st.steps, ol = el('ol', 'nk-steps');
    let left = 0;
    const finish = () => { if (--left > 0) return; card.classList.add('finished'); open(k + 1); if (k === spec.stages.length - 1) done?.(); };
    for (const s of steps) {
      const li = el('li', '', `<span class="nk-text">${s.text}</span>`), solved = st.kind === 'worked' || s.given || s.answer == null;
      if (solved) {
        if (s.answer != null) li.append(el('span', 'nk-ans', ` <strong>${show(s.answer, s.unit)}</strong>`));
        if (s.explain) li.append(el('p', 'nk-explain', s.explain));
      } else {
        left++;
        const id = 'nk-in-' + (++uid), row = el('span', 'nk-row', `<label class="nk-vh" for="${id}">Your answer</label><input id="${id}" inputmode="decimal" autocomplete="off" size="7">${s.unit ? `<span class="nk-unit">${s.unit}</span>` : ''}<button type="button">Check</button>`);
        const say = el('p', 'nk-say'); say.setAttribute('aria-live', 'polite');
        const input = row.querySelector('input'), btn = row.querySelector('button');
        if (s.hint) li.append(el('p', 'hint nk-hint', `<strong>Hint:</strong> ${s.hint}`));
        let misses = 0;
        const settle = text => { input.disabled = btn.disabled = true; say.className = 'nk-say right'; say.innerHTML = text; finish(); };
        const check = () => {
          const v = parseFloat(input.value.replace(',', '.').replace(/[−–]/g, '-'));
          if (!Number.isFinite(v)) { say.className = 'nk-say'; say.textContent = 'Type a number first.'; return; }
          if (close(v, s.answer, s.tol)) return (misses || spec.onStep?.(s, true), settle(`<strong>Yes: ${show(s.answer, s.unit)}.</strong> ${s.explain || ''}`));
          if (!misses++) spec.onStep?.(s, false);
          say.className = 'nk-say notyet';
          // name the likely slip; give the hint only if it is not already on screen
          const more = misses > 1 ? 'Try once more, or see this step worked out.' : s.hint ? (mode() === 'confident' ? s.hint : 'The hint above says where to start.') : 'Try once more.';
          say.innerHTML = `<strong>Not yet.</strong> ${misread(v, s)} ${more}`;
          if (misses >= 2 && !row.querySelector('.nk-show')) {
            const b = el('button', 'nk-show secondary', 'Show this step'); b.type = 'button';
            b.addEventListener('click', () => { input.value = show(s.answer); b.remove(); settle(`<strong>${show(s.answer, s.unit)}.</strong> ${s.explain || ''} Try the next one yourself.`); });
            row.append(b);
          }
        };
        btn.addEventListener('click', check);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        li.append(row, say);
      }
      ol.append(li);
    }
    card.append(ol);
    if (k) { const skip = el('button', 'nk-skip secondary', 'Skip ahead to this one'); skip.type = 'button'; skip.addEventListener('click', () => open(k)); card.append(skip); }
    if (!left) { const go = el('button', 'nk-next', k < spec.stages.length - 1 ? 'I follow this. Next →' : 'Done'); go.type = 'button'; go.addEventListener('click', () => { go.remove(); left = 1; finish(); }); card.append(go); }
    host.append(card); cards.push(card);
  });
  // someone who chose Confident does not have to unlock anything
  if (cards.length > 1) {
    const all = () => { if (mode() === 'confident') cards.forEach((_, k) => open(k)); };
    all(); document.addEventListener('nk-mode', all);
  }
}

// ---- cards into slots ----------------------------------------------------------------------------------------
// spec: { cards: [{ id, label }], slots: [{ id, label, accepts: id | [ids] }], why?: (cardId, slotId) => text,
//         free?: true (any card may go in any slot, nothing is checked; read the result with .placed()) }
// Drag a card, or tap a card and then a slot, or use Tab and Enter. A card that does not belong goes back to the
// tray with the reason; one that does stays put. Returns { placed(), reset(), set(map) }.
export function matchBoard(host, spec, done) {
  own(host).classList.add('nk-match');
  host.innerHTML = '';
  const tray = el('div', 'nk-tray'), board = el('div', 'nk-slots'), say = el('p', 'nk-say'); say.setAttribute('aria-live', 'polite');
  tray.setAttribute('aria-label', 'Cards to place');
  const placed = new Map(); let held = null;
  const fits = (c, s) => spec.free || [].concat(s.accepts).includes(c.id);
  const hold = b => { held = b; for (const x of host.querySelectorAll('.nk-card')) x.setAttribute('aria-pressed', String(x === b)); host.classList.toggle('holding', !!b); };
  const put = (b, slotEl) => {
    const c = spec.cards.find(c => c.id === b.dataset.id), s = spec.slots.find(s => s.id === slotEl.dataset.id);
    hold(null);
    if (!fits(c, s)) { say.className = 'nk-say notyet'; say.innerHTML = `<strong>Not there.</strong> ${spec.why?.(c.id, s.id) || 'Think about what this one does, then try another place.'}`; tray.append(b); return; }
    slotEl.querySelector('.nk-drop').append(b); placed.set(c.id, s.id);
    if (!spec.free) { b.classList.add('right'); b.disabled = true; say.className = 'nk-say right'; say.innerHTML = `<strong>Yes.</strong> ${spec.why?.(c.id, s.id) || ''}`; }
    spec.onChange?.(Object.fromEntries(placed));
    if (!spec.free && placed.size === spec.cards.filter(c => spec.slots.some(s => fits(c, s))).length) done?.();
  };
  for (const c of spec.cards) {
    const b = el('button', 'nk-card', c.label); b.type = 'button'; b.dataset.id = c.id; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { if (b.dragged) { b.dragged = false; return; } hold(held === b ? null : b); });
    // dragging: follow the pointer, and drop on whatever slot is under it
    b.addEventListener('pointerdown', e => {
      if (b.disabled || e.button) return;
      const x0 = e.clientX, y0 = e.clientY; let moving = false;
      const move = ev => {
        if (!moving && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return;
        moving = true; b.classList.add('dragging'); b.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px)`;
      };
      const up = ev => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!moving) return;
        b.dragged = true; b.classList.remove('dragging'); b.style.transform = '';
        b.hidden = true; const under = document.elementFromPoint(ev.clientX, ev.clientY); b.hidden = false;
        const slotEl = under?.closest?.('.nk-slot');
        if (slotEl && host.contains(slotEl)) put(b, slotEl); else if (under?.closest?.('.nk-tray') === tray) { tray.append(b); placed.delete(b.dataset.id); spec.onChange?.(Object.fromEntries(placed)); }
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    tray.append(b);
  }
  for (const s of spec.slots) {
    const d = el('div', 'nk-slot', `<span class="nk-slot-name">${s.label}</span><span class="nk-drop"></span>`); d.dataset.id = s.id; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', `Place here: ${s.label.replace(/<[^>]+>/g, '')}`);
    const drop = () => { if (held) put(held, d); };
    d.addEventListener('click', e => { if (!e.target.closest('.nk-card')) drop(); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop(); } });
    board.append(d);
  }
  host.append(el('p', 'hint nk-how', 'Drag a card to its place, or tap a card and then tap where it goes.'), tray, board, say);
  const reset = () => { placed.clear(); hold(null); for (const b of host.querySelectorAll('.nk-card')) { b.disabled = false; b.classList.remove('right'); tray.append(b); } say.textContent = ''; say.className = 'nk-say'; };
  return {
    placed: () => Object.fromEntries(placed), reset,
    set(map) { reset(); for (const [c, s] of Object.entries(map || {})) { const b = host.querySelector(`.nk-card[data-id="${CSS.escape(c)}"]`), d = host.querySelector(`.nk-slot[data-id="${CSS.escape(s)}"]`); if (b && d) put(b, d); } },
  };
}

// ---- labels on the picture -----------------------------------------------------------------------------------
// host holds one picture (canvas, svg or img). labels: [{ x, y, text, color?, id? }] with x and y in percent of
// the picture. The labels are real text on top of it, so they scale, wrap and can be read by a screen reader.
// Returns { set(id, text), move(id, x, y), show(id, on) } to change them together with the picture.
export function spatialDiagram(host, labels) {
  host.classList.add('nk-diagram');
  const layer = el('div', 'nk-labels'), byId = {};
  for (const l of labels) {
    const s = el('span', 'nk-label', l.text); s.style.left = l.x + '%'; s.style.top = l.y + '%';
    if (l.color) s.style.setProperty('--c', l.color);
    if (l.align) s.dataset.align = l.align;
    if (l.id) byId[l.id] = s;
    layer.append(s);
  }
  host.append(layer);
  return {
    set(id, text) { if (byId[id]) byId[id].innerHTML = text; },
    move(id, x, y) { if (byId[id]) { byId[id].style.left = x + '%'; byId[id].style.top = y + '%'; } },
    show(id, on) { if (byId[id]) byId[id].hidden = !on; },
  };
}

// ---- spaced recall -------------------------------------------------------------------------------------------
// A bank is what a chapter exports from its bank.js:
//   { id, name, slug (the page, from the top of the site), mix?: [{ prompt, why }] (see synthesis), subs: [{ id, name }], questions: [{ id, sub, prompt, options: [{ label, right?, why }] }] }
// Finishing a chapter plans three short sittings, 1, 3 and 7 days later, of three questions each. The sub-topic
// the learner asked for comes first; no question repeats until the bank runs out.
const GAPS = [1, 3, 7];
export function schedule(bank, focus, t = now()) {
  const first = bank.questions.filter(q => q.sub === focus), rest = bank.questions.filter(q => q.sub !== focus);
  const mix = a => a.map(q => [Math.random(), q]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const a = mix(first), b = mix(rest), sittings = [];
  for (const days of GAPS) {
    const ids = [];
    if (a.length) ids.push(a.shift().id);                       // one from the chosen sub-topic each time
    while (ids.length < 3 && (b.length || a.length)) ids.push((b.length ? b : a).shift().id);
    for (const q of mix(bank.questions)) { if (ids.length >= 3) break; if (!ids.includes(q.id)) ids.push(q.id); }
    sittings.push({ chapter: bank.id, due: t + days * DAY, days, ids, done: 0 });
  }
  return sittings;
}
// Which parts a learner has been missing in a page's mixed problems: a miss adds one to that part, a first-time right
// answer takes one away. Used only to suggest a part on the exit ticket; never shown as a number.
export function noteStep(bank, sub, right) {
  store.write(s => {
    const all = s.slips && typeof s.slips === 'object' ? s.slips : (s.slips = {}), mine = all[bank.id] || (all[bank.id] = {});
    mine[sub] = Math.max(0, Math.min(9, (Number(mine[sub]) || 0) + (right ? -1 : 1)));
  });
  document.dispatchEvent(new CustomEvent('nk-slip', { detail: bank.id }));
}
export function weakest(bank, slips = store.read().slips?.[bank.id]) {
  let best = null, most = 0;
  for (const s of bank.subs) { const n = Number(slips?.[s.id]) || 0; if (n > most) { most = n; best = s.id; } }
  return best;
}
export function completeChapter(bank, { confidence, focus }) {
  return store.write(s => {
    s.chapters[bank.id] = { done: now(), confidence, focus, slug: bank.slug || (bank.path ? `ncert-10/${bank.path}` : bank.id) };
    s.reviews = s.reviews.filter(r => r.chapter !== bank.id).concat(schedule(bank, focus));
  });
}

// ---- the exit ticket -----------------------------------------------------------------------------------------
// Two steps: how well could you explain this, and which part should the next recall questions test.
export function exitTicket(host, bank) {
  own(host).classList.add('nk-exit');
  const id = 'nk-conf-' + (++uid), words = ['Not at all yet', 'Only with the page open', 'Most of it', 'All of it, with an example', 'I could teach it'];
  const saved = store.read().chapters[bank.id];
  host.innerHTML = `<p class="nk-tag">Before you go</p>
    <div class="nk-step"><label for="${id}"><strong>1.</strong> How well could you explain this to a friend without looking?</label>
      <input type="range" id="${id}" min="1" max="5" step="1" value="${saved?.confidence || 3}"><output for="${id}"></output></div>
    <fieldset class="nk-step"><legend><strong>2.</strong> Pick the one part you want your next questions to test you on.</legend><p class="nk-tip" hidden></p>
      ${bank.subs.map((s, i) => `<label><input type="radio" name="${id}-sub" value="${s.id}"${(saved?.focus || bank.subs[0].id) === s.id ? ' checked' : ''}> ${s.name}</label>`).join('')}</fieldset>
    <button type="button" class="nk-save">Save, and bring me questions later</button>
    <p class="nk-say" aria-live="polite"></p>`;
  const range = host.querySelector('input[type=range]'), out = host.querySelector('output'), say = host.querySelector('.nk-say');
  const label = () => { out.textContent = words[range.value - 1]; }; range.addEventListener('input', label); label();
  const told = () => { say.className = 'nk-say shown'; say.innerHTML = `Saved in this browser. Three quick questions will be waiting on the <a href="${bank.hub || '../'}">${bank.hub ? 'NCERT Class 10 page' : 'Lilavati home page'}</a> after 1 day, 3 days and 7 days. They take about a minute each time.`; };
  host.querySelector('.nk-save').addEventListener('click', () => {
    completeChapter(bank, { confidence: +range.value, focus: host.querySelector(`input[name="${id}-sub"]:checked`)?.value || bank.subs[0].id });
    told();
  });
  if (saved) told();
  // suggest the part missed most in the page's problems, until the learner picks one
  const tip = host.querySelector('.nk-tip'), radios = [...host.querySelectorAll('input[type=radio]')]; let chosen = false;
  for (const r of radios) r.addEventListener('change', () => { chosen = true; });
  const suggest = () => {
    const w = weakest(bank); tip.hidden = !w; if (!w) return;
    tip.textContent = `From the problems you tried on this page, this one looks most worth another go: ${bank.subs.find(x => x.id === w).name}.`;
    if (!chosen) for (const r of radios) r.checked = r.value === w;
  };
  suggest(); document.addEventListener('nk-slip', e => { if (e.detail === bank.id) suggest(); });
}

// ---- the banner on the hub -----------------------------------------------------------------------------------
const when = t => { const d = Math.ceil((t - now()) / DAY); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; };
// opts: { root: the way from this page to the top of the site ('' on the home page, '../' on the NCERT hub),
//         quiet: true hides the banner until the learner has finished a page (the home page) }
export function spacedReviewBanner(host, banks, { root = '', quiet = false } = {}) {
  own(host).classList.add('nk-banner');
  const byId = Object.fromEntries(banks.map(b => [b.id, b]));
  const draw = () => {
    const s = store.read(), open = s.reviews.filter(r => !r.done && byId[r.chapter]).sort((a, b) => a.due - b.due), due = open.filter(r => r.due <= now());
    host.innerHTML = '';
    host.hidden = quiet && !open.length && !Object.keys(s.chapters).length;
    if (!due.length) {
      const next = open[0];
      host.classList.remove('due');
      host.append(el('p', 'nk-tag', 'Bell ringer'), el('p', '', next
        ? `Nothing due right now. Your next three questions, on <strong>${byId[next.chapter].name}</strong>, arrive ${when(next.due)}.`
        : Object.keys(s.chapters).length ? 'You have answered everything that was planned. Finish another chapter, or redo an exit ticket, to plan more.'
          : 'Finish a chapter and fill in its exit ticket. Three quick questions about it will appear here 1 day, 3 days and 7 days later.'));
      return;
    }
    host.classList.add('due');
    // one sitting at a time: the oldest one that is due
    const r = due[0], bank = byId[r.chapter], qs = r.ids.map(id => bank.questions.find(q => q.id === id)).filter(Boolean);
    host.append(el('p', 'nk-tag', `Bell ringer · ${bank.name} · ${r.days} ${r.days === 1 ? 'day' : 'days'} on`),
      el('p', '', `Three questions from memory${due.length > 1 ? `, and ${due.length - 1} more ${due.length === 2 ? 'set' : 'sets'} after this` : ''}. No score: a miss just shows you what to look at again.`));
    let left = qs.length;
    const finish = () => { if (--left > 0) return; store.write(s2 => { const x = s2.reviews.find(x => x.chapter === r.chapter && x.due === r.due); if (x) x.done = now(); });
      const b = el('button', 'nk-next', due.length > 1 ? 'Next set →' : 'Done'); b.type = 'button'; b.addEventListener('click', draw); host.append(b); };
    if (!qs.length) { left = 1; finish(); return; }
    for (const q of qs) { const box = el('div'); host.append(box); lowStakesCheck(box, q, finish); }
    host.append(el('p', 'nk-back', `<a href="${root}${bank.slug}/">Open ${bank.name} again</a>`));
  };
  draw();
}

// ---- the mixed set at the end of a chapter --------------------------------------------------------------------
// banks: the banks of a chapter's pages, each with mix: [{ prompt, why }]: short situations that do NOT name
// their idea. The learner's job is the one a single page never asks for: decide which page's idea applies.
// Shows n situations in a shuffled order, each with four page names to choose from. No score.
export function synthesis(host, banks, { n = 6, root = '../' } = {}) {
  own(host).classList.add('nk-mix');
  const rnd = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const deal = () => {
    host.innerHTML = '';
    const pool = rnd(banks.flatMap(b => (b.mix || []).map(m => ({ ...m, bank: b })))).slice(0, n);
    pool.forEach((m, i) => {
      const others = rnd(banks.filter(b => b !== m.bank)).slice(0, 3);
      const box = el('div'); host.append(box);
      lowStakesCheck(box, { prompt: `<span class="nk-n">${i + 1}</span> ${m.prompt}`, options: rnd([m.bank, ...others]).map(b => ({
        label: b.name, right: b === m.bank,
        why: b === m.bank ? `${m.why} <a href="${root}${b.slug}/">Open ${b.name}</a>` : (m.not?.[b.id] || `Ask what ${b.name} is for: does this situation need that?`) })) });
    });
    const again = el('button', 'nk-next secondary', 'Deal six more'); again.type = 'button'; again.addEventListener('click', deal); host.append(again);
  };
  deal();
}

// ---- why we teach it this way --------------------------------------------------------------------------------
const WHY = [
  ['A few new things at a time, overview first', 'Working memory holds only a handful of new, interacting things. Each part of a lesson adds two or three, after a picture of the whole.', 'Sweller, van Merriënboer & Paas (1998), Cognitive architecture and instructional design, Educational Psychology Review 10; van Merriënboer, Kirschner & Kester (2003), Taking the load off a learner’s mind, Educational Psychologist 38(1).'],
  ['Worked example, then you finish it, then on your own', 'Studying a solved problem and then taking over more of the steps teaches faster than being left alone with a blank page.', 'Renkl & Atkinson (2003), Structuring the transition from example study to problem solving, Educational Psychologist 38(1); Paas, Renkl & Sweller (2003), same issue.'],
  ['Hints you can switch off', 'Guidance that helps a beginner gets in the way once you know the material, so the Novice / Confident switch is yours.', 'Kalyuga, Ayres, Chandler & Sweller (2003), The expertise reversal effect, Educational Psychologist 38(1).'],
  ['Words on the picture, changing with it', 'People learn more when the words sit next to the part they describe and change at the same moment, and when nothing decorative competes for attention.', 'Mayer (2009), Multimedia Learning, 2nd edition, Cambridge University Press; Clark & Paivio (1991), Dual coding theory and education, Educational Psychology Review 3.'],
  ['Questions from memory, with the reason straight away', 'Pulling an answer out of memory strengthens it more than reading it again, and an immediate reason stops a wrong idea settling in. Nothing here is scored.', 'Roediger & Butler (2011), The critical role of retrieval practice in long-term retention, Trends in Cognitive Sciences 15; Adesope, Trevisan & Sundararajan (2017), Rethinking the use of tests, Review of Educational Research 87.'],
  ['The same questions again after 1, 3 and 7 days', 'Spreading recall over days beats one long sitting for remembering weeks later.', 'Cepeda, Pashler, Vul, Wixted & Rohrer (2006), Distributed practice in verbal recall tasks, Psychological Bulletin 132.'],
  ['Asking how sure you are', 'Judging your own understanding, and choosing what to work on next, is a skill that improves with practice.', 'Flavell (1979), Metacognition and cognitive monitoring, American Psychologist 34.'],
  ['People and choices, not lists of dates', 'Teenagers attend strongly to other people’s situations and to their own choices, so the history lessons put you in someone’s place.', 'Crone & Dahl (2012), Understanding adolescence as a period of social–affective engagement and goal flexibility, Nature Reviews Neuroscience 13; Ryan & Deci (2000), Self-determination theory, American Psychologist 55.'],
];
export function whyModal(host) {
  own(host).classList.add('nk-why');
  const b = el('button', 'secondary outline', 'Why we teach it this way'); b.type = 'button';
  const d = el('dialog', 'nk-dialog', `<article><header><button type="button" aria-label="Close" rel="prev"></button><h3>Why these lessons are built this way</h3></header>
    ${WHY.map(([h, p, src]) => `<h4>${h}</h4><p>${p}</p><p class="nk-src">${src}</p>`).join('')}
    <p class="nk-src">The chapters follow the NCERT Class X textbooks: Science (Electricity; Life Processes) and India and the Contemporary World – II (Nationalism in India; Print Culture and the Modern World).</p></article>`);
  b.addEventListener('click', () => d.showModal());
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[rel=prev]')) d.close(); });
  host.append(b, d);
}
