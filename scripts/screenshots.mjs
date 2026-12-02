// Regenerates the README screenshots in docs/screenshots/ from a running dev server (npm run dev).
// Uses installed Microsoft Edge with a fake microphone; creates a throwaway demo account.
// Usage: node scripts/screenshots.mjs [baseUrl]
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:3002';
const out = path.join(process.cwd(), 'docs', 'screenshots');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 2, permissions: ['microphone'], baseURL: base });
// Hide the Next.js dev-tools badge, and show a generic name for Edge's fake microphone device.
await ctx.addInitScript(() => {
  const style = () => {
    const el = document.createElement('style');
    el.textContent = 'nextjs-portal{display:none!important}';
    document.documentElement.appendChild(el);
  };
  if (document.documentElement) style();
  else document.addEventListener('DOMContentLoaded', style);
  const relabel = () => {
    const w = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue?.includes('Fake Default Audio Input')) n.nodeValue = n.nodeValue.replace('Fake Default Audio Input', 'Default microphone');
  };
  new MutationObserver(relabel).observe(document, { subtree: true, childList: true, characterData: true });
});
const page = await ctx.newPage();
const setTheme = (t) => ctx.addCookies([{ name: 'nudge_theme', value: t, url: base }]);
const settle = async () => {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
};
const shot = async (name) => {
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log('saved', name);
};

const email = `demo-${Date.now()}@example.com`;
await page.goto('/sign-up');
await page.getByLabel('Your name').fill('Alex');
await page.getByLabel('Email').fill(email);
await page.getByLabel('Password').fill('demo-password-123');
await page.getByRole('button', { name: 'Create account' }).click();
await page.waitForURL('**/home');
// Confirm the email through the dev outbox so the reminder banner is not in the pictures.
await page.goto('/dev/outbox');
const verifyHref = await page.locator('a[href*="/verify?token="]').first().getAttribute('href');
if (verifyHref) {
  await page.goto(verifyHref);
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

// A recorded meeting (dark theme recorder mid-recording).
await setTheme('dark');
await page.goto('/record');
await page.getByLabel('Title (optional)').fill('Weekly product sync');
await page.getByRole('button', { name: 'Start recording' }).click();
await page.getByRole('dialog', { name: /Confirm consent to record/ }).getByRole('button', { name: 'Confirm and record' }).click();
await page.waitForURL(/\/record\/[^/?]+/);
await page.waitForTimeout(9_000);
await page.getByRole('button', { name: 'Bookmark' }).click();
await page.waitForTimeout(3_000);
await shot('recorder-dark');
await page.waitForTimeout(5_000);
await page.getByRole('group', { name: 'Recording controls' }).getByRole('button', { name: 'Stop' }).click();
await page.getByText(/verified in your cloud library/).waitFor({ timeout: 90_000 });

await setTheme('light');
for (const [route, name] of [
  ['/home', 'home-light'],
  ['/templates', 'templates-light'],
  ['/where-your-data-goes', 'data-light'],
]) {
  await page.goto(route);
  await settle();
  await shot(name);
}

// Dictionary with two industry vocabularies switched on.
await page.goto('/dictionary');
await settle();
// The first two switches on the page are the first two industry vocabularies (no own categories yet).
for (const i of [0, 1]) {
  await page.getByRole('switch').nth(i).click();
  await page.waitForTimeout(800);
}
await settle();
await shot('dictionary-light');

// Phone, dark.
const phone = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2, baseURL: base, storageState: await ctx.storageState() });
await phone.addCookies([{ name: 'nudge_theme', value: 'dark', url: base }]);
const p2 = await phone.newPage();
await p2.goto('/home');
await p2.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
await p2.waitForTimeout(900);
await p2.screenshot({ path: path.join(out, 'phone-home-dark.png') });
console.log('saved phone-home-dark');

await browser.close();
