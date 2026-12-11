# IELTS Speaking lesson template

How to write an IELTS Speaking lesson for this app. Hand this file to
Claude with one line, for example:

> Write band 5.0–6.0 of Education, following IELTS_LESSON_TEMPLATE.md.

or, for a new topic:

> Write the Technology topic: the exam, then band 4.0–5.0.

A lesson is **content only**: no page code changes. The finished example is
`js/content/ieltsEducation.js` (Education, band 4.0–5.0). Copy its shape.

---

## 1. How a topic is organised

One file per topic: `js/content/ielts<Topic>.js` (e.g. `ieltsTechnology.js`).

| Part | Written | What it is |
|---|---|---|
| `EXAM` | **once per topic** | The test itself: Part 1 and Part 3 question sets and the Part 2 cue cards. The real exam asks the same questions at every band, so they are shared by all six bands. |
| `BAND_<n>` | **once per band** | Everything that changes with the level: aims, vocabulary, tips, the *support* for each exam set, the game questions. |

`ieltsTheme(EXAM, { '4': BAND_4, '5': BAND_5 })` (in
`js/content/ieltsTheme.js`) joins them. Bands are keyed by their lower
score: `'2'` = 2.0–3.0, `'3'` = 3.0–4.0, `'4'` = 4.0–5.0, `'5'` = 5.0–6.0,
`'6'` = 6.0–7.0, `'7'` = 7.0–8.0. A band not in the object shows
"Coming soon" in the menu.

**A new topic** also needs one line in `js/ielts.js`: import the file and set
`content: <TOPIC>` on its entry in `IELTS_THEMES` (the 12 topics are
already listed there with their menu pictures).

**A new band of an existing topic** is only a new `BAND_<n>` block and one
more key in the `ieltsTheme(...)` call. The exam is already written.

---

## 2. The exam (once per topic)

Each set has a `key`: a short lowercase name the bands use to attach their
support to it. Don't rename a key once bands use it.

| Field | Count | Notes |
|---|---|---|
| `part1` | 3 sets | `{ key, title, questions }`. 5 questions each, about the student's own life. Familiar, everyday questions, as a real examiner asks them. |
| `part2` | 3 cue cards | `{ key, title, topic, points, explain, followUps }`. `topic` starts "Describe..."; 3 `points` (lowercase, no full stop: "who this teacher was"); `explain` starts "and explain..."; 2 `followUps` (the examiner's short questions after the talk). |
| `part3` | 3 sets | `{ key, title, questions }`. 4 questions each, about people and society in general (opinions, comparisons, the future), linked to the Part 2 topics. |

---

## 3. A band (once per band)

| Field | Count | Notes |
|---|---|---|
| `title` | 1 | Shown under the lesson name, e.g. "Talking about education". |
| `aims.objective` | 1 | "By the end of this lesson, you will be able to..." |
| `aims.canDo` | 4 | Short can-do statements. |
| `aims.focus` | 3 | `{ head, text }`: Vocabulary, Speaking, Skill. |
| `aims.warmer` | 1 | A warm-up question. |
| `aims.scene` | 1 | A picture (see section 5). |
| `vocab` | 10 | `v(word, form, ipa, syl, stress, meaning, examples, uses, scene, alt)`, see below. |
| `tips` | 6 | `{ title, text, phrases (4), example: { q, weak, better } }`. Tips 1–4 for Part 1, 5 for Part 2, 6 for Part 3. `weak` is a too-short answer; `better` fixes it with the tip. |
| `part1` | 1 per exam key | `{ <key>: { phrases, words, model, levelUp, extend } }`, see below. |
| `part2` | 1 per exam key | `{ <key>: { plan, phrases, words, model } }`, see below. |
| `part3` | 1 per exam key | Same as `part1`. |
| `paraphrase` | 8 | Don't Say It!: `{ q, banned, starts }`. `q` is a Part 1 question; `banned` 1–3 of its key words (each must be in `q`); `starts` 2 good first sentences that say none of them. |
| `opinions` | 4 | Opinion Line: `{ statement, for (3), against (3) }`. A Part 3 statement ending in a full stop, with three short ideas each way at the band's level. |
| `opinionPhrases` | 3 | `{ head, items (2) }`, heads exactly Agree, Disagree, In the middle. |
| `examiner` | 4 | Be the Examiner: `{ q, band, a, good, fix, marks }` at bands 4, 5, 6 and 7 in that order (for a high band, keep 4–7 or move the range up and change the test). `marks` are `[phrase, 'good' \| 'fix']`, each phrase copied exactly from `a`. |
| `followUps` | 6 | Short instructions the games say after a question ("Now add an example: For example, ..."). |
| `games` | see below | The shared games ask these. |

### Vocabulary item: `v(...)`

| Argument | Notes |
|---|---|
| `word` | Lowercase; a phrase is fine (`'online course'`). |
| `form` | `'noun (countable)'`, `'verb'`, `'adjective'`, `'noun phrase'`... |
| `ipa` | British IPA between slashes, with the stress mark if it has two or more syllables: `'/ˈsʌbdʒɪkt/'`, `'/strɪkt/'`. |
| `syl`, `stress` | The syllables and the index of the stressed one: `['sub', 'ject'], 0`. A phrase's syllables run on (`['on', 'line', 'course'], 2`). |
| `meaning` | One plain sentence at the band's level. |
| `examples` | 3 sentences that use the word. The first is the main one (the slide and the handout show it). |
| `uses` | 4–5 `[phrase, sentence]` pairs: what the word goes with (collocations, prepositions, common patterns), each in a sentence. The first 3 phrases print as "Words that go together". Put a changeable part in brackets: `'a degree in (business)'`. |
| `scene`, `alt` | A picture of the word and a description of it (section 5). |

### Part 1 / Part 3 support (for each exam key)

| Field | Count | Notes |
|---|---|---|
| `phrases` | 3 groups | `{ head, items }`, 3 items each: sentence starters ending in "...". |
| `words` | 8 | A word bank for answering the set's questions. |
| `model` | 1 | `{ q, a }`: `q` is the **index** of the question it answers (0 = the first); `a` is the model answer at the band (lengths in section 4). |
| `levelUp` | 4 | `[simple, stronger]` pairs: a phrase a student at this band would say, and the same idea about half a band higher. |
| `extend` | 3 | Ways to keep talking: "Then and now: Back then I..., but now I...". |

### Part 2 support (for each exam key)

| Field | Count | Notes |
|---|---|---|
| `plan` | 4 | `'Heading: frame...'`, one for each point and the explain line: `'Who: The teacher I want to talk about is...'`. |
| `phrases` | 3 groups | Start / Move on / Finish, 2–3 items each. |
| `words` | 8 | Word bank for the talk. |
| `model` | 1 | The model talk, one paragraph, covering every point in order. |

### Games

| Field | Count | Notes |
|---|---|---|
| `pop` | 15 | 10 `Which word means "..."?` with the vocab word as `answer` (the prompt must not contain the answer), then 5 open questions: `Answer with a reason: ...` with `answer: 'e.g. ...'`. |
| `fruit` | 14 | 10 `Complete the sentence: "... ___ ..."` (one gap, `answer` is the missing word as it appears) then 4 open `Answer with...` questions (`answer: 'e.g. ...'`). The first 8 gap sentences are the handout's gap fill. |
| `whack` | 10 | `Which is correct? 'I do / make my homework.'`: one `a / b` choice, `answer` is the right one. The first 6 are the handout's "circle the correct word". |
| `dice` | 6 | `q(question, [2 starters with ___], [4 words])`. |
| `words` | 10 | CAPITALS, letters only, 3–11 letters: the word search, Word Shake, Word Race and Word Snake use them. |

---

## 4. Writing at the band

The exam questions are the same for every band; the band changes the
support. Lengths are word counts.

| Band | Language in the support | Part 1 model | Part 3 model | Part 2 model | Vocabulary |
|---|---|---|---|---|---|
| 2.0–3.0 | Single words and very short sentences; present simple; *and*. Starters are fill-in frames ("I like ___."). | 10–20 | 15–25 | 50–70 | Concrete, everyday nouns and verbs. |
| 3.0–4.0 | Short simple sentences joined with *and, but, because*; present and past simple. | 20–30 | 25–35 | 70–90 | Common topic words. |
| 4.0–5.0 | Answer + reason + example; past and present; *so, also, for example*. (The Education lesson.) | 30–40 | 40–50 | 90–110 | Topic words plus their main collocations. |
| 5.0–6.0 | Longer answers; comparing, contrasting; *although, whereas*; present perfect; some less common words. | 40–55 | 50–65 | 120–150 | Less common words, more collocations. |
| 6.0–7.0 | A range of tenses and linking; conditionals; hedging (*I'd say, it depends*); natural collocations. | 50–65 | 60–80 | 150–180 | Precise collocations, some idiomatic phrases. |
| 7.0–8.0 | Fluent and precise; abstract ideas; idioms used naturally; speculating and evaluating. | 55–75 | 70–90 | 170–200 | Idiomatic and abstract vocabulary. |

`levelUp` always lifts by about half a band from the band being written.

---

## 5. Pictures

Every vocab word, and the aims, has a picture: a scene on a 400 × 300 board,
drawn by `js/galleryArt.js`.

```js
{ bg: 'classroom', items: [C('EXAM', 200, 100, 40, { color: '#fff' }), I('desk', 200, 268, 1.2), P(90, 262, 1.6, { shirt: BLUE, face: 'think' })] }
```

- `bg`: a background (`classroom`, `room`, `bedroom`, `kitchen`, `park`, `sky`, `party`, `plain`...; the list is `BACKGROUNDS` in `js/galleryArt.js`).
- `I(kind, x, y, scale, options)`: a thing; the kinds are `ART_KINDS` in `js/galleryArt.js`.
- `P(x, y, scale, options)`: a person (`shirt`, `hair`, `hairStyle`, `face`, `arms`, `hat`, `glasses`, `adult`...).
- `L(text, x, y, size)`: a label; `C(text, x, y, size)`: text on a board.
- `alt`: one sentence describing the picture.

Reuse the kinds that exist; a word that can't be drawn well gets a simple
scene with a label rather than a new drawing.

---

## 6. Rules

- British English and curly apostrophes (`’`), as in the example file.
- No emoji.
- No giveaways: a prompt never contains its answer; word boxes print A–Z
  (the app sorts them).
- Model answers must answer their question, cover every cue-card point in
  order (Part 2), and stay inside the band's length.
- Keep the counts in the tables: the pages and printouts are laid out for
  them, and the test checks them.

---

## 7. Checking a lesson

1. `npx playwright test tests/ielts-content.spec.js`: checks every written
   band's counts and fields, the model answers' questions, the game
   questions, and opens each lesson's pages with no errors.
2. Open the lesson once in the app and print one support sheet to check it
   by eye. One check per topic is enough.

## 8. Writing many lessons cheaply

- One fresh Claude session per topic (`/clear` between topics); long
  conversations are the biggest cost.
- Write the topic's exam and its band 4.0–5.0 first, check them, then the
  other bands from that band (same exam, new support).
- Drafting from this template works well on a cheaper model (`/model`
  Sonnet); use Opus to review.
