# The shape of a concept page

Every concept on Lilavati is one page, named after the **concept** (Fourier series, Derivatives and
integrals), never after the example used to show it (circles, distance and velocity). The example is
how we teach it; the concept is what the reader learns and what they would search for.

## Two kinds of page: who is reading? (the person's decision, 2026-12-02)

People come to a page for one of two reasons, and the page is shaped for that reader. Set `kind` in
`web/concepts.js` and write the page to match.

| | `kind: 'application'`: something done with maths | `kind: 'theory'`: the maths itself |
|---|---|---|
| The reader came for | the thing: drawing with circles, a sunflower, a game show, an orbit | the idea: what a matrix does, what an eigenvector is, why a² + b² = c² |
| Examples | Fourier series, golden ratio, Monty Hall, brachistochrone, orbits, chaos | the linear algebra chapter, derivatives, Taylor series, Pythagoras, Bayes |
| The page leads with | a big picture that is already moving, which the reader wants to play with | the question the concept answers, then the concept on its plainest case |
| Step by step answers | "how does the trick work?": plain, picture-led steps that use only the maths the trick needs | "why is it true?": a derivation built on screen from the reader's own numbers |
| Heavy machinery | algorithms, complex numbers, matrix tricks go in an optional **Going further** block at the end of Step by step (`<details class="deeper">`, closed by default), never in the main line | central, but each new symbol is explained where it first appears, and the page says which earlier pages it builds on |
| A good result | the reader could explain the trick to a friend | the reader could work it out, or predict it, themselves |

Both kinds keep every section below. What changes is the emphasis and the order of difficulty.

**Example inputs for theory figures.** A derivation drawn from the reader's input must still show something. When
the input makes it empty (a Taylor series of sin at 0, where half the terms are 0; a matrix that barely turns),
draw the step from a good example instead and say so in one line ("with your sin at 0 these terms vanish, so this
figure uses eˣ").

**Figures readable by a newcomer, on a phone.** Figure text is readable at 390 px wide (`web/fig.js`, loaded first
on every page, raises tiny canvas fonts and keeps labels inside the canvas; still place labels clear of lines and
of each other). One colour means one thing on a page. Axes have labels and units. An animation that loops holds
its final frame for a moment before it starts again.

Each page has the same sections, in the same order, with the same ids. `web/concepts.js` reads them
to build the "On this page" bar, so a section only shows up there if it follows this table.

| # | Section | id | What goes in it | Size |
|---|---|---|---|---|
| 1 | **Hero** | `hero` | A real-world heading (h1, the `hook` in `concepts.js`), e.g. "How noise-cancelling headphones make silence", then a one-line tagline (`.idea`, the `tagline`), then two or three sentences of what you can do here. The concept name, topic and level appear as chips above the heading (from `concepts.js`). If the concept's name is itself well known, set `title`: the h1 is that name and the hook follows as `<p class="hook">` (see AGENTS.md). | 3 sentences |
| 1b | **What it is** | `what` | Three to five plain sentences that define the concept itself, at a high level, before any demo: what it is, what question it answers, and how the example on this page is an instance of it ("A Fourier series writes any repeating curve as a sum of simple waves. Here the curve is the outline you draw, and the waves become spinning circles"). A reader who only reads this block should be able to say what the concept is. | 3–5 sentences |
| 2 | **Play** | `play` | The interactive toy: the thing to poke at. Starts already showing something alive (a preset), never a blank canvas. | — |
| 3 | **Try this** | `try` | Three to five small experiments, each "do X, notice Y". Each one makes one point of the concept visible. Buttons may set the toy up. | 3–5 items |
| 4 | **Step by step** | `steps` | Four to seven numbered steps from the reader's own input to the idea. Each step: a short heading that states the point, two short paragraphs, and a figure drawn **from what the reader set up above**, so the walk-through follows the reader. **Each figure derives its result visually**: show the intermediate quantities and how they combine into the number or formula (animate the process where it helps), never only the final answer. | 4–7 steps |
| 4b | **Your turn** | `practice` | The reader does what the steps showed. On a theory page: one problem three times with `fadedProblem` (worked, then half done for the reader to finish, then on their own), numbers from the Rust maths, plus the Novice / Confident switch. On an application page where there is nothing to calculate: two or three `lowStakesCheck` questions that make the reader use the idea on a new case. Never scored. | 1 problem × 3 stages, or 2–3 checks |
| 5 | **In symbols** | `symbols` | The formulas, each with a one-line reading in plain words underneath. Only notation the steps already explained. | 2–4 formulas |
| 6 | **Where you meet it** | `uses` | Real places the concept is at work: things the reader already uses or has felt. | 3–6 items |
| 7 | **Fun facts** | `facts` | History, records and surprises. Each one true and checkable, with a name, a date or a number. | 4–6 cards |
| 8 | **Common mix-ups** | `mixups` | Mistakes people really make: "It's not X; it's Y" with one line of why. | 2–4 items |
| 9 | **Read more** (optional) | `read` | Sources to go deeper: lecture notes, books, papers, each with one line on what it adds. Check every link opens. | 3–5 links |
| 9b | **Before you go** | `exit` | The exit ticket (`exitTicket(host, BANK)`): how well could you explain this, and which part to be asked about next. It plans the recall questions that come back on the home page after 1, 3 and 7 days. | — |
| 10 | **Next** | `next` | Related concepts. Generated by `concepts.js` from the `related` list; do not write by hand. | — |

## Learning pieces (the person's go-ahead, 2026-12-25)

Shared code in `web/learn/learn.js` (styles in `web/learn/learn.css`, linked from the page before `page.css`). Every
concept page uses four of them; the chain rule page is the model.

- **A guess before each "Try this"** (`predictGate`): the "notice…" text and the button stay hidden until the reader
  picks an answer or presses "Just show me". Ask for the outcome, not for a definition. Every option carries the
  reason it is right or not.
- **Your turn** (`practice`, above) and **Before you go** (`exit`, above).
- **`bank.js`** next to the page: at least 12 recall questions in 3 to 6 parts (`subs`), 3 or 4 options each, exactly
  one right, a reason on every option, answerable from memory in a few seconds. A chapter page also gives
  `mix`: two short situations that do not name the idea, for the mixed set at the end of the chapter (`synthesis`).
  `tests/learn.test.mjs` checks every bank.
- For a picture with sliders, `guessFirst` keeps the controls and the giveaway text waiting for a guess; the reader then
  finds the answer by dragging (the Electricity lesson uses it).
- Number answers: give a step `slips: [[the wrong number, what it means], …]` for the likely mistakes. Without them the
  reader is told whether the answer is too big, too small or a power of ten off. `onStep` with `noteStep` lets the exit
  ticket suggest the part missed most.
- Checks give the reason straight away and never a score. Nothing says "wrong": the pieces say "Not yet" or "Not
  quite". Do not tell readers things about their brain.
- A reader's answers stay in `localStorage` and are not shared in a Together session (the pieces mark themselves
  `data-local`).

## Symbols the reader can read

Every formula must be readable without guessing. The first time a symbol appears, say what it is ("t is how far round the
outline you are, from 0 to 2π"). Write products explicitly: `cos(3·t)` or `cos(3t)` with the reading "three times t" (never
leave `3t` to be guessed as "the third t"), and say what a subscript or index means ("aₖ: the amount of wave number k"). Each
formula in **In symbols** has a one-line reading in plain words underneath, and the **Step by step** figures label the
quantities with the same names the formulas use.

## Chapters

A concept can belong to a chapter (a `series` in `web/concepts.js`, for example *Linear algebra for AI*). Its pages then
show "Part n of m", link to the previous and next part, and appear together on the home page. The linear
algebra pages share `web/la.js`: a coordinate plane, draggable arrows, a matrix editor and the presets.

## Markup

```html
<body data-concept="fourier-series">
  <header id="hero" class="hero"> <h1>…</h1> <p class="idea">…</p> <p>…</p> </header>
  <section id="what" data-label="What it is" class="block what"> <h2>What a … is</h2> <p>…</p> </section>
  <section id="play" data-label="Play"> … the toy … </section>
  <section id="try" data-label="Try this" class="block reveal"> <h2>Try this</h2> <ol class="try"> <li><strong>Do</strong> … <span>Notice …</span></li> </ol> </section>
  <section id="steps" data-label="Step by step" class="block"> <h2>…</h2> <div class="step reveal"> <div><h3><span class="num">1</span>…</h3> <p>…</p></div> <figure>…</figure> </div> </section>
  <section id="symbols" data-label="In symbols" class="block reveal"> <div class="symbols"> <div><code class="formula">…</code><p>…</p></div> </div> </section>
  <section id="uses" data-label="Where you meet it" class="block reveal"> <ul class="uses"> <li><strong>…</strong> …</li> </ul> </section>
  <section id="facts" data-label="Fun facts" class="block reveal"> <div class="facts"> <article><h4>…</h4><p>…</p></article> </div> </section>
  <section id="mixups" data-label="Common mix-ups" class="block reveal"> <ul class="mixups"> <li><strong>Not:</strong> … <strong>But:</strong> …</li> </ul> </section>
  <section id="next" data-label="Next" class="block"></section>
  <script type="module" src="../concepts.js"></script>
</body>
```

## Adding a concept

1. Add it to `CONCEPTS` in `web/concepts.js` (slug, name, idea, topic, level, colour, related). With
   `status: 'soon'` it shows on the home page as coming next.
2. Maths in `src/<module>.rs` with tests; pages import `../pkg/lilavati.js`.
3. Copy `docs/concept-template.html` to `web/<slug>/index.html` and fill in every section.
4. End `app.js` with `share(...)` from `web/together/share.js`, so people exploring together see the same
   picture ([TOGETHER.md](TOGETHER.md)); mark personal controls `data-local`.
5. Set `status: 'live'`, and add a small `preview(canvas, t)` drawing for the home page card.

## Voice

Plain words, short sentences, the reader as "you". Name the thing before the symbol. Numbers with units.
