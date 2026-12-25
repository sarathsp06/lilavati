// Recall questions for Print Culture and the Modern World (NCERT Class 10 History, India and the Contemporary
// World – II, chapter 5). The hub brings three of them back 1, 3 and 7 days after the exit ticket. Every option
// carries its reason; every fact is the chapter's.
export const BANK = {
  id: 'print-culture', name: 'Print Culture and the Modern World', slug: 'ncert-10/social-studies/print-culture', path: 'social-studies/print-culture',
  href: 'social-studies/print-culture/', hub: '../../',
  subs: [
    { id: 'east-asia', name: 'The first printed books: China and Japan' },
    { id: 'europe', name: 'Gutenberg, Luther and the print revolution in Europe' },
    { id: 'reading', name: 'The reading mania, the French Revolution and the nineteenth century' },
    { id: 'india', name: 'Print comes to India: reform, women, caste' },
    { id: 'censorship', name: 'Print and censorship in colonial India' },
  ],
  questions: [
    { id: 'ea-how', sub: 'east-asia', prompt: 'How were the earliest books in China printed?', options: [
      { label: 'By rubbing paper against an inked woodblock', right: true, why: 'From AD 594 books in China were printed this way, by hand.' },
      { label: 'With movable metal letters in a screw press', why: 'That is Gutenberg\'s method in Europe, about eight and a half centuries later.' },
      { label: 'By scribes copying each one on vellum', why: 'Vellum, a parchment made from animal skin, was used for costly handwritten books in Europe.' },
    ] },
    { id: 'ea-exams', sub: 'east-asia', prompt: 'For a very long time, who was the biggest producer of printed material in China, and for what?', options: [
      { label: 'Merchants, for trade information', why: 'Merchants took to print later, by the seventeenth century, as city life grew.' },
      { label: 'The imperial state, printing textbooks for its civil service examinations', right: true, why: 'China recruited its officials through examinations, and the state printed the textbooks in vast numbers.' },
      { label: 'Buddhist missionaries, printing for Japan', why: 'Buddhist missionaries from China carried hand-printing to Japan around AD 768–770, but they were not China\'s main producer.' },
    ] },
    { id: 'ea-sutra', sub: 'east-asia', prompt: 'What is the oldest Japanese book, printed in AD 868?', options: [
      { label: 'The Diamond Sutra', right: true, why: 'A Buddhist text, with six sheets of text and woodcut illustrations.' },
      { label: 'The Ninety Five Theses', why: 'Those are Martin Luther\'s, written in Germany in 1517.' },
      { label: 'A book of prints by Kitagawa Utamaro', why: 'Utamaro was born in Edo in 1753, nearly nine hundred years later. He is known for the art form called ukiyo.' },
    ] },
    { id: 'ea-ukiyo', sub: 'east-asia', prompt: 'Kitagawa Utamaro is known for ukiyo. What did this art show?', options: [
      { label: 'Scenes from Buddhist scripture', why: 'That describes the Diamond Sutra\'s woodcuts, not Utamaro\'s work.' },
      { label: 'Ordinary human experiences, especially of city life', right: true, why: 'Ukiyo means "pictures of the floating world". The prints travelled to Europe and America and influenced painters there.' },
      { label: 'Portraits of emperors for the court', why: 'Ukiyo turned to everyday urban life, not the court.' },
    ] },
    { id: 'eu-route', sub: 'europe', prompt: 'Who returned to Italy in 1295 with the knowledge of woodblock printing?', options: [
      { label: 'Johann Gutenberg', why: 'Gutenberg worked in the 1400s, and his invention was the press with movable metal type.' },
      { label: 'Marco Polo', right: true, why: 'He came back after years of exploration in China, and Italians began producing books with woodblocks.' },
      { label: 'Erasmus', why: 'Erasmus was a Latin scholar of the 1500s who worried that printers were flooding the world with worthless books.' },
    ] },
    { id: 'eu-press', sub: 'europe', prompt: 'Which everyday machine was the model for Gutenberg\'s printing press?', options: [
      { label: 'The spinning wheel', why: 'No. The press needed something that squeezes downwards.' },
      { label: 'The water mill', why: 'No. Gutenberg\'s press was worked by a hand-turned screw.' },
      { label: 'The olive press', right: true, why: 'Gutenberg grew up on a large agricultural estate and knew wine and olive presses. Moulds like those he used as a goldsmith cast the metal letters.' },
    ] },
    { id: 'eu-bible', sub: 'europe', prompt: 'Gutenberg\'s first printed book was the Bible. About how many copies, in how long?', options: [
      { label: 'About 180 copies in three years', right: true, why: 'Slow to us, but fast production for its time.' },
      { label: 'About 20 million copies in fifty years', why: 'That is the chapter\'s figure for all printed books in Europe in the second half of the fifteenth century.' },
      { label: 'About 5,000 copies in a few weeks', why: 'That is how fast Luther\'s translation of the New Testament sold, in the next century.' },
    ] },
    { id: 'eu-index', sub: 'europe', prompt: 'Why did the Roman Church begin to keep an Index of Prohibited Books from 1558?', options: [
      { label: 'To help printers choose good books to sell', why: 'It was a list of what must not be read, backed by severe controls on publishers and booksellers.' },
      { label: 'Because it was troubled by ordinary people reading and questioning the faith in their own way', right: true, why: 'Readers such as Menocchio, an Italian miller, reinterpreted the Bible for themselves. He was tried by the Inquisition and executed.' },
      { label: 'Because too few books were being printed', why: 'The opposite: about 200 million copies were printed in Europe in the sixteenth century.' },
    ] },
    { id: 'rd-literacy', sub: 'reading', prompt: 'By the end of the eighteenth century, how high had literacy risen in some parts of Europe?', options: [
      { label: '10 to 20 per cent', why: 'Too low. Churches of different denominations had been setting up village schools for two centuries.' },
      { label: '60 to 80 per cent', right: true, why: 'With so many new readers, printers produced books in ever larger numbers: a "reading mania".' },
      { label: 'Nearly 100 per cent', why: 'Not yet. Compulsory primary education came only from the late nineteenth century.' },
    ] },
    { id: 'rd-bleue', sub: 'reading', prompt: 'What was the Bibliothèque Bleue in France?', options: [
      { label: 'The royal library in Paris', why: 'No. It was something poor readers could afford.' },
      { label: 'Low-priced small books printed on poor paper and bound in cheap blue covers', right: true, why: 'France\'s cheap books for ordinary readers, as England had its penny chapbooks.' },
      { label: 'The list of books banned by the Church', why: 'That was the Index of Prohibited Books, kept by the Roman Church from 1558.' },
    ] },
    { id: 'rd-hoe', sub: 'reading', prompt: 'By the mid-nineteenth century Richard M. Hoe of New York had perfected which machine?', options: [
      { label: 'The power-driven cylindrical press', right: true, why: 'It could print 8,000 sheets an hour, which made it especially useful for newspapers.' },
      { label: 'The offset press', why: 'The offset press came in the late nineteenth century. It could print up to six colours at a time.' },
      { label: 'The first press with movable type', why: 'That was Gutenberg\'s, four centuries earlier.' },
    ] },
    { id: 'rd-readers', sub: 'reading', prompt: 'Which three groups became important new readers in nineteenth-century Europe?', options: [
      { label: 'Monks, nobles and scribes', why: 'They were the readers of the manuscript age.' },
      { label: 'Children, women and workers', right: true, why: 'Compulsory schooling made children readers, penny magazines and novels reached women, and lending libraries and shorter working days reached workers.' },
      { label: 'Kings, bishops and judges', why: 'The powerful had always been able to read. The change was among ordinary people.' },
    ] },
    { id: 'in-goa', sub: 'india', prompt: 'How did the printing press first come to India?', options: [
      { label: 'With Portuguese missionaries, to Goa, in the mid-sixteenth century', right: true, why: 'Jesuit priests learnt Konkani and printed several tracts.' },
      { label: 'With the English East India Company, to Calcutta, in 1780', why: '1780 is when James Augustus Hickey began the Bengal Gazette. Presses had reached India two centuries before.' },
      { label: 'Along the silk route from China', why: 'That is how paper reached Europe, in the eleventh century.' },
    ] },
    { id: 'in-kaumudi', sub: 'india', prompt: 'Rammohun Roy published the Sambad Kaumudi from 1821. How did the Hindu orthodoxy answer him?', options: [
      { label: 'By asking the government to ban it', why: 'The chapter describes an answer in print, not a ban.' },
      { label: 'By commissioning its own paper, the Samachar Chandrika', right: true, why: 'Both sides used newspapers. Print carried the argument about reform to a wide public.' },
      { label: 'By refusing to use print at all', why: 'The orthodox printed too, and so did the ulama, who published religious texts and newspapers on cheap lithographic presses.' },
    ] },
    { id: 'in-amar', sub: 'india', prompt: 'What is Amar Jiban (1876)?', options: [
      { label: 'A newspaper edited by Balgangadhar Tilak', why: 'Tilak\'s paper was the Kesari.' },
      { label: 'Jyotiba Phule\'s book on the injustices of the caste system', why: 'Phule\'s book is Gulamgiri, published in 1871.' },
      { label: 'The autobiography of Rashsundari Debi, who learnt to read in secret in her kitchen', right: true, why: 'It was the first full-length autobiography published in Bengali.' },
    ] },
    { id: 'in-caste', sub: 'india', prompt: 'Who wrote Gulamgiri (1871), and what is it about?', options: [
      { label: 'Jyotiba Phule; the injustices of the caste system', right: true, why: 'Phule was a pioneer of "low caste" protest movements. In the twentieth century B.R. Ambedkar and E.V. Ramaswamy Naicker (Periyar) also wrote powerfully on caste.' },
      { label: 'Pandita Ramabai; the lives of widows', why: 'Pandita Ramabai and Tarabai Shinde did write about the miserable lives of upper-caste Hindu women, but Gulamgiri is not theirs.' },
      { label: 'Rammohun Roy; the worship of one God', why: 'Rammohun Roy argued for reform through the Sambad Kaumudi, fifty years earlier.' },
    ] },
    { id: 'ce-hickey', sub: 'censorship', prompt: 'Why did Governor-General Warren Hastings persecute James Augustus Hickey?', options: [
      { label: 'Hickey\'s Bengal Gazette printed gossip about the Company\'s senior officials', right: true, why: 'Hastings also encouraged officially approved newspapers to counter what damaged the colonial government\'s image.' },
      { label: 'Hickey printed in Bengali without permission', why: 'His Bengal Gazette was an English weekly.' },
      { label: 'Hickey supported the revolt of 1857', why: 'Hickey\'s paper began in 1780, long before the revolt.' },
    ] },
    { id: 'ce-1835', sub: 'censorship', prompt: 'In 1835 editors of English and vernacular newspapers sent urgent petitions. What followed?', options: [
      { label: 'The Vernacular Press Act', why: 'That came in 1878, after the revolt of 1857 had changed the government\'s attitude.' },
      { label: 'Governor-General Bentinck agreed to revise the press laws, and Thomas Macaulay wrote rules that restored the earlier freedoms', right: true, why: 'That is how things stood until the revolt of 1857.' },
      { label: 'All Indian-language newspapers were closed', why: 'No. The petitions succeeded.' },
    ] },
    { id: 'ce-model', sub: 'censorship', prompt: 'The Vernacular Press Act of 1878 was modelled on which laws?', options: [
      { label: 'The Irish Press Laws', right: true, why: 'It gave the government extensive rights to censor reports and editorials in the vernacular press.' },
      { label: 'The Index of Prohibited Books', why: 'The Index was the Roman Church\'s list in Europe, from 1558.' },
      { label: 'The Calcutta Supreme Court regulations of the 1820s', why: 'Those were earlier press controls, later eased in 1835. The 1878 Act had a different model.' },
    ] },
    { id: 'ce-steps', sub: 'censorship', prompt: 'Under the 1878 Act, what happened to a vernacular newspaper whose report was judged seditious?', options: [
      { label: 'Its editor was deported at once', why: 'The Act began with a warning. (In 1907 it was Punjab revolutionaries who were deported, and Tilak who wrote about them.)' },
      { label: 'Nothing, if the paper was popular', why: 'The government kept regular track of vernacular papers in the provinces and acted on them.' },
      { label: 'It was warned; if it ignored the warning, the press could be seized and the machinery confiscated', right: true, why: 'Even so, nationalist newspapers grew in numbers in all parts of India.' },
    ] },
  ],
};
