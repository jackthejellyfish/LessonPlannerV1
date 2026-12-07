const { test, expect } = require('@playwright/test');

/* =========================================================
   ROUNDS AND END GAME (js/gameRounds.js, 2026-12-04)
   The teacher sets how many rounds a game lasts on its team screen; a
   round is one turn per team. The footer shows which round it is, and
   End game stops a game early.
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  return errors;
}

async function openTeams(page, step, prefix) {
  await page.locator('.step').nth(step).evaluate((el) => el.click());
  await page.click(`#${prefix}NewGameBtn`);
}

async function answerQuestion(page) {
  const overlay = page.locator('#popQuestionOverlay');
  await expect(overlay).not.toHaveClass(/hidden/);
  const choice = page.locator('#popQuestionBody .mc-choice').first();
  if (await choice.count()) {
    await choice.click();
    await page.click('#popMcContinueBtn');
  } else {
    await page.click('#popCheckBtn');
    await page.click('#popCorrectBtn');
  }
  if (await page.locator('#popFollowupDoneBtn').isVisible()) await page.click('#popFollowupDoneBtn');
}

const roundNum = (page, prefix) => page.locator(`#${prefix}RoundBox .round-box-num`);

test('the rounds picker is shared by every game and remembered', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 14, 'pop');
  const active = (prefix) => page.locator(`#${prefix}Rounds .gi-round-btn.active`);
  await expect(active('pop')).toHaveText('5');

  await page.locator('#popRounds .gi-round-btn', { hasText: /^2$/ }).click();
  await expect(active('pop')).toHaveText('2');
  await expect(page.locator('#popRounds .gi-round-btn[aria-pressed="true"]')).toHaveCount(1);

  await openTeams(page, 15, 'inv');
  await expect(active('inv')).toHaveText('2');

  await page.reload();
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 19, 'fruit');
  await expect(active('fruit')).toHaveText('2');
  expect(errors).toEqual([]);
});

test('a game lasts rounds x teams turns, and the footer counts the rounds', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 16, 'wheel');
  await page.click('#wheelAddTeamBtn'); // three teams
  await page.locator('#wheelRounds .gi-round-btn', { hasText: /^2$/ }).click();
  await page.click('#wheelStartBtn');

  await expect(roundNum(page, 'wheel')).toHaveText('1/2');
  await expect(page.locator('#wheelRoundBox .round-pips i')).toHaveCount(2);
  await expect(page.locator('#wheelQDisplay')).toHaveText('1/6');

  // Six turns: rounds 1, 1, 1, 2, 2, 2, then the game is over.
  for (let turn = 1; turn <= 6; turn++) {
    await expect(roundNum(page, 'wheel')).toHaveText(`${turn <= 3 ? 1 : 2}/2`);
    await page.click('#wheelBeginTurnBtn');
    await answerQuestion(page);
    await expect(page.locator('#popResultOverlay')).not.toHaveClass(/hidden/, { timeout: 15000 });
    await page.click('#wheelNextTeamBtn');
  }
  await expect(page.locator('#wheelGameOverBanner')).toBeVisible();
  await expect(page.locator('#wheelRoundBox')).toHaveClass(/over/);
  await expect(page.locator('#wheelEndGameBtn')).toBeHidden();
  expect(errors).toEqual([]);
});

test('End game stops a game mid-round; a new game brings the button back', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 14, 'pop');
  await page.click('#popStartBtn');
  await expect(roundNum(page, 'pop')).toHaveText('1/5');
  await page.click('#popPlayers [data-players="1"]');

  // Mid-turn: the balloons are flying when the teacher ends it.
  await page.click('#popBeginTurnBtn');
  await answerQuestion(page);
  await expect(page.locator('#popPlayArea')).not.toHaveClass(/idle/);

  // Cancel keeps playing.
  await page.click('#popEndGameBtn');
  await page.click('#confirmCancelBtn');
  await expect(page.locator('#popGameOverBanner')).toBeHidden();

  await page.click('#popEndGameBtn');
  await page.click('#confirmOkBtn');
  await expect(page.locator('#popGameOverBanner')).toBeVisible();
  await expect(page.locator('#popPlayArea')).toHaveClass(/idle/);
  await expect(page.locator('#popEndGameBtn')).toBeHidden();
  await expect(page.locator('#popBeginTurnBtn')).toBeHidden();
  await expect(page.locator('#popPlayAgainBtn')).toBeVisible();
  // A game nobody scored in is a tie.
  await expect(page.locator('#popGameOverWinner')).toContainText('tie');

  await page.click('#popPlayAgainBtn');
  await page.click('#popNewGameBtn');
  await page.click('#popStartBtn');
  await expect(page.locator('#popEndGameBtn')).toBeVisible();
  await expect(roundNum(page, 'pop')).toHaveText('1/5');
  await expect(page.locator('#popRoundBox')).not.toHaveClass(/over/);
  expect(errors).toEqual([]);
});

test('every team game has an End game button and a round box', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  const games = [['pop', 14], ['inv', 15], ['wheel', 16], ['billiards', 17], ['neon', 18], ['fruit', 19],
    ['hoop', 20], ['whack', 21], ['jump', 22], ['zombie', 23], ['dance', 24], ['road', 25], ['sled', 26],
    ['frog', 27], ['cake', 28], ['seal', 29], ['quiz', 35], ['sea', 30], ['bee', 31], ['shake', 32], ['sushi', 33], ['deep', 34]];
  for (const [prefix, step] of games) {
    await openTeams(page, step, prefix);
    await page.click(`#${prefix}StartBtn`);
    await expect(page.locator(`#${prefix}EndGameBtn`), prefix).toBeVisible();
    await expect(roundNum(page, prefix), prefix).toHaveText('1/5');
    await page.click(`#${prefix}EndGameBtn`);
    await page.click('#confirmOkBtn');
    await expect(page.locator(`#${prefix}GameOverBanner`), prefix).toBeVisible();
  }
  expect(errors).toEqual([]);
});

// The victory screen (2026-12-05: "more exciting and fun"): the winner's
// name pops in letter by letter over a trophy, and the top three stand
// on a podium, 2nd - 1st - 3rd.
test('the victory screen names the winner and puts the top three on a podium', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 14, 'pop');
  await page.click('#popAddTeamBtn');
  await page.click('#popAddTeamBtn');
  await page.click('#popStartBtn');
  await page.evaluate(async () => {
    const { state } = await import('/js/state.js');
    [12, 30, 7, 20].forEach((n, i) => { state.popTeams[i].total = n; });
  });
  await page.click('#popEndGameBtn');
  await page.click('#confirmOkBtn');
  const banner = page.locator('#popGameOverBanner');
  await expect(banner).toHaveClass(/victory/);
  await expect(page.locator('#popGameOverWinner')).toContainText('Team 2');
  await expect(banner.locator('.vic-trophy svg')).toHaveCount(1);
  await expect(banner.locator('.vic-step')).toHaveCount(3);
  // Second, first, third, left to right.
  await expect(banner.locator('.vic-step .vic-step-score')).toHaveText(['20', '30', '12']);
  await expect(banner.locator('.vic-step.place-1 .vic-step-name')).toHaveText('Team 2');
  expect(errors).toEqual([]);
});
