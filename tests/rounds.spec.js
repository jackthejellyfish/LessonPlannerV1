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
  await openTeams(page, 10, 'pop');
  const active = (prefix) => page.locator(`#${prefix}Rounds .gi-round-btn.active`);
  await expect(active('pop')).toHaveText('5');

  await page.locator('#popRounds .gi-round-btn', { hasText: /^2$/ }).click();
  await expect(active('pop')).toHaveText('2');
  await expect(page.locator('#popRounds .gi-round-btn[aria-pressed="true"]')).toHaveCount(1);

  await openTeams(page, 11, 'inv');
  await expect(active('inv')).toHaveText('2');

  await page.reload();
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 16, 'fruit');
  await expect(active('fruit')).toHaveText('2');
  expect(errors).toEqual([]);
});

test('a game lasts rounds x teams turns, and the footer counts the rounds', async ({ page }) => {
  test.setTimeout(60000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await openTeams(page, 12, 'wheel');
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
  await openTeams(page, 10, 'pop');
  await page.click('#popStartBtn');
  await expect(roundNum(page, 'pop')).toHaveText('1/5');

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
  const games = [['pop', 10], ['inv', 11], ['wheel', 12], ['billiards', 14], ['neon', 15], ['fruit', 16],
    ['hoop', 17], ['whack', 18], ['maze', 19], ['jump', 20], ['zombie', 21], ['dance', 22], ['moto', 23], ['sled', 24]];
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
