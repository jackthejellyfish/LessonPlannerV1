# Teacher Jack’s Lesson Planner — Project State

> Handover summary: what the app is, how it's built, the rules that keep it
> fast and stable, and how to change it. Current as of **v3.21 (2026-12-12)**, working towards prototype-v2
> (`prototype-v1` is the git tag for the version before it).
> The full design history (why things are the way they are, per-game deep
> dives, superseded decisions) is in
> [archive/PROJECT_STATE-history.md](archive/PROJECT_STATE-history.md). It is
> reference only: where it disagrees with this file, this file wins.

---

## 1. What it is

An interactive ESL lesson, run by a teacher on a classroom screen (projector
or large board). Students don't use their own devices. The teacher picks a
lesson, then steps through 34 stages: teaching first, then team games that
quiz the same language.

- **Fairer scores for teams of different sizes** (2026-12-12, "in some
  classes teams will have different numbers of members ... needs to be
  more fair and balanced"): every team row on a team screen has a
  **Players** stepper (1-30, default 4, kept for the session in
  `sessionStorage` 'tj-team-sizes', `js/fairTeams.js`). A smaller team's
  points are multiplied by biggest ÷ its size (4 v 3: ×1.33), shown as a
  "×1.33 points" tag on its card and a note under the teams; the turn
  result says "incl. +N team-size bonus". All-equal sizes change nothing.
  `readTeamsFromSetup` adds `size` / `boost`; `showTurnResultModal` adds
  the bonus (`fairPoints`); Quiz Show and Draw It! add their own points,
  so they call `fairPoints` themselves (Draw It! passes `fair:false` to
  the result modal). Sea Ladders has no stepper (a race, not points).
- **No character until picked** (2026-12-12): the character games' teams
  start like the colour picker, with a dashed "?" button; Start gives
  any team still without one the first free character
  (`registerTeamFiller` / `runTeamFiller` in `js/teamColorPicker.js`;
  `js/characterPicker.js`, Sea Ladders in `js/stages/sealadders.js`).
- **Who is playing?** (2026-12-12, redesigned "according to the new
  design patterns"): the game's picture and title in a header, the teams
  as raised cards in a grid on a white "Teams" card (each with its
  colour or character, name and Players stepper), Questions and Rounds
  cards side by side, then Back / Start (`js/gameIntro.js` teams view,
  `css/game-intro.css` "WHO IS PLAYING?").
- **Lesson picker**: the cards lost their sea characters (2026-12-12:
  "remove the characters ... aside from Jack the jellyfish"); each keeps
  its colour.
- **Word search: Super hard, and the same puzzle on every computer**
  (2026-12-12: "I printed it out on a different computer then used the
  classroom computer and the WS was different"). The level is
  remembered per computer and the puzzle number restarts at 1, so two
  computers could show different grids. The printout now says its level
  and puzzle number ("Medium · puzzle 3"), and the board has ‹ Puzzle N ›
  to go to it. **Super hard**: 15 x 15, every direction, the ten words
  plus six more (`WORDSEARCH_EXTRA`, `EXTRA_CONTENT` in
  `js/content/wordsearch.js`).
- **Jumbled questions** (2026-12-12, "some of the jumble questions are
  not jumbled and some questions still have the answers in them"): "Put
  the words in order" chips are shuffled by `jumbleChunks()` in
  `js/questionChoices.js`, seeded by the answer (always the same order,
  never the answer's order, a final ?/./! stays last). 33 Hoop Shot
  prompts that held their answer were rewritten with their own
  `choices`. `tests/question-banks.spec.js` checks both for every bank.
- **IELTS pages in the deck look** (2026-12-12, "super cluttered and so
  many colours ... redo the IELTS stuff according to the new design
  styles"): see the IELTS paragraph in section 3.
- **Any word** (2026-12-12, "an option for the sushi spell and deep sea
  spell where students spell any word not just the ones required"): a
  fourth choice on the spelling games' Words picker. No word is set:
  tap any letters (up to 10), then Check / Enter (Undo / Backspace
  takes one back). A real word (Word Shake's dictionary plus the
  lesson's word-search words) scores 1 a letter, +3 for a lesson word,
  once a turn; not a word −1. The scene keeps at least 3 vowels about
  (`js/spellGame.js`'s `freeLetter`).
- **One look across the pages** (2026-12-12, "apply new visual style for
  learn to aim too and other sections of the website so there is
  consistency ... still needs to be readable and not overwhelming"): the
  Aim page is a deck slide like Learn's (a coloured panel with a "Today's
  lesson" pill, the title, the objective and a sea character saying
  "Hello! Let's learn!", beside "You will say" with the three examples as
  white cards, each icon on a soft tile; the character goes by the
  lesson's place in `LESSONS`). Pages 3-14 get a deck header at load: a
  small pill naming the kind of page, the title, and a sea character
  with a one-line bubble, plus a faint wash in that character's colour
  (the IELTS pages get the title alone: `null` in `HEADS`) (`js/deckHead.js`
  `HEADS`, `initDeckHeads()` wraps each stage's `> h2`; `css/deck.css`;
  the colour is `--deck`, not `--c`, which other styles already use).
  Static: nothing animates after load. Add a new page to `HEADS`.
- **Printables** (2026-12-07, "a section with all of the printouts for
  that lesson"): the printer button in the top corner (every page of a
  lesson, not the lesson picker) opens a page listing all 13 handouts in
  lesson order, each with a Print button and "Open page". Print presses
  that page's own print button, so the printout is always the same one
  (`js/printables.js`; add a new handout to its `PRINTABLES` list).
- **Four games removed** (2026-12-08, prototype-v2: "remove these
  sections: star defender, billiards, jelly blaster, football"): their
  stage, script, styles, music and tests are gone, and the games after
  them moved up four places (Spin the Wheel is 16 ... Quiz Show 32). Their
  question banks STAY (`js/content/stage7-stardefender.js`,
  `stage10-billiards.js`, `stage11-neonarena.js`, `stage13-hoopshot.js`,
  now headed "QUESTION BANK"): every game borrows from all eight banks
  (`js/questionDeck.js`) and Zombie Dash asks them all, so a lesson still
  has its 120 game questions. The shared play-area frame (`.inv-play-area`,
  `.inv-canvas`) moved from Star Defender's CSS to `css/play-area.css`.
- **Pick a name** (2026-12-07, "separate wheel of names from wheel"):
  the person button in the top corner (next to the printer; every lesson
  page, hidden on the lesson picker and in a full-screen game) opens the
  name wheel over the page. Close, Escape or a click on the dark edge
  shuts it; one slice for each name (2026-12-08); it is no longer on
  Spin the Wheel's menu (`js/nameWheel.js`:
  `initNameWheelButton`, `openNameWheel`, `closeNameWheel`).
- **Printing** (2026-12-07 review): every printout defaults to A4 portrait
  with 10mm margins (`@page` in `css/print.css`; the Bingo and Gallery
  sheets set their own). Stage 2's rules print two to a row and fit one
  page; the "-ier" example reads "happy -> happier", not "happ". The
  worksheet's gaps are inline lines (no extra answer line), its name row
  is one line, and its answer key starts a new page headed "Teacher's
  answer key" (2 pages for students + 1 for the teacher), so a double-sided
  copy never shows the answers.
- **Small screens** (2026-12-07, "make sure it's properly responsive"): at
  900px wide or less, lesson pages scroll instead of being zoomed down
  (`js/pageFit.js` stops, `.stage-body > *{flex:none}` in `css/base.css`),
  and when a step would get under 30px the step bar scrolls sideways
  (`.steps-scroll`, set by `fitStepLabels()`), keeping the current step in
  view. Practice questions and the Picture Spinner stack in one column.
- **Game menus** show a one-line description of the game under its title
  (`TAGLINES` in `js/gameIntro.js`, keyed by the game's prefix; add one
  for a new game).
- **Begin turn buttons** (2026-12-07, "visual glitch on hover" in Sushi / Deep Sea Spell): every game's centred Begin turn button uses `translate:-50% -50%`, not `transform`, because the shared `.btn:hover` transform replaced the centring and the button jumped half its size away (onto the word picker). Centre any new button the same way.
- **Question pictures** (2026-12-07, "some of the questions to use the
  picture styling from the gallery walk ... all of the lessons"): a game
  question whose PROMPT names something `js/galleryArt.js` can draw (a
  horse, cake, umbrella, tooth...) or a feeling (tired, sick, scared...)
  shows it above the question, in the Gallery's style: one or two big
  things on a soft colour (`js/questionPictures.js`, no content per
  lesson; about 15-65% of a lesson's questions get one). Never a thing
  named in an option ("drink hot tea / eat ice cream" draws neither), and
  no faces for -ing words (boring, exciting: the -ed / -ing lesson asks
  exactly that). New words: add them to `WORDS` / `FEELINGS` there.

- **Branding:** "Teacher Jack’s Lesson Planner", with Jack the jellyfish
  (`img/jellyfish.svg`, also the favicon) on the lesson picker. Every
  lesson's tab title and print footer end in the brand name (`js/lessons.js`).

- **Live site:** `classroom-games-omega.vercel.app`. Pushing to `main` on
  GitHub (`jackthejellyfish/LessonPlannerV1`) auto-deploys on Vercel in about
  30 seconds.
- **Stack:** plain HTML, CSS and native ES modules. No framework, no build
  step, no runtime dependencies apart from Google Fonts. `package.json` exists
  only for the Playwright tests.
- **Hardware target:** weak classroom PCs driving large displays. Frame rate
  matters more than visual polish (see section 5).

### Lessons (15), from `js/lessons.js`

| id | Title |
|---|---|
| `comparatives` | Comparative Adjectives |
| `health` | Health: Should & Shouldn't |
| `comparatives-superlatives` | Comparatives & Superlatives |
| `will-wont` | Will & Won't |
| `present-perfect` | Present Perfect |
| `amusement-park` | At the Amusement Park (past simple + -ing/-ed adjectives) |
| `party-fun` | Party Fun: Who Will…? (will for plans: Wh- and Yes/No questions, short answers) |
| `at-school` | At School: I’ve Got… / I Want… (have got / has got and want / wants, from the Unit 2 textbook pages) |
| `months-weather` | Months, Weather and Seasons (in + month, on + date, ordinals, It’s + weather, the seasons) |
| `food-drink` | Food and Drink: Some and Any (countable / uncountable nouns, a / an, some / any, there is / are, ordering in a restaurant) |
| `at-the-buffet` | At the Buffet: How Did It Taste? (What did you have for…? I had…, How did it taste? It / They tasted…, taste words; Unit 3 textbook pages) |
| `at-the-market` | At the Market: Have You Got Any…? (have got / has got with some / any, Have you got any…? / Has he got any…? and short answers; Unit 3 textbook pages) |
| `misunderstood-animals` | Misunderstood Animals: It Must Have Been… (must / might / may / could have + past participle, infinitives with and without to, mis- / un- word building; snakes, wasps, cockroaches, vampire bats, the leopard seal) |
| `hello-abc` | Hello! ABC, 1 to 10 and Colours (Grade 1 first lesson: Hello / What’s your name? / My name is…, A is for apple, one to ten, red / yellow / green / blue; nearly every game question has its own picture) |
| `chores-1` | Chores Lesson 1 (have to / has to for after-school jobs: What do you have to do after school? I have to write an email. What does she have to do? She has to feed her dog; guitar lesson, dentist, email, dog, homework, plants; Unit 3 Lesson 1 textbook pages) |

### Stages (36), from `js/stepper.js` (numbered by stage; the track order since 2026-12-10 is the lesson pages 1-14, the word games 29, 30, 31, 39, 40, the single-player games 17, 19, 20, 22, 23, 42, then the team games 15, 16, 18, 21, 24-28, 43, 32 (Jelly Dance moved to the team games later on 2026-12-10); 33-38, 41 and 44-47 are the IELTS pages)

| # | Stage | Kind |
|---|---|---|
| 1 | Aim | Deck slide (2026-12-12): a coloured panel with the title, objective and a sea character, beside "You will say" and the 3 example sentences as cards with icons (`js/stages/stage1-aim.js`, `css/deck.css`) |
| 2 | Learn | The Learn deck (reworked 2026-12-11: "a super modern interactive set of slides ... really utilise the space ... use the games' character styles"): the four picture examples, then one rule a slide, each filling the page. A picture slide is the flashcard (gallery-style SVG, `galleryPicture()` from `js/content/learnPictures.js`) beside the sentence, whose key word is a "?" gap until tapped or Next. A rule slide is a coloured panel (the rule's name, its formula as tiles, a sea character with a speech bubble: Look at the pattern / Read it with me / Your turn) beside the examples as cards that appear one per Next. Next / → reveals the next thing, then the next slide; Back goes to the previous slide fully shown; the coloured dots jump. `state.learnStep` is how much of the slide is shown; `syncLearnStep()` toggles classes in place (`js/stages/stage2-rules.js`, `css/stage2-rules.css`) |
| 3 | Controlled | Multiple choice; a thin progress line, then a big timer and score centred above the question |
| 4 | Guided | Word-order sentence building, 20s a sentence (same practice bar). One word per chip; `alts` lists other right orders ("juice and soup"), since 2026-12-02. Controlled and Guided both end (since 2026-12-06) on a results screen like the game winners' one: stars, a headline, Jack dancing, stat tiles that count up (score, accuracy, best streak, timing), the questions to look at again, Try again / Next (`js/practiceResults.js`, `css/practice-results.css`) |
| 5 | Running dictation | How-to slide; **Print sentences** gives six big sentences on one A4 page to cut out; the teacher reveals them one by one so pairs can check (`js/stages/dictation.js`, content `js/content/dictation.js`) |
| 6 | Class survey | How-to slide with a filled-in example row; **Print survey** gives the handout (same questions, empty rows, no example) (`js/stages/survey.js`, content `js/content/survey.js`) |
| 7 | Reading | A reading matched to the lesson's level (2026-12-11: about 45 words for Grade 1, 100 for A1, 150-170 for A2, 250-300 for B1+; `readingLength()` sets `data-length` short / mid / long, and a long text sits in two columns) and six graded questions; tap a card once for the question, again for the answer. Prints: reading + answer sheet (2 pages, double-sided) and the six questions as cut-out strips (`js/stages/reading.js`, content `js/content/reading.js`) |
| 8 | Speaking dice | Six questions; click the small felt tray (left column) to roll a colour-per-face dice (one Web Animations hop-spin-land, ~0.8s, faces flick past on timers; the physics simulation was dropped 2026-12-02 as laggy); the question it lands on opens in the big card that fills most of the page, with phrases and a word bank; the six questions are a strip under it; the same number twice in a row crosses that question out. Tiles can be opened by hand too (`js/stages/dice.js`, content `js/content/dice.js`). Reworked 2026-12-02: question bigger, dice smaller, less repainting |
| 9 | Role-play | An information gap (added 2026-12-05): pairs get a Student A card and a Student B card, each holding what the other needs, so they have to ask and answer with the lesson's language, then do a last job together ("Choose one hotel. Say why"). The board shows the situation, both roles, a six-line model conversation (A left, B right) whose lines are covered until tapped, so the class can guess the next line, the job to finish together, and useful language. The cards are on paper only (on the board there'd be no gap). **Print role cards**: four cards on one A4 page (two pairs, A and B side by side), each with what you know, what to ask with a line to write the answer, and the job together (`js/stages/roleplay.js`, content `js/content/roleplay.js`, `css/roleplay.css`). 2026-12-07 ("role play printable cards are overlapping at the bottom"): an answer line sits BESIDE a short question and drops under a long one (five lines under five questions ran "Together" off the card); `full-regression` checks every lesson's cards fit, in print layout at the A4 width |
| 10 | Word search | Ten of the lesson's words hidden in a 12 x 12 grid (added 2026-12-05), across, down and diagonally, forwards only (backwards words are too hard for young classes). On the board a student drags across a word, or taps its first and last letter (the first one is marked); a found word gets a coloured band and is crossed off the list, a bar shows the progress, and with all ten found "All found! Well done!" takes the how-to's place. **Show answers** bands the rest; **‹ Puzzle N ›** goes to the next or last one (asking first if some are found; the printout names its level and number, so another computer can open the same grid). **Print puzzle**: the same grid on an A4 handout with the ten words to tick; **Print answers**: the teacher's key, every word banded. A puzzle comes from the lesson id and the puzzle number (`seededRandom`), so the board and every printed copy match, even after a refresh; a grid where the filler letters spell a word a second time is thrown away and built again (`js/wordsearchGrid.js`, no DOM; `js/stages/wordsearch.js`, content `js/content/wordsearch.js`, `css/wordsearch-bingo.css`) |
| 11 | Bingo | Added 2026-12-05, made simpler 2026-12-06 ("just a 3 x 3 grid, and the students write the words on their own card"). **Print blank cards**: four empty 3 x 3 cards to an A4 page. The board opens on the **word list**: twelve of the lesson's twenty answers, big, and the students copy any nine into their squares in any order. **Everyone ready? Start the game** switches to the caller: **First clue / Next clue** rolls in a numbered ball with a clue (a gapped sentence, a question or a definition, never the word itself), **Show answer** reveals it and crosses it off the list ("Clue k of 12"). Three in a row is BINGO, all nine a FULL HOUSE. **New game** picks another twelve words. Only the word crossed off just now pops (2026-12-06: the pop of every crossed word, re-run on each clue, poked past the list and flashed up a scrollbar) (`js/stages/bingo.js`, content `js/content/bingo.js`, `css/wordsearch-bingo.css`) |
| 12 | Picture Spinner | Class activity in pairs, with a paper handout (added 2026-12-06 as a board team game; made simple the same day: "the interactive page is overwhelming, strip it back ... just have the printout shown with the instructions, as students will work in pairs"). The teacher's paper spinner game: a circle of eight slices, six pictures with a word (`js/content/spinner.js`: a language frame, a note, a task and six `{ word, say, scene }` slices per lesson, scenes in the Gallery walk's shorthand; `say` is unused since the game went) and two "?" slices, with points 1-5 by the middle, and 6 on each "?" (2026-12-07: "make these 6"; they showed "?"). The board shows the handout's own spinner (white slices, a paperclip on a pencil drawn on it) as big as the page allows, with four steps for pairs and the language box (task, frame, note) beside it; nothing moves. **Print the spinner**: an A4 sheet like the teacher's own, title, frame box and note, a pencil-and-paperclip picture, the wheel, and two "Name:" points boxes with tally space (`js/stages/spinner.js`, `css/spinner.css`, print CSS in `css/print.css`; not a game, so not in `GAMES`) |
| 13 | Gallery walk | Six pictures, each with a question about it in the lesson's language (added 2026-12-04). **Print pictures**: one A4 page per picture and question, filling the page, to stick round the room; **Print answer sheets**: numbered 1-6 with lines, two to an A4 page (cut in half). Students walk round and write their answers; back at their seats the teacher opens each station on the board (picture, question, then the answer on a tap). Revealed answers stay revealed for the lesson. Since 2026-12-05 the board's cards start **covered** ("Find picture N on the wall!"), so the class has to explore the room: the teacher uncovers a card with a tap (a second tap opens it big), or all at once with **Show all** / **Hide all**; a station opened with Prev / Next or the dots is uncovered too (`state.galleryShown`). Pictures are SVG scenes drawn by `js/galleryArt.js` from `js/content/gallery.js` (`js/stages/gallery.js`, `css/gallery.css`). Since 2026-12-05 the six cards always fit the screen (pictures 4-6 used to drop under the footer at 1560x809, more with the answers showing): the two rows share the height left, and each picture shrinks (staying 4:3, cq units) to leave room for its whole question and answer. The one-station view (Check the answers) sizes its picture from its own cell the same way (2026-12-06: it was sized from the window height minus 300px and ran under the footer on a board) |
| 14 | Practice questions | The worksheet on the board: gap fill, unscramble and sentences side by side on one screen; tap a question (or a section's Show) to reveal its answer. Free writing is on the printed sheet only. Moved here, straight after the Gallery walk, on 2026-12-05 |
| 15 | Balloon Pop | Team game, canvas: balloons float up with buoyancy, sway and springy strings; tap to pop. Since 2026-12-04 the sky starts full and special kinds: Clock (+2 seconds) and Giant (3 taps, +5); the Ice balloon that slowed everything was removed 2026-12-06 ("it slows down the game"). Since 2026-12-05 (feedback: "how many players", "more balloons, faster", "a bomb with minus points"): the teacher picks **1-5 players** between turns (like Whack's lanes); each answers a question ("Player 2 of 3"), then **Get ready! / Go!** and they all pop together. Up to 16 balloons at once plus 3 per extra player (12 + 2 in lite), released faster with more players, and more of every special kind; they rise faster (`LIFT` 48 since 2026-12-06, "balloons need to be faster"; was 32, then 22). The bomb is a round black bomb with a lit fuse (no string), 3-5 a round plus one per extra player, **−3**. The ordinary balloons are drawn batched by colour (`drawPlainBalloons`): two fills a colour plus two for all the shines, so 28 balloons run faster than 16 did (41 fps at 6x throttle with 2 players, 35 with 5; was 36-38) |
| 16 | Spin the Wheel | Team game, answer first: a right answer earns a spin and the slice's points (a wrong one: no spin); pegs and a flapping pointer, two ★ bonus slices a game (Double / Triple / Steal). **Pick a name** is no longer here: it has its own button in the top corner (see section 1). |
| 17 | Fruit Ninja | Team game, canvas, five fruit (orange, berry, watermelon, banana, kiwi): throws come in patterns (a single, a scatter from different edges a beat apart, a fan, a crossfire, rain from the top), and each shape's start is picked to keep its path clear of the others (2026-12-02: "more random, more space"); bombs cost 5; a mega bomb halves the score; the blade never freezes. Since 2026-12-05 an **ice fruit** (a frosted square with a snowflake, +1, twice a round at random times) slows everything to 35% for 3.5 s, like Balloon Pop's freeze: a frosty edge shows while it lasts, and the throws, bombs and timings run on a slowed play clock. More hectic since 2026-12-06 ("more fruit, not all from the same place"): seven fruit (a green apple and a strawberry too), a throw every 0.33-0.57 s (was 0.56-0.92) from every edge, a Burst from all sides at once and a FRUIT FRENZY wave once a round, with the shapes in the air capped for weak PCs |
| 18 | Whack! (Whack-a-Jelly) | Team game, canvas: jellyfish pop out of a grid of reef holes, 1-5 lanes x 3 rows (teacher picks lanes between turns); every lane gets the same deal. One question per lane before each turn ("Lane 2 of 4"), then the team plays together. Creatures: jelly +1, golden +3, Zippy (pops up twice) +2, Shell (first tap knocks the shell off) +3, pufferfish −2 |
| 19 | Ninja Jump | Team game, canvas platformer, 8 levels (3 easy, 3 medium, 2 hard). The teacher picks the level and the time (10/15/20/30s) between turns; each lap of turns moves on a level; clearing it ends the turn. Moving platforms, fans (updrafts and side winds), springs; triple jump, speed boost and a golden shuriken (+3) at random spots each round. 12 levels since 2026-11-22, with environment themes (jungle, desert, snow, volcano). Teams pick a **ninja** (Red Dragon, Blue Shadow ... Black Panther) in place of a colour, since 2026-12-07 |
| 20 | Zombie Dash | Team game, canvas, top-down, for young classes: Pip collects sweets while goofy zombies shuffle after them; beach balls to kick (a fast one bonks a zombie, +2), Cure Potion / Super Sneakers / Bubble Blast, 10 levels incl. jungle, desert, snowy mountain and volcano (teacher picks; each lap moves on). Questions are a review mix from the other games |
| 21 | Jelly Dance | Team game, canvas rhythm game (added 2026-12-02): bubbles fall down four lanes onto ← ↓ ↑ → pads in time with a synthesised song; arrow keys / D F J K / tap the pad. Perfect +2, Good +1, every 10 in a row +3, FEVER at 20 in a row (double). Ten songs in ten styles, easy to Expert (since 2026-12-04: reggae, salsa, rock, techno, drum and bass; Expert charts a double note every two beats); teacher picks, each lap moves on. Jack's moves get fancier as the combo builds (Jump, Squash, Lean → Slide, Wiggle, Star jump → FEVER Shimmy, Bounce, Float; a double note is Splits, Twist or Wave; a backflip every 20 in a row), and the backup jellies copy him from 10 in a row. Since 2026-12-06 the teacher picks **1-4 players** between turns (each answers a question, then Go): each player gets a highway, keys and a dancer of their own. **Characters** (2026-12-06: "character selection would be great"): between turns each player picks a dancer from eight (`js/danceCharacters.js`: Jack, Disco Dot with an afro and star shades, DJ Wobble in headphones, Queen Bloop with a crown, Cowboy Squish, Sir Jiggles with a top hat and monocle, Party Pete in a party hat and bow tie, Rocky with a mohawk and shades), all different; the outfit is drawn inside the dancer's bell so it squashes and spins with every move, and hats pop up when the dancer squashes. The backup dancers are three characters nobody picked. Same review-mix questions as Zombie Dash (`js/stages/jellydance.js`, `css/jellydance.css`, prefix `dance`). Since 2026-12-07 ("the character select should replace the team colour picker; also apply characters over colours for all games where this is relevant") each TEAM picks its dancer on the team screen in place of a colour (the dancer's colour is the team's); that dancer is player 1, and players 2-4 still pick theirs between turns |
| 22 | Rocket Road | Team game, canvas, a behind-the-car arcade road in fake 3D (added 2026-12-04, replaces Jelly Moto, which was "way too hard"). 30s a turn; the car drives itself, the team only changes lane (← → / A D, the Left and Right buttons, or tap the left or right of the road) and hops (↑ / W / Space, the Hop button, or tap the middle). Five rival cars start ahead: overtake each +3, 1st place +5. Coins +1, gems +3, hop over something +1, hop over a car (leapfrog) +3, ramp flip +3, smash +1 (+3 for a car); a bump just spins the car for a second and costs 2 (never below 0). ? boxes give MEGA (a giant car that smashes everything, 5s) or ROCKET (very fast, pulls coins in, 4s). Eight levels, each with a twist (teacher picks, each lap moves on): Sunny Farm (cows cross), Beach Drive (crabs) (easy); Neon City (traffic), Ice Mountain (the car slides, snowballs roll at you), Candy Land (jelly pads, sticky puddles) (medium); Desert Canyon (tumbleweeds, big ramps), Volcano Run (falling rocks with shadows, lava), Space Highway (low gravity, warp rings) (hard). After TIME! the car rolls to a stop and the score is final. Review-mix questions. The track and rules are a pure module (`js/roadSim.js`, fixed 1/120 s steps, seeded tracks) with an autopilot the tests use to prove every level can be won from the back (`js/stages/road.js`, `css/road.css`, prefix `road`). Teams pick a **car** (Red Rocket, Blue Bolt ... Midnight Racer) in place of a colour, since 2026-12-07 |
| 23 | Jelly Sledge | Team game, canvas line-drawing puzzle (added 2026-12-04): draw lines with a limited amount of ink, press **Go**, and Jack's sledge slides down them under gravity; reach the level's star. Lines can be redrawn (Undo, Clear, Stop) as often as the 60s turn allows. Star +8, ink left over +1 to +3, first-go bonus +2, mini stars +1. Water, a hot hob and spikes end a run; springs throw the sledge; striped zones can't be drawn in. Eight levels, each with its own star (teacher picks, each lap moves on): The Gold Star, The Starfish (easy), The Star Cookie, The Shooting Star, The Star Fruit (medium), The Sheriff's Badge, The Tree-top Star, The North Star (hard). Made easier 2026-12-05 ("draw longer lines"): the sledge and stars are drawn smaller and the levels feel bigger, the star is caught from further off (`STAR_CATCH`), every level has 30% more ink, and the hard levels got roomier landings (a rock pool, a shelf, a lower tree, smaller no-draw zones). Review-mix questions. The physics is a pure module (`js/sledgeSim.js`, a circle on line segments, 1/240 s steps); every level keeps a tested solution that fits its ink (`js/stages/sledge.js`, `css/sledge.css`, prefix `sled`). Teams pick a **sledger** in place of a colour (2026-12-07): the Jelly Dance crew, each in its own colour and outfit, with a scarf each |
| 24 | Frog Feast | Team game, canvas, 1-4 players at once (added 2026-12-06: "more games that allow multiple players"). Each player is a frog on a lily pad whose aim swings by itself; one button each (one player: Space / A / ↑; two: A and L; three: A, G, L; four: A, F, J, L; or tap the board in the player's column) flicks the tongue. Fly +1, butterfly +2, golden dragonfly +5 (twice a round), bee −2 and dizzy for 1.3 s. Frogs get fatter with every catch and BURP every 6; a FLY FRENZY swarm comes half-way through the 30 s round. Review-mix questions, one per player, then Get ready / Go (`js/stages/frogfeast.js`, `css/frogfeast.css`, prefix `frog`) |
| 25 | Cake Tower | Team game, canvas, 1-4 players at once (added 2026-12-06), one tower each. A flying jelly chef carries the next layer back and forth; the player's button drops it. Overhang is chopped off and tumbles away; PERFECT (within 1.1 units) +2 and every 3 perfects in a row the layer grows back; a normal layer +1; a miss SPLATS (-1, never below 0). Anti-spam (2026-12-11, "students were spamming and it seemed to reward them"): a press while a layer is still falling makes the chef dizzy for 1.3 s (no presses), a sloppy layer (under 66% of the width kept) scores 0, and SERVED gives +1 per 3 layers instead of a flat bonus. When the cake gets too thin it is SERVED (+3, a cherry on top) and a new cake starts. Each layer swings a little faster; each lane has its own camera. Same keys as Frog Feast (`js/stages/caketower.js`, `css/caketower.css`, prefix `cake`) |
| 26 | Seal Sumo | Team game, canvas, 1-4 players at once (added 2026-12-06: "another team game that multiple people can play"). Sumo on an ice floe: a seal per player (woolly hat in the player's colour) plus cheeky penguin bots (3 with one player, 2 with two, else 1); the player's one button (Frog Feast's keys, or a tap in their part of the board) DASHES the seal along its arrow. Made easier the same day ("concept is fun but super hard"): the arrow **aims itself** at the nearest animal or fish (a dotted line in the player's colour shows the target), so the skill is only WHEN; the edge is a **snowbank** that bounces back a seal that slides there by itself (only one bumped in the last 1.2 s goes in, so there is no −1 any more); a dashing seal is 2.2x heavier in a bump, so a good hit sends the other flying; penguins dash less often and at 60%; the floe melts to 86% then 70% (was 72% then 50%). Knock anyone into the sea +2 (the one who bumped them), a fish +1, a golden fish +3; a seal that falls in bobs back after 1.5 s (1 s unpushable). The last 8 s are the MELTDOWN (faster melt, fish double). Physics top-down on a flat floor, drawn squashed to 0.6 (`js/stages/sealsumo.js`, `css/sealsumo.css`, prefix `seal`) |
| 27 | Sea Ladders | Team game, DOM + SVG: snakes and ladders under the sea (added 2026-12-06: "pick different characters rather than colours ... cute animations and fun physics"). 32 squares (8 x 4, squares 100 x 120 so the board fills a 16:9 screen). Each team picks a character on the team screen in place of a colour (`js/seaCharacters.js`: Captain Clawdia the pirate crab, Sir Puffington the pufferfish, Squidgy the octopus, Turbo Tim the turtle, Party Fin the shark, Wobbles the jellyfish, Professor Neigh the seahorse, Noodle the narwhal); the character's colour becomes the team's colour, and a "Team N" name follows the character. A turn: one question; right rolls the dice and the character hops square by square (squash and stretch); wrong: "the current holds you still". BUBBLE LIFTS (3→14, 7→23, 12→20, 19→30) float you up in a bubble, EELS (15→5, 22→11, 27→21, 31→18) slurp you down, spinning; TREASURE CHESTS (9, 26) roll again. A team's points ARE its square, so a penalty moves it back; reaching 32 ends the game at once (+5, so the finisher wins). Board made "more interesting" and the dice "easier to see" (2026-12-06): each row is its own part of the sea (Sandy Shallows, Coral Reef, Kelp Forest, The Deep: two tile colours each, a darker tile edge, shells / starfish / coral / kelp / snails / glow-worms on the tiles), a dotted trail 1 to 32 with an arrow where it turns up, and the square numbers in white badges on top of everything (eels and lifts used to hide some). The dice is an SVG face with big pips, and while it rolls a BIG one tumbles over the middle of the board and shows the number ("5!") before the character swims. The board is one SVG per game; characters are DOM layers moved by transforms, one rAF loop only while moving (`js/stages/sealadders.js`, `css/sealadders.css`, prefix `sea`) |
| 28 | Busy Bees | Team game, canvas, 1-4 players at once (added 2026-12-06: "another experimental game for multiple players ... a garden / flower / plants / bees / leaves theme"). A garden scrolls past and a bee per player flies through it; ONE button, HELD: hold your key (Frog Feast's keys) or hold your part of the board to fly up, let go to float down (a press lifts at once). Pollen +1, a flower that grows up out of the flowerbed +2 (fly into its head), golden pollen +3 (near the top or bottom), a grumpy wasp makes the bee dizzy for 1.2 s (no points lost). The sky and the flowerbed are bouncy, so nobody can crash; bees bump each other with a squashy BZZT. The last 8 s are the HONEY RUSH (more pollen, all double, no wasps). With one player a computer bee, Buzzy, races too (its points aren't the team's). The garden (sky, hills, fence) is one cached backdrop; the flowerbed tufts are batched paths (`js/stages/bees.js`, `css/bees.css`, prefix `bee`) |
| 29 | Word Shake | Team game, DOM (added 2026-12-06: "make a wordshake version, make sure to filter bad words: fun environment / animations"; reworked 2026-12-07: "you shouldn't need to answer a question, just purely a review game for spelling; no need to connect words with lines, just make as many words as you can with the letters; 1 minute timer and an option to shuffle the letters"). No question: "Shake the letters!" and the purple tray SHAKES, sixteen candy tiles tumble in; 60 s to make words from ANY of the letters, in any order, each tile once, 3+ letters: tap the tiles (tap a chosen one again to take it out) and Check, or type and press Enter. **Shuffle** moves the same letters to new places. 3 letters 1, 4 = 2, 5 = 3, 6 = 5, 7 = 7, 8 = 10, more 12; one of the lesson's word-search words (3-9 letters) is in every tray's letters (+5). Praise banners and confetti for long words. Time up: "This tray had N words! Some you missed" (common words only). The dictionary is `data/words.txt` (ENABLE, public domain, 3-8 letters, ~80,000 words; CAPITALS mark the ~6,000 common ones from google-10000-english "no swears"), fetched when the game opens; lesson words count even if it lacks them (British spellings). **Bad words:** ~300 were removed from the file when it was built, and `js/wordShakeGrid.js` holds a ROT13 blocklist: no blocked word ever scores or is shown back (a typed one gets "Try another word!"), and a tray whose letters could spell one of the worst (ROOTS) is thrown away. Blocking every EXACT word that way too would throw away ~98% of trays (16 free letters spell a lot), so those are only kept from scoring. Trays are built until they have 60+ words, 20+ common, one of 6+ letters and the lesson word. No Q tile. The candy sky's blobs stop in lite mode (`js/stages/wordshake.js`, `js/wordShakeGrid.js`, `css/wordshake.css`, prefix `shake`). **One shuffle a turn** (2026-12-08: "you can only shuffle one time and it resets that round"): after it the button reads "Shuffled" and greys out until the next team's shake. |
| 30 | Sushi Spell | Team game, canvas, one of TWO spelling games to compare (added 2026-12-06: "a balloon pop or restaurant / sushi styled spelling game: the user has a word and must select the correct letters ... or do a deep sea version: make two versions so I can compare and pick the best one"). A sushi restaurant: two conveyor belts carry plates, each with sushi and a big letter; Chef Jack (the jellyfish in a chef's hat) cheers. The order ticket shows the word; tap the plates IN ORDER: a right plate flies into the ticket (+1), a wrong one wobbles with a red cross (−1, never below 0 for the turn); a whole word +3, no mistakes +2 more (PERFECT), then the next order. 45 s, +10 s for a right answer. Between turns the teacher picks how the words are given: **See them** (shown), **Remember them** (shown 3 s, then hidden: look, cover, spell; a mistake flashes it again) or **Clues** (a bingo clue with a gap; a word without one is flashed instead). The words: the lesson's word-search words and its one-word bingo answers, 3-10 letters (a / an / the dropped, a few grammar words like WILL left out). The letter needed next is always on screen: a scene asks the engine for each new plate's letter, and if none is about after 0.6 s the next plate coming in gets it. The rules, teams, word card (DOM), points and turn flow are shared with Deep Sea Spell in `js/spellGame.js` (`createSpellGame()`); the scene is `js/stages/sushi.js`; `css/spell.css`; prefix `sushi`. 2026-12-07 ("visual glitches on the begin turn; make the letters move much quicker"): the belts run about twice as fast (18 and 15.5); between turns the scene is dimmed with no letters, Begin turn sits clear above the word picker, and the SAME scene carries on when the turn starts (it used to be swapped for a new one), its letters popping in |
| 31 | Deep Sea Spell | Team game, canvas, the other spelling game (same rules and engine as Sushi Spell). Fish, jellyfish and turtles swim past in four lanes (each lane one way at one speed, so nobody swims over anybody), each carrying a letter in a bubble; the treasure map at the top shows the word. A right letter's bubble floats up into the word and its creature zooms off; a wrong one PUFFS UP like a pufferfish. A finished word bursts gold coins out of the treasure (`js/stages/deepsea.js`, prefix `deep`). 2026-12-07: lanes about twice as fast (15, 12, 10.5, 13) and the same Begin turn fixes as Sushi Spell. Each letter bubble is drawn once into a little image and stamped (`badgeSprite`), and the creatures' eyes are drawn together: the rims and letters drawn fresh every frame had it at 25-27 fps at 4K on a 6x slower CPU, now 31-37 |
| 39 | Word Race | Class page, DOM (added 2026-12-08: "a random word generator for that topic ... the word is displayed written vertically: students then have to write a word for each of the letters ... word length gives varying points"). It opens on an intro in the other games' look (Play / How to play: the steps, then the points; reworked the same day: "no need for how to play on the page: this should be before the game ... formatting issues where Score it is and dead space"); Play spins at once. A purple WORD MACHINE spins a reel of the lesson's word-search words (4-8 letters) and lands on one (ticks that slow down, lights that blink); its letters drop down the board, a colour each. Students write words on paper (Print answer sheets: 4 cards a page, 2 for 7+ letters; Start a 3-minute timer), then each comes to the board: name (the Pick a name names are offered). The board's rows share its height (the list is a size container), so a long word never pushes under Score it, a word for each letter, **Score it** (or Enter on the last). A word must start with its letter, be 3+ letters, real (Word Shake's dictionary; rude words never) and not used twice; one the list doesn't know is amber with **Allow ✓** for the teacher. 3 letters 1, 4 = 2, 5 = 3, 6 = 4, 7+ = 6. The scoreboard keeps every player (medals for the top three) until Clear scores or the lesson restarts (`js/stages/wordrace.js`, `css/wordrace.css`; `state.raceWord`, `state.raceScores`) |
| 40 | Word Snake | Team game, DOM (added 2026-12-08: "get creative and design a new word game"). A word chain that grows into a snake winding across a garden: it starts as a lesson word; in 45 s a team types words that START with the snake's LAST letter (SNAKE, EGG, GREEN...). Each word adds its letters in the team's colour (every other word lighter, so the words read apart; a word's first letter is shared with the last); the head has eyes; every team carries on the same snake. Word Shake's points and dictionary (+5 for a lesson word); each word once a game; **New letter** once a turn swaps a hard letter for an easy one (the snake gets a gap). Tiles shrink as it grows (34-110 px); past that the oldest slide off. Made livelier the same day ("a bit bland"): a garden (sky, sun, drifting clouds, hills, flowers, two butterflies), the body ripples head to tail, the head flicks its tongue and chomps on each word, "+N" rises from the head, a long or lesson word gets a banner (SSSUPER!, LESSON WORD!) and a burst of leaves, and the letter box pulses red in the last 10 s; everything but the +N stops in lite mode (`js/stages/wordsnake.js`, `css/wordsnake.css`, prefix `snake`) |
| 42 | Reef Rescue | Team game, canvas tower defence under the sea (added 2026-12-08: "Tower defense style in a team: you pick the tower and have to stop enemies getting to your tower ... underwater characters fun animations"). Each team has its own reef and castle; baddies (crab, jelly, angler fish, and a shark from wave 2) swim from a cave along a sandy path. A turn: answer (8 pearls to start, +5 a turn, +3 for a right answer), pick a sea friend from the shop bar and tap a glowing spot (tap again to level it up, max 3), then **Start the wave!** (friends can still be added during it). Inky Octopus (3, slows), Puffer Pop (4, hits all close by), Pearl Clam (5, long range), Zappy Eel (6, chains to 3). Each baddie stopped +1 (angler +2, shark +5), a leak −1, a perfect wave +3. Waves grow with the round (5 + 3k, `waveList(k)`). Leaving mid-turn gives back what was spent. Everything animates (idle bobs, firing, the castle shaking on a leak); the backdrop is cached and glows are off in lite mode (`js/stages/reef.js`, `css/reef.css`, prefix `reef`) |
| 43 | Draw It! | Team game, DOM (added 2026-12-08: "Students are given whiteboards and have 20 seconds to draw the picture ... after the round each team needs to answer a question with team with the best picture wins the round"). Everybody draws at once: 3-2-1, then a simple picture is drawn onto the whiteboard stroke by stroke with its name (29 kinds with random details: balloons 1-4, a clock's time, a cloud's rain or storm..., `js/drawPictures.js`; every kind once before any repeats), and a 20 s clock (ticks in the last 5 s; Pens down now ends it early). Then the teacher judges first: taps the best picture (+3, any team; No winner is allowed), and only then each team's question (+1 if right), so the round no longer jumps from drawing to questions and back to the pictures (2026-12-11, "it feels a little janky"). A round is one picture; the rounds picker sets how many (`js/stages/drawit.js`, `css/drawit.css`, prefix `draw`) |
| 32 | Quiz Show | Team game, DOM, a TV game show (added 2026-12-06: "timed gameshow mechanics"). Host Jack (bow tie) reads each question; the teams buzz (keys 1-6 or their podium's buzzer), then pick A-D (click or keys). A 20 s clock ring with thinking music and ticks. Right: 100 + a speed bonus of up to 50, double in the final round, +50 ON FIRE at 3 in a row, the podium counts up with confetti. Wrong: that team is locked out and the others can STEAL it. Time up or all out: the answer is revealed. Questions are the review mix as multiple choice (rounds x teams questions); End game / the last question goes to the victory screen. Ends with **Finish: choose a lesson** (`js/stages/quizshow.js`, `css/quizshow.css`, prefix `quiz`) |

Every team game follows the same loop: a setup screen (rules plus teams and
colours) → a team answers a question → the team plays a short timed turn →
the result modal shows the standings → the next team → the game-over banner.

**The teacher sets the rounds** (since 2026-12-04, `js/gameRounds.js`): a
picker on every game's team screen (1-10, default 5, remembered and shared
by all games). A round is one turn per team, so a game is rounds x teams
turns and every team gets the same number. The footer shows "Round 2/5"
with a pip per round, and **End game** (under Restart game,
with a confirm) stops a game early: the team with most points wins. Each
game bank holds **15 questions a lesson** (at least;
`tests/question-banks.spec.js` checks), and the deck picks a game's
questions: its own bank's not yet asked this lesson first, then the
lesson's other games' unasked questions, and only then repeats (least
recently asked first); a game longer than every question cycles them. So replays and later games keep meeting new
questions (feedback 2026-11-27: "the same questions keep coming up").

---

## 2. File map

```
index.html            all stage markup; modulepreload list for every js/ module
css/                  base.css (tokens, layout), fullscreen-game.css, modals.css,
                      game-intro.css, one stageN-*.css per stage
js/main.js            entry: wiring, lesson apply, full reset
js/victory.js         the victory screen in every game's game-over banner (showVictory)
js/state.js           the single mutable `state`; createState() defines every field
js/lessons.js         lesson registry (titles, print titles, MC template)
js/navigation.js      goToStage(): cancels every game loop, fullscreen layout
js/stepper.js         the top step bar: the open group's steps as circles, every other group a drop-down menu
js/track.js           TRACKS: STAGE_LABELS, GROUP_LABELS, the main and IELTS tracks in groups (lesson, word, solo, team); resolveStage() maps Back/Next
js/ielts.js           IELTS: the 12 themes, the 6 bands, lesson ids ielts-<theme>-<band>, ieltsMeta(), applyIeltsGames()
js/ieltsMenu.js       the IELTS topic and band menu (#ieltsSelect)
js/stages/ielts.js    the IELTS pages 33-38 and 41 (Aims, Vocabulary, Practice, Speaking tips, Parts 1-3) and their printouts
js/stages/ieltsExtra.js the IELTS class activities 44-47 (Don't Say It!, Opinion Line, Be the Examiner, Mock test) and their printouts
js/drawPictures.js    Draw It!'s 29 simple pictures (SVG strokes in a 200x150 box, random details)
js/content/ielts<Theme>.js  an IELTS theme's lessons, keyed by band ('4' = 4.0-5.0)
js/content/ieltsTheme.js    ieltsTheme(): joins a topic's shared EXAM to each band's support
js/classTimer.js      the on-screen class timer (top-corner clock button; Part 2 starts it)
js/games.js           GAMES registry: one row per team game (stage, prefix, hooks)
js/teamGameFlow.js    shared turn flow: result modal, end game, setup helpers
js/teamColorPicker.js team rows, colour palette, scoreboards
js/gameIntro.js       generates every game's setup/intro screen
js/canvasGame.js      createCanvasResizer(), createBackdrop(), buffer sizing
js/canvasEffects.js   particles, shockwaves, frameFactor(), stepParticles()
js/canvasGlow.js      drawGlow() (does nothing in lite mode)
js/canvasFloatText.js "+N" floating text on canvases
js/hud.js             timer bars: createTimerHud(), setTimerFill()
js/quality.js         adaptive lite mode: noteFrame(), particleCount(), isLowQuality()
js/fpsMeter.js        on-screen meter, only when the URL has ?fps
js/questionChoices.js multiple-choice versions of the turn questions (askTeamQuestion)
js/questionMode.js    the Questions choice on every team screen: Lesson, Your own (one Right / Wrong tap) or None; localStorage `tj-question-mode`
js/questionDeck.js    which questions a game asks: pickQuestions(), asked-this-lesson memory
js/gameRounds.js      the rounds picker, rounds x teams turns, the footer's round box
js/music.js           each game's background loop: startGameMusic(key), stopGameMusic(), the music button
js/synth.js           the oscillator instruments music.js and Jelly Dance play (drums, bass, lead, chords)
js/galleryArt.js      the Gallery walk's SVG scenes (people, animals, food, labels...); also the
                      Learn flashcards and the Picture Spinner's slices
js/seaCharacters.js   Sea Ladders' eight characters (SVG, a colour and a catchphrase each)
js/danceCharacters.js Jelly Dance's eight dancers (a colour and an outfit drawn inside the bell)
js/pageFit.js         zooms a practice or class-activity page down when its content would clip (pages 3-9, 11, 12, 33-38, 41); searches for the largest zoom that fits
js/wordShakeGrid.js   Word Shake: the dictionary (data/words.txt), bad-word filter, trays, the word finder (no DOM)
js/questionPictures.js a picture for a game question from what its prompt names (galleryArt parts)
js/nameWheel.js       Pick a name: the top-bar name wheel overlay (names kept in localStorage `nameWheel.v1`)
js/characterPicker.js characters in place of team colours (Jelly Dance, Rocket Road, Jelly Sledge, Ninja Jump)
js/printables.js      the Printables page: every handout of the lesson
js/spellGame.js       Sushi Spell and Deep Sea Spell: rules, word card, points, turn flow; each stage gives a scene
data/words.txt        Word Shake's dictionary (ENABLE 3-8 letters, rude words removed, common words in CAPITALS)
js/classroomGuard.js  no right-click menu, dev-tools keys or accidental Back; ?dev turns it off
js/roadSim.js         Rocket Road's tracks, rules and autopilot (no DOM; Node can import it)
js/sledgeSim.js       Jelly Sledge's levels, ink and physics (no DOM; Node can import it)
js/wordsearchGrid.js  the Word search's grids: buildWordsearch(words, seed, level), LEVELS (easy 10x10 across / down; medium 12x12 + diagonals; hard 14x14 + backwards; super 15x15, every direction, 16 words), findAll(), lineCells() (no DOM)
js/timerRing.js, audio.js, particles.js, confirmDialog.js, icons.js, utils.js
js/stages/stageN-*.js game and stage logic
js/content/stageN-*.js lesson content (plain data, keyed by lesson id)
img/jellyfish.svg     Jack the jellyfish: favicon and lesson-picker logo
img/games/<prefix>.webp each game's start-screen picture (720x405, a real screenshot of the game; retake one after a big look change)
css/deck.css          the shared deck look: the Aim slide and the page headers (pill, title, character, bubble)
js/deckHead.js        adds those page headers at load (HEADS: page -> pill, character, bubble)
css/practice-look.css the practice pages' look (pages 3, 4, 14 and IELTS 41): the bar, lettered answer tiles, chips, Show columns
tests/                Playwright specs (section 7)
LESSON_TEMPLATE.md    the form a teacher fills in to request a new lesson
archive/              original single-file app, and the full history doc
```

---

## 3. How the pieces fit

- **State.** `js/state.js` exports one live `state` object. Restarting a lesson
  reassigns it through `createState(lessonId, muted)`, so every importer sees
  the new object. Add a new field **once**, in `createState()`. Field names
  are deliberately flat and searchable (`state.whackTeams`, `state.popScore`),
  so keep that style.
- **Navigation.** `goToStage(n)` first calls `stopStageActivity()`, which
  stops **everything** a stage can leave running: the Stage 3/4 countdowns
  (and Stage 3's pause before its next question) and every game's round. Restart and the lesson
  picker call it too. Anything new that runs on a timer or rAF must be
  stopped from there, or it plays sounds over other stages. Then it shows
  the target stage. Tapping the step you are already on does nothing. Game stages (any stage in `GAMES`) go full-viewport and move the
  scoreboard into the footer bar.
- **Game registry.** `js/games.js` is the single list of team games. It is in
  a harmless import cycle with navigation. Every function it references must
  be an `export function` declaration, never `export const fn = () => …`,
  otherwise the array can capture `undefined`.
- **Id prefix convention.** Each game uses one prefix (`pop`, `inv`, `wheel`,
  `billiards`, `neon`, `fruit`, `hoop`, `whack`, `jump`) for all its ids:
  `popSetup`, `popGame`, `popTurnBanner`, `popTeamInputs`, and so on (`zombie` for Zombie Dash, `dance` for Jelly Dance, `road` for Rocket Road, `sled` for Jelly Sledge). The
  shared helpers (`readTeamsFromSetup`, `showGameScreen`, `renderTurnBanner`)
  depend on this.
- **Content vs logic.** Each content file in `js/content/` holds a
  `LESSON_CONTENT` object keyed by lesson id, plus an `applyLesson(id)` that
  mutates its exported arrays in place. `main.js` calls every content file's
  `applyLesson` when a lesson is chosen. Stage logic never hard-codes lesson
  text. Tuning constants and colour palettes stay in the stage files, not in
  content.
- **Canvas games.** Use `createCanvasResizer()`. It handles debounced resizing
  and buffer sizing, and caches the canvas and context. Fruit Ninja and others
  use opaque canvases (`alpha:false`): get their context **only** through
  `resizer.getContext()`, and paint the backdrop instead of calling
  `clearRect` (an opaque canvas clears to black).
- **Fullscreen bar heights are measured, not guessed.** In a game the step
  bar is fixed to the top and the footer (team pills, timer, Back/Next) to
  the bottom. A ResizeObserver in `main.js` writes their real heights to
  `--fs-stepper-h` / `--fs-footer-h`, and `.stage-body` pads by those. The
  old fixed guess broke on laptops (125% scaling gives about 1536x730): the
  footer wrapped to two lines and hid the bottom of the games. `tests/layout-fit.spec.js` checks every game at 3 laptop sizes.
- **Game music** (`js/music.js`): each game has a short synthesised loop in
  `TUNES`, started with `startGameMusic('<prefix>')` when a turn's play
  starts and stopped by the shared flow (turn result, game over, leaving
  the stage, restart). It is quiet under the sound effects and off during
  questions so the teacher can be heard. The music button (top right, in
  games only) turns it off for good (localStorage); mute silences it too.
  Each loop is **rendered once** (an OfflineAudioContext, when the game's
  screen opens) and played as one looping buffer: no timer and no new
  audio nodes while a game runs. Scheduling notes live cost Balloon Pop
  ~8% of its main thread at 6x CPU throttle. Jelly Dance still plays its
  songs live (its chart is timed to them).
- **Resizes.** Any game that holds pixel positions has to re-map them when
  its canvas changes size (Spin the Wheel repaints in its resize callback).
  (Compact mode, a button that shrank a game to a centred card, was removed
  2026-12-05 as "not useful", with Free practice and Jelly Maze.)
- **The game footer is slim** (2026-12-05: "footer needs to be smaller
  during games"): one row of about 56-60px (two teams), smaller buttons
  and pills, Restart as a ↺ icon, Restart game over End game in a
  small column (since 2026-12-10). `layout-fit` keeps it under 66px.
- **The victory screen** (`js/victory.js`, `css/victory.css`, 2026-12-05:
  "more exciting and fun"). `finishTeamGame()` calls `showVictory()`,
  which fills the game-over banner: turning rays, a trophy that drops in,
  Jack dancing either side, the winner's name letter by letter (white on
  the team's colour; gold for a tie), a podium for the top three (2nd -
  1st - 3rd, ties share a place), confetti and fireworks. All CSS
  transform/opacity, every animation finite (still after ~8 s); lite mode
  gets a third of the confetti and no rays.
- **Penalty points** (2026-12-06: "minus points for bad behaviour"). Every
  team pill in a game's footer has a small − button that opens a picker:
  take 1, 2, 3 or 5 points (`js/teamGameFlow.js`, `PENALTY_CHOICES`). The
  total can go below zero; a penalty mid-turn doesn't change what the
  result screen says the team scored this turn.
- **The team setup screen** (reworked 2026-12-06): team cards two to a row
  with an Add team tile on the left; on the right the rounds, a live
  "teams x rounds = turns" sum and a big Start button. Fits six teams at
  1280x720 (`js/gameIntro.js`, `css/game-intro.css`).
- **Lesson pages fill the screen** (2026-12-06: "the first screens don't
  use the full screen ... the top bar gets squished up, lots of wasted
  space"). `.wrap` is full width (no 1500px cap); the step bar is a
  full-bleed bar on every page, grouped Teach (1-4) / Class activities
  (5-14) / Team games (15+) by a gap and a tinted line. `css/big-screen.css`
  (loaded after every stage's CSS, before `fullscreen-game.css`) raises the
  column caps on every screen and, only at 1500 x 900 and up, the text,
  rows and pictures of the teaching and activity pages, so a 1080p board
  isn't held at laptop sizes. CSS `zoom` was tried and rejected: it scales
  vh units too.
- **Quiz Show UI fixes** (2026-12-06: "janky ... the start button moves on
  hover"): `.btn:hover`'s transform replaced the button's centring
  translate, so it jumped; the Start button now sits in the question card's
  flow and its pulse is a `::before` glow (never animate a clickable
  button itself: Playwright waits for a stable element). The question
  text sizes to its card (container query units), the side columns are
  equal so the card is centred, and the CORRECT / WRONG banner is a dark
  strap that never prints over the question.
- **Lesson pages never clip** (2026-12-06: "Running dictation has overlap
  on the sentences, same with word search"). The big-screen text sizes
  scale with vh, but the title and footer round them don't, and how much
  text a page holds depends on the lesson, so the sixth dictation
  sentence ran under the footer on a 1080p board. `js/pageFit.js`
  measures instead: when a class-activity page's content is taller than
  its `.stage-body`, its children are zoomed (CSS `zoom`) down until it
  fits, never below 60%; a ResizeObserver re-fits on resize and content
  changes. (Zoom suits shrinking: it scales vh lengths too, which is
  what made it wrong for growing pages earlier.) Word search is left out
  (its board is a size container): its side panel is sized in cqh
  instead. A layout-fit test checks pages 1-14 at four sizes.
- **Classroom guard** (2026-12-06: "students accidentally right click and
  open inspect"). `js/classroomGuard.js`: no right-click menu outside text
  boxes, F12 / Ctrl+Shift+I J C / Ctrl+U do nothing, the mouse's side
  buttons, Alt+arrows and a swipe can't go Back (the page keeps a history
  entry in hand and steps forward again), and in a game F5 / Ctrl+R do
  nothing and closing the tab asks first (not under a test runner). Game
  stages can't select text or drag pictures. The browser's own menu still
  opens developer tools; `?dev` in the address turns the guard off.
- **Multiplayer games** (Balloon Pop, Whack, Jelly Dance, Frog Feast, Cake
  Tower, Seal Sumo, Busy Bees): a `.game-picker` of players shown only between turns, one
  `askTeamQuestion(..., {label: 'Player i of n'})` per player, then a
  `.game-ready` panel whose Go starts the round.
- **GPU resets** (2026-12-05: "the background went black when playing",
  cured by lite mode). A browser that drops and restores its canvases
  hands them back empty, and a cached backdrop layer was then copied
  black onto an opaque game canvas every frame until the size changed.
  `createBackdrop()` and the glow sprites now rebuild on `contextlost` /
  `contextrestored`, and `createCanvasResizer()` repaints its canvas on
  `contextrestored`.

---

## 4. Adding things

**Two new lessons (2026-12-10).** `misunderstood-animals` (a B1+
unit: past speculation and infinitives) and `hello-abc` (a Grade 1 first
lesson: "more pictures and super simple questions"). A game question can
now carry its own `scene` (a Gallery walk scene), drawn instead of the
picture found from its words (`pictureFor()` in
`js/questionPictures.js`): the Grade 1 banks use it for "What colour is
the car?" (a blue car), "How many stars?" (five stars), "B is for…?" (a
letter card and a bear) and the number cards. New picture parts in
`js/galleryArt.js`: snake, wasp, cockroach, bat, seal, penguin, spider,
jellyfish, bear, lion, octopus, zebra, `tile` (a letter or number card),
`paint`, `hat`, `box`, `star`, each with its `BOX` in
`js/questionPictures.js`; the animal and thing names also find pictures
for any lesson's prompts ("lunch box" is left out). An Aim example's
icon falls back to any picture part (`partIcon()`).

**Later on 2026-12-10.** **Let's play goes full screen**: a game opens
on its start screen with the step bar, and Let's play hides it
(`setNavHidden()` in `js/navigation.js`, called from a click listener
in `js/main.js`), the corner buttons in one row along the top
(`css/fullscreen-game.css`, end); the ⛶ button shows the bar again. The team screen was simplified ("they look so convoluted
now"; the start screen's game card was simplified too, then put back
the same day: "you had really nice game cards before"): it is one card with a row each for
Teams, Questions and Rounds, one line for the turns, and Back / Start
game. Jelly Dance is a **team game** (1-4 players), after Whack!. Its
scoring is fair: a missed bubble and a press with no bubble each cost a
point (never below 0 in a turn), because a class won on the Expert song
by mashing; three songs were added (13: hip-hop, swing, K-pop). Draw It!
can give the +3 to several teams (a tie): tap each winner, then **Give
the points** (`#drawAwardBtn`). Whack!'s picker says Players. The
practice pages' answers and chips are one colour, with no star, tick,
cross or clock symbols. Teams start with **no colour** (a dashed rainbow
circle to tap), so team 1 can pick any colour; a team that picks none
gets the first free one at Start game (`fillTeamColors()` in
`js/teamColorPicker.js`, called by `readTeamsFromSetup`). The
character games still give each team a character. Guided practice: once
a sentence is right (or the time is up) only **Next sentence** shows;
Check sentence and Clear hide. (Curly blonde hair for Jack was tried the
same day and taken off again at the user's request.) **How to play**
matches the start screen ("the game intro pages are fantastic so make
the how to play and rule pages match"): the game's colour wash, its name
in the coloured pill over a big heading, the picture in its tilted frame
beside the rules, steps and points as white cards that rise in turn, and
a Top tip card (`howToStepsHtml` / `howToScoringHtml` in
`js/gameIntro.js`; Word Race uses them too; `--accent` now sits on the
intro host). Points never take three rows (nine items are 5 + 4), and
icons shrink on two-row slides so 1366x768 fits.

**Groups, questions, restart and start screens (2026-12-10).** "The main
bar is a bit crowded": a track is `makeTrack(id, groups, labelOf)` in
`js/track.js`, groups `lesson`, `word`, `solo`, `team`. The step bar
shows the current stage's group as circles; each other group is a button
(name, done/total) whose menu is moved to `<body>` while open (z-index
above the corner buttons) and closes on a pick, Escape, an outside click
or a resize. A new game goes in a group in `js/track.js` and in
`GAME_INFO` in `js/gameIntro.js` (its kind and accent colour), and needs
a picture `img/games/<prefix>.webp`. Next buttons name the next step
(`relabelNextButtons()`): a page whose next stage is its own number + 1
keeps its own wording. Every team screen has **Questions** (Lesson / Your
own / None, `js/questionMode.js`, shared by every game and remembered),
because a lesson's questions were too hard and took too many clicks:
`askTeamQuestion` returns at once for None and shows one Right / Wrong
tap for Your own; Draw It! with None lets every team win the picture.
Word Shake, Word Snake and the Quiz Show ask no turn questions, so they
have no picker. The game footer's Reset scores and Change teams became
one **Restart game** (asks first, then the team screen with the teams
kept, scores back to 0). The start screen (menu view) is a hero: the
picture, the kind (Team / Single-player / Word game), the title, the
tagline and **Let's play!**. The Word search has Easy / Medium / Hard /
Super hard (`lessonPlanner.findLevel`, kept across lessons; Medium keeps
the old seeds).

**IELTS Speaking (2026-12-08).** The IELTS button under the lesson cards
opens `#ieltsSelect`: 12 themes, then 6 bands (2.0-3.0 ... 7.0-8.0). Only
Education 4.0-5.0 is written; every other band says Coming soon. An IELTS
lesson is a TRACK (`js/track.js`), not the main 36 steps: its pages
33, 34, 41 (Practice), 35-38, the class activities 44-47, Dice 8, then the games in the main track's
groups: Word Shake 29, Word Race 39, Word Snake 40; Fruit Ninja 17,
Zombie Dash 20, Reef Rescue 42; Balloon Pop 15, Jelly Dance 21, Draw It!
43, Quiz Show 32 (Whack! 18 joined the team games on 2026-12-11). The
step bar shows the track numbered 1-23;
`goToStage(n)` from a Back/Next (n one away from the current stage) is
mapped to the track's neighbour, so games need no IELTS code; a step bar
or Printables jump passes `{ direct: true }`. Every Next button is
relabelled for the track on each move (`relabelNextButtons()` in
`js/navigation.js`); Quiz Show's Finish and Change lesson go back to the
theme's bands. The pages (big text since 2026-12-08: "text needs to be
MUCH bigger ... click to reveal more info"; redone 2026-12-12 in the
Learn deck's look, "super cluttered and so many colours") are each one
slide like Learn's and Aim's: a frame (`.ie-deck`), a panel in the IELTS
violet (`--deck` on `.ie-stage`, the only colour; red / green only for
too short / better and the words you mustn't say) holding the main
thing (the lesson, the tip, the question, the statement) with a "Word 3
of 10"-style pill and one sea character, beside white cards
(`.ie-card`) with the help. The rainbow tile strips are gone: the
footer has the Learn deck's dots (`setDots()` in
`js/stages/ieltsUi.js`, each dot carries the page's `data-word` /
`data-q` ..., and each page's click handler sits on its stage so the
dots work). Headers are the title alone. Vocabulary is
one word at a time with Meaning / Examples (3) / Use it with (4-5
collocations in sentences) as views; → walks the views, then the next
word. A tip builds up a tap at a time (question + too-short answer,
better answer, phrases: dashed "Tap to show" boxes). Parts 1 and 3 show
one question big with the phrases and word bank (or the model answer);
Part 2 is the cue card beside one help view at a time (plan, phrases,
model, follow-ups). Practice (stage 41, added 2026-12-08: "a questions
and answers section ... for the questions in the vocab handout", in the
main Practice questions page's look, `ws-*` classes plus
`css/ielts-practice.css`): the handout's exercises on two screens
(matching; then gap fill, circle the word, stress), each answer hidden
until tapped, Show per section, Show all answers, ←/→ between screens;
Print worksheet and Print answers live there. The Vocabulary tiles are
picture is capped at 64vh wide so it never runs under the footer; the
deck is `overflow:hidden` (it grows with its content, so that only trims
the picture's tilt) and enters with a scale, not a slide, so a page that
fits never scrolls for a moment. Printouts
(2026-12-08): the vocabulary handout is
the reference page and two pages of practice (match the meaning, gap
fill, collocations, stress, your turn); its answers are their own
printout (Print answers). Parts 1 and 3 print a page a set, each with
Level up (Instead of... / Try...) and Keep talking (ways to extend) for
stronger students, an example answer and note lines: content in the
theme file's `LEVEL` block (`levelUp`, `extend` for each Part 1 / 3
set). Part 2 prints a cue card a page with four note boxes; Print this
cue card prints the one on screen, and Printables lists all three or
each one. The games ask the lesson's own questions:
`applyIeltsGames(id)` (run after the normal appliers in `main.js`) fills
POP, FRUIT and WHACK, empties INV, BILLIARDS, NEON, HOOP and JUMP, sets
the dice and Word Shake words, then rebuilds the review mix.

**IELTS class activities (2026-12-11:** "IELTS needs role play cards.
Come up with three new sections"). Four pages after Part 3, in
`js/stages/ieltsExtra.js` and `css/ielts-extra.css`, using the sea
characters: **44 Don't Say It!** (a Part 1 question with its key words
as red crossed-out chips: answer for 30 seconds without them, i.e.
paraphrase; good starts on tap; 2-4 team counters; a 30 s timer);
**45 Opinion Line** (a Part 3 statement; the class votes on a five-point
line, with counts; Phrases / Ideas for / Ideas against / Switch sides!
with a 1-minute timer); **46 Be the Examiner** (four answers at bands
4-7: guess the band, Show the band marks good and weak phrases in the
answer, lists what's good and what to fix, keeps a class score);
**47 Mock test** (the role-play cards: an Examiner card, Professor
Neigh, with the script and questions, beside a Candidate card with the
help or the cue card, part by part, then a feedback checklist and Swap
roles; Test A asks each part's first set, Test B the second). Content
per band: `paraphrase`, `opinions`, `opinionPhrases`, `examiner`
(IELTS_LESSON_TEMPLATE.md). Each prints: cut-out cards, an opinion
sheet, a worksheet with a key, and four pages of role-play cards.

To write another IELTS lesson, follow `IELTS_LESSON_TEMPLATE.md` (repo
root): fields, counts, the language and model-answer lengths for each
band, pictures, rules and how to check. A topic file writes `EXAM` once
(the Part 1 / Part 3 questions and the Part 2 cards, keyed, shared by
every band, as in the real test) and a `BAND_<n>` block per band with
only what changes with the level (aims, vocab with 3 examples and 4-5
uses, tips, the support for each exam key, games);
`ieltsTheme(EXAM, { '4': BAND_4 })` (`js/content/ieltsTheme.js`) joins
them into the lessons the pages read. A new band is one block and one
key; a new topic is a file plus `content:` on its `IELTS_THEMES` entry
in `js/ielts.js`. `tests/ielts-content.spec.js` checks every written
band against the template (counts, model answers answer their
questions and fit the band's length, no giveaways, picture kinds exist,
every band of a topic shares its exam) and opens each lesson's pages.
`tests/ielts.spec.js` covers the menu, the
track, the pages, the 720p fit, the game banks, the prints and the timer.


**Stage numbers vs file names.** Stages have been inserted and removed
before the games many times (most recently the Picture Spinner at 12,
Seal Sumo and Sea Ladders at 30-31, Busy Bees at 32, and Word Shake, Sushi Spell and Deep Sea Spell at 33-35, on 2026-12-06), so the games kept old file names
(`stage6-ballpop.js` is stage 15, `stage17-zombies.js` is 24). Go by the `GAMES` registry and
the `<section id="stageN">`, not the file name. Newer stages' files have
no number (`dictation.js`, `roleplay.js`, `wordsearch.js`, `bingo.js`,
`gallery.js`, `road.js`, `sledge.js`). Inserting a stage means changing every
`goToStage(N)` after it, the `GAMES` stage numbers, the `#stageN`
selectors in CSS, the hooks in `goToStage()` and the step numbers in the
tests (`.nth(N)`, `steps.nth(N)`, `step:`, `stepIndex:`, `openGame(page, N`,
`startTurn(page, N`, `openTeams(page, N`, `['prefix', N]` and `[N, 'prefix']`
pairs, `#stageN`, the stage list in `layout-fit` and the stage counts).
Another step also has to fit the step bar: `layout-fit` fails if it
scrolls at 1280, 1366 or 1536 wide. Since 2026-12-06 the steps share the
bar (`flex:1 1 0`) and `fitStepLabels()` in `js/stepper.js` measures the
room per step: 56px+ every label, 44-56px smaller labels
(`.labels-small`), less than that only the current step's label (and the
one under the pointer) floats under its circle (`.labels-active`); every
step keeps its name as a tooltip.
Don't compare `state.currentStage` with a number: check the stage's own
section instead (a game's keys broke that way, fixed 2026-12-05).
Adding at the end needs no renumbering: prefer that.

**A new lesson.** Fill in `LESSON_TEMPLATE.md`, then:
1. Add an entry to `LESSONS` in `js/lessons.js`.
2. Add a `'<id>': {...}` block to **every** `js/content/stage*.js`, plus
   six sentences in `js/content/dictation.js`, two questions with an
   example row in `js/content/survey.js`, a reading with six questions
   in `js/content/reading.js` (its length matches the level: ~45 words
   for Grade 1, ~100 for A1, 150-170 for A2, 250-300 in four paragraphs
   for B1+; over 200 words lays out in two columns), six dice questions (phrases + words)
   in `js/content/dice.js`, ten word-search words (capitals, 3-11
   letters) plus six more for Super hard (`EXTRA_CONTENT`, 3-15
   letters, none inside another word, forwards or backwards) in
   `js/content/wordsearch.js`, twenty bingo answers with a
   clue each (`[answer, clue]`, no clue containing its answer; a
   `(base)` hint is fine unless it IS the answer) in
   `js/content/bingo.js`, a role-play (A and B cards whose `know` /
   `find` lists answer each other, a six-line A/B model conversation using
   different details from the cards, a job to do together, useful
   phrases) in `js/content/roleplay.js`, and six gallery stations (`{ q, a, alt,
   scene }`) in `js/content/gallery.js`: the picture must show what the
   answer needs (names, prices, ticks). Also a Picture Spinner in `js/content/spinner.js`: a
   language frame (key words in `*stars*`), a short note, a task and six
   slices `{ word, say, scene }` (one or two big things on a plain colour,
   they're small on the wheel). Missing picture parts go in
   `js/galleryArt.js`; an unknown part logs a console error, which
   `tests/lessons.spec.js` catches. Plan for
   10–14 vocabulary items, and vary the phrasing and subject between games.
3. Stage 2 is the only stage where the grammar's shape matters. Rule cards
   render as `base → base+suffix`, which covers suffix grammar
   (tall → taller), modal sentences ("He" + " should rest") and two-point
   lessons (sentence-style examples). New icons go in `buildCompareIcon()` /
   `buildAimIcon()` as simple flat SVGs.
4. Stages 1, 2, 9, 11, 12, 13 and 14 are hand-written content. Check them by
   eye (the role-play and bingo also at 1024x768: long lines wrap).
   **No question may give its answer away** (feedback 2026-12-05): no
   bracket hint that is the answer, and no "Some or any?" label over an
   open gap (`hideOptionsInLabel()` turns an "X or Y?" label into "Fill
   the gap" on open turns; `question-banks` checks every lesson).

**A new game.**
1. Create three files: `js/stages/stageN-x.js`, `js/content/stageN-x.js` and
   `css/stageN-x.css`.
2. Add a `<section class="stage hidden" id="stageN">` to `index.html`.
3. Add a label to `STAGE_LABELS`.
4. Add one row to `GAMES` in `js/games.js`.
5. Add a side-effect import of the stage module to `main.js`.
6. Add the new module(s) to the `modulepreload` list in `index.html`. A test
   fails if that list and `js/` disagree.
7. Reuse `renderGameIntro()`, `readTeamsFromSetup()`, `showGameScreen()`,
   `renderTurnBanner()`, `showTurnResultModal()`, `createTimerHud()` and
   `createCanvasResizer()`.
8. The game loop must have a cancel function, call `noteFrame()` and
   `frameFactor()`, and wrap particle counts in `particleCount()`.
9. Rounds: ask `pickQuestions(BANK, beginRounds('<prefix>', teams))` when
   the game starts, end it when turns played reach `gameTurns('<prefix>')`,
   and pass `endGame` to `wireTeamManagementButtons()` (that adds End game).
10. Music: add a tune to `TUNES` in `js/music.js` and call
    `startGameMusic('<prefix>')` where the turn's play starts.
11. A game added at the end takes over the **Finish: choose a lesson**
    button (wired in `main.js`); the old last game gets a "Next" button,
    whose handler lives in the new game's file.

---

## 5. Performance rules (most important)

Measured with `tests/perf-games.spec.js` at **2560x1440 with the CPU slowed
6×**. Every game now runs at about 60fps, down from 21–29 before v3.1. Between
turns the main thread is 0% busy in every game; on the idle Stage 1 page it
was 38%. On a fast dev machine fps always shows 60, so judge changes by the
main-thread numbers (busy %, layouts/s, style recalcs/s).

**No new `:has()` rules over content that changes (2026-12-10).** Five
`.gi-slide:has(.gi-scoring[style*=...])` rules on the hidden how-to
slides dropped Balloon Pop from 45 to 29 fps under the 6× throttle, and
failed nine perf tests: Chrome rechecks `:has()` on every change to the
page, and a game changes it every frame. Set a class from JS instead
(`gi-two-rows` in `js/gameIntro.js`). Run `tests/perf.spec.js` after any
stylesheet change, even one for a screen that is never on during play.

1. **Animate only `transform` and `opacity`.** Never animate `filter`,
   `box-shadow`, `background-*`, `width`/`height`/`top`/`left`, and never use
   `backdrop-filter`. For glows and flashes, fade the opacity of an overlay
   (`::after`).
2. **Don't write the same DOM value every frame.** Timer bars go through
   `js/hud.js`: they drain with `scaleX`, and the text is written only when the
   second changes. Never set a `.timer-bar-fill`'s width.
3. **Don't redraw a canvas that hasn't changed.** Every game draws one
   still frame between turns and runs no loop.
4. **Never leave a `requestAnimationFrame` loop running in the background.**
   Every loop has a cancel function, and `goToStage()` calls all of them.
5. **Make every step frame-rate independent:** `k = frameFactor(dt)`, and use
   `pow()` for multiplicative constants. At 60fps `k = 1`, so existing tuning
   stays valid.
6. **No `shadowBlur` on canvases.** Cache static scenery (`createBackdrop()`,
   a game's fixed scenery).
7. **Don't "fix" a paint cost by promoting a huge layer.** It measured worse.
   Static is best.
8. **For one-off DOM effects, use the Web Animations API** (the score
   "bump" in Balloon Pop). That avoids rAF style-flush tricks, `setTimeout`
   cleanup and forced reflows.
9. **CSS animations override inline styles.** Never put a `transform`
   animation on an element whose transform JS sets.
10. **On canvas, strokes, clips and many small detail fills cost more than
   they look.** Measured 2026-11-18 at 1440p, CPU slowed 6x: a `clip()` per
   balloon cost ~7fps, round-capped curved tentacles ~3fps, Fruit Ninja's
   rotated-ellipse fruit details ~6fps, a glow behind every fruit ~10fps.
   Pre-rendering shapes to sprites and blitting them rotated was SLOWER
   here (52 to 36fps), so don't reach for that first. Fewer, simpler fills
   and one batched stroke per frame are what worked.

**Lite mode** (`js/quality.js`): after 3 consecutive seconds under 45fps a
game steps down to lite mode (level 1): particles are halved, glows are
dropped, canvas buffers drop to 70%, and `body.low-quality` stops decorative
CSS loops. A PC still under 45fps at level 1 steps down once more (level 2:
buffers at 50%, a third of the particles). Gameplay is unchanged. Since
2026-11-25 the level is **remembered on the PC for 14 days** (`localStorage`
key `lpa-quality`, was `sessionStorage`), so a slow classroom PC starts every
lesson in lite mode instead of stuttering back into it. `?lite=1` / `?lite=2`
force a level; `?lite=0` forces full quality and forgets the stored level.
The teacher can switch it by hand with the speedometer button in a game's
top-right corner (`#liteModeBtn`, `setLiteMode()`), filled while lite mode is
on. A choice made by hand never expires, and switching it OFF by hand stops
the PC from switching it back on by itself. Below 1500px wide the four
corner buttons shrink to 36px so all 25 steps fit beside them (the steps
narrow to 42-46px and the labels shrink with the screen; `layout-fit`
checks 1280, 1366 and 1536 wide).
The Spin Wheel reports its spin frames too (it has the biggest buffer).

**To check a real classroom PC:** open the site with `?fps` to show fps, the
worst frame, and whether lite mode is on.

---

## 6. Gotchas that have bitten before

- **`.stage-body` must use `justify-content:flex-start`** (or `safe center`,
  as Stages 1, 3 and 4 do). Plain `center` plus `overflow:hidden` clips
  overflowing content from both ends, silently.
- **Balloon Pop** (rebuilt 2026-11-18 from the DOM "Ball Pop") simulates in
  world units where the play area is 100 tall, so balloons stay round on
  any screen shape; hit-testing converts the tap the same way. The file
  and `pop` prefix kept their old names (`stage6-ballpop.js`).
- **Same-click race.** If a click handler attaches a new click listener to an
  ancestor, the *same* click can trigger it. Attach it with `setTimeout(fn, 0)`.
- **`renderGameIntro()`** runs at the top of each stage module, before that
  module queries the buttons the intro creates. Don't centralise it.
- **`.hidden` is `display:none !important`.** Don't put it in static markup on
  something CSS needs to show later.
- **Don't reuse `.learn-dots` outside Stage 2.** The tests count them.
- **Fruit Ninja:** tune `FRUIT_GRAVITY` and the launch speed together.
  Anti-scribble rules (2026-11-18, students scribbled with the mouse for
  huge scores): bombs are 17% of throws and cost 5; two mega bombs a round
  launch inside a cluster of bait fruit and halve the score. The blade
  NEVER freezes: a freeze (and an overheat gauge) were tried the same day
  and the class read a frozen blade as the game lagging. Measured with a
  scripted scribble against careful single swipes: scribble 67-117 points
  originally, 41-51 now; careful play 85-100.
- **Ninja Jump levels and pick-ups** (2026-11-20). `LEVELS` runs easiest
  first, each with a `diff` that colours its picker button. Pick-ups are
  not in the maps: `golden`, `triple` and `speed` list candidate spots and
  each round picks one (so a class can't learn them); a load-time check
  logs an error if a spot isn't open air. Fans are map tiles: `F` blows
  up to the first plank above it and sets the ninja down on it (the lift
  fades over its last 1.5 tiles), `<` / `>` blow along their row. Winds
  don't act inside an updraft (Windy Peak's wind crosses its fans). A
  test stands the ninja on every fan and checks where it lands.
- **Ninja Jump physics** moves by the average of the old and new vertical
  speed each frame, so jump height is identical at 20fps and 60fps. The
  levels are built on those heights (single jump 4.4 tiles, double 7.3,
  triple 10.2, spring 9.9, running jump clears about 5.9 tiles), so don't
  swap it back to a plain `v * dt`. A spring ALWAYS launches 9.9 tiles
  (`springBoost`): it used to follow the hold-jump rule, so a child who just
  walked onto one got ~5 tiles and Spring Valley's ledges were unreachable.
  Moving platforms pause at each end of their trip, level with the ledge
  they serve: without the pause they were level for an instant and stepping
  off meant falling. The level rules are written above `LEVELS`.
- **Whack-a-Jelly lanes** are `state.whackColumns` (1-5, default 4), set
  from the picker on the play area between turns. Every lane has 3 rows of
  holes and each jelly comes out of a random free one: the first version
  had one vent per lane, and a class just tapped the same spot over and
  over (2026-11-19). Rows are drawn back to front, each row's rock lips
  over its jellies, which is what makes them come up out of the holes.
- **Up to 6 teams** per game (`MAX_TEAMS` in `js/teamColorPicker.js`,
  raised from 4 on 2026-11-19). With 5-6 teams the setup rows go two
  across and the result screen lays out 3 + 3 (`:has()` rules in
  `game-intro.css` / `modals.css`). Every game is still 10 turns, so with
  6 teams some teams get one more turn than others.
- **Lesson picker** (reworked 2026-12-12 in the deck look: "rework the
  lesson selector screen according to the new design"): a teal hero
  panel (Jack, the title, IELTS Speaking as a white card on the right),
  then the lessons as cards in rows of equal width, each hosted by its
  sea character in its colour, the same one as its Aim page
  (`lessonCharacter()` in `js/lessons.js`). `renderLessonCards` sets
  `--cols-auto` to keep it three rows (15 lessons: 5 a row; up to 18 at
  6 a row); the old one-`:has()`-rule-per-count CSS is gone. Fits with
  no scroll at 1280 x 720, 1366 x 768 and 1920 x 1080; 2 a row at 900px
  or less (`css/lesson-select.css`).
- **Teacher pickers on a play area** (`.game-picker` in `css/base.css`):
  Whack-a-Jelly's lanes, Balloon Pop's players and Ninja Jump's round
  length (`state.jumpSeconds`). Shown only while the play area is `.idle`.
  Whack and Balloon Pop share the "Get ready!" panel (`.game-ready`).
- **Multiple-choice turn questions** (feedback 2026-11-20). Every team
  game except Spin the Wheel asks through `askTeamQuestion(q, bank,
  turnIndex)` in `js/questionChoices.js`. Every other turn (2nd, 4th, ...)
  is multiple choice when the question allows it; the first is always
  open, which the tests rely on. Options are built from the question's
  shape ("Which is correct? 'a / b'", "In or on?", "Is this correct?" ->
  Yes/No, "Put the words in order" -> the prompt's chunks swapped, else
  two similar answers from the same bank). Where that guesses wrong, give
  the question its own `choices: [right, wrong, ...]` (three Whack-a-Jelly
  questions do). The app marks a multiple-choice answer itself.
  `askTeamQuestion` also records the question as asked (for the deck), and
  a question borrowed from another game's bank takes its wrong options
  from that bank (`homeBank(q)`). An "X or Y?" option takes the answer's
  case, so "It or they?" offers "It" / "They", not "It" / "they".
- **The question modal** (2026-12-02). `promptParts(q)` in
  `js/questionChoices.js` splits a prompt into its KIND ("Which is
  correct?", "Fill the gap", shown as a label) and the part to read
  (quotes off, the two "a / b" options marked, `___` drawn as a line,
  word-order chunks as tiles, a trailing "(hint)" on its own line).
  Multiple choice offers up to four: bank and word-order questions take
  three wrong options; "Which is correct?" / "X or Y?" get extra wrong
  options only from safe rules (`extraWrong`: word families like in / on
  -> at, to; "more taller"; "will to see") and "Which is correct?" tops
  up with "Neither is correct" / "Both are correct" (always last).
  "Is this correct?", "A or an?" and "Countable or uncountable?" stay
  two. After the answer, the follow-up is its OWN step ("Your turn!",
  `#popFollowupDoneBtn`), then the game starts; a test that answers a
  question must click Done when it's visible.
- **Follow-up speaking tasks** (2026-12-02: "making a sentence with
  'Yes, that's correct' is not ideal"). The follow-up step's text
  comes from `followupFor(q)` in `js/questionChoices.js` ({ title, html }): a word or short
  phrase gets "Now make a sentence using X"; two forms get a sentence
  each; "Is this correct?" answered No gets "say the correct sentence";
  an answer that is a question gets "ask your partner"; everything else
  (Yes, whole sentences) takes the next of the lesson's six `followUps`
  in `js/lessons.js`. A new lesson needs its own `followUps`.
- **Guided practice alternatives** (2026-12-02). Chips are single words;
  a sentence with "and"/"or", or two nouns that can swap, lists the
  other right orders in `alts` (`tests/lessons.spec.js` fails a sentence
  with "and" and no `alts`).
- **Team colours on text** (2026-12-02: "the white team's points can't be
  seen"). Text and borders never use `--tc` directly: `teamColorVars()`
  in `js/teamColorPicker.js` also sets `--tc-ink` (on a light surface;
  white and pale colours darken), `--tc-lit` (on the dark footer; black
  and navy lighten) and `--tc-on` (text on a solid team-colour fill).
- **Jelly Dance timing and sound.** The song is scheduled on the audio
  clock a moment ahead from inside the round's rAF loop
  (`scheduleMusic`), through its own `songBus` gain node, which is
  unplugged by `cancelDanceRound()` so leaving the stage silences it at
  once. Visuals and judging run on `performance.now()` mapped to the
  song start, less the output latency, so a muted or suspended audio
  context never stalls the game. The chart is the tune: each melody
  note is a bubble, lane by pitch; easy songs keep only on-beat notes,
  hard ones add doubles. `debugDanceAutoplay(true)` (tests only) hits
  every bubble on time.
- **The question deck** (`js/questionDeck.js`, 2026-11-27). A game never
  indexes its bank by turn: at the start it calls `pickQuestions(BANK)`
  and stores the questions themselves in `state.xQuestionOrder`. "Asked"
  is remembered per lesson, by prompt text, until the page reloads (a
  restart or lesson switch keeps it). Spin the Wheel's slice points are
  `WHEEL_POINTS` in its stage file, no longer a field on each question.
- **The question is always the centre of attention** (feedback
  2026-11-18). Every game's question modal (`.modal-question` in
  `css/modals.css`) fills most of the screen over a dark backdrop, with the
  text sized off both height and width; Stage 3's question and Stage 13's
  prompts are the biggest text on their screens. Keep it that way when
  adding a stage. Prompt wording is "Which is correct?" / "Is this
  correct?", not "...right?".
- **Test-only hooks.** A few game modules export `debug...` functions
  (`debugCollectAllStars`, `debugJumpInternals`, `debugBalloonTargets`,
  `debugPlaceBomb`, `debugWhackTargets`, `debugDice`, `debugWordsearch`)
  so tests can reach a game state without playing it by hand (the word
  search's tells a test where each word is). Nothing in the app calls them.
- **Hover lifts need room.** A button that lifts or scales on hover inside
  an `overflow:hidden`/`auto` box gets its top sliced off. The step bar and
  the Stage 13 tabs have a few px of padding for this.
- **World units, not percentages** (Neon Arena, 2026-11-22). Neon kept
  x and y as separate percentages of width and height, so on a 2:1
  board everything moved, aimed and collided twice as far sideways
  ("feels squashed"). It now uses the Balloon Pop / Whack scheme: the
  arena is 100 units tall and `worldW` wide. Zombie Dash goes further:
  a fixed 160x90 field, scaled to fit and centred.
- **Sharper buffers cost frames.** Neon Arena and Zombie Dash raise the
  shared 820px buffer cap to 1024 (`maxBufferWidth`). Measured on Neon at
  2560x1440, CPU 6x: 820px 57fps, 1024px 55fps, 1280px 40fps. Don't go
  past 1024 for an action game.
- **One game loop per round** (Billiards, 2026-11-22, "black screen
  crash"). Billiards never stopped its loop at the end of a turn, so
  every turn stacked another one (5 turns = 5x physics speed), and
  between turns nothing repainted after a resize. It now stops at the
  turn's end, repaints on resize, and survives a bad frame. It was also
  the only game using `ctx.roundRect`, which older Chrome/Safari lack;
  use `roundRectPath()` (or arcTo) for rounded shapes.
- **Fair lanes** (Whack-a-Jelly, 2026-11-22). Each lane is a student,
  so the next jelly goes to the lane that has had the fewest (never more
  than one ahead), and every lane draws the same jelly / golden / puffer
  sequence. Random free holes were fair only on average.
- **One question per lane** (Whack-a-Jelly, 2026-11-23). Each player on
  the team answers a question before the turn (`askTeamQuestion(q, bank,
  n, { label: 'Lane 2 of 4' })`; `label` is shown above the question in
  the shared modal). `state.whackQuestionsAsked` walks the deck's picks
  and picks ten more when it runs out; still 10 turns a game. After the
  last question a "Get ready!" panel waits for the teacher's **Go!**
  (`#whackGoBtn`) so players can reach their lanes. Tests that start a
  turn must answer until `#popQuestionOverlay` is hidden, then click Go.
- **Speaking dice physics** (2026-11-23). Each throw is simulated in full
  before it plays (`simulate()` in `js/stages/dice.js`: 1/120 s steps,
  bounces, rim, friction, tip-overs every dice-width) and played back as
  transforms; the face sequence is built afterwards to end on the number
  rolled. It always settles (hard cap 1.8 s since 2026-12-02, ~1 s typical) and is safe
  with a constant `Math.random`, which the regression test relies on.
- **Scrambles must be scrambled.** Use `scramble()` from `js/utils.js`,
  never `shuffle()`, for unscramble tasks: it guarantees the words don't
  come out in (or nearly in) the right order. Stage 13 seeds it with
  `seededRandom(answer)` so the board and the printed sheet match.
- **Zombie Dash's questions** come from the other games' banks (all of
  them, one pool; `js/content/stage17-zombies.js`, applied LAST in
  `main.js`), so a new lesson needs no block for it. `bankOf(q)` gives multiple-choice turns
  like-for-like wrong options.
- **The turn-result screen** is a grid of equal cards (one column per
  team, 3 + 3 for five or six), a "+N this turn" tag on the team that
  just played and "In the lead" on the leader. `teamGameFlow.js` works
  out the turn's points from the last total it showed.
- **Environment themes** (2026-11-22). Ninja Jump levels take a
  `theme` (`jungle`, `desert`, `snow`, `volcano`; none = the dojo look):
  it changes the backdrop, block / plank colours and how `^` is drawn
  (thorns, cactus, icicles, lava), never the rules. Zombie Dash levels
  are themed by their obstacle and zone types (palm, log, cactus, pine,
  lava; river, quicksand, snow, ash).
- **Taken team colours** stay full colour with a cross and the owner's
  team number (a faded swatch read as a different, pastel colour).
- **Assigning a canvas's size wipes it**, even to the same value.
  `createCanvasResizer` now only assigns when the size changed, and every
  game's resize callback must repaint: the Spin Wheel had none and went
  blank after F11 or a window resize (2026-11-25).
- **Restarting a CSS animation**: never remove-class /
  `void el.offsetWidth` / add-class, which forces a full-page layout
  mid-frame; take the class off now and put it back two frames later
  (the old `replayClass` helper went with Star Defender, 2026-12-08).
- **Don't draw from pointer handlers** when a loop is already running
  (Billiards drew the whole table on every mouse move during an aim drag,
  several times a frame on a high-rate mouse or touch board).
- **No emoji anywhere** (UI, text or comments). Use monochrome symbols
  (✓ ✗ ← → ↺ ♥ ✕), text, or SVGs from `js/icons.js`.
- Use `confirmDialog()`, never the browser's `confirm()`.
- **A delayed "next question" is a timer too.** Stage 3 used a bare
  `setTimeout` to move on after an answer; leaving the stage inside that
  ~1s let it fire, and question 2's countdown beeped behind Guided practice.
  Keep the id and clear it in the stage's cancel function.
- **Stage 13 (Practice questions) is set up once per lesson** (`state.qsStarted`), so answers
  already revealed stay revealed when you move to another stage and back.
- **Rocket Road and Jelly Sledge levels must stay beatable.** Both
  modules are DOM-free, so `tests/new-games.spec.js` imports them and
  checks every level: Rocket Road's `autopilot()` must come 1st in a
  30 s turn on every level with few bumps, and beat a car left alone
  (no input); each Sledge level's `solution` (three-point curves,
  `curveLine`) must reach its star within `ink` and outside `nodraw`.
  After changing speeds, gaps, the level mix, gravity, friction or a
  level, run that file. Rocket Road's tracks come from one seeded
  random sequence, so anything that draws from it (scenery included)
  reshuffles the whole track. In Jelly Sledge a spring needs a long
  flat landing, and is checked before solids (a spring lying on a box's
  top edge never fired otherwise); a level with one obvious shortcut
  needs a no-draw zone that blocks it.
- **Rocket Road's cost is its pictures.** Each is drawn once into a
  small canvas and then scaled, and at 1440p with the CPU slowed 6x the
  scaled draws were the frame rate (36 to 48fps while driving, others
  60). What helped: drawing only every other roadside picture and none
  far off, smaller city buildings, and drawing everything except the
  cars unsmoothed (`imageSmoothingEnabled = false`, ~8fps in Neon
  City). Lite mode looks less far and reaches 56-58fps. The road itself
  (about seven batched fills) is cheap.

---

## 7. Testing

```
npm install && npx playwright install chromium   # once
npm test                                         # serial (workers: 1); serves on :8934
```

| Spec | Covers |
|---|---|
| `full-regression` | every stage with zero console errors; modulepreload list matches `js/`; Gallery → Practice questions → Word Shake; the whole track walked Next and Back to the Quiz Show's Finish; Role-play (lines uncover, four cards print, A's card never shows B's facts, the cards fit their printed page in every lesson); Word search (drag or tap first and last letter, two letters find nothing, Show answers, New puzzle asks then changes the grid, all found, the printout is the board's grid, the answers copy banded); Bingo (clues one at a time, the answer hidden until shown, Check a card: stamps, a line of four, full house, no card 33; 32 cards on 8 pages, card 5 on paper = card 5 on the board) |
| `layout-fit` | every game's play area clears the step bar and footer at 1280x720, 1366x768, 1536x730; the game footer stays slim; the step bar (open group and menu buttons) fits beside the corner buttons; lesson pages 1-14 clip nothing at 1920x1080, 1600x900, 1366x768, 1280x720 |
| `lessons` | every lesson through every stage; guided practice is one word per chip and accepts its `alts`; every lesson's role-play (six A/B lines, both cards filled), word search (ten different words, A-Z, 3-11 letters, they fit a grid) and bingo (20 different answers, no clue containing its answer) |
| `question-banks` | 15+ questions per game per lesson, no repeats in a bank; the deck asks no repeats until a lesson's questions run out; no open question shows its answer in its label or hint |
| `team-games`, `new-games` | real played turns through the result modal (incl. Balloon Pop's players, questions per player, Get ready / Go and the −3 bomb; Jelly Blaster's levels, Jelly Dance hits by key and by autoplay and its Expert moves, Whack's new creatures, the follow-up lines, Fruit Ninja's ice fruit slows everything; Rocket Road: every level won from the back headless (and the autopilot beats no input), hops / ramps / boxes / MEGA smashes / lane dodges / leapfrogs, a browser turn on the autopilot, lanes and hops by key, button and tap; Jelly Sledge: every level's stored solution reaches its star within the ink and outside no-draw zones, no level can be won without a line, drawing / no-draw / undo / miss / win / first-go bonus / level per lap); Pick a name opens from the top bar and closes by button and Escape; at 820x1180 the open group's circles scroll without overlapping, the menu buttons clear the corner buttons, and pages scroll; the worksheet's key is on its own page and the rules fit one; every game menu has its tagline |
| `gallery` | the Gallery walk board (cards covered until uncovered, Show all / Hide all, reveal, step through, answers stay), fit at 1280x720, and its print: six full A4 posters, two answer sheets to a page |
| `ielts-content` | every written IELTS band against IELTS_LESSON_TEMPLATE.md (counts, models, games, pictures, the shared exam) and its pages open |
| `word-games` | Word Race: the machine lands on a lesson word, scoring by length, wrong letter / empty / unknown word, Allow, Next player, the scoreboard, the answer-sheet print; Word Snake: a wrong first letter refused, the snake grows by each word (a gap after New letter), a used word refused, time ends the turn and the next team carries on the same snake |
| `ielts` | the IELTS menu, the 23-step track and its Back / Next, the class activities (team points, votes, band guesses, the mock test's parts and swap), every page (vocabulary, Practice: reveal, Show, Show all, screens, prints; tips, parts), the pages fit 720p, the games' own questions, every printout |
| `reef-draw` | Reef Rescue: pearls, build, upgrade, too few pearls, a wave played out by `debugReefSkip` (stopped + leaks = all, the score to the total), the next team's own reef, leaving gives back; waves grow. Draw It!: 3-2-1, the picture and clock, Pens down, each team's question, only right answers can win, +1 / +3, a new picture next round, leaving gives back; every picture kind valid and inside the board |
| `menus-options` | the step bar's groups and menus (open, Escape, outside click, pick), each Next names the next step; Word search levels (easy small and across / down only, hard 14 and backwards, asks before changing a started puzzle, remembered); Questions: Lesson / Your own / None shared and remembered, Your own's one tap, None goes straight to the turn, Draw It! with None; Restart game back to the team screen with scores at 0; every game's start-screen picture, kind and Let's play; Let's play goes full screen with the corner buttons in one row; Draw It! with a tie; teams start with no colour, team 1 can take any, the rest get one at Start |
| `rounds` | the rounds picker (shared, remembered), rounds x teams turns, the round box, End game in every game; the victory screen's winner and podium |
| `music` | each game's loop starts with the play and stops with the turn, leaving and restart; the music button |
| `quality` | lite mode off by default, forced on, auto-triggers, remembered / forgotten, level 2; `?fps` meter; Spin Wheel repaints after a resize |
| `perf`, `perf-games` | fps floors and the per-game main-thread survey at 1440p, CPU 6× slower (load `?lite=0`) |
| `soak` (opt-in: `SOAK=1`) | plays every game for many turns with 6 teams, leaves rounds half-way, restarts; checks memory, DOM nodes and listeners stay flat |

Tests run serially on purpose: running them in parallel made the game-loop
specs flaky.

---

## 8. Known limitations and ideas not yet done

- **Caching on Vercel was left at the defaults on purpose.** File names have
  no version stamps, so aggressive caching could mix old and new modules just
  after a deploy.
- `color-mix()` (team tints) needs a 2023+ browser. Older browsers fall back
  to untinted cards.
- Practice questions' revealed answers are lost on a page refresh.
- Ideas not started: a teacher settings panel (edit questions, round
  lengths), more question sets, and tuning after classroom testing.
