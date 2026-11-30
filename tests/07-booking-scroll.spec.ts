/**
 * TC-BOOK-SCROLL — Moving through the discovery-call booking must not jump to the top of the coach page.
 * Signs in as a guest (no coach yet), so /my-coach shows the coaching choice with the booking card.
 * Stops before "Send to …" so nothing is sent to the coach.
 */
import { test, expect, Page } from '@playwright/test';

async function signInAsGuest(page: Page) {
  await page.goto('/auth');
  // The age/terms agreement is the first checkbox on the page.
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/auth'), { timeout: 20_000 });
}

/** Where the booking card's top edge sits relative to the viewport, and how far the page is scrolled. */
async function positions(page: Page) {
  return page.evaluate(() => {
    const card = document.querySelector('section[aria-labelledby="dc-title"]') as HTMLElement | null;
    return { scrollY: window.scrollY, cardTop: card ? card.getBoundingClientRect().top : NaN };
  });
}

async function settle(page: Page) {
  await page.waitForTimeout(900); // let smooth scrolling finish
}

test('BOOK-SCROLL — booking steps stay on the booking card', async ({ page }) => {
  await signInAsGuest(page);
  await page.goto('/my-coach');
  await page.getByRole('button', { name: 'Book a discovery call' }).first().click();
  await expect(page.getByRole('heading', { name: 'Book a discovery call' })).toBeVisible();
  await settle(page);

  const vh = page.viewportSize()!.height;
  const check = async (label: string) => {
    await settle(page);
    const p = await positions(page);
    console.log(`${label}: scrollY=${Math.round(p.scrollY)} cardTop=${Math.round(p.cardTop)}`);
    expect(p.scrollY, `${label}: page jumped to the top`).toBeGreaterThan(100);
    expect(p.cardTop, `${label}: booking card is off screen`).toBeGreaterThan(-5);
    expect(p.cardTop, `${label}: booking card is off screen`).toBeLessThan(vh / 2);
  };

  await check('step 1 (about)');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await check('step 2 (privacy)');
  await page.getByRole('checkbox').last().check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await check('step 3 (choose a time)');

  // Opening the scheduler shouldn't move this page either.
  const link = page.getByRole('link', { name: /Choose a date and time/ });
  if (await link.count()) {
    const before = await positions(page);
    const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    await popup.close();
    await settle(page);
    const after = await positions(page);
    expect(Math.abs(after.scrollY - before.scrollY), 'opening the scheduler moved the page').toBeLessThan(5);
    await page.getByRole('button', { name: 'I’ve booked my call' }).click();
  } else {
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
  }
  await check('step 4 (prepare)');

  // Typing in the preparation answers must not move the page.
  const before = await positions(page);
  await page.locator('#dc-want').fill('Help planning my first steps');
  await page.locator('#dc-tried').fill('A few online courses');
  await settle(page);
  const after = await positions(page);
  expect(Math.abs(after.scrollY - before.scrollY), 'typing moved the page').toBeLessThan(50);

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await check('back to step 3');
});
