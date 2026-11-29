import { Page, expect } from '@playwright/test';

/** Open a fresh Aura session (discards any in-progress one) and land on the welcome screen. */
export async function startFreshAura(page: Page) {
  await page.goto('/aura?new=1');
  await page.waitForSelector('input#bm-name', { timeout: 20_000 });
}

export async function welcomeToGoal(page: Page, name: string) {
  await page.fill('input#bm-name', name);
  await page.check('input[type="checkbox"]');
  await page.click('button:has-text("Let’s start")');
  await expect(page.locator('input#bm-goal')).toBeVisible();
}

/** Stage 1: searches the catalogue for the goal, picks it and continues to About You. */
export async function pickGoal(page: Page, label: string) {
  await page.fill('input#bm-goal', label);
  // Cards read "<category><label>", so match on the label at the end (avoids "…first time" variants).
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await page.getByRole('button', { name: new RegExp(`${escaped}$`) })
    .filter({ hasNotText: 'Use my own words' }).first()
    .click({ timeout: 15_000 });
  await page.click('button:has-text("Continue")');
  await expect(page.locator('text=Where are you starting from?')).toBeVisible();
}

/** Stage 2, part 1: your situation. Leaves the user on part 2 (life balance). */
export async function answerSituation(page: Page, obstacles: string[] = [], countryCode = 'GB', city = 'Leeds') {
  await page.selectOption('select#bm-country', countryCode);
  if (city) await page.fill('input#bm-city', city);
  await page.click('button:has-text("Complete beginner")');
  await page.click('button:has-text("3 months")');
  await page.click('button:has-text("3–5 hours")');
  await page.click('button[aria-label="Confidence 5 out of 10"]');
  await page.locator('button[aria-pressed]', { hasText: 'Activities I can do from home' }).click();
  for (const o of obstacles) await page.click(`button[aria-pressed]:text-is("${o}")`);
  await page.click('footer button:has-text("Next")');
  await expect(page.locator('text=How balanced does life feel right now?')).toBeVisible();
}

/** Stage 2, parts 2–5: life balance, working style, values, then skips the optional questions. */
export async function finishAboutYou(page: Page) {
  for (const domain of ['Health', 'Work or study', 'Money', 'Relationships', 'Fun & rest', 'Growth']) {
    await page.click(`button[aria-label="${domain}: 3 out of 5"]`);
  }
  await page.click('footer button:has-text("Next")');
  await page.click('button:has-text("Steady")');
  await page.click('footer button:has-text("Next")');
  await page.click('button:text-is("Growth")');
  await page.click('footer button:has-text("Next")');
  await page.click('button:has-text("Skip this part")');
  await expect(page.locator('text=Here’s what Aura understood')).toBeVisible();
}

/** Stages 1–2 in one go, ending on Stage 3 (Your Initial Insights). */
export async function answerAboutYou(page: Page, obstacles: string[] = [], countryCode = 'GB', city = 'Leeds') {
  await answerSituation(page, obstacles, countryCode, city);
  await finishAboutYou(page);
}

/** Stage 3: confirm the summary once the suggested priorities have loaded. Ends on Stage 4. */
export async function confirmInsights(page: Page) {
  await page.click('button:has-text("Yes, this reflects my situation")', { timeout: 30_000 });
  await expect(page.locator('text=Choose your pace')).toBeVisible();
}

/** Stage 4: pick a start date and start the pathway. Ends on the dashboard. */
export async function startPathway(page: Page) {
  await page.click('button:has-text("Today")');
  await page.click('button:has-text("Start my pathway")', { timeout: 90_000 });
  await page.waitForURL('/welcome', { timeout: 20_000 });
}
