// Life Processes: the recall questions the hub brings back after 1, 3 and 7 days (kit.js, spacedReviewBanner).
// Each can be answered from memory in a few seconds, none repeats a check on the lesson page, and every option
// says what is true. Facts follow the NCERT Class 10 Science chapter "Life Processes".
export const BANK = {
  id: 'life-processes', name: 'Life Processes', slug: 'ncert-10/science/life-processes', path: 'science/life-processes',
  href: 'science/life-processes/', hub: '../../',
  subs: [
    { id: 'nutrition', name: 'Nutrition: the leaf and the gut' },
    { id: 'respiration', name: 'Respiration: glucose, pyruvate, ATP' },
    { id: 'circulation', name: 'Blood, heart and vessels' },
    { id: 'plants', name: 'Transport in plants' },
    { id: 'excretion', name: 'Excretion: the nephron' },
  ],
  questions: [
    { id: 'n1', sub: 'nutrition', prompt: 'What makes a stomatal pore open?', options: [
      { label: 'Water flows into the guard cells and they swell', right: true, why: 'Swollen guard cells bend apart and the pore opens. When they lose water they shrink and it closes.' },
      { label: 'Sunlight pushes the guard cells apart', why: 'Light does not move them directly. The pore opens when water flows into the guard cells and they swell.' },
      { label: 'Carbon dioxide pressure forces it open', why: 'Carbon dioxide only diffuses in once the pore is open. Water swelling the guard cells opens it.' }] },
    { id: 'n2', sub: 'nutrition', prompt: 'The villi of the small intestine are there to…', options: [
      { label: 'Release hydrochloric acid', why: 'Acid comes from the gastric glands of the stomach. Villi are for absorbing.' },
      { label: 'Give a large surface for absorbing digested food', right: true, why: 'These finger-like projections, rich in blood vessels, greatly increase the area that takes food into the blood.' },
      { label: 'Push food along the gut', why: 'That is peristalsis, done by muscles in the wall of the canal. Villi increase the absorbing surface.' }] },
    { id: 'n3', sub: 'nutrition', prompt: 'What does the mucus made in the stomach do?', options: [
      { label: 'Digests protein', why: 'Pepsin does that. Mucus is not an enzyme.' },
      { label: 'Makes the food alkaline', why: 'That happens later, in the small intestine, and it is the work of bile.' },
      { label: 'Protects the stomach\'s inner lining from the acid', right: true, why: 'The hydrochloric acid that helps pepsin would harm the stomach wall without its coat of mucus.' }] },
    { id: 'n4', sub: 'nutrition', prompt: 'Cuscuta (amar-bel) twines round another plant and takes its food without killing it. This way of feeding is…', options: [
      { label: 'Autotrophic', why: 'An autotroph makes its own food by photosynthesis. Cuscuta takes food from its host.' },
      { label: 'Parasitic', right: true, why: 'A parasite gets its nutrition from a living plant or animal without killing it. Ticks, lice, leeches and tapeworms do the same.' },
      { label: 'Digesting food outside the body, like a mould', why: 'A mould breaks down dead material outside its body. Cuscuta draws food from a living host.' }] },
    { id: 'r1', sub: 'respiration', prompt: 'Where in the cell is glucose first broken down to pyruvate?', options: [
      { label: 'In the mitochondria', why: 'Mitochondria come second: pyruvate is broken down there if oxygen is present.' },
      { label: 'In the cytoplasm', right: true, why: 'The first step, glucose (6 carbons) to pyruvate (3 carbons), happens in the cytoplasm of every cell.' },
      { label: 'In the nucleus', why: 'The nucleus is not where respiration happens. The first step is in the cytoplasm.' }] },
    { id: 'r2', sub: 'respiration', prompt: 'Yeast is kept without oxygen. What does it turn pyruvate into?', options: [
      { label: 'Lactic acid', why: 'Lactic acid is what your muscle cells make when short of oxygen. Yeast makes something else.' },
      { label: 'Carbon dioxide and water', why: 'Those are the products when oxygen is used, in the mitochondria.' },
      { label: 'Ethanol and carbon dioxide', right: true, why: 'This anaerobic breakdown in yeast is fermentation. It releases only a little energy.' }] },
    { id: 'r3', sub: 'respiration', prompt: 'ATP is made from…', options: [
      { label: 'ADP and a phosphate, using energy released in respiration', right: true, why: 'Respiration\'s energy is used to join a phosphate to ADP. Breaking that link later gives the energy back for the cell\'s work.' },
      { label: 'Glucose and oxygen joined together', why: 'Glucose and oxygen are what respiration uses up. ATP is built from ADP and a phosphate.' },
      { label: 'Pyruvate and lactic acid', why: 'Those are products of breaking glucose down. ATP is built from ADP and a phosphate.' }] },
    { id: 'r4', sub: 'respiration', prompt: 'Which road for pyruvate releases the most energy?', options: [
      { label: 'To lactic acid, in muscle', why: 'That road gives only a little energy. The breakdown is incomplete.' },
      { label: 'To ethanol and carbon dioxide, in yeast', why: 'Fermentation gives only a little energy.' },
      { label: 'To carbon dioxide and water, using oxygen', right: true, why: 'Aerobic respiration in the mitochondria breaks pyruvate down completely and releases a lot more energy.' }] },
    { id: 'c1', sub: 'circulation', prompt: 'Which chamber of the heart receives oxygen-rich blood coming from the lungs?', options: [
      { label: 'Right atrium', why: 'The right atrium collects oxygen-poor blood coming back from the body.' },
      { label: 'Left atrium', right: true, why: 'Blood from the lungs enters the left atrium, passes to the left ventricle and is pumped to the body.' },
      { label: 'Right ventricle', why: 'The right ventricle pumps oxygen-poor blood out to the lungs.' }] },
    { id: 'c2', sub: 'circulation', prompt: 'Why do veins have valves while arteries have thick walls?', options: [
      { label: 'Veins carry more blood than arteries', why: 'It is about pressure, not amount.' },
      { label: 'Blood in arteries is under high pressure; in veins the pressure is low, so valves stop it flowing back', right: true, why: 'Arteries take blood straight from the pumping heart. By the time it reaches the veins the pressure has gone, so valves keep it moving one way.' },
      { label: 'Veins carry only waste, which must not leak', why: 'Veins carry blood back to the heart. They need valves because the pressure in them is low.' }] },
    { id: 'c3', sub: 'circulation', prompt: 'What is lymph?', options: [
      { label: 'Blood that has lost its oxygen', why: 'That is still blood, inside the vessels. Lymph is outside them, between the cells.' },
      { label: 'Fluid that has seeped out of capillaries into the spaces between cells', right: true, why: 'It is like plasma but colourless and with less protein. It drains back into the veins and carries absorbed fat from the intestine.' },
      { label: 'The juice made by the pancreas', why: 'That is pancreatic juice. Lymph is the fluid between cells that drains back to the blood.' }] },
    { id: 'c4', sub: 'circulation', prompt: 'In "double circulation", what happens twice?', options: [
      { label: 'Blood passes through the heart twice in one full trip round the body', right: true, why: 'Once to be sent to the lungs and once, oxygen-rich, to be sent to the body.' },
      { label: 'The heart beats twice for every breath', why: 'The name is about the route, not the timing: the blood goes through the heart twice per lap.' },
      { label: 'Blood passes through the lungs twice', why: 'It goes through the lungs once per lap, and through the heart twice.' }] },
    { id: 'p1', sub: 'plants', prompt: 'What does xylem carry, and which way?', options: [
      { label: 'Food, up and down', why: 'That is phloem. Xylem carries water and minerals.' },
      { label: 'Water and minerals, upwards from the roots', right: true, why: 'Xylem vessels form one continuous channel of water from roots to leaves.' },
      { label: 'Water, downwards from the leaves', why: 'Water enters at the roots and moves up. It leaves the leaves as vapour.' }] },
    { id: 'p2', sub: 'plants', prompt: 'By day, what does most of the work of lifting water to the top of a tall tree?', options: [
      { label: 'The suction made by water evaporating from the leaves', right: true, why: 'Transpiration from the leaf cells pulls the water column up through the xylem. Root pressure matters more at night.' },
      { label: 'A pumping organ in the trunk', why: 'A plant has no pump. The pull comes from water evaporating at the leaves.' },
      { label: 'Energy from ATP in the xylem', why: 'ATP is used to load sugar into phloem. Xylem water is pulled by transpiration.' }] },
    { id: 'p3', sub: 'plants', prompt: 'Which of these needs energy from ATP?', options: [
      { label: 'Water vapour leaving through the stomata', why: 'That is evaporation; it needs no ATP.' },
      { label: 'Loading sugar into the phloem', right: true, why: 'Sugar is moved into phloem using ATP. Water then follows it in, and the pressure pushes the sap along.' },
      { label: 'Carbon dioxide diffusing into a leaf', why: 'Diffusion happens by itself, from more to less.' }] },
    { id: 'p4', sub: 'plants', prompt: 'Name one way a plant gets rid of its wastes.', options: [
      { label: 'It filters them out in nephrons', why: 'Nephrons are in kidneys. Plants have none.' },
      { label: 'It stores them in leaves that later fall off', right: true, why: 'Plants also store wastes in cell vacuoles and as resins and gums in old xylem, and pass some into the soil.' },
      { label: 'It breathes them out through its roots as urea', why: 'Plants do not make urine or urea in this way. They store wastes, shed them with leaves, or pass some into the soil.' }] },
    { id: 'e1', sub: 'excretion', prompt: 'In a nephron, where does filtration happen?', options: [
      { label: 'In the collecting duct', why: 'The collecting duct is the far end, where finished urine gathers.' },
      { label: 'From the glomerulus into Bowman\'s capsule', right: true, why: 'The glomerulus is a knot of thin-walled capillaries; the cup-shaped capsule round it collects the filtrate.' },
      { label: 'In the ureter', why: 'The ureter only carries urine from the kidney to the bladder.' }] },
    { id: 'e2', sub: 'excretion', prompt: 'Which of these is NOT taken back into the blood along the tubule?', options: [
      { label: 'Glucose', why: 'Glucose is useful fuel and is reabsorbed.' },
      { label: 'Urea', right: true, why: 'Urea is the nitrogen waste the kidney is there to remove. It stays in the tube and leaves in the urine.' },
      { label: 'Most of the water', why: 'A major amount of the water is reabsorbed; how much depends on how much spare water the body has.' }] },
    { id: 'e3', sub: 'excretion', prompt: 'Put these in the order urine passes them: bladder, ureter, urethra.', options: [
      { label: 'Ureter → bladder → urethra', right: true, why: 'A ureter leads from each kidney to the bladder, where urine is stored until it leaves through the urethra.' },
      { label: 'Urethra → bladder → ureter', why: 'The two names are easy to swap. The ureters come first, from kidneys to bladder; the urethra is the way out.' },
      { label: 'Bladder → ureter → urethra', why: 'The bladder is in the middle: ureters bring urine to it and the urethra takes it out.' }] },
    { id: 'e4', sub: 'excretion', prompt: 'The fluid in a dialysis machine is like blood in every way but one. Which?', options: [
      { label: 'It contains no water', why: 'It is a watery fluid. What it lacks is the wastes.' },
      { label: 'It contains no nitrogen wastes', right: true, why: 'So the wastes in the blood diffuse out into it across the semi-permeable tubing, and the cleaned blood returns to the body.' },
      { label: 'It contains extra urea', why: 'The opposite: it has no urea, which is why urea diffuses out of the blood into it.' }] },
  ],
};
