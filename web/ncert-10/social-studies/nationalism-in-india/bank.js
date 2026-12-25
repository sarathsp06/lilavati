// Recall questions for Nationalism in India (NCERT Class 10 History, India and the Contemporary World – II,
// Chapter 2). The hub (web/ncert-10/hub.js) brings three of them back 1, 3 and 7 days after the exit ticket.
// Every fact here is from the chapter; every option says what is true, so a miss still teaches.
// Retrieval with the reason given at once: Roediger & Butler (2011); spacing: Cepeda et al. (2006).
export const BANK = {
  id: 'nationalism-in-india', name: 'Nationalism in India', slug: 'ncert-10/social-studies/nationalism-in-india', path: 'social-studies/nationalism-in-india',
  href: 'social-studies/nationalism-in-india/', hub: '../../',
  subs: [
    { id: 'war', name: 'The war years, satyagraha and the Rowlatt Act' },
    { id: 'noncoop', name: 'Khilafat and Non-Cooperation, 1920–22' },
    { id: 'civil', name: 'The Salt March and Civil Disobedience' },
    { id: 'groups', name: 'Who joined, who held back, and why' },
    { id: 'belonging', name: 'Symbols and the sense of belonging' },
  ],
  questions: [
    // ---- the war years
    { id: 'war-prices', sub: 'war', prompt: 'What happened to prices in India between 1913 and 1918?', options: [
      { label: 'They doubled', right: true, why: 'Prices doubled between 1913 and 1918, which meant extreme hardship for ordinary people.' },
      { label: 'They fell by half', why: 'It went the other way: prices doubled through the war years. Farm prices fell later, from 1926.' },
      { label: 'They stayed steady', why: 'The war was paid for with loans and higher taxes, and prices doubled between 1913 and 1918.' } ] },
    { id: 'war-rowlatt', sub: 'war', prompt: 'What did the Rowlatt Act of 1919 allow the government to do?', options: [
      { label: 'Detain political prisoners without trial for two years', right: true, why: 'It gave enormous powers to repress political activity, and was passed although the Indian members of the Imperial Legislative Council all opposed it.' },
      { label: 'Collect a tax on salt', why: 'The salt tax is the issue of 1930. The Rowlatt Act was about detention without trial, for two years.' },
      { label: 'Stop tea-garden workers leaving', why: 'That was the Inland Emigration Act of 1859. The Rowlatt Act allowed detention without trial for two years.' } ] },
    { id: 'war-three', sub: 'war', prompt: 'Which of Gandhiji\u2019s early satyagrahas was among cotton mill workers?', options: [
      { label: 'Ahmedabad, 1918', right: true, why: 'In 1918 he went to Ahmedabad to organise a satyagraha among cotton mill workers.' },
      { label: 'Champaran, 1917', why: 'Champaran in Bihar was about peasants and the oppressive plantation system. The mill workers were in Ahmedabad, 1918.' },
      { label: 'Kheda, 1917', why: 'Kheda in Gujarat was about peasants who could not pay revenue after crop failure and plague. The mill workers were in Ahmedabad, 1918.' } ] },
    { id: 'war-satya', sub: 'war', prompt: 'What does the idea of satyagraha say about physical force?', options: [
      { label: 'If the cause is true, force is not needed', right: true, why: 'A satyagrahi appeals to the conscience of the oppressor and wins through non-violence, without vengeance or aggression.' },
      { label: 'Force is the last resort', why: 'Satyagraha leaves force out altogether: people, the oppressor included, are to be persuaded to see the truth.' },
      { label: 'Only the weak avoid force', why: 'Gandhiji said the opposite: this power can be used only by the strong, and it calls for intense activity.' } ] },
    // ---- Khilafat and Non-Cooperation
    { id: 'nc-khilafat', sub: 'noncoop', prompt: 'Why did Gandhiji take up the Khilafat issue?', options: [
      { label: 'To bring Hindus and Muslims together in one movement', right: true, why: 'He was sure no broad movement could be organised without bringing Hindus and Muslims closer, and Khilafat was a way to do it.' },
      { label: 'To get the salt tax removed', why: 'Salt belongs to 1930. Khilafat, in 1919–20, was a way to bring Hindus and Muslims into one movement.' },
      { label: 'To win seats in the councils', why: 'The programme boycotted the councils. Khilafat was taken up to unite Hindus and Muslims.' } ] },
    { id: 'nc-nagpur', sub: 'noncoop', prompt: 'Where and when did the Congress adopt the Non-Cooperation programme?', options: [
      { label: 'Nagpur, December 1920', right: true, why: 'After months of argument a compromise was worked out at the Nagpur session and the programme was adopted.' },
      { label: 'Calcutta, September 1920', why: 'At Calcutta Gandhiji convinced other leaders of the need for it. It was adopted at Nagpur in December 1920.' },
      { label: 'Lahore, December 1929', why: 'Lahore, 1929, is where Purna Swaraj was demanded. Non-Cooperation was adopted at Nagpur, December 1920.' } ] },
    { id: 'nc-begar', sub: 'noncoop', prompt: 'What was begar?', options: [
      { label: 'Labour that villagers were forced to give without pay', right: true, why: 'Awadh peasants did begar on landlords\u2019 farms, and hill people in the Gudem Hills were forced into it for road building.' },
      { label: 'A tax on farm produce', why: 'Begar was not a tax. It was forced labour without any payment.' },
      { label: 'A boycott of barbers and washermen', why: 'That was the nai-dhobi bandh, used against landlords. Begar was forced labour without pay.' } ] },
    { id: 'nc-assam', sub: 'noncoop', prompt: 'What did Swaraj mean to plantation workers in Assam?', options: [
      { label: 'The right to move in and out freely, and a link with their village', right: true, why: 'The Inland Emigration Act of 1859 kept them inside the tea gardens. Freedom meant leaving, and going home.' },
      { label: 'Protection against foreign imports', why: 'That was what business people wanted. For plantation workers freedom meant leaving the tea gardens and going home.' },
      { label: 'Seats in the provincial councils', why: 'That was the Swaraj Party\u2019s aim. For plantation workers freedom meant leaving the tea gardens and going home.' } ] },
    { id: 'nc-chauri', sub: 'noncoop', prompt: 'Why did Gandhiji withdraw Non-Cooperation in February 1922?', options: [
      { label: 'It was turning violent, and satyagrahis needed training', right: true, why: 'After the clash at Chauri Chaura he felt the movement was turning violent in many places.' },
      { label: 'The government agreed to Swaraj', why: 'It had not. He withdrew because the movement was turning violent, as at Chauri Chaura.' },
      { label: 'A pact was signed with the Viceroy', why: 'The pact with Irwin came in 1931. In 1922 he withdrew because the movement was turning violent.' } ] },
    // ---- Civil Disobedience
    { id: 'cd-simon', sub: 'civil', prompt: 'Why was the Simon Commission met with \u2018Go back Simon\u2019 in 1928?', options: [
      { label: 'It had no Indian member', right: true, why: 'It was to suggest changes to India\u2019s constitutional system, yet all its members were British.' },
      { label: 'It raised the salt tax', why: 'It set no taxes. It was a commission on India\u2019s constitution without a single Indian member.' },
      { label: 'It banned the Congress', why: 'The Congress was declared illegal later, after 1931. The Commission was opposed because it had no Indian member.' } ] },
    { id: 'cd-lahore', sub: 'civil', prompt: 'What did the Lahore Congress of December 1929 demand?', options: [
      { label: 'Purna Swaraj, full independence', right: true, why: 'Under Jawaharlal Nehru as president it formalised the demand, and 26 January 1930 was to be Independence Day.' },
      { label: 'Dominion status at some future date', why: 'That was Lord Irwin\u2019s vague offer of October 1929, which did not satisfy the Congress. Lahore demanded Purna Swaraj.' },
      { label: 'Separate electorates', why: 'That was a demand of some Dalit and Muslim leaders. The Lahore Congress demanded Purna Swaraj.' } ] },
    { id: 'cd-salt', sub: 'civil', prompt: 'Why was salt a strong symbol to unite people?', options: [
      { label: 'Rich and poor alike ate it, and it was taxed', right: true, why: 'Salt was an essential food, and the tax and the government monopoly on making it showed the most oppressive face of British rule.' },
      { label: 'Only the rich could afford it', why: 'Everyone ate salt, rich and poor alike. That is exactly why a tax on it touched everyone.' },
      { label: 'India had to import all its salt', why: 'Salt could be made by boiling sea water, as at Dandi. The point was the tax and the government monopoly.' } ] },
    { id: 'cd-differ', sub: 'civil', prompt: 'How did Civil Disobedience go beyond Non-Cooperation?', options: [
      { label: 'People were asked to break colonial laws', right: true, why: 'In 1921–22 people refused cooperation. From 1930 they also broke laws: the salt law, forest laws, and refused revenue and chaukidari taxes.' },
      { label: 'People were asked to leave government schools', why: 'That was already part of Non-Cooperation. The new step in 1930 was breaking colonial laws.' },
      { label: 'People were asked to enter the councils', why: 'That was the Swaraj Party\u2019s idea in the 1920s. The new step in 1930 was breaking colonial laws.' } ] },
    { id: 'cd-pact', sub: 'civil', prompt: 'What did Gandhiji agree to in the Gandhi–Irwin Pact of 5 March 1931?', options: [
      { label: 'To attend a Round Table Conference in London', right: true, why: 'In return the government agreed to release the political prisoners. The talks broke down in December 1931.' },
      { label: 'To accept separate electorates', why: 'He opposed those in 1932. In the pact he agreed to attend a Round Table Conference in London.' },
      { label: 'To end the boycott of the councils', why: 'The pact was about the conference and the prisoners: he agreed to attend a Round Table Conference in London.' } ] },
    // ---- who joined, who held back
    { id: 'gr-rich', sub: 'groups', prompt: 'Why did many rich peasants stay away when Civil Disobedience restarted in 1932?', options: [
      { label: 'It had been called off in 1931 with revenue rates unchanged', right: true, why: 'For Patidars and Jats the fight for swaraj was a struggle against high revenue, so they were deeply disappointed.' },
      { label: 'The Congress backed \u2018no rent\u2019 campaigns', why: 'It was unwilling to back them in most places. Rich peasants were let down because revenue rates were not revised in 1931.' },
      { label: 'Prices had risen again', why: 'Prices had collapsed after 1930. They stayed away because revenue rates were not revised in 1931.' } ] },
    { id: 'gr-ficci', sub: 'groups', prompt: 'What did Indian business people want from Swaraj?', options: [
      { label: 'An end to colonial restrictions on business', right: true, why: 'They wanted protection against imports and a rupee-sterling exchange ratio that would discourage them.' },
      { label: 'An end to begar', why: 'That was a peasant demand in Awadh. Business wanted colonial restrictions on trade and industry gone.' },
      { label: 'Lower land revenue', why: 'That was the rich peasants\u2019 demand. Business wanted colonial restrictions on trade and industry gone.' } ] },
    { id: 'gr-poona', sub: 'groups', prompt: 'What did the Poona Pact of September 1932 give the Depressed Classes?', options: [
      { label: 'Reserved seats, voted in by the general electorate', right: true, why: 'Seats were reserved in provincial and central legislative councils, but everyone voted for them, not Dalit voters alone.' },
      { label: 'Separate electorates', why: 'That was Dr Ambedkar\u2019s demand, which Gandhiji opposed with a fast. The pact gave reserved seats voted in by the general electorate.' },
      { label: 'Entry into all temples', why: 'Temple entry was the aim of satyagrahas Gandhiji organised. The pact was about reserved seats in the councils.' } ] },
    { id: 'gr-workers', sub: 'groups', prompt: 'Why was the Congress reluctant to take up industrial workers\u2019 demands?', options: [
      { label: 'It feared alienating the industrialists', right: true, why: 'It felt workers\u2019 demands would alienate industrialists and divide the forces against imperial rule.' },
      { label: 'Workers had no grievances', why: 'They had: low wages and poor working conditions. The Congress feared alienating the industrialists.' },
      { label: 'Workers opposed the boycott of foreign goods', why: 'Some workers took up that boycott themselves. The Congress feared alienating the industrialists.' } ] },
    // ---- the sense of belonging
    { id: 'be-flag', sub: 'belonging', prompt: 'What stood at the centre of the Swaraj flag Gandhiji had designed by 1921?', options: [
      { label: 'A spinning wheel', right: true, why: 'It stood for the Gandhian ideal of self-help, on a tricolour of red, green and white.' },
      { label: 'Eight lotuses', why: 'Those were on the earlier Swadeshi flag, for eight provinces of British India. The Swaraj flag had a spinning wheel.' },
      { label: 'A crescent moon', why: 'That was on the earlier Swadeshi flag, for Hindus and Muslims. The Swaraj flag had a spinning wheel.' } ] },
    { id: 'be-mata', sub: 'belonging', prompt: 'Who painted the famous image of Bharat Mata in 1905?', options: [
      { label: 'Abanindranath Tagore', right: true, why: 'Moved by the Swadeshi movement, he painted her as a calm, composed, ascetic figure.' },
      { label: 'Bankim Chandra Chattopadhyay', why: 'He created the image in words: he wrote \u2018Vande Mataram\u2019 in the 1870s. The painting is Abanindranath Tagore\u2019s.' },
      { label: 'Rabindranath Tagore', why: 'He collected ballads, nursery rhymes and myths in Bengal. The painting is Abanindranath Tagore\u2019s.' } ] },
    { id: 'be-folk', sub: 'belonging', prompt: 'Who published a four-volume collection of Tamil folk tales?', options: [
      { label: 'Natesa Sastri', right: true, why: 'The Folklore of Southern India. He believed folklore was national literature.' },
      { label: 'Rabindranath Tagore', why: 'He led the folk revival in Bengal. The Tamil collection, The Folklore of Southern India, is Natesa Sastri\u2019s.' },
      { label: 'Baba Ramchandra', why: 'He led the peasants of Awadh. The Tamil collection is Natesa Sastri\u2019s.' } ] },
    { id: 'be-history', sub: 'belonging', prompt: 'What was the problem when the past being glorified was a Hindu one?', options: [
      { label: 'People of other communities felt left out', right: true, why: 'Images drawn from Hindu iconography and a Hindu past did not speak to everyone, so the effort to unify had its limits.' },
      { label: 'The British banned history books', why: 'The chapter records no such ban. The problem was that people of other communities felt left out.' },
      { label: 'Nobody took pride in the past', why: 'Pride was the aim, and it worked for many. The problem was that people of other communities felt left out.' } ] },
  ],
};
