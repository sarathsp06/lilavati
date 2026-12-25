// The NCERT Class 10 hub: the questions that are due today, the four lessons with the learner's own progress,
// and the hints switch. Each lesson's questions come from its bank.js.
import { CONCEPTS, card } from '../concepts.js';
import { store, spacedReviewBanner, modeToggle, whyModal } from './kit.js';
import { share } from '../together/share.js';

const LESSONS = ['science/electricity', 'science/life-processes', 'social-studies/nationalism-in-india', 'social-studies/print-culture'];
const loaded = await Promise.allSettled(LESSONS.map(p => import(`./${p}/bank.js`)));
const banks = loaded.filter(r => r.status === 'fulfilled').map(r => r.value.BANK);
for (const b of banks) b.slug ||= `ncert-10/${b.path}`;   // the page each bank belongs to, from the top of the site
for (const r of loaded) if (r.status === 'rejected') console.warn('[ncert-10] a question bank did not load', r.reason);

const words = ['', 'not at all yet', 'only with the page open', 'most of it', 'all of it, with an example', 'you could teach it'];
function cards() {
  const mine = store.read().chapters;
  for (const [id, group] of [['cards-science', 'science'], ['cards-social', 'social-studies']]) {
    document.getElementById(id).innerHTML = CONCEPTS.filter(c => c.slug.startsWith(`ncert-10/${group}/`) && c.status === 'live').map(c => {
      const bank = banks.find(b => b.slug === c.slug), m = bank && mine[bank.id];
      return card(c).replace('<span class="go">', `<p class="mine">${m ? `Finished. You said you could explain ${words[m.confidence] || 'some of it'}.` : 'Not finished yet.'}</p><span class="go">`);
    }).join('');
  }
}
cards();
spacedReviewBanner(document.getElementById('banner'), banks, { root: '../' });
modeToggle(document.getElementById('mode'));
whyModal(document.getElementById('why'));
document.getElementById('forget').addEventListener('click', () => {
  if (!confirm('Forget which chapters you finished and the questions planned for later? This cannot be undone.')) return;
  store.write(s => { s.chapters = {}; s.reviews = []; });
  cards(); spacedReviewBanner(document.getElementById('banner'), banks, { root: '../' });
});
share();   // nothing on this page is shared in a Together session: progress is each person's own
