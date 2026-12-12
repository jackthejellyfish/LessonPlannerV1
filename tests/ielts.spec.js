const { test, expect } = require('@playwright/test');

/* =========================================================
   IELTS SPEAKING (2026-12-08)
   The IELTS button on the lesson picker, the topic and band menu
   (js/ieltsMenu.js), the lesson's own pages 33-38 and 41 (js/stages/ielts.js),
   its track through eleven of the games (js/track.js), the printouts
   and the class timer (js/classTimer.js).
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

async function openEducation(page) {
  await page.goto('/index.html');
  await page.click('#ieltsEntryBtn');
  await page.click('[data-theme="education"]');
  await page.click('[data-lesson="ielts-education-4"]');
  await expect(page.locator('#stage33')).toBeVisible();
}

const visibleStage = (page) => page.evaluate(() => [...document.querySelectorAll('.stage')].find((s) => !s.classList.contains('hidden')).id);

test('IELTS menu: twelve topics, six bands each, only written lessons start', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.click('#ieltsEntryBtn');
  await expect(page.locator('#ieltsSelect')).toBeVisible();
  await expect(page.locator('#lessonSelect')).toBeHidden();
  await expect(page.locator('.im-theme')).toHaveCount(12);
  // The corner buttons that belong to a lesson are hidden on the menu.
  for (const id of ['#namesBtn', '#printablesBtn', '#timerBtn', '#changeLessonBtn']) await expect(page.locator(id)).toBeHidden();

  // A topic with nothing written yet: every band says Coming soon.
  await page.click('[data-theme="travel"]');
  await expect(page.locator('.im-band')).toHaveCount(6);
  await expect(page.locator('.im-band.soon')).toHaveCount(6);
  await expect(page.locator('.im-band').first()).toBeDisabled();
  await page.click('[data-back="themes"]');

  await page.click('[data-theme="education"]');
  const ranges = await page.locator('.im-band-range').allTextContents();
  expect(ranges).toEqual(['Band 2.0–3.0', 'Band 3.0–4.0', 'Band 4.0–5.0', 'Band 5.0–6.0', 'Band 6.0–7.0', 'Band 7.0–8.0']);
  await expect(page.locator('.im-band:not(.soon)')).toHaveCount(1);

  // Back to the lesson cards.
  await page.click('[data-back="themes"]');
  await page.click('[data-back="lessons"]');
  await expect(page.locator('#lessonSelect')).toBeVisible();
  await expect(page.locator('#ieltsSelect')).toBeHidden();
  expect(errors).toEqual([]);
});

test('IELTS lesson: its own 23-step track, Back and Next through the pages and games', async ({ page }) => {
  const errors = watchErrors(page);
  await openEducation(page);
  const labels = await page.locator('.step .step-label').allTextContents();
  expect(labels).toEqual(['Aims', 'Vocabulary', 'Practice', 'Speaking tips', 'Part 1', 'Part 2', 'Part 3', 'Don’t Say It!', 'Opinion Line', 'Be the Examiner', 'Mock test', 'Dice', 'Word Shake', 'Word Race', 'Word Snake', 'Fruit Ninja', 'Zombie Dash', 'Reef Rescue', 'Balloon Pop', 'Whack!', 'Jelly Dance', 'Draw It!', 'Quiz Show']);
  await expect(page).toHaveTitle(/IELTS Speaking: Education/);
  // The step bar's groups (2026-12-10): the lesson, word, single-player and team games.
  expect(await page.locator('#stepper .sg').evaluateAll((g) => g.map((x) => x.dataset.group))).toEqual(['lesson', 'word', 'solo', 'team']);

  // Next, page by page, into the games; each Next names the next step.
  const order = ['stage33', 'stage34', 'stage41', 'stage35', 'stage36', 'stage37', 'stage38', 'stage44', 'stage45', 'stage46', 'stage47', 'stage8'];
  for (let i = 0; i < 11; i++) {
    expect(await visibleStage(page)).toBe(order[i]);
    await expect(page.locator(`#${order[i]} .footer-actions .btn-primary`)).toHaveText(`Next: ${labels[i + 1]} →`);
    await page.locator(`#${order[i]} .footer-actions .btn-primary`).click();
  }
  expect(await visibleStage(page)).toBe('stage8');
  // The games' own Back and Next follow the track (Dice -> Mock test and
  // Dice -> Word Shake, not stages 7 and 9).
  await expect(page.locator('#diceNextBtn')).toHaveText('Next: Word Shake →');
  await page.click('#diceBackBtn');
  expect(await visibleStage(page)).toBe('stage47');
  await page.locator('#stage47 .footer-actions .btn-primary').click();
  await page.click('#diceNextBtn');
  expect(await visibleStage(page)).toBe('stage29');

  // Word Shake -> Word Race -> Word Snake -> Fruit Ninja.
  await expect(page.locator('#shakeNextStageBtn')).toHaveText('Next: Word Race →');
  await page.locator('#shakeNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage39');
  await expect(page.locator('#wrNextBtn')).toHaveText('Next: Word Snake →');
  await page.locator('#wrBackBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage29');
  await page.locator('.step').nth(14).evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage40');
  await expect(page.locator('#snakeNextStageBtn')).toHaveText('Next: Fruit Ninja →');
  await page.locator('#snakeNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage17');

  // Fruit Ninja -> Zombie Dash -> Reef Rescue (single-player).
  await page.locator('#fruitNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage20');
  await expect(page.locator('#zombieNextStageBtn')).toHaveText('Next: Reef Rescue →');

  // Reef Rescue -> Balloon Pop -> Whack! -> Jelly Dance -> Draw It! ->
  // Quiz Show (Jelly Dance is a team game since 2026-12-10; Whack!
  // joined on 2026-12-11).
  await page.locator('.step').nth(17).evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage42');
  await expect(page.locator('#reefNextStageBtn')).toHaveText('Next: Balloon Pop →');
  await page.locator('#reefNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage15');
  await expect(page.locator('#popNextBtn')).toHaveText('Next: Whack! →');
  await page.locator('#popNextBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage18');
  await expect(page.locator('#whackNextStageBtn')).toHaveText('Next: Jelly Dance →');
  await page.locator('#whackNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage21');
  await expect(page.locator('#danceNextStageBtn')).toHaveText('Next: Draw It! →');
  await page.locator('#danceNextStageBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage43');
  await expect(page.locator('#drawNextStageBtn')).toHaveText('Next: Quiz Show →');
  await page.locator('#drawBackBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage21');

  // The last step finishes back at the topic's bands.
  await page.locator('.step').nth(22).evaluate((el) => el.click());
  await expect(page.locator('#quizFinishBtn')).toHaveText('Finish: IELTS topics ✓');
  await page.locator('#quizFinishBtn').evaluate((el) => el.click());
  await expect(page.locator('#ieltsSelect')).toBeVisible();
  await expect(page.locator('.im-band')).toHaveCount(6);

  // A normal lesson afterwards has its 36 steps and labels back.
  await page.click('[data-back="themes"]');
  await page.click('[data-back="lessons"]');
  await page.locator('.lesson-card').first().click();
  await expect(page.locator('.step')).toHaveCount(36);
  await expect(page.locator('#diceNextBtn')).not.toHaveText(/Word Shake/);
  expect(errors).toEqual([]);
});

test('IELTS pages: vocabulary slides, tips, question sets, model answers', async ({ page }) => {
  const errors = watchErrors(page);
  await openEducation(page);
  await expect(page.locator('#ieAims .ie-cando li')).toHaveCount(4);
  await page.click('#ieAimsNextBtn');

  // Vocabulary: ten words, one a slide (a dot each in the footer); the
  // meaning, examples and collocations one view at a time; -> walks
  // through them.
  await expect(page.locator('#ieVocabDots .demo-dot')).toHaveCount(10);
  await expect(page.locator('#ieVocab .ie-word-text')).toHaveText('subject');
  for (const sel of ['.ie-form', '.ie-ipa', '.ie-syl b', '.ie-meaning', '.ie-frame svg']) await expect(page.locator(`#ieVocab ${sel}`).first()).toBeVisible();
  await page.click('#ieVocabNextSlide');
  await expect(page.locator('#ieVocab .ie-examples li')).toHaveCount(3);
  await expect(page.locator('#ieVocab .ie-examples mark').first()).toBeVisible();
  await page.click('#ieVocabNextSlide');
  expect(await page.locator('#ieVocab .ie-uses li').count()).toBeGreaterThanOrEqual(4);
  await page.click('#ieVocabNextSlide');
  await expect(page.locator('#ieVocab .ie-word-text')).toHaveText('degree');
  await expect(page.locator('#ieVocab .ie-meaning')).toBeVisible();
  await page.click('#ieVocab [data-view="2"]');
  await expect(page.locator('#ieVocab .ie-uses')).toBeVisible();
  await page.click('#ieVocabDots [data-word="2"]');
  await expect(page.locator('#ieVocabDots .demo-dot.active')).toHaveAttribute('data-word', '2');
  await expect(page.locator('#ieVocab .ie-kicker')).toHaveText('Word 3 of 10');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#ieVocab .ie-examples')).toBeVisible();
  // Hide the word: the word goes, and the dots stop naming it.
  await page.click('#ieCoverBtn');
  await expect(page.locator('#ieVocab .ie-word-text')).toBeHidden();
  await expect(page.locator('#ieVocab .ie-word-cover')).toBeVisible();
  await expect(page.locator('#ieVocabDots .demo-dot').first()).toHaveAttribute('aria-label', 'Word 1');
  await page.click('#ieCoverBtn');
  await expect(page.locator('#ieVocab .ie-word-text')).toBeVisible();
  await page.click('#ieVocabNextBtn');
  expect(await visibleStage(page)).toBe('stage41');
  await page.click('#iePracticeNextBtn');

  // Tips: six, each built up a tap at a time.
  await expect(page.locator('#ieTipDots .demo-dot')).toHaveCount(6);
  await expect(page.locator('#ieTips button.ie-reveal')).toHaveCount(3);
  await expect(page.locator('#ieTips .ie-ex.weak')).toHaveCount(0);
  await page.locator('#ieTips button.ie-reveal').first().click();
  await expect(page.locator('#ieTips .ie-ex.weak')).toBeVisible();
  await page.click('#ieTipNextSlide');
  await expect(page.locator('#ieTips .ie-ex.better')).toBeVisible();
  await page.click('#ieTipNextSlide');
  await expect(page.locator('#ieTips .ie-phrases li').first()).toBeVisible();
  await expect(page.locator('#ieTips button.ie-reveal')).toHaveCount(0);
  await page.click('#ieTipNextSlide');
  await expect(page.locator('#ieTips .ie-kicker')).toHaveText('Tip 2 of 6');
  await expect(page.locator('#ieTips button.ie-reveal')).toHaveCount(3);
  await page.click('#ieTipsNextBtn');

  // Parts 1 and 3: three sets; one question at a time, big, with the
  // phrases and word bank; the dots and arrows move through the set.
  for (const [n, qs] of [[1, 5], [3, 4]]) {
    if (n === 3) { await page.click('#ieP1NextBtn'); await page.click('#ieP2NextBtn'); }
    const part = page.locator(`#iePart${n}`);
    await expect(part.locator('.ie-set-btn')).toHaveCount(3);
    const dots = page.locator(`#ieP${n}Dots .demo-dot`);
    await expect(dots).toHaveCount(qs);
    await expect(part.locator('.ie-pcol').first()).toBeVisible();
    await expect(part.locator('.ie-words span').first()).toBeVisible();
    const q1 = await part.locator('.ie-question').textContent();
    await dots.nth(1).click();
    await expect(page.locator(`#ieP${n}Dots .demo-dot.active`)).toHaveCount(1);
    await expect(part.locator('.ie-question')).not.toHaveText(q1);
    await expect(part.locator('.ie-kicker')).toHaveText(`Question 2 of ${qs}`);
    await page.click(`#ieP${n}NextSlide`);
    await expect(part.locator('.ie-kicker')).toHaveText(`Question 3 of ${qs}`);
    await part.locator('[data-model]').click();
    await expect(part.locator('.ie-model-a')).not.toBeEmpty();
    await part.locator('.ie-set-btn').nth(2).click();
    await expect(part.locator('.ie-kicker')).toHaveText(/^Question 1 of/);
    await expect(part.locator('.ie-question')).not.toHaveText(q1);
    await expect(part.locator('.ie-model')).toHaveCount(0);
  }

  // Part 2: three cue cards with points, a plan, phrases and follow-ups.
  await page.locator('.step').nth(5).evaluate((el) => el.click());
  const p2 = page.locator('#iePart2');
  await expect(p2.locator('.ie-set-btn')).toHaveCount(3);
  await expect(p2.locator('.ie-cuecard-points li')).toHaveCount(3);
  await expect(p2.locator('.ie-plan li')).toHaveCount(4);
  for (const [v, sel] of [['phrases', '.ie-pcol'], ['model', '.ie-model-a'], ['ask', '.ie-ask li']]) {
    await p2.locator(`[data-p2view="${v}"]`).click();
    await expect(p2.locator(sel).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('IELTS Practice: the handout questions on the board, answers one at a time', async ({ page }) => {
  const errors = watchErrors(page);
  await openEducation(page);
  await page.locator('.step').nth(2).evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage41');
  const board = page.locator('#iePractice');
  const revealed = board.locator('.ws-item.revealed');

  // Screen 1: matching, ten words and ten meanings, answers hidden.
  await expect(page.locator('#iePracticeDots .demo-dot.active')).toHaveAttribute('data-page', '0');
  await expect(page.locator('#iePracticePrevSlide')).toBeDisabled();
  await expect(board.locator('[data-ex="match"] .ws-item')).toHaveCount(10);
  await expect(board.locator('.ipq-means li')).toHaveCount(10);
  await expect(revealed).toHaveCount(0);
  await expect(board.locator('.ws-ans').first()).toHaveCSS('opacity', '0');
  // A tap shows one answer and lights its meaning; a second tap hides it.
  const first = board.locator('[data-ex="match"] .ws-item').first();
  await first.click();
  await expect(first).toHaveClass(/revealed/);
  await expect(first.locator('.ws-ans')).toHaveCSS('opacity', '1');
  await expect(board.locator('.ipq-means li.hit')).toHaveCount(1);
  await first.click();
  await expect(revealed).toHaveCount(0);
  // Enter on a focused question works too.
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveClass(/revealed/);
  // Show on the section shows them all; then it reads Hide.
  await board.locator('button.ws-col-reveal[data-ex="match"]').click();
  await expect(revealed).toHaveCount(10);
  await expect(board.locator('.ipq-means li.hit')).toHaveCount(10);
  await expect(board.locator('button.ws-col-reveal[data-ex="match"]')).toHaveText('Hide');
  await board.locator('button.ws-col-reveal[data-ex="match"]').click();
  await expect(revealed).toHaveCount(0);

  // Screen 2: gap fill, circle the word, stress, side by side.
  await page.click('#iePracticeNextSlide');
  await expect(page.locator('#iePracticeDots .demo-dot.active')).toHaveAttribute('data-page', '1');
  await expect(page.locator('#iePracticeNextSlide')).toBeDisabled();
  for (const k of ['gap', 'circle', 'stress']) expect(await board.locator(`[data-ex="${k}"] .ws-item`).count(), k).toBeGreaterThanOrEqual(3);
  await expect(board.locator('.ipq-box span').first()).toBeVisible();
  expect(await board.locator('.ipq-opt.ok').count()).toBe(await board.locator('[data-ex="circle"] .ws-item').count());
  expect(await board.locator('.ipq-syl.on').count()).toBe(await board.locator('[data-ex="stress"] .ws-item').count());
  // Show all answers covers both screens, and turns into Hide.
  await page.click('#iePracticeRevealAllBtn');
  await expect(board.locator('.ws-item:not(.revealed)')).toHaveCount(0);
  await expect(page.locator('#iePracticeRevealAllBtn')).toHaveText('Hide all answers');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#iePracticeDots .demo-dot.active')).toHaveAttribute('data-page', '0');
  await expect(revealed).toHaveCount(10);
  await page.click('#iePracticeRevealAllBtn');
  await expect(revealed).toHaveCount(0);
  await expect(page.locator('#iePracticeRevealAllBtn')).toHaveText('Show all answers');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#iePracticeDots .demo-dot.active')).toHaveAttribute('data-page', '1');

  // Print worksheet: the questions without the answers; Print answers: the key.
  await page.evaluate(() => { window.__prints = []; window.print = () => { const a = document.querySelector('.active-print'); window.__prints.push(a ? a.textContent.replace(/\s+/g, ' ').trim() : ''); }; });
  await page.click('#ieltsPracticePrintBtn');
  await page.click('#ieltsVocabAnswersPrintBtn');
  const [sheet, key] = await page.evaluate(() => window.__prints);
  expect(sheet).toContain('Match the word to its meaning');
  expect(sheet).not.toContain('answers');
  expect(key).toContain('Vocabulary practice: answers');

  // Back and Next: Vocabulary and Speaking tips.
  await page.click('#iePracticeBackBtn');
  expect(await visibleStage(page)).toBe('stage34');
  await page.click('#ieVocabNextBtn');
  await page.click('#iePracticeNextBtn');
  expect(await visibleStage(page)).toBe('stage35');
  expect(errors).toEqual([]);
});

test('IELTS pages fit a 720p board without clipping', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openEducation(page);
  const pages = [33, 34, 41, 35, 36, 37, 38, 44, 45, 46, 47];
  for (let i = 0; i < pages.length; i++) {
    await page.locator('.step').nth(i).evaluate((el) => el.click());
    await page.waitForTimeout(150);
    const check = async (label) => {
      const r = await page.evaluate((n) => {
        const b = document.querySelector(`#stage${n} .stage-body`);
        const z = Number(b.firstElementChild.style.zoom || 1);
        return { over: b.scrollHeight - b.clientHeight, z };
      }, pages[i]);
      expect(r.over, label).toBeLessThanOrEqual(1);
      expect(r.z, label).toBeGreaterThanOrEqual(0.75);
    };
    await check(`stage ${pages[i]}`);
    // Practice has two screens of questions; check the second as well.
    if (pages[i] === 41) {
      await page.click('#iePracticeNextSlide');
      await page.waitForTimeout(150);
      await check('stage 41, screen 2');
    }
  }
});

test('IELTS games ask the lesson\'s own questions, and a normal lesson gets its own back', async ({ page }) => {
  await openEducation(page);
  const banks = () => page.evaluate(async () => {
    const pop = (await import('/js/content/stage6-ballpop.js')).POP_QUESTIONS.map((q) => q.prompt);
    const zombie = (await import('/js/content/stage17-zombies.js')).ZOMBIE_QUESTIONS.map((q) => q.prompt);
    const dice = (await import('/js/content/dice.js')).DICE_QUESTIONS.map((q) => q.question || q.q || JSON.stringify(q));
    const words = (await import('/js/content/wordsearch.js')).WORDSEARCH_WORDS.slice();
    const g = (await import('/js/content/ieltsEducation.js')).EDUCATION['4'].games;
    const mine = new Set([...g.pop, ...g.fruit, ...g.whack].map((q) => q.prompt));
    return { pop, zombie, dice, words, mine: [...mine], gWords: g.words };
  });
  const b = await banks();
  expect(b.pop.length).toBeGreaterThanOrEqual(10);
  expect(b.pop.every((p) => b.mine.includes(p))).toBe(true);
  expect(b.zombie.length).toBeGreaterThanOrEqual(10);
  expect(b.zombie.every((p) => b.mine.includes(p))).toBe(true);
  expect(b.dice).toHaveLength(6);
  expect(b.words).toEqual(b.gWords);

  await page.click('#changeLessonBtn');
  await page.click('#confirmOkBtn');
  await expect(page.locator('#ieltsSelect')).toBeVisible();
  await page.click('[data-back="themes"]');
  await page.click('[data-back="lessons"]');
  await page.locator('.lesson-card').first().click();
  const after = await banks();
  expect(after.pop.some((p) => b.mine.includes(p))).toBe(false);
  expect(after.zombie.some((p) => b.mine.includes(p))).toBe(false);
});

test('IELTS printouts: every handout prints from its page and from Printables', async ({ page }) => {
  const errors = watchErrors(page);
  await openEducation(page);
  await page.evaluate(() => { window.__prints = []; window.print = () => { const a = document.querySelector('.active-print'); window.__prints.push(a ? a.textContent.replace(/\s+/g, ' ').trim() : ''); }; });
  await page.click('#printablesBtn');
  const buttons = page.locator('#printablesOverlay [data-print]');
  await expect(buttons).toHaveCount(16);
  // Numbered by the track: Aims is 1, Practice 3, Part 3 is 7, the Mock test 11.
  await expect(page.locator('#printablesOverlay .prt-num')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']);
  for (const btn of await buttons.all()) await btn.click();
  const prints = await page.evaluate(() => window.__prints);
  expect(prints).toHaveLength(16);
  for (const t of prints) expect(t.length).toBeGreaterThan(300);
  const [plan, vocab, practice, answers, tips, p1, cards, cardA, cardB, cardC, p2, p3, say, opinion, exam, mock] = prints;
  expect(plan).toContain('Lesson plan');
  expect(plan).toContain('Mock test');
  expect(plan).toContain('Practice');
  expect(say).toContain('Don’t Say It! cards');
  expect(say).toContain('What do you study?');
  expect(opinion).toContain('Strongly agree');
  expect(exam).toContain('Band 7');
  expect(mock).toContain('Examiner card');
  expect(mock).toContain('Candidate card');
  expect(mock).toContain('Mock test B');
  expect(vocab).toContain('subject');
  expect(vocab).toContain('Match the word to its meaning');
  expect(practice).toContain('Match the word to its meaning');
  expect(practice).not.toContain('answers');
  expect(answers).toContain('Vocabulary practice: answers');
  expect(tips).toContain('Too short');
  expect(p1).toContain('Part 1 support sheet');
  expect(p1).toContain('Level up your language');
  expect(p1).toContain('Keep talking');
  expect(cards).toContain('You should say');
  expect(cards).toContain('Card A');
  expect(cards).toContain('Card C');
  expect(cardA).toContain('Card A');
  expect(cardA).not.toContain('Card B');
  expect(cardB).toContain('Card B');
  expect(cardC).toContain('Card C');
  expect(cardC).toContain('My notes');
  expect(p2).toContain('Part 2 planning sheet');
  expect(p3).toContain('Part 3 support sheet');
  expect(p3).toContain('Level up your language');
  // A page a set / card: three pages each.
  const pages = await page.evaluate(() => {
    const count = (id) => { document.getElementById(id).click(); return document.querySelectorAll('#printableActivity .ip-page').length; };
    return ['ieltsP1PrintBtn', 'ieltsP3PrintBtn', 'ieltsCardsPrintBtn', 'ieltsP2PrintBtn', 'ieltsVocabPrintBtn', 'ieltsCardPrintBtn', 'ieltsPracticePrintBtn', 'ieltsVocabAnswersPrintBtn', 'ieltsSayPrintBtn', 'ieltsOpinionPrintBtn', 'ieltsExamPrintBtn', 'ieltsMockPrintBtn'].map(count);
  });
  expect(pages).toEqual([3, 3, 3, 3, 3, 1, 2, 1, 1, 1, 2, 4]);
  // Open page goes to the page, by its place in the track.
  await page.locator('#printablesOverlay [data-open="37"]').click();
  expect(await visibleStage(page)).toBe('stage37');
  expect(errors).toEqual([]);
});

test('Class timer: presets, start, pause, runs out; Part 2 starts it', async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await openEducation(page);
  await page.click('#timerBtn');
  const timer = page.locator('#classTimer');
  await expect(timer).toBeVisible();
  await page.click('#classTimer [data-secs="30"]');
  await expect(page.locator('#ctTime')).toHaveText('0:30');
  await page.click('#ctGo');
  await page.clock.runFor(5200);
  await expect(page.locator('#ctTime')).toHaveText('0:25');
  await page.click('#ctGo'); // pause
  await expect(page.locator('#ctGo')).toHaveText('Resume');
  await page.clock.runFor(5000);
  await expect(page.locator('#ctTime')).toHaveText('0:25');
  await page.click('#ctGo');
  await page.clock.runFor(26000);
  await expect(page.locator('#ctTime')).toHaveText('0:00');
  await expect(timer).toHaveClass(/done/);
  await page.click('#ctClose');
  await expect(timer).toBeHidden();

  // Part 2's "2 minutes to speak" opens it running.
  await page.locator('.step').nth(5).evaluate((el) => el.click());
  await page.click('#iePart2 [data-timer="120"]');
  await expect(timer).toBeVisible();
  await expect(page.locator('#ctLabel')).toHaveText('Speak');
  await page.clock.runFor(3200);
  await expect(page.locator('#ctTime')).toHaveText('1:57');
  // Leaving the lesson closes it.
  await page.click('#changeLessonBtn');
  await page.click('#confirmOkBtn');
  await expect(timer).toBeHidden();
  expect(errors).toEqual([]);
});

test('IELTS class activities: Don’t Say It!, Opinion Line, Be the Examiner, Mock test', async ({ page }) => {
  const errors = watchErrors(page);
  await openEducation(page);
  const step = (n) => page.locator('.step').nth(n).evaluate((el) => el.click());

  // Don't Say It!: the question, its red words, good starts, team points.
  await step(7);
  expect(await visibleStage(page)).toBe('stage44');
  await expect(page.locator('#ieSay .ie-question')).toHaveText('What do you study?');
  await expect(page.locator('#ieSay .iex-banned li')).toHaveText(['study']);
  await expect(page.locator('#ieSayDots .demo-dot')).toHaveCount(8);
  await expect(page.locator('#ieSay .ie-kicker')).toHaveText('Question 1 of 8');
  await page.click('#ieSay [data-starts]');
  await expect(page.locator('#ieSay .iex-starts li')).toHaveCount(2);
  await page.click('#ieSay [data-pt="1"][data-d="1"]');
  await page.click('#ieSay [data-pt="1"][data-d="1"]');
  await expect(page.locator('#ieSay [data-score="1"]')).toHaveText('2');
  await page.click('#ieSay [data-teams="1"]');
  await expect(page.locator('#ieSay .iex-team')).toHaveCount(3);
  await expect(page.locator('#ieSay [data-score="1"]')).toHaveText('2');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#ieSay .iex-banned li')).toHaveText(['like', 'teachers']);
  await expect(page.locator('#ieSay [data-starts]')).toBeVisible();
  await page.click('#ieSay [data-timer]');
  await expect(page.locator('#classTimer')).toBeVisible();
  await page.evaluate(() => import('/js/classTimer.js').then((m) => m.closeClassTimer()));

  // Opinion Line: votes on the line, the help, switch sides.
  await page.click('#ieSayNextBtn');
  expect(await visibleStage(page)).toBe('stage45');
  await expect(page.locator('#ieOpinion .iex-statement-text')).toHaveText('Students should wear a school uniform.');
  await page.click('#ieOpinion [data-vote="3"]');
  await page.click('#ieOpinion [data-vote="3"]');
  await page.click('#ieOpinion [data-vote="0"]');
  await expect(page.locator('#ieOpinion [data-vote="3"] .iex-point-n')).toHaveText('2');
  await expect(page.locator('#ieOpinion [data-vote="3"]')).toHaveClass(/top/);
  await expect(page.locator('#ieOpinion .iex-votes')).toHaveText('3 votes');
  await page.click('#ieOpinion [data-opview="against"]');
  await expect(page.locator('#ieOpinion .iex-ideas.against li')).toHaveCount(3);
  await page.click('#ieOpinion [data-opview="switch"]');
  await expect(page.locator('#ieOpinion .iex-switch')).toContainText('other side');
  await page.click('#ieOpinion [data-votes-reset]');
  await expect(page.locator('#ieOpinion .iex-votes')).toHaveText('No votes yet');

  // Be the Examiner: guess, show, class score.
  await page.click('#ieOpNextBtn');
  expect(await visibleStage(page)).toBe('stage46');
  await page.click('#ieExam [data-guess="4"]');
  await page.click('#ieExam [data-show-band]');
  await expect(page.locator('#ieExam .iex-verdict-band')).toContainText('4');
  await expect(page.locator('#ieExam .iex-verdict')).toHaveClass(/right/);
  await expect(page.locator('#ieExam .iex-said-a mark.fix')).toHaveCount(2);
  await expect(page.locator('#ieExam .iex-class-score b')).toHaveText('1 / 1');
  await page.click('#ieExamNextSlide');
  await page.click('#ieExam [data-guess="7"]');
  await page.click('#ieExam [data-show-band]');
  await expect(page.locator('#ieExam .iex-verdict')).not.toHaveClass(/right/);
  await expect(page.locator('#ieExam .iex-class-score b')).toHaveText('1 / 2');

  // Mock test: examiner and candidate cards, part by part, then swap.
  await page.click('#ieExamNextBtn');
  expect(await visibleStage(page)).toBe('stage47');
  await expect(page.locator('#ieMock .iex-role')).toHaveCount(2);
  await expect(page.locator('#ieMock .iex-role.examiner .iex-qs li').first()).toBeVisible();
  await page.click('#ieMockNextSlide');
  await expect(page.locator('#ieMock .iex-cue')).toContainText('You should say');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#ieMock .iex-check li')).toHaveCount(5);
  await expect(page.locator('#ieMockNextSlide')).toBeDisabled();
  await page.click('#ieMock [data-swap]');
  await expect(page.locator('#ieMock [data-test="1"]')).toHaveClass(/active/);
  await expect(page.locator('#ieMock [data-part="0"]')).toHaveClass(/active/);
  // Test B asks Part 1's second set.
  const qB = await page.locator('#ieMock .iex-role.examiner .iex-qs li').first().textContent();
  const set1 = await page.evaluate(async () => (await import('/js/content/ieltsEducation.js')).EDUCATION['4'].part1[1].questions[0]);
  expect(qB).toBe(set1);
  expect(errors).toEqual([]);
});
