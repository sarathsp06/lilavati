// Electricity: the recall questions the NCERT Class 10 hub brings back 1, 3 and 7 days after the exit ticket.
// Each is answerable from memory in a few seconds, and every option says what is true.
export const BANK = {
  id: 'electricity', name: 'Electricity', slug: 'ncert-10/science/electricity', path: 'science/electricity',
  href: 'science/electricity/',
  hub: '../../',
  subs: [
    { id: 'flow', name: 'Current, charge and potential difference' },
    { id: 'ohm', name: 'Ohm\'s law and what resistance depends on' },
    { id: 'sp', name: 'Series and parallel circuits' },
    { id: 'heat', name: 'Heating, the fuse and the bulb' },
    { id: 'power', name: 'Power and the electricity bill' },
  ],
  questions: [
    { id: 'flow-1', sub: 'flow', prompt: 'One ampere is the same as…', options: [
      { label: 'one coulomb every second', right: true, why: 'Current is charge per time, I = Q ÷ t, so 1 A = 1 C ÷ 1 s.' },
      { label: 'one joule for every coulomb', why: 'That is one volt: potential difference is work per charge, V = W ÷ Q.' },
      { label: 'one watt every second', why: 'A watt is already a rate: one joule each second. The ampere counts charge: one coulomb each second.' },
    ] },
    { id: 'flow-2', sub: 'flow', prompt: 'A 9 V battery moves 1 coulomb of charge round a circuit. How much work has it done?', options: [
      { label: '9 J', right: true, why: 'V = W ÷ Q, so W = V·Q = 9 V × 1 C = 9 J. A volt is a joule for each coulomb.' },
      { label: '1 J', why: 'It would be 1 J for a 1 V battery. Each coulomb gets as many joules as the battery has volts.' },
      { label: '9 W', why: 'Watts measure power, energy per second. Work is energy, in joules: 9 J here.' },
    ] },
    { id: 'flow-3', sub: 'flow', prompt: 'How are an ammeter and a voltmeter connected to measure a bulb?', options: [
      { label: 'Ammeter in series with it, voltmeter across it', right: true, why: 'The current must pass through the ammeter; the voltmeter compares the two ends of the bulb, so it goes in parallel with it.' },
      { label: 'Ammeter across it, voltmeter in series', why: 'It is the other way round: the ammeter sits in the path, the voltmeter across the part.' },
      { label: 'Both in series with it', why: 'The ammeter, yes. The voltmeter measures the difference between two points, so it bridges the bulb.' },
    ] },
    { id: 'flow-4', sub: 'flow', prompt: 'You open the key in a circuit with one battery and three bulbs in a single loop. What happens?', options: [
      { label: 'Current stops everywhere at once', right: true, why: 'Charge flows only round a complete closed path. Break it anywhere and no current flows anywhere.' },
      { label: 'Current stops only after the key', why: 'A circuit is not a pipe emptying from one end. With the path broken, nothing flows in any part of it.' },
      { label: 'The charge leaks out at the gap', why: 'Nothing spills from an open circuit. That is where the water picture stops working.' },
    ] },
    { id: 'ohm-1', sub: 'ohm', prompt: 'On a graph of V against I for a resistor, the points lie on a straight line through zero. What does a steeper line mean?', options: [
      { label: 'A bigger resistance', right: true, why: 'The slope is V ÷ I, which is R: more volts needed for each ampere.' },
      { label: 'A smaller resistance', why: 'With V going up the side, a steep line needs many volts per ampere. That is a large R.' },
      { label: 'A bigger battery', why: 'A bigger battery moves you further along the same line. The slope belongs to the resistor.' },
    ] },
    { id: 'ohm-2', sub: 'ohm', prompt: 'A 12 V battery is connected across a 4 Ω resistor. The current is…', options: [
      { label: '3 A', right: true, why: 'Ohm\'s law: I = V ÷ R = 12 V ÷ 4 Ω = 3 A.' },
      { label: '48 A', why: 'That is 12 × 4. Resistance holds current back, so divide: 12 ÷ 4 = 3 A.' },
      { label: '0.33 A', why: 'That is 4 ÷ 12, upside down. I = V ÷ R = 12 ÷ 4 = 3 A.' },
    ] },
    { id: 'ohm-3', sub: 'ohm', prompt: 'A wire is swapped for one of the same metal and length but thicker. Its resistance…', options: [
      { label: 'goes down', right: true, why: 'R = ρ·l ÷ A: a larger area of cross-section gives charge a wider road, so R falls.' },
      { label: 'goes up', why: 'Thicker is easier to get through, not harder. R is ρ·l divided by A.' },
      { label: 'stays the same, because the metal is the same', why: 'The same metal means the same resistivity ρ. The resistance also depends on length and thickness.' },
    ] },
    { id: 'ohm-4', sub: 'ohm', prompt: 'Why is a heater coil made of an alloy such as nichrome and not of copper?', options: [
      { label: 'High resistivity, and it does not burn up easily when red hot', right: true, why: 'Alloys have higher resistivity than the metals in them and do not oxidise readily at high temperature.' },
      { label: 'It conducts better than copper', why: 'It conducts much worse, and that is the point: a high resistance is where the heat is produced.' },
      { label: 'It is an insulator', why: 'An insulator would carry almost no current at all. Nichrome conducts, with a high resistivity.' },
    ] },
    { id: 'sp-1', sub: 'sp', prompt: 'Three resistors in series. Which is the same for all three?', options: [
      { label: 'The current through each', right: true, why: 'One path, so the same current passes through every part. The battery\'s voltage is shared between them.' },
      { label: 'The potential difference across each', why: 'That is true in parallel. In series the voltage is shared out, the larger resistor taking more.' },
      { label: 'Nothing', why: 'There is one path, so the charge passing each second is the same all the way round: the current.' },
    ] },
    { id: 'sp-2', sub: 'sp', prompt: '2 Ω, 3 Ω and 5 Ω in series act as one resistor of…', options: [
      { label: '10 Ω', right: true, why: 'In series resistances add: Rs = 2 + 3 + 5 = 10 Ω.' },
      { label: 'less than 2 Ω', why: 'That would be the three in parallel. One after another, each adds to the total.' },
      { label: '5 Ω', why: 'The biggest one alone is not the answer: the current has to get through all three, so they add.' },
    ] },
    { id: 'sp-3', sub: 'sp', prompt: 'You add one more resistor in parallel across a battery. The current drawn from the battery…', options: [
      { label: 'goes up', right: true, why: 'A new branch is a new road. It carries its own current and the others keep theirs, so the total rises and Rp falls.' },
      { label: 'goes down', why: 'That happens when a resistor is added in series. In parallel each new branch adds current.' },
      { label: 'stays the same', why: 'The existing branches are unchanged, but the new one draws current of its own on top.' },
    ] },
    { id: 'sp-4', sub: 'sp', prompt: 'Why are the lights and fans of a house wired in parallel?', options: [
      { label: 'Each gets the full mains voltage and its own switch', right: true, why: 'In parallel every appliance has the same potential difference across it, takes the current it needs, and the others carry on if one fails.' },
      { label: 'It uses less wire', why: 'The reason is how the appliances behave: full voltage for each, and one failing does not stop the rest.' },
      { label: 'So that the same current flows through all of them', why: 'That describes series, and it is the problem: a bulb and an iron need very different currents.' },
    ] },
    { id: 'heat-1', sub: 'heat', prompt: 'The current through a heater doubles; its resistance and the time stay the same. The heat produced…', options: [
      { label: 'becomes four times as much', right: true, why: 'Joule\'s law, H = I²·R·t: the current is squared, so 2 × 2 = 4 times the heat.' },
      { label: 'doubles', why: 'It would double if H went as I. It goes as I², so it is four times.' },
      { label: 'halves', why: 'More current means more heat, and by the square: four times.' },
    ] },
    { id: 'heat-2', sub: 'heat', prompt: 'How is a fuse connected, and what does it do when the current gets too large?', options: [
      { label: 'In series; it melts and breaks the circuit', right: true, why: 'All the current passes through the fuse wire. Above its rating its own heating melts it, and the open circuit protects everything else.' },
      { label: 'In parallel; it takes the extra current', why: 'A fuse does not share current. It sits in the main path and breaks it.' },
      { label: 'In series; it raises the resistance to cut the current down', why: 'It does not limit the current gently. It melts, and the current stops altogether.' },
    ] },
    { id: 'heat-3', sub: 'heat', prompt: 'Why is the filament of a bulb made of tungsten?', options: [
      { label: 'It has a very high melting point', right: true, why: 'The filament must get hot enough to glow without melting, and tungsten melts only at about 3380 °C.' },
      { label: 'It has the lowest resistivity of any metal', why: 'Silver and copper are lower. Tungsten is chosen for staying solid when white hot.' },
      { label: 'It melts easily', why: 'That is what you want in a fuse wire. A filament must do the opposite.' },
    ] },
    { id: 'power-1', sub: 'power', prompt: 'An appliance on 220 V draws 2 A. Its power is…', options: [
      { label: '440 W', right: true, why: 'P = V·I = 220 V × 2 A = 440 W.' },
      { label: '110 W', why: 'That is 220 ÷ 2, which is its resistance in ohms. Power is volts times amperes.' },
      { label: '222 W', why: 'Volts and amperes multiply to give watts: 220 × 2 = 440 W.' },
    ] },
    { id: 'power-2', sub: 'power', prompt: 'One "unit" on an electricity bill is…', options: [
      { label: '1 kW h, which is 3.6 × 10⁶ J', right: true, why: 'A kilowatt hour is 1000 W for 3600 s: 1000 × 3600 = 3 600 000 J of energy.' },
      { label: '1 kW of power', why: 'A kilowatt is a rate. The bill charges for energy: the rate times how long it ran, in kW h.' },
      { label: '1000 J', why: '1000 J is what a 1 kW appliance uses in a single second. A unit is that for a whole hour.' },
    ] },
    { id: 'power-3', sub: 'power', prompt: 'A 1 kW iron is used for 2 hours. How many units does it use?', options: [
      { label: '2 units', right: true, why: 'Energy = power × time = 1 kW × 2 h = 2 kW h.' },
      { label: '0.5 units', why: 'That divides power by time. Energy is power multiplied by time: 1 × 2.' },
      { label: '2000 units', why: 'Keep the power in kilowatts: 1 kW × 2 h = 2 kW h.' },
    ] },
  ],
};
