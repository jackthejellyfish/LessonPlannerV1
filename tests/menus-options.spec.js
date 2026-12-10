const { test, expect } = require('@playwright/test');

/* =========================================================
   2026-12-10: the step bar's groups (js/stepper.js, js/track.js),
   Word search levels (js/wordsearchGrid.js), the Questions choice on
   every game's team screen (js/questionMode.js), Restart game in the
   game footer (js/teamGameFlow.js) and the start screens' pictures
   (js/gameIntro.js, img/games/).
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

async function openLesson(page) {
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
}
const visibleStage = (page) => page.evaluate(() => [...document.querySelectorAll('.stage')].find((s) => !s.classList.contains('hidden')).id);
const goStage = (page, n) => page.locator(`.step[data-stage="${n}"]`).evaluate((el) => el.click());

test('the step bar: the open group shows its steps, the others are menus', async ({ page }) => {
  const errors = watchErrors(page);
  await openLesson(page);
  const groups = page.locator('#stepper .sg');
  await expect(groups).toHaveCount(4);
  expect(await groups.evaluateAll((g) => g.map((x) => x.dataset.group))).toEqual(['lesson', 'word', 'solo', 'team']);
  // On the lesson pages: 14 circles in the bar, three menu buttons.
  await expect(page.locator('#stepper .sg-open .sg-steps .step')).toHaveCount(14);
  await expect(page.locator('#stepper .sg-btn')).toHaveCount(3);
  await expect(page.locator('#stepper .sg-btn .sg-name')).toHaveText(['Word games', 'Single-player', 'Team games']);
  await expect(page.locator('#stepper .sg-btn .sg-count')).toHaveText(['5', '6', '11']);
  await expect(page.locator('.sg-menu.open')).toHaveCount(0);

  // A menu drops down its steps, numbered in the track; Escape closes it.
  await page.click('.sg[data-group="team"] .sg-btn');
  const menu = page.locator('.sg-menu.open');
  await expect(menu).toBeVisible();
  await expect(menu.locator('.step')).toHaveCount(11);
  await expect(menu.locator('.step .circle').first()).toHaveText('26');
  await expect(menu.locator('.step .step-label')).toContainText(['Whack!', 'Jelly Dance']);
  await expect(menu.locator('.step .step-label').last()).toHaveText('Quiz Show');
  await page.keyboard.press('Escape');
  await expect(page.locator('.sg-menu.open')).toHaveCount(0);
  // A click outside closes it too.
  await page.click('.sg[data-group="word"] .sg-btn');
  await expect(page.locator('.sg-menu.open .step')).toHaveCount(5);
  await page.mouse.click(640, 500);
  await expect(page.locator('.sg-menu.open')).toHaveCount(0);

  // Picking a step goes there, and its group opens in the bar.
  await page.click('.sg[data-group="solo"] .sg-btn');
  await page.locator('.sg-menu.open .step', { hasText: 'Reef Rescue' }).click();
  expect(await visibleStage(page)).toBe('stage42');
  await expect(page.locator('#stepper .sg-open')).toHaveAttribute('data-group', 'solo');
  await expect(page.locator('#stepper .sg-open .step.active .step-label')).toHaveText('Reef Rescue');
  await expect(page.locator('#stepper .sg-btn .sg-name')).toHaveText(['Lesson', 'Word games', 'Team games']);
  expect(errors).toEqual([]);
});

test('the track walks group by group, and each Next names the next step', async ({ page }) => {
  await openLesson(page);
  // The lesson pages keep their own wording.
  await goStage(page, 3);
  await expect(page.locator('#controlledNextBtn')).toHaveText(/Next: Guided practice/);
  const next = [
    [14, '#qsNextStageBtn', 'Word Shake', 29],
    [40, '#snakeNextStageBtn', 'Fruit Ninja', 17],
    [42, '#reefNextStageBtn', 'Balloon Pop', 15],
    [15, '#popNextBtn', 'Spin the Wheel', 16],
    [18, '#whackNextStageBtn', 'Jelly Dance', 21],
    [21, '#danceNextStageBtn', 'Frog Feast', 24],
    [23, '#sledNextStageBtn', 'Reef Rescue', 42],
    [28, '#beeNextStageBtn', 'Draw It!', 43],
    [43, '#drawNextStageBtn', 'Quiz Show', 32]
  ];
  for (const [from, btn, label, to] of next) {
    await goStage(page, from);
    await expect(page.locator(btn)).toHaveText(`Next: ${label} →`);
    await page.locator(btn).evaluate((el) => el.click());
    expect(await visibleStage(page)).toBe(`stage${to}`);
  }
  // Back from the first word game is the last lesson page.
  await goStage(page, 29);
  await page.locator('#shakeBackBtn').evaluate((el) => el.click());
  expect(await visibleStage(page)).toBe('stage14');
});

test('Word search: easy is small and only across and down; hard goes every way; the level is remembered', async ({ page }) => {
  const errors = watchErrors(page);
  await openLesson(page);
  await goStage(page, 10);
  const puzzle = () => page.evaluate(async () => (await import('/js/stages/wordsearch.js')).debugWordsearch());
  await expect(page.locator('#findLevel [data-level="medium"]')).toHaveClass(/active/);
  let p = await puzzle();
  expect(p.size).toBe(12);
  expect(p.placed.every((q) => q.dx >= 0)).toBe(true);

  await page.click('#findLevel [data-level="easy"]');
  p = await puzzle();
  expect(p.size).toBeLessThan(12);
  expect(p.placed.every((q) => (q.dx === 1 && q.dy === 0) || (q.dx === 0 && q.dy === 1))).toBe(true);
  await expect(page.locator('#findGrid .fd-cell')).toHaveCount(p.size * p.size);
  await expect(page.locator('#stage10 .fd-how')).toContainText('across and down');

  await page.click('#findLevel [data-level="hard"]');
  p = await puzzle();
  expect(p.size).toBe(14);
  await expect(page.locator('#stage10 .fd-how')).toContainText('backwards');
  // Across the lessons, hard puts some words backwards.
  const back = await page.evaluate(async () => {
    const { buildWordsearch } = await import('/js/wordsearchGrid.js');
    const { WORDSEARCH_WORDS } = await import('/js/content/wordsearch.js');
    let n = 0;
    for (let k = 0; k < 5; k++) n += buildWordsearch(WORDSEARCH_WORDS, `x:${k}:hard`, 'hard').placed.filter((q) => q.dx < 0 || (q.dx === 0 && q.dy < 0)).length;
    return n;
  });
  expect(back).toBeGreaterThan(0);

  // Find a word, then change level: it asks first.
  const q = p.placed[0];
  const box = await page.locator('#findGrid').boundingBox();
  const cell = box.width / p.size;
  const at = (x, y) => [box.x + (x + 0.5) * cell, box.y + (y + 0.5) * cell];
  const L = q.word.length - 1;
  await page.mouse.move(...at(q.x, q.y));
  await page.mouse.down();
  await page.mouse.move(...at(q.x + q.dx * L, q.y + q.dy * L), { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('#findCount')).toHaveText(/^1 of/);
  await page.click('#findLevel [data-level="easy"]');
  await expect(page.locator('#confirmOverlay')).toBeVisible();
  await page.click('#confirmCancelBtn');
  await expect(page.locator('#findLevel [data-level="hard"]')).toHaveClass(/active/);
  await expect(page.locator('#findCount')).toHaveText(/^1 of/);

  // Remembered after a reload.
  await openLesson(page);
  await goStage(page, 10);
  await expect(page.locator('#findLevel [data-level="hard"]')).toHaveClass(/active/);
  await page.click('#findLevel [data-level="medium"]');
  expect(errors).toEqual([]);
});

test('Questions: Lesson, Your own or None, shared by every game', async ({ page }) => {
  const errors = watchErrors(page);
  await openLesson(page);
  await goStage(page, 15);
  await page.click('#popNewGameBtn');
  const picker = page.locator('#popQuestionMode');
  await expect(picker.locator('[data-qmode]')).toHaveText(['Lesson', 'Your own', 'None']);
  await expect(picker.locator('[data-qmode="lesson"]')).toHaveClass(/active/);
  // No picker where no question is asked.
  for (const p of ['shake', 'snake', 'quiz']) await expect(page.locator(`#${p}QuestionMode`)).toHaveCount(0);

  // Your own: one tap, Right or Wrong.
  await picker.locator('[data-qmode="own"]').click();
  await expect(picker.locator('.gi-qmode-note')).toContainText('Ask your own question');
  await expect(page.locator('#wheelQuestionMode [data-qmode="own"]')).toHaveClass(/active/);
  await page.click('#popStartBtn');
  await page.click('#popPlayers [data-players="1"]');
  await page.click('#popBeginTurnBtn');
  await expect(page.locator('#popQuestionOverlay')).not.toHaveClass(/hidden/);
  await expect(page.locator('#popQuestionBody .own-q-title')).toHaveText('Ask your question!');
  await expect(page.locator('#popCheckBtn')).toHaveCount(0);
  await page.click('#popCorrectBtn');
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  await expect(page.locator('#popPlayArea')).not.toHaveClass(/idle/);

  // None: straight into the turn.
  await goStage(page, 17);
  await page.click('#fruitNewGameBtn');
  await page.locator('#fruitQuestionMode [data-qmode="none"]').click();
  await page.click('#fruitStartBtn');
  await page.click('#fruitBeginTurnBtn');
  await expect(page.locator('#fruitPlayArea')).not.toHaveClass(/idle/);
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);

  // Remembered after a reload; put back.
  await openLesson(page);
  await goStage(page, 16);
  await page.click('#wheelNewGameBtn');
  await expect(page.locator('#wheelQuestionMode [data-qmode="none"]')).toHaveClass(/active/);
  await page.locator('#wheelQuestionMode [data-qmode="lesson"]').click();
  expect(errors).toEqual([]);
});

test('Draw It! with no questions: every team can win the picture, no point for answering', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tj-question-mode', 'none'));
  await openLesson(page);
  await goStage(page, 43);
  await page.click('#drawNewGameBtn');
  await page.click('#drawStartBtn');
  await expect(page.locator('#drawSide .draw-how li')).toHaveCount(3);
  await page.click('#drawBeginTurnBtn');
  await expect(page.locator('#drawStopBtn')).toBeVisible({ timeout: 4000 });
  await page.click('#drawStopBtn');
  await expect(page.locator('#drawSide .draw-pick-btn')).toHaveCount(2, { timeout: 4000 });
  await expect(page.locator('#drawSide .draw-pick-btn:disabled')).toHaveCount(0);
  await expect(page.locator('#popQuestionOverlay')).toHaveClass(/hidden/);
  // A tie: both teams' pictures win (2026-12-10). Tap one, both, then
  // take one back out.
  await page.locator('#drawSide .draw-pick-btn').nth(0).click();
  await page.locator('#drawSide .draw-pick-btn').nth(1).click();
  await expect(page.locator('#drawAwardBtn')).toHaveText('Give +3 to 2 teams');
  await page.locator('#drawSide .draw-pick-btn').nth(0).click();
  await page.locator('#drawSide .draw-pick-btn').nth(0).click();
  await page.click('#drawAwardBtn');
  await expect(page.locator('#drawBoard .draw-winner')).toContainText('A tie!');
  await expect.poll(() => page.evaluate(async () => (await import('/js/state.js')).state.drawTeams.map((t) => t.total))).toEqual([3, 3]);
});

test('Restart game: one button in the footer, back to the teams and rounds', async ({ page }) => {
  const errors = watchErrors(page);
  await page.addInitScript(() => localStorage.setItem('tj-question-mode', 'none'));
  await openLesson(page);
  await expect(page.locator('[id$="ResetScoresBtn"]')).toHaveCount(0);
  await goStage(page, 26);
  await page.click('#sealNewGameBtn');
  await page.locator('#sealTeamInputs input').first().fill('Sharks');
  await page.click('#sealStartBtn');
  await expect(page.locator('#sealChangeTeamsBtn')).toHaveText('Restart game');
  await page.evaluate(async () => { (await import('/js/state.js')).state.sealTeams[0].total = 9; });
  await page.click('#sealChangeTeamsBtn');
  await page.click('#confirmCancelBtn');
  await expect(page.locator('#sealGame')).toBeVisible();
  await page.click('#sealChangeTeamsBtn');
  await page.click('#confirmOkBtn');
  // The team screen, the teams as they were.
  await expect(page.locator('#sealSetup')).toHaveAttribute('data-view', 'teams');
  await expect(page.locator('#sealTeamInputs input').first()).toHaveValue('Sharks');
  await expect(page.locator('#sealRounds')).toBeVisible();
  await page.click('#sealStartBtn');
  const totals = await page.evaluate(async () => (await import('/js/state.js')).state.sealTeams.map((t) => t.total));
  expect(totals).toEqual([0, 0]);
  expect(errors).toEqual([]);
});

test('every game\'s start screen shows a picture of the game, its kind and Let\'s play', async ({ page }) => {
  const errors = watchErrors(page);
  await openLesson(page);
  const games = await page.evaluate(async () => {
    const { GAMES } = await import('/js/games.js');
    return GAMES.map((g) => [g.prefix, g.stage]).concat([['wr', 39]]);
  });
  expect(games.length).toBeGreaterThanOrEqual(22);
  for (const [prefix, stage] of games) {
    await goStage(page, stage);
    const menu = page.locator(`#stage${stage} .gi-menu`);
    await expect(menu.locator('.gi-hero-frame img'), prefix).toHaveAttribute('src', `img/games/${prefix}.webp`);
    await expect(menu.locator('.gi-kicker'), prefix).toHaveText(/^(Team|Single-player|Word) game$/);
    await expect(menu.locator('.gi-menu-btn-primary .gi-menu-btn-label'), prefix).toHaveText('Let’s play!');
    await expect.poll(() => menu.locator('.gi-hero-frame img').evaluate((img) => img.complete && img.naturalWidth), { message: prefix }).toBe(720);
  }
  expect(errors).toEqual([]);
});

test("Let's play goes full screen: no step bar, the corner buttons in one row; the button brings the bar back", async ({ page }) => {
  await openLesson(page);
  await expect(page.locator('#stepper')).toBeVisible();
  await goStage(page, 18);
  // The start screen keeps the bar; Let's play hides it.
  await expect(page.locator('#stepper')).toBeVisible();
  await page.click('#whackNewGameBtn');
  await expect(page.locator('body')).toHaveClass(/hide-nav/);
  await expect(page.locator('#stepper')).toBeHidden();
  // One row along the top, clear of the game.
  const tops = await page.evaluate(() => ['muteBtn', 'hideNavBtn', 'liteModeBtn', 'musicBtn', 'printablesBtn', 'changeLessonBtn']
    .map((id) => Math.round(document.getElementById(id).getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  const gap = await page.evaluate(() => document.querySelector('#stage18 .gi-teams-head').getBoundingClientRect().top - document.getElementById('muteBtn').getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThan(0);
  await page.click('#hideNavBtn');
  await expect(page.locator('#stepper')).toBeVisible();
  // The next game opens on its start screen, the bar showing.
  await page.click('#hideNavBtn');
  await page.locator('#whackNextStageBtn').click();
  await expect(page.locator('#stepper')).toBeVisible();
  await page.click('#danceNewGameBtn');
  await expect(page.locator('#stepper')).toBeHidden();
  // Whack!'s picker counts players (2026-12-10), not lanes.
  await expect(page.locator('#whackLanes .game-picker-label')).toHaveText('Players');
});

test('team colours: no team starts with one, team 1 can pick any, and a team with none gets one at Start', async ({ page }) => {
  await openLesson(page);
  await goStage(page, 15);
  await page.click('#popNewGameBtn');
  await page.click('#popAddTeamBtn');
  const swatches = page.locator('#popTeamInputs .team-color-swatch');
  await expect(swatches).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(swatches.nth(i)).toHaveClass(/unset/);
  // Team 1 takes green (the old default of team 3): nothing is taken yet.
  await swatches.nth(0).click();
  await expect(page.locator('.team-color-option.taken')).toHaveCount(0);
  await page.click('.team-color-option[data-color="#2F9E44"]');
  await expect(swatches.nth(0)).not.toHaveClass(/unset/);
  // Team 2 sees it taken by team 1.
  await swatches.nth(1).click();
  await expect(page.locator('.team-color-option.taken')).toHaveCount(1);
  await expect(page.locator('.team-color-option.taken')).toHaveAttribute('data-color', '#2F9E44');
  await page.keyboard.press('Escape');
  await page.click('#popStartBtn');
  const colors = await page.evaluate(async () => (await import('/js/state.js')).state.popTeams.map((t) => t.color));
  expect(colors[0]).toBe('#2F9E44');
  expect(new Set(colors).size).toBe(3);
  expect(colors.every(Boolean)).toBe(true);
});
