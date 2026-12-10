const { test, expect } = require('@playwright/test');

/* =========================================================
   WORD RACE (stage 39) and WORD SNAKE (stage 40), added 2026-12-08.
   Both play before Quiz Show: steps 32 and 33 of a normal lesson.
========================================================= */

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

// A real word for each letter (the dictionary knows these).
// A second word for a letter that comes twice (BIGGER).
const SAMPLE2 = { A: 'arm', B: 'bed', C: 'cup', D: 'door', E: 'east', F: 'farm', G: 'goat', H: 'hat', I: 'ink', J: 'jam', K: 'king', L: 'leg', M: 'milk', N: 'nose', O: 'owl', P: 'pig', Q: 'quick', R: 'red', S: 'sun', T: 'tree', U: 'upset', V: 'vest', W: 'wind', X: 'fox', Y: 'yard', Z: 'zoo' };
const SAMPLE = { A: 'apple', B: 'banana', C: 'carrot', D: 'dog', E: 'egg', F: 'fish', G: 'green', H: 'house', I: 'island', J: 'jump', K: 'kite', L: 'lemon', M: 'monkey', N: 'nest', O: 'orange', P: 'pencil', Q: 'queen', R: 'rabbit', S: 'snake', T: 'tiger', U: 'under', V: 'van', W: 'water', X: 'box', Y: 'yellow', Z: 'zebra' };

test('Word Race: the machine lands on a lesson word, words score by length, the teacher can allow one', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(17).evaluate((el) => el.click());
  await expect(page.locator('#stage39')).toBeVisible();
  // The intro first: How to play (two slides), then Play spins at once.
  await expect(page.locator('#wrIntro')).toBeVisible();
  await expect(page.locator('#wrLayout')).toBeHidden();
  await expect(page.locator('#wrPrintBtn')).toBeDisabled();
  await page.click('#wrHowToBtn');
  await expect(page.locator('#wrHowToSlide .gi-steps li')).toHaveCount(3);
  await page.click('#wrHowToNextBtn');
  await expect(page.locator('#wrHowToSlide .gi-score-row')).toHaveCount(5);
  await page.click('#wrHowToNextBtn');
  await expect(page.locator('#wrPlayBtn')).toBeVisible();
  await page.click('#wrPlayBtn');
  await expect(page.locator('#wrLayout')).toBeVisible();
  await expect(page.locator('#wrKey li')).toHaveCount(5);
  await expect(page.locator('#wrSpinBtn')).toBeDisabled();
  await expect(page.locator('#wrBoard .wr-row').first()).toBeVisible({ timeout: 6000 });
  const { word, lesson } = await page.evaluate(async () => ({
    word: (await import('/js/stages/wordrace.js')).debugWordRace().word,
    lesson: (await import('/js/content/wordsearch.js')).WORDSEARCH_WORDS.map((w) => String(w).toUpperCase())
  }));
  expect(lesson).toContain(word);
  await expect(page.locator('#wrReel .wr-reel-word')).toHaveText(word);
  await expect(page.locator('#wrBoard .wr-letter')).toHaveText([...word]);

  // One good word for each letter, except: the second starts wrong, the
  // third is empty and the fourth isn't in the word list.
  await page.fill('#wrName', 'Mia');
  const inputs = page.locator('#wrBoard .wr-input');
  for (let i = 0; i < word.length; i++) {
    let v = word.indexOf(word[i]) < i ? SAMPLE2[word[i]] : SAMPLE[word[i]];
    if (i === 1) v = word[1] === 'Z' ? 'apple' : 'zebra';
    if (i === 2) v = '';
    if (i === 3) v = `${word[3].toLowerCase()}xqzlorp`;
    await inputs.nth(i).fill(v);
  }
  await inputs.nth(word.length - 1).press('Enter');   // Enter on the last letter scores
  await expect(page.locator('#wrTotal')).toContainText('Total');
  const res = await page.evaluate(async () => (await import('/js/stages/wordrace.js')).debugWordRace());
  expect(res.results[1].status).toBe('bad');
  expect(res.results[2].status).toBe('empty');
  expect(res.results[3].status).toBe('check');
  const goodPts = res.results.filter((r) => r.status === 'good').reduce((n, r) => n + r.pts, 0);
  expect(res.results.filter((r) => r.status === 'good').length).toBe(word.length - 3);
  expect(res.scores).toEqual([expect.objectContaining({ name: 'Mia', word, pts: goodPts })]);
  await expect(page.locator('#wrScores li')).toHaveCount(1);
  await expect(page.locator('#wrScores .wr-score-pts')).toHaveText(String(goodPts));

  // Allow: the teacher accepts the word the list didn't know (8 letters = 6).
  await page.click('#wrBoard [data-allow="3"]');
  await expect(page.locator('#wrScores .wr-score-pts')).toHaveText(String(goodPts + 6));
  await expect(page.locator('#wrBoard .wr-row').nth(3)).toHaveClass(/good/);

  // Next player: an empty board, the same word; the scoreboard keeps both.
  await page.click('#wrNextPlayerBtn');
  await expect(page.locator('#wrBoard .wr-input').first()).toHaveValue('');
  await page.fill('#wrName', 'Leo');
  await page.locator('#wrBoard .wr-input').first().fill(SAMPLE[word[0]]);
  await page.click('#wrScoreBtn');
  await expect(page.locator('#wrScores li')).toHaveCount(2);
  await expect(page.locator('#wrScores li').first()).toContainText('Mia');
  // How to play from the game goes back to it, word and scores kept.
  await page.click('#wrRulesBtn');
  await expect(page.locator('#wrHowToSlide .gi-steps')).toBeVisible();
  await page.click('#wrHowToNextBtn');
  await page.click('#wrHowToNextBtn');
  await expect(page.locator('#wrLayout')).toBeVisible();
  await expect(page.locator('#wrBoard .wr-letter')).toHaveText([...word]);
  await page.click('#wrClearScoresBtn');
  await expect(page.locator('#wrScores .wr-scores-empty')).toBeVisible();

  // Points by length.
  const pts = await page.evaluate(async () => { const { racePoints } = await import('/js/stages/wordrace.js'); return ['at', 'cat', 'kite', 'apple', 'banana', 'example', 'elephants'].map(racePoints); });
  expect(pts).toEqual([0, 1, 2, 3, 4, 6, 6]);

  // The answer sheet prints the word down the side.
  await page.evaluate(() => { window.__prints = []; window.print = () => { window.__prints.push(document.querySelectorAll('#printableActivity .pa-wr-card').length); }; });
  await page.click('#wrPrintBtn');
  expect(await page.evaluate(() => window.__prints)).toEqual([word.length > 6 ? 2 : 4]);
  expect(errors).toEqual([]);
});

test('Word Snake: each word starts with the last letter, the snake grows, the turn ends on time', async ({ page }) => {
  test.setTimeout(40000);
  const errors = watchErrors(page);
  await page.goto('/index.html');
  await page.locator('.lesson-card').nth(0).click();
  await page.locator('.step').nth(18).evaluate((el) => el.click());
  await expect(page.locator('#stage40')).toBeVisible();
  await page.click('#snakeNewGameBtn');
  await page.click('#snakeStartBtn');
  await expect(page.locator('#snakeBeginTurnBtn')).toBeVisible();
  await expect(page.locator('#snakeInput')).toBeHidden();
  await page.click('#snakeBeginTurnBtn');
  await expect(page.locator('#snakeInput')).toBeEnabled();
  const snake = () => page.evaluate(async () => (await import('/js/stages/wordsnake.js')).debugSnakeInternals());
  const start = await snake();
  expect(start.active).toBe(true);
  expect(start.need).toBe(start.tiles.slice(-1));
  await expect(page.locator('#snakeNeed')).toHaveText(start.need);

  // A wrong first letter is refused.
  const wrong = start.need === 'Z' ? 'apple' : 'zebra';
  await page.fill('#snakeInput', wrong);
  await page.press('#snakeInput', 'Enter');
  await expect(page.locator('#snakeMessage')).toHaveClass(/bad/);
  expect((await snake()).turnWords).toEqual([]);

  // Two good words: the snake grows by each, less the shared letter.
  const pool = ['egg', 'green', 'nest', 'tiger', 'rabbit', 'table', 'end', 'dog', 'game', 'day', 'yellow', 'water', 'rain', 'net', 'toy', 'sun', 'hat', 'kite', 'lemon', 'orange', 'pen', 'apple', 'cat', 'fish', 'house', 'island', 'monkey', 'big', 'under', 'very', 'jump', 'queen', 'box'];
  let s = await snake();
  for (let k = 0; k < 2; k++) {
    let w = pool.find((x) => x[0] === s.need.toLowerCase() && !s.used.includes(x));
    if (!w) {
      await page.click('#snakeJumpBtn');
      await expect(page.locator('#snakeJumpBtn')).toBeDisabled();
      s = await snake();
      w = pool.find((x) => x[0] === s.need.toLowerCase() && !s.used.includes(x));
      await page.fill('#snakeInput', w);
      await page.press('#snakeInput', 'Enter');
      const after = await snake();
      expect(after.tiles.length).toBe(s.tiles.length + w.length + 1);   // a gap, then the whole word
      s = after;
      continue;
    }
    await page.fill('#snakeInput', w);
    await page.press('#snakeInput', 'Enter');
    const after = await snake();
    expect(after.tiles).toBe(s.tiles + w.slice(1).toUpperCase());
    expect(after.need).toBe(w.slice(-1).toUpperCase());
    s = after;
  }
  expect(s.turnWords).toHaveLength(2);
  expect(s.score).toBeGreaterThanOrEqual(2);
  await expect(page.locator('#snakeWords li')).toHaveCount(2);
  await expect(page.locator('#snakeBoard .snake-tile.head')).toHaveCount(1);

  // A word already in the snake is refused.
  const before = (await snake()).tiles;
  const usedWord = s.used.find((x) => x[0] === s.need.toLowerCase());
  if (usedWord) {
    await page.fill('#snakeInput', usedWord);
    await page.press('#snakeInput', 'Enter');
    expect((await snake()).tiles).toBe(before);
  }

  // Time: the turn ends, the score goes to the team.
  await page.evaluate(async () => (await import('/js/stages/wordsnake.js')).debugSnakeSkip(60000));
  await expect(page.locator('#snakeNextTeamBtn')).toBeVisible();
  expect((await snake()).active).toBe(false);
  await page.click('#snakeNextTeamBtn');
  await expect(page.locator('#snakeBeginTurnBtn')).toBeEnabled();
  // The next team carries on the same snake.
  expect((await snake()).tiles).toBe(before);
  expect(errors).toEqual([]);
});
