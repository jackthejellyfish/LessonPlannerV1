const { test, expect } = require('@playwright/test');

// Committed version of the scratchpad "full regression" script this project
// has hand-written fresh every session — see PROJECT_STATE.md. Sweeps every
// stage via the stepper and asserts zero console/page errors throughout,
// plus a few deeper per-stage smoke checks. Fullscreen game stages hide the
// visible stepper by design (see css/fullscreen-game.css), so steps are
// clicked via locator.evaluate(el => el.click()) to bypass Playwright's
// visibility gate rather than treating that as a bug.
//
// .wrap (stepper + all 36 stages) stays hidden behind the lesson-select
// screen (js/lessons.js) until a lesson card is picked — every test clicks
// the first card right after goto() purely to get past that gate; which
// lesson is picked doesn't matter for these structural assertions.

test('all 36 steps are reachable with zero console/page errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`CONSOLE: ${msg.text()}`); });

  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');

  const steps = page.locator('.step');
  await expect(steps).toHaveCount(36);

  for (let i = 0; i < 36; i++) {
    await steps.nth(i).evaluate((el) => el.click());
    await page.waitForTimeout(150);
  }

  expect(errors).toEqual([]);
});

test('stage 1 Start lesson button advances to stage 2', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.click('.step >> nth=0');
  await page.click('#stage1 .btn-primary');
  await expect(page.locator('#stage2')).not.toHaveClass(/hidden/);
});

// Stage 2 is a one-rule-at-a-time slideshow now, not an accordion —
// Next advances through the rules and then the worked examples.
test('stage 2 advances one rule at a time', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(1).evaluate((el) => el.click());

  // Exactly one card on screen, and Previous is a dead end on slide 1.
  // The picture examples come first, then the rules.
  await expect(page.locator('.learn-card')).toHaveCount(1);
  await expect(page.locator('.learn-card-demo')).toHaveCount(1);
  await expect(page.locator('#learnPrevSlideBtn')).toBeDisabled();
  while (await page.locator('.learn-card-demo').count()) await page.click('#learnNextSlideBtn');

  const firstRule = await page.locator('.learn-rule-name').textContent();
  await page.click('#learnNextSlideBtn');
  await expect(page.locator('.learn-rule-name')).not.toHaveText(firstRule);
  await expect(page.locator('#learnPrevSlideBtn')).toBeEnabled();
  await expect(page.locator('.learn-card')).toHaveCount(1);

  // Back returns to the rule we came from.
  await page.click('#learnPrevSlideBtn');
  await expect(page.locator('.learn-rule-name')).toHaveText(firstRule);

  // On the last slide the arrow stops and the footer's Next takes over
  // (it nudges), so there is one way forward, not two.
  const slides = await page.locator('.learn-dots .demo-dot').count();
  for (let i = 0; i < slides && await page.locator('#learnNextSlideBtn').isEnabled(); i++) await page.click('#learnNextSlideBtn');
  await expect(page.locator('#learnNextSlideBtn')).toBeDisabled();
  await expect(page.locator('#learnNextBtn')).toHaveClass(/nudge/);
  await page.click('#learnNextBtn');
  await expect(page.locator('#stage3')).not.toHaveClass(/hidden/);
});

test('stage 11 Balloon Pop starts a round without errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  // The setup screen opens on a menu now (New game / How to play).
  await page.click('#popNewGameBtn');
  await page.click('#popStartBtn');
  await page.waitForTimeout(300);

  expect(errors).toEqual([]);
});

test('stage 10 shows the worksheet on one screen and reveals answers on tap', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(13).evaluate((el) => el.click());
  await page.waitForTimeout(200);
  // Gap fill, unscramble and sentences; free writing is on paper only.
  await expect(page.locator('.ws-col')).toHaveCount(3);
  await expect(page.locator('.ws-item')).toHaveCount(15);
  // Everything fits without scrolling at 1280x720.
  const fits = await page.$eval('#qsQuestionArea', (el) => el.scrollHeight <= el.clientHeight + 1);
  expect(fits).toBe(true);
  // Answers start hidden; a tap shows one, a section button shows five.
  await expect(page.locator('.ws-item.revealed')).toHaveCount(0);
  await page.locator('.ws-item').first().click();
  await expect(page.locator('.ws-item.revealed')).toHaveCount(1);
  await page.locator('.ws-col-reveal').nth(1).click();
  await expect(page.locator('.ws-item.revealed')).toHaveCount(6);
  await page.click('#qsRevealAllBtn');
  await expect(page.locator('.ws-item.revealed')).toHaveCount(15);
  await expect(page.locator('#qsRevealAllBtn')).toHaveText(/Hide all/);
});

test('the last stage has a Finish button that returns to the lesson picker', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  const steps = page.locator('.step');
  // Zombie Dash leads on to Jelly Dance (2026-12-02), Jelly Dance to
  // Rocket Road (was Jelly Moto) and Rocket Road to Jelly Sledge
  // (2026-12-04); since 2026-12-06 Jelly Sledge leads on to Frog Feast,
  // Cake Tower and the Quiz Show, which has the Finish; and since later
  // that day Cake Tower leads on to Seal Sumo and Sea Ladders first,
  // then Busy Bees (also 2026-12-06), then the Quiz Show.
  await steps.nth(19).evaluate((el) => el.click());
  await page.locator('#zombieNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage21')).not.toHaveClass(/hidden/);
  await page.locator('#danceNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage22')).not.toHaveClass(/hidden/);
  await page.locator('#roadBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage21')).not.toHaveClass(/hidden/);
  await page.locator('#danceNextStageBtn').evaluate((el) => el.click());
  await page.locator('#roadNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage23')).not.toHaveClass(/hidden/);
  await page.locator('#sledBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage22')).not.toHaveClass(/hidden/);
  await page.locator('#roadNextStageBtn').evaluate((el) => el.click());
  await page.locator('#sledNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage24')).not.toHaveClass(/hidden/);
  await page.locator('#frogNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage25')).not.toHaveClass(/hidden/);
  await page.locator('#cakeBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage24')).not.toHaveClass(/hidden/);
  await page.locator('#frogNextStageBtn').evaluate((el) => el.click());
  await page.locator('#cakeNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage26')).not.toHaveClass(/hidden/);
  await page.locator('#sealBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage25')).not.toHaveClass(/hidden/);
  await page.locator('#cakeNextStageBtn').evaluate((el) => el.click());
  await page.locator('#sealNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage27')).not.toHaveClass(/hidden/);
  await page.locator('#seaBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage26')).not.toHaveClass(/hidden/);
  await page.locator('#sealNextStageBtn').evaluate((el) => el.click());
  await page.locator('#seaNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage28')).not.toHaveClass(/hidden/);
  await page.locator('#beeBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage27')).not.toHaveClass(/hidden/);
  await page.locator('#seaNextStageBtn').evaluate((el) => el.click());
  await page.locator('#beeNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage29')).not.toHaveClass(/hidden/);
  await page.locator('#shakeBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage28')).not.toHaveClass(/hidden/);
  await page.locator('#beeNextStageBtn').evaluate((el) => el.click());
  await page.locator('#shakeNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage30')).not.toHaveClass(/hidden/);
  await page.locator('#sushiBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage29')).not.toHaveClass(/hidden/);
  await page.locator('#shakeNextStageBtn').evaluate((el) => el.click());
  await page.locator('#sushiNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage31')).not.toHaveClass(/hidden/);
  await page.locator('#deepBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage30')).not.toHaveClass(/hidden/);
  await page.locator('#sushiNextStageBtn').evaluate((el) => el.click());
  // Deep Sea -> Word Race (39) -> Word Snake (40) -> Reef Rescue (42) -> Draw It! (43) -> Quiz Show (32), by the track.
  await page.locator('#deepNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage39')).not.toHaveClass(/hidden/);
  await page.locator('#wrBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage31')).not.toHaveClass(/hidden/);
  await page.locator('#deepNextStageBtn').evaluate((el) => el.click());
  await page.locator('#wrNextBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage40')).not.toHaveClass(/hidden/);
  await page.locator('#snakeBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage39')).not.toHaveClass(/hidden/);
  await page.locator('#wrNextBtn').evaluate((el) => el.click());
  await page.locator('#snakeNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage42')).not.toHaveClass(/hidden/);
  await page.locator('#reefBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage40')).not.toHaveClass(/hidden/);
  await page.locator('#snakeNextStageBtn').evaluate((el) => el.click());
  await page.locator('#reefNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage43')).not.toHaveClass(/hidden/);
  await page.locator('#drawBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage42')).not.toHaveClass(/hidden/);
  await page.locator('#reefNextStageBtn').evaluate((el) => el.click());
  await page.locator('#drawNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage32')).not.toHaveClass(/hidden/);
  await page.locator('#quizBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage43')).not.toHaveClass(/hidden/);
  await page.locator('#drawNextStageBtn').evaluate((el) => el.click());
  await page.locator('#quizFinishBtn').evaluate((el) => el.click());
  await expect(page.locator('#lessonSelect')).not.toHaveClass(/hidden/);
  await expect(page.locator('#wrap')).toHaveClass(/hidden/);
});

// Practice questions moved to just after the Gallery walk, and Free
// practice and Jelly Maze went (2026-12-05).
test('the gallery leads to the practice questions, and they lead to Balloon Pop', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(12).evaluate((el) => el.click());
  await expect(page.locator('#galleryNextBtn')).toContainText('Practice questions');
  await page.click('#galleryNextBtn');
  await expect(page.locator('#stage14')).toBeVisible();
  await expect(page.locator('#stage14 h2')).toContainText(/question/i);
  await page.click('#qsBackBtn');
  await expect(page.locator('#stage13')).toBeVisible();
  await page.click('#galleryNextBtn');
  await page.click('#qsNextStageBtn');
  await expect(page.locator('#stage15')).toBeVisible();
  await expect(page.locator('#popSetup')).toBeVisible();
  // The guided practice leads straight on to the running dictation.
  await page.locator('.step').nth(3).evaluate((el) => el.click());
  await expect(page.locator('#guidedNextBtn')).toContainText('Running dictation');
  await expect(page.locator('#freeSlideTask, #mazeNewGameBtn, #compactModeBtn')).toHaveCount(0);
});

// index.html preloads every JS module so the browser fetches them all at
// once instead of one import layer at a time. The list is hand-kept, so
// this pins it to the files actually in js/: a new module that isn't
// listed loads a round trip late, and a deleted one left in the list is
// a 404 on every page load.
test('index.html preloads exactly the modules in js/', async ({ page }) => {
  const fs = require('fs');
  const path = require('path');
  const root = path.join(__dirname, '..');
  const onDisk = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.js')) onDisk.push(path.relative(root, full).split(path.sep).join('/'));
    }
  })(path.join(root, 'js'));
  const expected = onDisk.filter((f) => f !== 'js/main.js').sort();

  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const listed = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort();
  expect(listed).toEqual(expected);

  // And the page still loads cleanly with them.
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  expect(errors).toEqual([]);
});

// Answering a Stage 3 question starts a ~1s pause before the next one.
// Leaving the stage during that pause used to let it fire anyway, so
// question 2 and its countdown beeps ran on behind Guided practice.
test('stage 3 stops completely when you leave it straight after answering', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(2).evaluate((el) => el.click());
  await page.locator('.mc-option').first().click();
  await page.click('#controlledNextBtn');
  await page.waitForTimeout(2000);
  await expect(page.locator('#mcCounter')).toHaveText(/Question 1 of/);
  await expect(page.locator('#semiTimerNum')).not.toHaveText('');

  // Coming back picks up where it left off: the answered question moves on.
  await page.locator('.step').nth(2).evaluate((el) => el.click());
  await expect(page.locator('#mcCounter')).toHaveText(/Question 2 of/);
});

test('stage 4 Clear puts the words back without restarting the timer', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(3).evaluate((el) => el.click());
  await page.waitForTimeout(2300);
  await page.locator('#chipBank .chip').first().click();
  await expect(page.locator('#answerStrip .chip')).toHaveCount(1);
  await page.click('#semiReset');
  await expect(page.locator('#answerStrip .chip')).toHaveCount(0);
  const left = Number(await page.textContent('#semiTimerNum'));
  expect(left).toBeLessThan(30);
});

test('opening the lesson picker stops a running stage 3 countdown', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(2).evaluate((el) => el.click());
  await page.click('#changeLessonBtn');
  await page.click('#confirmOkBtn');
  const before = await page.textContent('#mcTimerNum');
  await page.waitForTimeout(1500);
  expect(await page.textContent('#mcTimerNum')).toBe(before);
});

test('the stage 10 worksheet keeps revealed answers when you leave and come back', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(13).evaluate((el) => el.click());
  await page.locator('.ws-item').nth(2).click();
  await page.locator('.step').nth(12).evaluate((el) => el.click());
  await page.locator('.step').nth(13).evaluate((el) => el.click());
  await expect(page.locator('.ws-item').nth(2)).toHaveClass(/revealed/);
});

// Stages 5 and 6 (added 2026-11-22): running dictation and class survey.
test('running dictation reveals its six sentences one at a time, and prints them for cutting out', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(4).evaluate((el) => el.click());
  await expect(page.locator('.dict-item')).toHaveCount(6);
  await expect(page.locator('.dict-item.revealed')).toHaveCount(0);
  await page.locator('.dict-item').nth(1).click();
  await expect(page.locator('.dict-item.revealed')).toHaveCount(1);
  await page.click('#dictRevealAllBtn');
  await expect(page.locator('.dict-item.revealed')).toHaveCount(6);
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#dictPrintBtn');
  await expect(page.locator('#printableActivity .pa-strip')).toHaveCount(6);
});

test('the survey shows an example on the board, and the printed survey has no example', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(5).evaluate((el) => el.click());
  const exampleName = await page.locator('#surveyExample .sv-example .sv-name').textContent();
  expect(exampleName.trim().length).toBeGreaterThan(0);
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#surveyPrintBtn');
  const printed = await page.locator('#printableActivity').innerText();
  expect(printed).not.toContain(exampleName.trim());
  await expect(page.locator('#printableActivity tbody tr')).toHaveCount(7);
  await page.click('#surveyNextBtn');
  await expect(page.locator('#stage7')).toBeVisible(); // Reading
});

// Stages 7 and 8 (added 2026-11-23): reading and speaking dice.
test('reading: each card shows its question, then its answer; two printouts', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(6).evaluate((el) => el.click());
  await expect(page.locator('.rd-q')).toHaveCount(6);
  const first = page.locator('.rd-q').first();
  await expect(first).toHaveAttribute('data-level', '0');
  await first.click();
  await expect(first.locator('.rd-q-text')).toBeVisible();
  await expect(first.locator('.rd-q-answer')).toBeHidden();
  await first.click();
  await expect(first.locator('.rd-q-answer')).toBeVisible();
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#readingPrintBtn');
  await expect(page.locator('#printableActivity .pa-reading .pa-text p').first()).not.toBeEmpty();
  await expect(page.locator('#printableActivity .pa-answer-list li')).toHaveCount(6);
  // The answer sheet carries numbers and lines only, never the questions.
  const q1 = (await first.locator('.rd-q-text').textContent()).trim();
  expect(await page.locator('#printableActivity .pa-answersheet').innerText()).not.toContain(q1);
  await page.click('#readingQuestionsPrintBtn');
  await expect(page.locator('#printableActivity .pa-strip')).toHaveCount(6);
});

test('speaking dice: a roll opens its question with help; the same number twice crosses it out', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(7).evaluate((el) => el.click());
  await expect(page.locator('.dq')).toHaveCount(6);
  await page.evaluate(() => { Math.random = () => 0.5; }); // always rolls a 4
  await page.click('#diceRollBtn');
  await expect(page.locator('.dq.active')).toHaveAttribute('data-n', '4', { timeout: 3000 });
  await expect(page.locator('#diceSpot .dq-phrases li').first()).toBeVisible();
  // It lands showing the number it rolled.
  expect(await page.evaluate(async () => (await import('/js/stages/dice.js')).debugDice().face)).toBe(4);
  await expect(page.locator('.dq.done')).toHaveCount(0);
  await page.click('#diceRollBtn');
  await expect(page.locator('.dq.done')).toHaveCount(1, { timeout: 3000 });
  await expect(page.locator('.dq.done')).toHaveAttribute('data-n', '4');
  // Leaving mid-roll stops it (no landing over the next stage).
  await page.click('#diceRollBtn');
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  const rolling = await page.evaluate(async () => (await import('/js/stages/dice.js')).debugDice().rolling);
  expect(rolling).toBe(false);
});

// Stage 9 (added 2026-12-05): Role-play, an information gap.
test('role-play: the model conversation uncovers line by line; four role cards print', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(8).evaluate((el) => el.click());
  await expect(page.locator('#rpTitle')).not.toBeEmpty();
  await expect(page.locator('.rp-role')).toHaveCount(2);
  await expect(page.locator('.rp-line')).toHaveCount(6);
  await expect(page.locator('.rp-line.revealed')).toHaveCount(0);
  await page.locator('.rp-line').nth(2).click(); // a line with the lesson's grammar in it
  await expect(page.locator('.rp-line.revealed')).toHaveCount(1);
  await expect(page.locator('.rp-line.revealed mark').first()).toBeVisible();
  await page.click('#rpRevealAllBtn');
  await expect(page.locator('.rp-line.revealed')).toHaveCount(6);
  await expect(page.locator('#rpRevealAllBtn')).toHaveText('Hide all');
  expect(await page.locator('.rp-phrase').count()).toBeGreaterThanOrEqual(4);

  // Two pairs of cards. A's card never shows what only B knows: that's the gap.
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#rpPrintBtn');
  const cards = page.locator('#printableActivity .pa-rp-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0)).toContainText('Student A');
  await expect(cards.nth(1)).toContainText('Student B');
  const { a, b } = await page.evaluate(async () => (await import('/js/content/roleplay.js')).ROLEPLAY);
  await expect(cards.nth(0)).toContainText(a.know[0]);
  await expect(cards.nth(0)).not.toContainText(b.know[0]);
  await expect(cards.nth(1)).not.toContainText(a.know[0]);
  await expect(cards.nth(0).locator('.pa-rp-line')).toHaveCount(a.find.length);

  // In the lesson's order: Speaking dice <- Role-play -> Word search.
  await page.click('#rpBackBtn');
  await expect(page.locator('#stage8')).toBeVisible();
  await expect(page.locator('#diceNextBtn')).toContainText('Role-play');
  await page.click('#diceNextBtn');
  await expect(page.locator('#stage9')).toBeVisible();
  await page.click('#rpNextBtn');
  await expect(page.locator('#stage10')).toBeVisible();
});

// 2026-12-07 ("role play printable cards are overlapping at the bottom"):
// every lesson's four cards fit their quarter of the page, as printed.
test('role-play cards: nothing runs off the bottom of a card, in any lesson', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/index.html');
  const lessons = await page.locator('.lesson-card').count();
  for (let i = 0; i < lessons; i++) {
    await page.goto('/index.html');
    await page.locator('.lesson-card').nth(i).click();
    await page.locator('.step').nth(8).evaluate((el) => el.click());
    await page.evaluate(() => { window.print = () => {}; });
    await page.click('#rpPrintBtn');
    // Print layout at the A4 page's width inside its 8 mm margins (the
    // emulated print lays out at the window's width, not the paper's).
    await page.setViewportSize({ width: 733, height: 1060 });
    await page.emulateMedia({ media: 'print' });
    const over = await page.evaluate(() => [...document.querySelectorAll('#printableActivity .pa-rp-card')].map((c) => {
      const last = c.querySelector('.pa-rp-together').getBoundingClientRect();
      const box = c.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(c).paddingBottom);
      return Math.round(last.bottom - (box.bottom - pad));
    }));
    await page.emulateMedia({ media: 'screen' });
    expect(over.length, `lesson ${i + 1}`).toBe(4);
    for (const o of over) expect(o, `lesson ${i + 1}: "Together" runs ${o}px past the card`).toBeLessThanOrEqual(0);
  }
});

// Stages 10 and 11 (added 2026-12-05): Word search and Bingo.
test('word search: drag across a word or tap its ends; the printout is the same puzzle', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(9).evaluate((el) => el.click());
  await expect(page.locator('.fd-cell')).toHaveCount(144);
  await expect(page.locator('.fd-word')).toHaveCount(10);
  await expect(page.locator('#findCount')).toHaveText('0 of 10 found');
  const puzzle = () => page.evaluate(async () => (await import('/js/stages/wordsearch.js')).debugWordsearch());
  let p = await puzzle();
  const box = await page.locator('#findGrid').boundingBox();
  const at = (x, y) => [box.x + (x + 0.5) * box.width / p.size, box.y + (y + 0.5) * box.height / p.size];
  const end = (q) => [q.x + q.dx * (q.word.length - 1), q.y + q.dy * (q.word.length - 1)];
  const tapWord = async (q) => { await page.mouse.click(...at(q.x, q.y)); await page.mouse.click(...at(...end(q))); };

  // Drag across the first word, from its last letter back to its first.
  const q0 = p.placed[0];
  await page.mouse.move(...at(...end(q0)));
  await page.mouse.down();
  await page.mouse.move(...at(q0.x, q0.y), { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.fd-word').nth(0)).toHaveClass(/found/);
  await expect(page.locator('#findLines line.fd-found')).toHaveCount(1);

  // Tap the second word's first letter (it's marked), then its last.
  const q1 = p.placed[1];
  await page.mouse.click(...at(q1.x, q1.y));
  await expect(page.locator('.fd-cell.pending')).toHaveCount(1);
  await page.mouse.click(...at(...end(q1)));
  await expect(page.locator('.fd-cell.pending')).toHaveCount(0);
  await expect(page.locator('#findCount')).toHaveText('2 of 10 found');

  // Two letters are never a word (they're 3 to 11 letters long).
  await page.mouse.move(...at(0, 0));
  await page.mouse.down();
  await page.mouse.move(...at(1, 0), { steps: 3 });
  await page.mouse.up();
  await expect(page.locator('#findCount')).toHaveText('2 of 10 found');

  // Show answers bands the eight still to find.
  await page.click('#findShowBtn');
  await expect(page.locator('#findLines line.fd-answer')).toHaveCount(8);
  await expect(page.locator('#findShowBtn')).toHaveText('Hide answers');

  // The printout is the board's grid; only the answers copy has bands.
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#findPrintBtn');
  const printed = await page.locator('#printableActivity .pa-fd-grid span').allTextContents();
  expect(printed.join('')).toBe(p.rows.join(''));
  await expect(page.locator('#printableActivity .pa-fd-words li')).toHaveCount(10);
  await expect(page.locator('#printableActivity .pa-fd-lines')).toHaveCount(0);
  await page.click('#findAnswersPrintBtn');
  await expect(page.locator('#printableActivity .pa-fd-lines line')).toHaveCount(10);

  // New puzzle asks first (two words found), then starts a different grid.
  await page.click('#findNewBtn');
  await page.click('#confirmOkBtn');
  await expect(page.locator('#findCount')).toHaveText('0 of 10 found');
  await expect(page.locator('#findShowBtn')).toHaveText('Show answers');
  const rows1 = p.rows.join('');
  p = await puzzle();
  expect(p.rows.join('')).not.toBe(rows1);

  // Find them all: the well done message takes the how-to's place.
  for (const q of p.placed) await tapWord(q);
  await expect(page.locator('#findCount')).toHaveText('10 of 10 found');
  await expect(page.locator('#findDone')).toBeVisible();
  await expect(page.locator('#stage10 .fd-how')).toBeHidden();

  // In the lesson's order: Role-play <- Word search -> Bingo.
  await page.click('#findNextBtn');
  await expect(page.locator('#stage11')).toBeVisible();
  await page.click('#bingoBackBtn');
  await expect(page.locator('#stage10')).toBeVisible();
  await page.click('#findBackBtn');
  await expect(page.locator('#stage9')).toBeVisible();
});

test('bingo: a word list to copy onto a blank 3 x 3 card, then the clues cross words off', async ({ page }) => {
  await page.goto('/index.html');
  await page.click('.lesson-card >> nth=0');
  await page.locator('.step').nth(10).evaluate((el) => el.click());
  // It opens on the word list: twelve words for the class to choose nine from.
  await expect(page.locator('#bingoPanel')).toHaveAttribute('data-view', 'words');
  await expect(page.locator('#bingoHead')).toHaveText('Choose 9 words and write them on your card');
  await expect(page.locator('#bingoWords .bn-word')).toHaveCount(12);
  await expect(page.locator('#bingoWords .bn-word.crossed')).toHaveCount(0);
  const game = () => page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    const { BINGO_CALLS } = await import('/js/content/bingo.js');
    return {
      words: state.bingoWords.map(i => BINGO_CALLS[i].answer),
      called: state.bingoOrder.slice(0, state.bingoCalled).map(i => BINGO_CALLS[i].answer)
    };
  });
  let g = await game();
  expect(new Set(g.words).size).toBe(12);

  // Everyone ready: the caller, with the same list beside it.
  await page.click('#bingoStartCallingBtn');
  await expect(page.locator('#bingoPanel')).toHaveAttribute('data-view', 'play');
  await expect(page.locator('#bingoHead')).toHaveText('Ready to play?');
  await expect(page.locator('#bingoAnswerBtn')).toBeDisabled();

  // A clue: its answer stays hidden until Show answer, which crosses it off.
  await page.click('#bingoCallBtn');
  await expect(page.locator('#bingoHead')).toHaveText('Clue 1 of 12');
  await expect(page.locator('.bn-ball').first()).toHaveText('1');
  await expect(page.locator('.bn-answer')).toHaveText('?');
  await expect(page.locator('#bingoWords .bn-word.crossed')).toHaveCount(0);
  g = await game();
  await expect(page.locator('.bn-clue')).not.toContainText(g.called[0]);
  await page.click('#bingoAnswerBtn');
  await expect(page.locator('.bn-answer')).toHaveText(g.called[0]);
  await expect(page.locator('#bingoWords .bn-word.crossed')).toHaveCount(1);
  await expect(page.locator('#bingoWords .bn-word.crossed')).toContainText(g.called[0]);
  // The next clue crosses off the one before it.
  await page.click('#bingoCallBtn');
  await page.click('#bingoCallBtn');
  await expect(page.locator('#bingoHead')).toHaveText('Clue 3 of 12');
  await expect(page.locator('#bingoWords .bn-word.crossed')).toHaveCount(2);

  // The tabs go back to the list without losing the game.
  await page.click('#bingoViewTabs [data-view="words"]');
  await expect(page.locator('#bingoPanel')).toHaveAttribute('data-view', 'words');
  await page.click('#bingoViewTabs [data-view="play"]');
  await expect(page.locator('#bingoHead')).toHaveText('Clue 3 of 12');

  // Call them all: nothing left to call; then a new game needs no warning.
  for (let k = 3; k < 12; k++) await page.click('#bingoCallBtn');
  await expect(page.locator('#bingoCallBtn')).toBeDisabled();
  await expect(page.locator('#bingoCallBtn')).toHaveText('All called!');
  await page.click('#bingoNewBtn');
  await expect(page.locator('#bingoPanel')).toHaveAttribute('data-view', 'words');
  await expect(page.locator('#bingoWords .bn-word.crossed')).toHaveCount(0);

  // Blank cards to print: four empty 3 x 3 cards on one page.
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#bingoPrintBtn');
  await expect(page.locator('#printableActivity .pa-bn-page')).toHaveCount(1);
  const cards = page.locator('#printableActivity .pa-bn-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.nth(0).locator('.pa-bn-grid span')).toHaveCount(9);
  expect((await cards.nth(0).locator('.pa-bn-grid').textContent()).trim()).toBe('');

  // In the lesson's order: Word search <- Bingo -> Picture Spinner
  // (2026-12-06) -> Gallery walk.
  await page.click('#bingoNextBtn');
  await expect(page.locator('#stage12')).toBeVisible();
  await page.locator('#spinNextStageBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage13')).toBeVisible();
  await page.locator('#galleryBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage12')).toBeVisible();
  await page.locator('#spinBackBtn').evaluate((el) => el.click());
  await expect(page.locator('#stage11')).toBeVisible();
});
