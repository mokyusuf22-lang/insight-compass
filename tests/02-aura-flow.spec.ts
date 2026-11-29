/**
 * TC-AURA — Aura flow (single route: /aura).
 *
 * 0 Welcome                    — who it's for, the five steps, first name and consent
 * 1 Your goal                  — search the 1,200+ goal catalogue or write your own; optional measurable outcome
 * 2 Understanding You (5 parts) — situation (country, experience, timeline, hours, confidence, format,
 *                                commitments, obstacles), life balance, working style, values, optional personal details
 * 3 Aura's findings            — summary to confirm or correct, strengths/constraints/barriers,
 *                                AI suggested priorities (aura-plan, mode "themes"), high-level recommendation
 * 4 Go deeper or go to a coach — tailored questions (aura-plan, mode "questions"), a recommended
 *                                assessment, or skip
 * 5 Final findings             — aura-plan, mode "findings"; coaching options → /my-coach or /welcome
 * There is no pathway.
 *
 * Needs the goals + coaching migrations applied and the aura-plan function deployed.
 */
import { test, expect } from '@playwright/test';
import { TEST_ACCOUNTS, signIn } from './helpers/auth';
import {
  answerAboutYou, answerSituation, confirmInsights, finishAura, pickGoal, skipToCoach, startFreshAura, welcomeToGoal,
} from './helpers/aura';

test.describe('AURA-P: Positive', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, TEST_ACCOUNTS.alex.email, TEST_ACCOUNTS.alex.password);
    await startFreshAura(page);
  });

  test('AURA-P-01 — Welcome explains who it is for and the five steps', async ({ page }) => {
    await expect(page.locator('input#bm-name')).toBeVisible();
    await expect(page.locator('text=What happens')).toBeVisible();
    await expect(page.locator('text=Understanding You')).toBeVisible();
    await expect(page.locator('text=Final findings')).toBeVisible();
  });

  test('AURA-P-02 — Goal search hits the catalogue, including typos', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await page.fill('input#bm-goal', 'drivng test');
    await expect(page.getByRole('button', { name: /Pass my driving test$/ })).toBeVisible({ timeout: 10_000 });
    await page.fill('input#bm-goal', 'kayak');
    await expect(page.locator('button:has-text("Learn to kayak")')).toBeVisible({ timeout: 10_000 });
  });

  test('AURA-P-03 — Enter on a query with no match selects the custom goal', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await page.fill('input#bm-goal', 'Restore a 1960s narrowboat');
    await page.waitForTimeout(800); // debounce + search
    await page.press('input#bm-goal', 'Enter');
    await expect(page.locator('button:has-text("Continue")')).toBeEnabled();
    await expect(page.locator('input#bm-success')).toBeVisible();
  });

  test('AURA-P-04 — Findings show the summary, three suggested priorities and a recommendation', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Run a marathon');
    await answerAboutYou(page, ['Time']);
    await expect(page.locator('text=Your summary')).toBeVisible();
    await expect(page.locator('main')).toContainText('You would like to');
    await expect(page.locator('text=/^Priority \\d$/')).toHaveCount(3, { timeout: 30_000 });
    await expect(page.locator('button:has-text("I would like to change something")')).toBeVisible();
    await expect(page.locator('text=Aura’s recommendation')).toBeVisible();
  });

  test('AURA-P-05 — Going deeper with tailored questions', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Pass my driving test');
    await answerAboutYou(page, ['Confidence'], 'GB', 'Leeds');
    await confirmInsights(page);
    await page.click('button[aria-pressed]:has-text("Answer a few tailored questions")');
    await expect(page.locator('textarea#bm-tq-0')).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('footer button:has-text("Continue to my final findings")')).toBeDisabled();
    await page.fill('textarea#bm-tq-0', 'I failed my first test because of nerves.');
    await page.click('footer button:has-text("Continue to my final findings")');
    await expect(page.locator('text=Aura’s recommendation')).toBeVisible({ timeout: 90_000 });
  });

  test('AURA-P-06 — Full flow ends with final findings, then the dashboard', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Get promoted');
    await answerAboutYou(page, ['Confidence']);
    await confirmInsights(page);
    await page.click('button[aria-pressed]:has-text("Take the assessment Aura recommends")');
    await expect(page.locator('text=Recommended for you')).toBeVisible();
    await skipToCoach(page);
    await expect(page.locator('text=Book a free discovery call')).toBeVisible();
    await finishAura(page, 'later');

    await expect(page.locator('text=Get promoted').first()).toBeVisible();
    await expect(page.locator('text=Your final findings')).toBeVisible();
    await expect(page.locator('a:has-text("Book a free discovery call")')).toBeVisible();
    await expect(page.locator('text=Go deeper')).toBeVisible();
  });

  test('AURA-P-07 — Progress is restored after a reload', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Write a book');
    await page.waitForTimeout(1_200); // debounce for the DB save
    await page.reload();
    await expect(page.locator('text=Where are you starting from?')).toBeVisible({ timeout: 15_000 });
  });

  test('AURA-P-08 — Legacy /aura/* URLs redirect to /aura', async ({ page }) => {
    await page.goto('/aura/assessments');
    await expect(page).toHaveURL(/\/aura$/);
  });

  test('AURA-P-09 — "I would like to change something" offers edits and a correction box', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Learn the guitar');
    await answerAboutYou(page);
    await page.click('button:has-text("I would like to change something")');
    await expect(page.locator('textarea#bm-correction')).toBeVisible();
    await page.click('button:has-text("Your situation")');
    await expect(page.locator('text=Where are you starting from?')).toBeVisible();
    await expect(page.locator('button:has-text("Back to my findings")')).toBeVisible();
  });
});

test.describe('AURA-N: Negative', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, TEST_ACCOUNTS.jordan.email, TEST_ACCOUNTS.jordan.password);
    await startFreshAura(page);
    await welcomeToGoal(page, 'Jordan');
  });

  test('AURA-N-01 — Continue is disabled until a goal is chosen', async ({ page }) => {
    await expect(page.locator('button:has-text("Continue")')).toBeDisabled();
  });

  test('AURA-N-02 — Part 1 needs a country, experience, timeline, hours, confidence and format', async ({ page }) => {
    await pickGoal(page, 'Learn the guitar');
    const next = page.locator('footer button:has-text("Next")');
    await page.click('button:has-text("Complete beginner")');
    await page.click('button:has-text("3 months")');
    await page.click('button:has-text("3–5 hours")');
    await page.click('button[aria-label="Confidence 6 out of 10"]');
    await page.locator('button[aria-pressed]', { hasText: 'Activities I can do from home' }).click();
    await expect(next).toBeDisabled(); // no country yet
    await page.selectOption('select#bm-country', 'FR');
    await expect(next).toBeEnabled();
  });

  test('AURA-N-03 — Later parts stay locked until life balance is rated; Health can be skipped', async ({ page }) => {
    await pickGoal(page, 'Learn the guitar');
    await answerSituation(page);
    await expect(page.locator('footer button:has-text("Next")')).toBeDisabled();
    await expect(page.locator('[role="tab"]:has-text("How you work")')).toBeDisabled();
    await page.click('button:has-text("Prefer not to say")');
    for (const domain of ['Work or study', 'Money', 'Relationships', 'Fun & rest', 'Growth']) {
      await page.click(`button[aria-label="${domain}: 2 out of 5"]`);
    }
    await expect(page.locator('footer button:has-text("Next")')).toBeEnabled();
  });

  test('AURA-N-04 — Values part caps selection at three', async ({ page }) => {
    await pickGoal(page, 'Learn the guitar');
    await answerSituation(page);
    for (const domain of ['Health', 'Work or study', 'Money', 'Relationships', 'Fun & rest', 'Growth']) {
      await page.click(`button[aria-label="${domain}: 2 out of 5"]`);
    }
    await page.click('footer button:has-text("Next")');
    await page.click('button:has-text("Planner")');
    await page.click('footer button:has-text("Next")');
    for (const v of ['Freedom', 'Health', 'Family']) await page.click(`button:text-is("${v}")`);
    await expect(page.locator('text=3 of 3 chosen')).toBeVisible();
    // A fourth value can't be picked once three are chosen.
    const fourth = page.locator('button:text-is("Security")');
    await expect(fourth).toHaveAttribute('aria-disabled', 'true');
    await expect(fourth).toHaveAttribute('aria-pressed', 'false');
  });
});
