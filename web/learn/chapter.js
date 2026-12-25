// The mixed set on the last page of a chapter (see synthesis in learn.js). The page has
//   <section id="mix" data-label="Mixed set" class="block"> … <div id="mixset"></div></section>
// and loads this file. It finds the page's chapter in concepts.js and loads the question bank of every page in it.
import { CHAPTERS } from '../concepts.js';
import { synthesis } from './learn.js';

const host = document.getElementById('mixset');
const slug = location.pathname.split('/').filter(s => s && s !== 'index.html').pop();
const chapter = CHAPTERS.find(c => c.slugs.includes(slug));
if (host && chapter) {
  const got = await Promise.allSettled(chapter.slugs.map(s => import(`../${s}/bank.js`).then(m => m.BANK)));
  const banks = got.filter(r => r.status === 'fulfilled' && r.value.mix?.length).map(r => r.value);
  if (banks.length >= 4) synthesis(host, banks); else host.closest('section').hidden = true;
}
