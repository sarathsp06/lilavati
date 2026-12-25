# Working on Lilavati

Notes for anyone (person or AI agent) adding to or changing this site.

- **What it is:** small interactive maths pages at https://lilavati.pages.dev. The maths is in Rust
  (`src/`, built to WebAssembly with `./build.sh`); the pages are plain HTML and JavaScript in `web/`.
- **Writing a concept page:** follow [docs/CONCEPT_PAGE.md](docs/CONCEPT_PAGE.md). Every page has the same
  sections in the same order (Play, Try this, Step by step, In symbols, Where you meet it, Fun facts,
  Common mix-ups, Read more, Next); start from [docs/concept-template.html](docs/concept-template.html).
  This structure is for authors only; the home page does not explain it to visitors.
- **Two kinds of page (the person's decision, 2026-12-02):** every concept has a `kind` in `web/concepts.js`.
  `application` pages are about something done with maths (drawing with circles, sunflowers, Monty Hall): the reader
  came for the thing, so the moving picture leads and heavy machinery goes in a closed **Going further** block.
  `theory` pages are about the maths itself (matrices, eigenvectors, derivatives, Pythagoras: people know
  a² + b² = c² but not why): the question and the derivation lead, every symbol explained where it first appears.
  Decide the kind before writing a page; see docs/CONCEPT_PAGE.md.
- **Explanations are visual derivations (the person's rule, 2026-11-25):** every Step by step figure must
  show *how* a result is obtained, not just the result. If a step produces a number or a formula, its figure
  derives it on screen: the intermediate quantities drawn and, where it helps, animated (for example the
  Fourier page scans a test wave across the signal, fills the product green/red and lets the running total
  arrive at the coefficient). A bar chart of the answers or a finished picture alone is not an explanation.
  Figures follow what the reader set up above, and offer a small control (pick k, pick a case) when a
  derivation has cases.
- **Say what the concept is (the person's rule, 2026-11-25):** right after the heading, every page has a short
  **What it is** block (`id="what"`) that defines the concept itself in plain words, at a high level, and says
  how the page's example is an instance of it. The demo never replaces the definition: the Fourier page must say
  what a Fourier series is, not only draw with circles.
- **Show the bare concept before the application (the person's rule, 2026-11-26):** when the page's main demo is an
  application of the concept (drawing with circles is an application of Fourier series), the reader must first
  see the concept itself on its simplest example. Right after "What it is", add a small **The idea** section
  (`id="idea"`, `data-label="The idea"`): one interactive figure of the plainest case (for Fourier, a square wave
  built from sine waves), with the formula written out with its actual numbers and one line leading into the main
  demo. Pages whose demo already is the plain concept don't need it. "What it is" itself stays short and plain:
  one sentence, then a few bullets for the parts, not one dense paragraph.
- **Symbols the reader can read (same rule):** the first use of every symbol says what it is; products are written
  so they cannot be misread (`cos(3·t)`, read "three times t", never a bare `3t` that could be "the third t");
  subscripts and indices are explained; every formula has a one-line plain reading under it. See docs/CONCEPT_PAGE.md.
- **Words on the site:** call it Lilavati; don't call pages "toys" in visible text. Keep visible text plain;
  prefer a simple readout or nothing over a busy strip that is hard to read.
- **Headings (the person's choice, 2026-11-25, revised 2026-11-26):** each page's big heading is a real-world hook, a short
  question or claim from everyday life ("Why the space station never falls down"), with a one-line tagline under
  it. The concept name stays in the URL, the page title and a chip above the heading. Set `hook` and `tagline`
  in `web/concepts.js`. **Exception, by popularity:** when the concept's own name is widely known (the butterfly
  effect, the three-body problem, Monty Hall, Nash equilibrium, the double-slit experiment, the fourth dimension),
  set `title` in `web/concepts.js` as well: the page's h1 and home card show that name, and the hook sits under it
  as `<p class="hook">` (home: `.chook`). Keep `<title>` as "Name · hook · Lilavati".
- **README:** don't list concepts in README.md; the site is the list. Registering a page in `web/concepts.js` is enough.
- **Naming:** pages are named after the concept (Fourier series, Derivatives and integrals), not the
  example used to show it.
- **Phones:** controls that change the picture sit right next to it; on phones the picture and its key
  controls stay at the top of the screen while the rest scrolls.
- **Registering a page:** add it to `web/concepts.js` (single concepts or a chapter `series`); the home
  page cards, top bar and previous/next links are built from that list. A page's animated home-page card
  lives in `web/<slug>/preview.js` (default export `(c, w, h, sec) => void`, a 560×260 canvas 2D context)
  with `previewFile: true` on its entry; page-specific styles go in `web/<slug>/page.css`, linked from the
  page, so pages never edit `web/home.js` or `web/style.css`.
- **The home page holds still (the person's rule, 2026-11-28):** nothing animates while the home page scrolls. Each card's
  `preview.js` is drawn once as a still picture (at 3.3 s into its animation, so make that moment show the idea) and
  plays only while a mouse rests on the card; the hero is drawn finished. Don't add scroll-driven or always-running
  animation to the home page.
- **Pictures scroll the page (the person's report, 2026-11-29):** on phones a swipe that starts on a canvas must scroll
  the page. Canvases default to the browser's normal touch handling; only a canvas you draw on or drag sets
  `touch-action` in its page.css (`pan-y` when sideways drags are enough, `none` to draw). Nothing slides or fades
  in while you scroll.
- **Planned concepts (the person's list, 2026-11-25):** the `soon` entries in `web/concepts.js` are the
  queue, in the person's order: Monty Hall, brachistochrone, chaos, three-body, topology, fourth dimension,
  double slit, then Riemann sums and Taylor series. Polygon meshes was added on request (2026-11-28).
- **Together (shared sessions, 2026-11-25):** people can invite others with a link and explore a page together
  (chat, and one person's changes show for everyone). Every page must work with it; see
  [docs/TOGETHER.md](docs/TOGETHER.md). Controls in `<main>` and its buttons are shared automatically. State
  that lives only in JavaScript (dragged points, drawings, simulations) must be handed over with
  `share(get, set)` from `web/together/share.js` at the end of `app.js`; a page with nothing beyond its
  controls still calls `share()`. Validate what `set` receives (it comes from other browsers; `nums()` helps).
  Mark controls that must stay personal (copy buttons, sound, a playback clock) with `data-local`. Pages
  where people act separately (a game with hidden guesses) use `room` from the same file instead.
- **Link previews (the person's request, 2026-11-26):** every live page and the home page carry Open Graph and
  Twitter tags (title, description, canonical URL, site name, a 1200×630 picture in `web/og/`) between
  `<!-- share -->` markers. `./build.sh` regenerates them from `web/concepts.js` with `tools/og.mjs` and
  `tests/share.test.mjs` fails the build if any are missing, so a new page gets them by being built.
- **NCERT Class 10 (the person's brief, 2026-12-25):** a track of lessons from the Class 10 textbooks lives in
  `web/ncert-10/`: a hub (`web/ncert-10/index.html`) and lessons at `web/ncert-10/<subject>/<chapter>/`, registered in
  `web/concepts.js` with `kind: 'lesson'` and a slug that is the folder path (`ncert-10/science/electricity`). These
  pages do NOT use the Play / Try this / Step by step sections. A lesson is: hero, a short **What it is** overview,
  then four or five numbered parts (`<section id="seg1" data-label="…">`), each opening with something to move, and
  an ending with questions from memory and the exit ticket. The shared pieces are in `web/ncert-10/kit.js` and
  `kit.css` (Novice / Confident hints, low-stakes checks, pause and predict, worked → completion → independent
  problems, cards into slots, labels on a picture, exit ticket, the recall questions that return after 1, 3 and 7
  days); use them instead of writing new ones, and give each lesson a `bank.js` of recall questions. Rules for a
  lesson: at most two or three new things per part and under 60 words beside an active picture; labels on the picture,
  not in a legend; one colour means one quantity for the whole lesson; nothing decorative; checks never show a score
  or a red "wrong"; a learner's answers and progress stay in `localStorage` and are `data-local`. Everything else in
  this file still applies (plain words, phones, Together, link previews, no scroll-driven animation, facts checked
  against the NCERT text).
- **Learning pieces (the person's go-ahead, 2026-12-25):** every concept page asks for a guess before each "Try
  this", has a **Your turn** section and a **Before you go** exit ticket, and a `bank.js` of recall questions that the
  home page brings back after 1, 3 and 7 days. The pieces are in `web/learn/`; see "Learning pieces" in
  docs/CONCEPT_PAGE.md and copy the chain rule page.
- **Checks:** `./build.sh` runs `cargo test` for the maths and `node --test tests/*.test.mjs` for Together; open every changed page in a browser at desktop and phone
  width before deploying. Deploy steps are in [docs/DEPLOY.md](docs/DEPLOY.md).
