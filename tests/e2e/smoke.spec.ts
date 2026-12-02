import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const email = `e2e-${Date.now()}@example.com`;
const password = 'e2e-password-123';

async function signUp(page: Page) {
  await page.goto('/sign-up');
  await page.getByLabel('Your name').fill('E2E Tester');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/home');
}

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} — ${n.failureSummary?.split('\n').slice(1, 2).join('')}`).join(' | ')}`)).toEqual([]);
}

test.describe.configure({ mode: 'serial' });

test('[APP01-F070] sign up, land on Home, pages pass axe in both themes', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'account flow once');
  await signUp(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('E2E');
  await axe(page);
  for (const path of ['/meetings', '/settings/account', '/settings/keys', '/settings/plan', '/settings/recording']) {
    await page.goto(path);
    await axe(page);
  }
  await page.goto('/settings/appearance');
  // Wait for the theme cookie to be saved (a fixed delay races the request when the server is busy).
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/theme') && r.ok()), page.getByRole('radio', { name: 'Dark' }).click()]);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/home');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await axe(page);
});

test('unauthenticated users are redirected to sign-in', async ({ page }) => {
  await page.goto('/meetings');
  await expect(page).toHaveURL(/sign-in/);
});
