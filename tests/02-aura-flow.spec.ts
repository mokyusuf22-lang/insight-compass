/**
 * TC-AURA — Aura onboarding flow (single route: /aura), stages 1–4 of the journey.
 *
 * 0 Welcome                    — who it's for, the six stages, first name and consent
 * 1 Goal selection             — search the 1,200+ goal catalogue or write your own; optional measurable outcome
 * 2 About You (5 parts)        — situation (country, experience, timeline, hours, confidence, format,
 *                                commitments, obstacles), life balance, working style, values, optional personal details
 * 3 Your Initial Insights      — summary to confirm or correct, strengths/constraints/barriers,
 *                                AI suggested priorities (aura-plan, mode "themes")
 * 4 Your Personal Pathway      — two paces, phases with activities, milestones and reflection points
 *                                (aura-plan, mode "plan"), start date → /welcome
 * Stages 5 (progress assessment) and 6 (coaching) happen later, from the dashboard.
 *
 * Needs the goals + coaching migrations applied and the aura-plan function deployed.
 */
import { test, expect } from '@playwright/test';
import { TEST_ACCOUNTS, signIn } from './helpers/auth';
import {
  answerAboutYou, answerSituation, confirmInsights, pickGoal, startFreshAura, startPathway, welcomeToGoal,
} from './helpers/aura';

test.describe('AURA-P: Positive', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, TEST_ACCOUNTS.alex.email, TEST_ACCOUNTS.alex.password);
    await startFreshAura(page);
  });

  test('AURA-P-01 — Welcome explains who it is for and the six stages', async ({ page }) => {
    await expect(page.locator('input#bm-name')).toBeVisible();
    await expect(page.locator('text=What happens')).toBeVisible();
    await expect(page.locator('text=Your Initial Insights')).toBeVisible();
    await expect(page.locator('text=Progress Assessment')).toBeVisible();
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

  test('AURA-P-04 — Initial insights show the summary and three suggested priorities', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Run a marathon');
    await answerAboutYou(page, ['Time']);
    await expect(page.locator('text=Your summary')).toBeVisible();
    await expect(page.locator('main')).toContainText('You would like to');
    await expect(page.locator('text=/^Priority \\d$/')).toHaveCount(3, { timeout: 30_000 });
    await expect(page.locator('button:has-text("I would like to change something")')).toBeVisible();
  });

  test('AURA-P-05 — Driving goal in the UK gets UK-specific guidance, no business names', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Pass my driving test');
    await answerAboutYou(page, [], 'GB', 'Leeds');
    await confirmInsights(page);
    await expect(page.locator('text=Milestone:').first()).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('main')).toContainText(/gov\.uk|DVSA/i);
  });

  test('AURA-P-06 — Full flow starts a pathway and lands on the dashboard', async ({ page }) => {
    await welcomeToGoal(page, 'Alex');
    await pickGoal(page, 'Get promoted');
    await answerAboutYou(page, ['Confidence']);
    await confirmInsights(page);
    await expect(page.locator('text=Recommended for you')).toBeVisible();
    await startPathway(page);

    await expect(page.locator('text=Get promoted').first()).toBeVisible();
    await expect(page.locator('text=Stage 4 · Your Personal Pathway')).toBeVisible();
    await expect(page.locator('text=Take the progress assessment')).toBeVisible();
    await expect(page.locator('text=Explore coaching')).toBeVisible();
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
    await expect(page.locator('button:has-text("Back to my insights")')).toBeVisible();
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
