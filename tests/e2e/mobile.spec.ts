import { test, expect } from '@playwright/test';

/** Responsive web (X-18 web scope): phone-width pages fit the screen, and the bottom bar and drawer work. */
const PAGES = ['/home', '/meetings', '/actions', '/diary', '/chat', '/record', '/import', '/upcoming', '/processing', '/templates', '/settings/account', '/settings/keys'];

test('phone layout: no horizontal scroll, bottom bar and navigation drawer work', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone viewport only');
  test.setTimeout(5 * 60_000);
  await page.goto('/sign-up');
  await page.getByLabel('Your name').fill('Phone Tester');
  await page.getByLabel('Email').fill(`phone-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('phone-password-123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/home');

  const overflow: string[] = [];
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
    const w = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    if (w.scroll > w.client + 1) overflow.push(`${path}: ${w.scroll}px content in ${w.client}px viewport`);
  }
  expect(overflow).toEqual([]);

  await page.goto('/home');
  await expect(page.getByRole('navigation', { name: 'Quick' })).toBeVisible();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('link', { name: 'Office Diary' }).click();
  await page.waitForURL('**/diary');
});
