// The list of concepts, and the parts every concept page shares (docs/CONCEPT_PAGE.md): the top bar,
// the topic and level chips, the "On this page" bar built from the sections, the Next cards, the
// fade-in on scroll. The home page uses the same list for its cards.
const SERIES = { name: 'Linear algebra for AI', slugs: ['dot-product', 'linear-transformations', 'determinant', 'eigenvectors', 'svd', 'least-squares', 'gradient-descent', 'attention'] };
const STATS = { name: 'Statistics', slugs: ['mean-median', 'standard-deviation', 'central-limit-theorem', 'sampling', 'hypothesis-testing', 'correlation', 'regression-to-the-mean', 'simpsons-paradox', 'bayes-theorem'] };
const CALC = { name: 'Calculus', slugs: ['limits', 'derivatives', 'chain-rule', 'riemann-sums', 'fundamental-theorem', 'exponential-growth', 'taylor-series', 'differential-equations', 'brachistochrone'] };
// a track outside maths: lessons from the NCERT Class 10 books, in web/ncert-10/ (docs: AGENTS.md, "NCERT Class 10")
const NCERT = { name: 'NCERT Class 10', slugs: ['ncert-10/science/electricity', 'ncert-10/science/life-processes', 'ncert-10/social-studies/nationalism-in-india', 'ncert-10/social-studies/print-culture'] };
export const CHAPTERS = [SERIES, STATS, CALC, NCERT];
export const CONCEPTS = [
  { slug: 'fourier-series', kind: 'application', hook: 'How to draw anything with circles', tagline: 'Every shape you can trace is just circles spinning on circles.', name: 'Fourier series', status: 'live', topic: 'Waves and signals', level: 'Curious', color: '#2563eb',
    idea: 'Any closed shape is a sum of circles spinning at different speeds.',
    blurb: 'Draw a shape and get its equation. A chain of spinning circles draws it back.',
    related: ['superposition', 'derivatives'] },
  { slug: 'derivatives', kind: 'theory', hook: 'What your speedometer actually measures', tagline: 'Speed is how fast distance changes; distance is all the speed added up.', name: 'Derivatives and integrals', status: 'live', topic: 'Calculus', level: 'Starter', color: '#059669', series: CALC,
    idea: 'The slope of a graph tells how fast it changes; the area under it adds the changes back up.',
    blurb: 'Draw how something moves and watch its rate of change, and the rate of that, appear.',
    related: ['orbits', 'riemann-sums'] },
  { slug: 'orbits', kind: 'application', hook: 'Why the space station never falls down', tagline: "It's always falling. It just keeps missing the Earth.", name: 'Orbits and escape velocity', status: 'live', topic: 'Gravity and space', level: 'Curious', color: '#0891b2',
    idea: 'A satellite is always falling, but moves sideways so fast that it keeps missing the Earth.',
    blurb: 'Launch a satellite, fire its engine to speed it up or slow it down, and push it past escape velocity.',
    related: ['derivatives', 'fourier-series'] },
  // a chapter: six pages in order (series), from vectors to the SVD and least squares, after the deep learning maths outline
  { slug: 'dot-product', kind: 'theory', hook: 'How Spotify knows two songs are alike', tagline: 'Turn things into arrows; similar things point the same way.', name: 'Vectors and the dot product', status: 'live', topic: 'Linear algebra', level: 'Starter', color: '#0d9488', series: SERIES,
    idea: 'A vector is a list of numbers and an arrow; the dot product measures how much two arrows point the same way.',
    blurb: 'Drag two arrows and watch their dot product, angle and lengths, then train a one-neuron classifier by hand.',
    related: ['linear-transformations'] },
  { slug: 'linear-transformations', kind: 'theory', hook: 'What one layer of a neural network does', tagline: 'It stretches, turns and folds space, and a matrix is the recipe.', name: 'Linear transformations and matrices', status: 'live', topic: 'Linear algebra', level: 'Starter', color: '#4f46e5', series: SERIES,
    idea: 'A matrix is a recipe for moving every point of space: its columns say where the two basic arrows land.',
    blurb: 'Drag two arrows and the whole grid follows. Multiply matrices, undo them, and see what a neural network layer does.',
    related: ['determinant'] },
  { slug: 'determinant', kind: 'theory', hook: 'How much a move stretches the world', tagline: 'One number says how areas grow, shrink or flip inside out.', name: 'The determinant', status: 'live', topic: 'Linear algebra', level: 'Starter', color: '#c2410c', series: SERIES,
    idea: 'The determinant says how much a matrix stretches area, and whether it flips space over.',
    blurb: 'Watch a square become a parallelogram: its area is the determinant. Zero means space is squashed flat.',
    related: ['eigenvectors'] },
  { slug: 'eigenvectors', kind: 'theory', hook: 'How Google ranked the whole web', tagline: 'Find the directions a matrix only stretches, never turns.', name: 'Eigenvectors and eigenvalues', status: 'live', topic: 'Linear algebra', level: 'Curious', color: '#9333ea', series: SERIES,
    idea: 'An eigenvector is a direction a matrix only stretches and never turns; the eigenvalue is by how much.',
    blurb: 'Find the arrows that stay on their own line, apply a matrix again and again, and see why Google needed them.',
    related: ['svd'] },
  { slug: 'svd', kind: 'theory', hook: 'How to shrink a photo to a few numbers', tagline: 'Any matrix is a turn, a stretch and another turn. Keep the big stretches.', name: 'Singular value decomposition', status: 'live', topic: 'Linear algebra', level: 'Curious', color: '#0369a1', series: SERIES,
    idea: 'Every matrix is a turn, then a stretch along two directions, then another turn.',
    blurb: 'Take any matrix apart into three simple moves, compress a picture, and find the main direction in data (PCA).',
    related: ['eigenvectors', 'fourier-series'] },
  { slug: 'least-squares', kind: 'theory', hook: 'How Gauss found a lost planet', tagline: 'Many measurements, no line through them all: take the one whose squared misses add up to the least.', name: 'Least squares and the pseudoinverse', status: 'live', topic: 'Linear algebra', level: 'Curious', color: '#4d7c0f', series: SERIES, previewFile: true,
    idea: 'The best line through scattered points is the one whose misses, squared and added up, are smallest.',
    blurb: 'Drag the points and watch the best line and its squares, try to beat it by hand, and see why the misses balance out.',
    related: ['svd', 'dot-product'] },
  { slug: 'gradient-descent', kind: 'theory', hook: 'How a machine learns from its mistakes', tagline: 'Feel which way is uphill, take a small step the other way, and do it again, millions of times.', name: 'Gradients and gradient descent', status: 'live', topic: 'Linear algebra', level: 'Curious', color: '#c026d3', series: SERIES, previewFile: true,
    idea: 'The gradient is the arrow pointing the steepest way uphill; step against it, again and again, to reach the bottom.',
    blurb: 'Drop a ball on a landscape and watch it walk downhill, set the step size until it crawls, zig-zags or flies off, and see a line learn its data.',
    related: ['least-squares', 'derivatives', 'dot-product'] },
  { slug: 'attention', kind: 'theory', hook: 'How a chatbot decides which words matter', tagline: 'Every word asks a question, every word answers with a score, and the best answers get mixed in.', name: 'Attention', status: 'live', topic: 'Linear algebra', level: 'Curious', color: '#e11d48', series: SERIES, previewFile: true,
    idea: 'Each word scores every word with a dot product, turns the scores into weights that add up to 1, and takes the weighted average of their meanings.',
    blurb: 'Pick a word and watch it score every other word, turn the question it asks, sharpen its focus, and see a whole sentence attend at once as one matrix.',
    related: ['dot-product', 'linear-transformations', 'gradient-descent'] },
  { slug: 'nash-equilibrium', kind: 'application', title: 'Nash equilibrium', hook: 'Why the stock market is a guessing game about guesses', tagline: 'Everyone picks a number from 0 to 100. Whoever is closest to two-thirds of the average wins.', name: 'Nash equilibrium', status: 'live', topic: 'Games and decisions', level: 'Starter', color: '#be123c',
    idea: 'When everyone guesses what everyone else will guess, the group settles where nobody gains by changing alone.',
    blurb: 'Play guess two-thirds of the average against computer players or friends, and watch levels of thinking lead to the equilibrium.',
    related: ['eigenvectors', 'derivatives'] },
  { slug: 'riemann-sums', kind: 'theory', hook: 'How to measure a shape with a curved edge', tagline: 'Cut it into thin rectangles and add them up. Make them thinner and the total closes in on the exact area.', name: 'Riemann sums', status: 'live', topic: 'Calculus', level: 'Starter', color: '#d97706', series: CALC, previewFile: true,
    idea: 'Thinner and thinner rectangles fill the area under any curve.',
    blurb: 'Fill the area under a sprint, a parabola, a wave or a half circle with rectangles, make them thinner, and watch the total close in on the exact area.',
    related: ['derivatives', 'polygon-meshes', 'taylor-series'] },
  { slug: 'polygon-meshes', kind: 'application', hook: 'How a computer draws a curved world', tagline: 'Thousands of flat triangles, small enough that your eye sees a smooth surface.', name: 'Polygon meshes', status: 'live', topic: 'Shapes', level: 'Starter', color: '#0d9488', previewFile: true,
    idea: 'Every curved surface in a game or a film is made of flat triangles; halve their size and the gap to the true curve shrinks four times.',
    blurb: 'Turn a ball, a doughnut or a pebble made of 20 to 20,000 triangles, switch between flat and smooth shading, and watch the area, the volume and the gap close in.',
    related: ['riemann-sums', 'topology'] },
  { slug: 'superposition', kind: 'application', hook: 'How noise-cancelling headphones make silence', tagline: 'Add a sound to its mirror image and you hear nothing at all.', name: 'Superposition of waves', status: 'live', topic: 'Waves and signals', level: 'Starter', color: '#7c3aed',
    idea: 'Waves that meet simply add up, moment by moment: into chords, beats, silence and every sound you hear.',
    blurb: 'Mix three waves, listen to them, and see cancelling, beats and square waves appear.',
    related: ['fourier-series', 'derivatives'] },
  { slug: 'taylor-series', kind: 'theory', hook: 'How your calculator knows sin(37°)', tagline: 'Add up a few simple powers of x and you get the curve back, near one point.', name: 'Taylor series', status: 'live', topic: 'Calculus', level: 'Curious', color: '#db2777', series: CALC, previewFile: true,
    idea: 'A curve near one point, rebuilt from its height, slope, bend and so on there.',
    blurb: 'Add terms one at a time and watch a polynomial hug sin, eˣ or ln(1 + x) further and further out, and see where some series stop working however many terms you take.',
    related: ['derivatives', 'riemann-sums', 'fourier-series'] },
  { slug: 'golden-ratio', kind: 'application', title: 'The golden ratio', hook: 'Why a sunflower has 34 and 55 spirals', tagline: 'Turn by the same angle for every new seed, and the number that fractions fit worst packs them perfectly.', name: 'The golden ratio', status: 'live', topic: 'Numbers and nature', level: 'Starter', color: '#ca8a04', previewFile: true,
    idea: 'φ = 1.618…, the number with φ·φ = φ + 1, which Fibonacci ratios close in on and sunflowers use to pack their seeds.',
    blurb: 'Grow a sunflower seed by seed, nudge the angle off 137.5° and watch the spirals break, then count spirals in real pine cones and petals, and see which golden ratio claims are myths.',
    related: ['eigenvectors', 'taylor-series'] },
  { slug: 'pythagoras', kind: 'theory', title: "Pythagoras' theorem", hook: "Why a builder's 3-4-5 rope makes a perfect corner", tagline: 'The squares on the two short sides of a right-angled triangle add up to the square on the long side, and you can watch why.', name: "Pythagoras' theorem", status: 'live', topic: 'Shapes', level: 'Starter', color: '#0f766e', previewFile: true,
    idea: 'a² + b² = c² for every right-angled triangle, seen by sliding four copies of it inside a square.',
    blurb: 'Count the squares on the sides of a right-angled triangle, then watch two proofs move: four triangles sliding inside a square, and Bhāskara\u2019s \u201cBehold!\u201d.',
    related: ['golden-ratio', 'dot-product', 'polygon-meshes'] },
  // the person's list of 2026-11-25, in their order; each page gets its preview from web/<slug>/preview.js
  { slug: 'monty-hall', kind: 'application', title: 'The Monty Hall problem', hook: 'Why you should always switch doors', tagline: 'Three doors, one car, one goat revealed. Switching wins twice as often, and you can prove it by playing.', name: 'The Monty Hall problem', status: 'live', topic: 'Probability', level: 'Starter', color: '#b45309', previewFile: true,
    idea: 'Your first pick is right one time in three; the host\u2019s reveal moves the other two-thirds onto one door.',
    blurb: 'Play the game show by hand or watch thousands of games, open 98 of 100 doors, and see why a guessing host changes the answer.',
    related: ['nash-equilibrium', 'chaos'] },
  { slug: 'mean-median', kind: 'theory', title: 'Mean, median and mode', hook: 'Why the average salary isn’t what most people earn', tagline: 'Three ways to find the middle of a list of numbers: share it out equally, line them up and take the middle one, or take the most common. One huge value drags only the first.', name: 'Mean, median and mode', status: 'live', topic: 'Statistics', level: 'Starter', color: '#d9480f', series: STATS, previewFile: true,
      idea: 'The mean shares the total out equally and balances the values; the median is the middle value once they are lined up; the mode is the most common.',
      blurb: 'Drag everyone’s pay along a seesaw, bring in the boss, and watch the mean run off while the median barely moves.',
      related: ['standard-deviation', 'central-limit-theorem', 'least-squares', 'bayes-theorem'] },
  { slug: 'standard-deviation', kind: 'theory', title: 'Standard deviation', hook: 'How far from average is normal?', tagline: 'Square every distance from the average, take the average square, and its side is the typical distance.', name: 'Standard deviation', status: 'live', topic: 'Statistics', level: 'Starter', color: '#7e22ce', series: STATS, previewFile: true,
      idea: 'The standard deviation is the side of the average square of the distances to the mean: how far a typical value lies from the average.',
      blurb: 'Two archers average out on the bullseye. Drag their arrows, watch each miss become a square, and see the average square’s side measure the spread.',
      related: ['mean-median', 'central-limit-theorem', 'sampling', 'least-squares'] },
  { slug: 'sampling', kind: 'theory', hook: 'How 1,000 people can predict a country’s vote', tagline: 'Ask 1,000 people picked at random and the share who say yes lands within about 3 points of the truth, 95 polls in 100, however big the country.', name: 'Sampling and the margin of error', status: 'live', topic: 'Statistics', level: 'Starter', color: '#a21caf', series: STATS, previewFile: true,
      idea: 'A random sample’s share wobbles around the truth by about √(p·(1 − p) ÷ n), so the 95 % margin of error is about 1 ÷ √n, whatever the size of the population.',
      blurb: 'Run thousands of polls on a field of voters, build the standard error from the bell curve, and see why 4 times the people only halves the margin and why a biased sample never gets better.',
      related: ['central-limit-theorem', 'standard-deviation', 'hypothesis-testing', 'bayes-theorem'] },
  { slug: 'hypothesis-testing', kind: 'theory', title: 'Hypothesis tests and p-values', hook: 'Is this coin cheating?', tagline: 'Assume the coin is fair, then ask how often a fair coin would do something at least this lopsided. That share is the p-value.', name: 'Hypothesis tests and p-values', status: 'live', topic: 'Statistics', level: 'Starter', color: '#0f4c81', series: STATS, previewFile: true,
      idea: 'Assume the dull explanation, then ask how often luck alone would give a result at least as extreme as yours: that share is the p-value.',
      blurb: 'Flip a coin that may be biased, count every way a fair coin could do as well, add up the tails into a p-value, then reveal the coin and meet false alarms, power and the jelly beans.',
      related: ['sampling', 'central-limit-theorem', 'bayes-theorem', 'correlation'] },
  { slug: 'correlation', kind: 'theory', title: 'Correlation', hook: 'Ice cream sales and drownings rise together. Why?', tagline: 'One number from −1 to 1 that says how closely two measurements rise and fall together along a straight line.', name: 'Correlation', status: 'live', topic: 'Statistics', level: 'Starter', color: '#166534', series: STATS, previewFile: true,
      idea: 'How closely two measurements move together along a straight line: the average agreement of their distances from their averages, scaled to lie between −1 and 1.',
      blurb: 'Drag dots and watch r, build it from blue and pink rectangles around the averages, then see what it misses: curves, Anscombe’s quartet, and a hidden third factor.',
      related: ['standard-deviation', 'regression-to-the-mean', 'least-squares', 'dot-product'] },
  { slug: 'regression-to-the-mean', kind: 'application', title: 'Regression to the mean', hook: 'Why the rookie of the year often disappoints next season', tagline: 'The best scores are skill plus good luck. Next season the luck is fresh, so the stars fall back toward the average.', name: 'Regression to the mean', status: 'live', topic: 'Statistics', level: 'Starter', color: '#a16207', series: STATS, previewFile: true,
      idea: 'When a result is part skill and part luck, the most extreme results are usually followed by ones closer to the average, with no change in skill.',
      blurb: 'Watch the top 10 of one season fall back in the next, split their scores into skill and luck, and see why Galton’s tall parents had shorter children and scolding seems to beat praise.',
      related: ['correlation', 'standard-deviation', 'simpsons-paradox', 'central-limit-theorem'] },
  { slug: 'simpsons-paradox', kind: 'application', title: "Simpson's paradox", hook: 'A treatment can win in every group and still lose overall', tagline: 'Compare two treatments group by group and one wins every time; add the groups together and the other one wins. No sum is wrong.', name: "Simpson's paradox", status: 'live', topic: 'Statistics', level: 'Starter', color: '#9f1239', series: STATS, previewFile: true,
      idea: 'An overall rate is a weighted average of the group rates, so different mixes of easy and hard cases can reverse a comparison that holds in every group.',
      blurb: 'Move kidney stone patients between treatments, watch the overall winner flip while the group winners stay, and see the same flip in Berkeley admissions and a scatter plot.',
      related: ['correlation', 'regression-to-the-mean', 'bayes-theorem', 'mean-median'] },
  { slug: 'bayes-theorem', kind: 'theory', title: "Bayes' theorem", hook: "Why a positive test can still mean you're probably fine", tagline: 'A rare illness, a test that is right 9 times in 10, a positive result: count the people and most positives turn out to be false alarms.', name: "Bayes' theorem", status: 'live', topic: 'Probability', level: 'Starter', color: '#0284c7', series: STATS, previewFile: true,
    idea: 'The chance of a cause after a clue: of everyone who shows the clue, the share who have the cause.',
    blurb: 'Test 1000 people for a rare illness, set how common it is and how good the test is, and watch most positives turn out healthy; then test again.',
    related: ['monty-hall', 'central-limit-theorem', 'nash-equilibrium', 'least-squares'] },
  { slug: 'central-limit-theorem', kind: 'application', title: 'The bell curve', hook: 'Why so many things in nature make the same shape', tagline: 'Add up lots of small random nudges, of any kind at all, and the totals pile up into a bell.', name: 'The central limit theorem', status: 'live', topic: 'Probability', level: 'Starter', color: '#4338ca', series: STATS, previewFile: true,
    idea: 'The total of many small independent random nudges follows the bell curve, whatever each nudge looks like.',
    blurb: 'Drop balls through a board of pegs, count the paths with Pascal\u2019s triangle, and watch dice and lopsided nudges add up to the same bell.',
    related: ['bayes-theorem', 'monty-hall', 'least-squares'] },
  { slug: 'limits', kind: 'theory', hook: 'How you can walk halfway forever and still arrive', tagline: 'Get as close as you like to a point and see what the values close in on. That number is the limit, even if the point itself gives 0 ÷ 0.', name: 'Limits', status: 'live', topic: 'Calculus', level: 'Starter', color: '#b91c1c', series: CALC, previewFile: true,
    idea: 'The limit of f(x) as x approaches a is L when, for every tolerance ε around L, some window around a keeps f(x) inside it, whatever happens at a itself.',
    blurb: 'Shrink a tolerance band around a height and watch the page find a window that keeps the curve inside it, or fail to: a gap, a jump, a wobble, Zeno’s halfway walk, and the slope at a single point.',
    related: ['derivatives', 'riemann-sums', 'taylor-series'] },
  { slug: 'chain-rule', bank: true, kind: 'theory', hook: 'How bicycle gears multiply your pedalling', tagline: 'When one thing drives a second and the second drives a third, their rates multiply.', name: 'The chain rule', status: 'live', topic: 'Calculus', level: 'Starter', color: '#5b21b6', series: CALC, previewFile: true,
    idea: 'When y depends on u and u depends on x, the rate of y against x is the two rates multiplied, the outer one read at u = g(x): dy/dx = dy/du · du/dx.',
    blurb: 'Turn a bicycle’s gears, follow a nudge through two linked curves, watch the two stretches multiply and settle as the nudge shrinks, and work out the slope of sin(x²) yourself.',
    related: ['derivatives', 'gradient-descent', 'limits'] },
  { slug: 'fundamental-theorem', kind: 'theory', hook: 'How one subtraction does the work of a thousand rectangles', tagline: 'The area under a curve grows exactly as fast as the curve is high, so an area is the change in any function with that slope.', name: 'The fundamental theorem of calculus', status: 'live', topic: 'Calculus', level: 'Curious', color: '#047857', series: CALC, previewFile: true,
    idea: 'The area so far under a curve has the curve’s height as its slope, so the area from a to b is F(b) − F(a) for any F with that slope.',
    blurb: 'Sweep out the area under a bath’s flow, a parabola or a bell curve, squeeze a thin sliver between two boxes to see why the area grows as fast as the curve is high, and check a thousand rectangles against one subtraction.',
    related: ['derivatives', 'riemann-sums', 'limits', 'taylor-series'] },
  { slug: 'exponential-growth', kind: 'theory', hook: 'Why 100% interest, paid every instant, makes you only 2.718 times richer', tagline: 'The more there is, the faster it grows, and one number, e, sits behind all growth of that kind.', name: 'e and exponential growth', status: 'live', topic: 'Calculus', level: 'Starter', color: '#ea580c', series: CALC, previewFile: true,
    idea: 'Exponential growth is growth in proportion to what is already there. Pay 100% interest in ever smaller pieces and £1 settles on £2.71828…, the number e, and eˣ is the one curve whose slope equals its height.',
    blurb: 'Pay interest yearly, monthly, daily or every instant and watch the total settle on e, then see why the slope of eˣ equals its height, where the rule of 70 comes from, and why this growth beats any power in the end.',
    related: ['derivatives', 'taylor-series', 'limits', 'differential-equations'] },
  { slug: 'differential-equations', kind: 'theory', hook: 'How a cup of coffee knows how fast to cool', tagline: 'It only obeys one rule: the hotter it is than the room, the faster it cools. Follow the rule step by step and its whole future appears.', name: 'Differential equations', status: 'live', topic: 'Calculus', level: 'Curious', color: '#1e40af', series: CALC, previewFile: true,
    idea: 'A differential equation gives the rate of change of a quantity from its value now; a solution is a whole curve that obeys it, and a starting value picks which one.',
    blurb: 'See a rule as a field of slope marks, drag a start and watch its curve thread through, follow it by hand with Euler’s small steps, and find where coffee, bacteria and fish settle.',
    related: ['exponential-growth', 'derivatives', 'chaos', 'orbits'] },
  { slug: 'brachistochrone', kind: 'application', hook: 'The fastest slide is not the straight one', tagline: 'Drop steeply first, then coast: the curve that beats the straight line every time.', name: 'The brachistochrone', status: 'live', topic: 'Calculus', level: 'Curious', color: '#0e7490', series: CALC, previewFile: true,
    idea: 'The quickest path between two points under gravity is a cycloid, found by comparing whole paths, not points.',
    blurb: 'Race balls down a straight line, a circle arc and a cycloid, draw your own track, and see why the curve that drops first wins.',
    related: ['derivatives', 'orbits'] },
  { slug: 'chaos', kind: 'application', title: 'The butterfly effect', hook: 'Why the weather forecast stops at ten days', tagline: 'Two almost identical starts, two completely different futures. Deterministic, yet unpredictable.', name: 'Chaos and the butterfly effect', status: 'live', topic: 'Dynamics', level: 'Curious', color: '#7c2d12', previewFile: true,
    idea: 'Simple rules can amplify a tiny difference until the future is unknowable in practice.',
    blurb: 'Start two points a millionth apart on Lorenz\u2019s butterfly, watch the gap double and double, and see why forecasts have a horizon.', related: ['three-body-problem', 'derivatives'] },
  { slug: 'three-body-problem', kind: 'application', title: 'The three-body problem', hook: 'Why three planets can\u2019t be predicted forever', tagline: 'Two bodies dance in ellipses. Add a third and the dance turns to chaos.', name: 'The three-body problem', status: 'live', topic: 'Gravity and space', level: 'Curious', color: '#1d4ed8', previewFile: true,
    idea: 'Gravity between three bodies has no formula for the future; only step-by-step computation, and tiny errors grow.',
    blurb: 'Drag three suns, watch the figure eight and the Pythagorean problem, and see two starts a millionth apart drift away from each other.',
    related: ['orbits', 'chaos'] },
  { slug: 'topology', kind: 'application', hook: 'Why a coffee cup is a doughnut', tagline: 'Stretch, bend and squeeze all you like, never tear or glue: only the holes count.', name: 'Topology', status: 'live', topic: 'Shapes', level: 'Starter', color: '#15803d', previewFile: true,
    idea: 'Shapes that can be deformed into each other without tearing are the same; the number of holes tells them apart.',
    blurb: 'Morph a doughnut into a mug, pull a rubber sheet about, then cut it and punch holes, and watch V − E + F count the holes.',
    related: ['linear-transformations', 'fourth-dimension'] },
  { slug: 'fourth-dimension', kind: 'application', title: 'The fourth dimension', hook: 'What a four-dimensional cube looks like from here', tagline: 'A cube\u2019s shadow is flat. A tesseract\u2019s shadow is a cube. Turn it and watch the shadow change.', name: 'Four-dimensional geometry', status: 'live', topic: 'Geometry', level: 'Curious', color: '#6d28d9', previewFile: true,
    idea: 'A fourth direction at right angles to all three; we see it only as projections that shift as it turns.',
    blurb: 'Turn a tesseract through the fourth direction, build it from a point by dragging copies, and see why its shadow is a cube inside a cube.', related: ['linear-transformations', 'topology'] },
  { slug: 'double-slit', kind: 'application', title: 'The double-slit experiment', hook: 'Why one electron goes through both slits', tagline: 'Fire them one at a time and the stripes still build up. Look which slit, and they vanish.', name: 'The double-slit experiment', status: 'live', topic: 'Quantum', level: 'Curious', color: '#be185d', previewFile: true,
    idea: 'Add the two paths\u2019 amplitudes before squaring; the cross term is the interference pattern.', related: ['superposition', 'fourier-series'] },
  // NCERT Class 10: a hub page (hub: true, so it is not a card among the single pages) and four lessons
  { slug: 'ncert-10', hub: true, kind: 'lesson', title: 'NCERT Class 10', hook: 'Four chapters you can poke at until they make sense', tagline: 'Play with the idea first, then scroll to see it worked out, then come back tomorrow and see what stuck.', name: 'NCERT Class 10', status: 'live', topic: 'NCERT', level: 'Class 10', color: '#0f766e', previewFile: true,
    idea: 'Electricity, Life Processes, Nationalism in India and Print Culture as interactive lessons with quick recall questions that come back after 1, 3 and 7 days.',
    related: ['ncert-10/science/electricity', 'ncert-10/science/life-processes', 'ncert-10/social-studies/nationalism-in-india', 'ncert-10/social-studies/print-culture'] },
  { slug: 'ncert-10/science/electricity', kind: 'lesson', hook: 'Why one dead bulb does not black out your whole house', tagline: 'Push, flow and squeeze: three quantities, one rule, and every circuit in your home follows from it.', name: 'Electricity', status: 'live', topic: 'Science', level: 'Class 10', color: '#b45309', series: NCERT, previewFile: true,
    idea: 'Voltage pushes, resistance squeezes, current is what flows: V = I·R, and from it series and parallel circuits, heating and the electricity bill.',
    blurb: 'Turn up a pump and a battery side by side, plot your own V–I graph, build series and parallel circuits with live meters, then wire a three-room house, pick its fuse and read its bill.',
    related: ['ncert-10', 'ncert-10/science/life-processes', 'derivatives'] },
  { slug: 'ncert-10/science/life-processes', kind: 'lesson', hook: 'What your body is doing right now to keep you alive', tagline: 'Get fuel in, carry it round, burn it for energy, throw the waste out. Four jobs, one loop, in you and in a leaf.', name: 'Life Processes', status: 'live', topic: 'Science', level: 'Class 10', color: '#15803d', series: NCERT, previewFile: true,
    idea: 'Nutrition, transportation, respiration and excretion are one loop: each hands its output to the next.',
    blurb: 'Feed a leaf light and air, walk a bite of food down the gut choosing each enzyme, send glucose down three paths, steer one red blood cell round both loops of the heart and run a nephron by hand.',
    related: ['ncert-10', 'ncert-10/science/electricity', 'exponential-growth'] },
  { slug: 'ncert-10/social-studies/nationalism-in-india', kind: 'lesson', hook: 'Why a pinch of salt shook an empire', tagline: 'Peasants, plantation workers, students and mill owners all shouted Swaraj, and each meant something different by it.', name: 'Nationalism in India', status: 'live', topic: 'History', level: 'Class 10', color: '#c2410c', series: NCERT, previewFile: true,
    idea: 'Between 1914 and 1934 very different groups joined one movement for their own reasons, and that is both its strength and its limits.',
    blurb: 'Drag through the war years and watch the pressure build, live four lives through Non-Cooperation, Chauri Chaura, Dandi and the Gandhi–Irwin Pact, read the symbols that made a nation, and rebuild the chains of cause and effect.',
    related: ['ncert-10', 'ncert-10/social-studies/print-culture', 'nash-equilibrium'] },
  { slug: 'ncert-10/social-studies/print-culture', kind: 'lesson', hook: 'What happens when anyone can publish', tagline: 'A cheap new way to copy words: new readers, new arguments, and rulers reaching for the censor. It happened long before the internet.', name: 'Print Culture and the Modern World', status: 'live', topic: 'History', level: 'Class 10', color: '#6d28d9', series: NCERT, previewFile: true,
    idea: 'Each jump in printing made words cheaper, gave new people a voice and frightened whoever had controlled the old words.',
    blurb: 'Copy a line by hand, stamp a woodblock and set movable type while the cost of a book falls, track who gained a voice and who feared it across East Asia, Europe and India, then argue both sides of the 1878 Vernacular Press Act.',
    related: ['ncert-10', 'ncert-10/social-studies/nationalism-in-india', 'sampling'] },
];
export const bySlug = Object.fromEntries(CONCEPTS.map(c => [c.slug, c]));

// fade sections in as they come into view
const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }, { threshold: 0.1 });
for (const el of document.querySelectorAll('.reveal')) io.observe(el);

const slug = document.body.dataset.concept, me = bySlug[slug];
// the way back to the site's top folder: one "../" per part of the slug (ncert-10/science/electricity is three deep)
const ROOT = slug ? '../'.repeat(slug.split('/').length) : '';
if (me) {
  document.documentElement.style.setProperty('--accent', me.color);
  // the top bar
  const bar = document.createElement('div');
  bar.className = 'topbar';
  bar.innerHTML = `<a class="brand" href="${ROOT}"><span class="logo" aria-hidden="true"></span>Lilavati</a><nav class="toc" aria-label="On this page"></nav><a class="gh" href="https://github.com/sarathsp06/lilavati" target="_blank" rel="noopener" title="Source code on GitHub" aria-label="Source code on GitHub"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg></a>`;
  document.body.prepend(bar);
  // chips under the name
  const h1 = document.querySelector('#hero h1');
  const part = me.series ? `<span class="chip">${me.series.name} · ${me.series.slugs.indexOf(slug) + 1} of ${me.series.slugs.length}</span>` : '';
  h1.insertAdjacentHTML('beforebegin', `<p class="chips">${me.title ? '' : `<span class="chip concept">${me.name}</span>`}<span class="chip">${me.topic}</span>${part}<span class="chip">${me.level}</span></p>`);
  // "On this page", with the current section marked while scrolling
  const toc = bar.querySelector('.toc'), secs = [...document.querySelectorAll('section[data-label]')];
  for (const s of secs) toc.insertAdjacentHTML('beforeend', `<a href="#${s.id}">${s.dataset.label}</a>`);
  // the current section is the last one whose top has passed a third of the way down the screen
  let shown = null;
  const mark = () => {
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top < innerHeight / 3) cur = s;
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) cur = secs[secs.length - 1];
    for (const a of toc.children) a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id);
    // on a narrow bar the links scroll sideways: keep the current one in view
    if (cur !== shown) { shown = cur; const on = toc.querySelector('a.on'); if (on) toc.scrollLeft = on.offsetLeft - toc.offsetLeft - (toc.clientWidth - on.offsetWidth) / 2; }
  };
  addEventListener('scroll', mark, { passive: true }); mark();
  // Next: the related concepts
  const next = document.getElementById('next');
  // a chapter page links back and forward along its chapter
  if (next && me.series) {
    const k = me.series.slugs.indexOf(slug), prev = bySlug[me.series.slugs[k - 1]], after = bySlug[me.series.slugs[k + 1]];
    next.insertAdjacentHTML('beforebegin', `<nav class="series" aria-label="${me.series.name}">${prev ? `<a href="${ROOT}${prev.slug}/">← ${k}. ${prev.name}</a>` : `<span class="muted">${me.series.name}: start</span>`}${after ? `<a href="${ROOT}${after.slug}/">${k + 2}. ${after.name} →</a>` : `<span class="muted">End of ${me.series.name}</span>`}</nav>`);
  }
  if (next) {
    next.innerHTML = `<h2>Next</h2><div class="cards small">${me.related.map(r => bySlug[r]).filter(Boolean).map(card).join('')}</div>`;
  }
}

// a concept as a card (home page and Next)
export function card(c) {
  const live = c.status === 'live';
  return `<${live ? 'a' : 'div'} class="ccard${live ? '' : ' soon'}" ${live ? `href="${ROOT}${c.slug}/"` : ''} style="--accent:${c.color}">
    ${live && !slug ? `<canvas class="preview" data-preview="${c.slug}" width="560" height="260" aria-hidden="true"></canvas>` : ''}
    <div class="body">${c.series ? `<span class="num">Part ${c.series.slugs.indexOf(c.slug) + 1}</span>` : ''}<p class="chips"><span class="chip">${c.topic}</span>${live ? '' : '<span class="chip">Coming soon</span>'}</p>
    <h3>${c.title || c.hook || c.name}</h3>${c.title ? `<p class="chook">${c.hook}</p>` : c.hook ? `<p class="cname">${c.name}</p>` : ''}<p>${c.tagline || c.idea}</p>${live && c.blurb ? `<p class="muted">${c.blurb}</p>` : ''}${live ? '<span class="go">Open →</span>' : ''}</div></${live ? 'a' : 'div'}>`;
}

// Together: invite people to explore a page with you (together/index.js)
import('./together/index.js').catch(e => console.warn('[together] not available', e));

// Share: the phone's or browser's own share sheet where there is one, else copy the link. Always the plain
// page address, never a Together invite (?join=…).
{
  const spot = document.querySelector('.topbar a.gh') || document.querySelector('.home-nav .navlinks a.gh');
  if (spot) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'share-btn'; b.title = 'Share this page'; b.setAttribute('aria-label', 'Share this page');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg><span>Share</span>';
    b.addEventListener('click', async () => {
      const url = document.querySelector('link[rel=canonical]')?.href || location.origin + location.pathname;
      const title = document.title.replace(/ · Lilavati$/, ''), text = document.querySelector('meta[name=description]')?.content || '';
      if (navigator.share) { try { await navigator.share({ title, text, url }); } catch { /* the person closed the sheet */ } return; }
      try { await navigator.clipboard.writeText(url); b.querySelector('span').textContent = 'Link copied'; setTimeout(() => { b.querySelector('span').textContent = 'Share'; }, 1800); } catch { prompt('Copy this link:', url); }
    });
    spot.before(b);
  }
}
