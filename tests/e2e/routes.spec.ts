import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Integration crawl (T-15.3 web scope): every owner route renders without a server error or Next error
 * overlay, and passes axe WCAG 2.2 AA (serious/critical) in light and dark themes.
 */
const email = `crawl-${Date.now()}@example.com`;
const password = 'crawl-password-123';

const OWNER_ROUTES = [
  '/home',
  '/meetings',
  '/actions',
  '/diary',
  '/chat',
  '/chat/activity',
  '/chat/files',
  '/chat/search',
  '/chat/connections',
  '/record',
  '/import',
  '/import/migrate',
  '/upcoming',
  '/processing',
  '/reports',
  '/reports/new',
  '/scheduler',
  '/templates',
  '/dictionary',
  '/shared',
  '/search?q=budget',
  '/recently-discarded',
  '/settings/account',
  '/settings/plan',
  '/settings/budgets',
  '/settings/notifications',
  '/settings/appearance',
  '/settings/engines',
  '/settings/keys',
  '/settings/local-only',
  '/settings/recording',
  '/settings/speakers',
  '/settings/sharing',
  '/settings/privacy',
  '/settings/calendar',
  '/settings/developer',
  '/settings/close-account',
];

const MEETING_TABS = ['', '/transcript', '/thoughts', '/actions', '/mindnote', '/insights', '/speakers', '/audio', '/photos', '/versions', '/share', '/export', '/redact'];

async function signUp(page: Page) {
  await page.goto('/sign-up');
  await page.getByLabel('Your name').fill('Route Crawler');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/home');
}

/**
 * Errors in the Next.js dev overlay. The overlay also carries Next's own "Security Insight" about the
 * framework version (an upgrade notice, not an app error), which is ignored here and reported separately.
 */
async function nextIssues(page: Page): Promise<string[]> {
  const texts = await page.locator('[data-nextjs-dialog]').allTextContents();
  return texts.map((t) => t.replace(/\s+/g, ' ').slice(0, 200)).filter((t) => !/^Security Insight/i.test(t.trim()));
}

async function check(page: Page, path: string) {
  const errors: string[] = [];
  page.removeAllListeners('pageerror');
  page.removeAllListeners('console');
  page.on('pageerror', (e) => errors.push(`${path}: ${e.message}`));
  page.on('console', (m) => {
    // React hydration/render errors are reported on the console in dev.
    if (m.type() === 'error' && !/Failed to load resource|favicon|Download the React DevTools/i.test(m.text())) errors.push(`${path}: console: ${m.text().slice(0, 300)}`);
  });
  const res = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(res?.status(), `${path} HTTP status`).toBeLessThan(500);
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
  errors.push(...(await nextIssues(page)).map((t) => `${path}: Next.js issue: ${t}`));
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  return {
    errors,
    a11y: serious.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
  };
}

test.describe.configure({ mode: 'serial' });

test('every owner route and meeting tab renders and passes axe (light + dark)', async ({ page, request }, info) => {
  test.skip(info.project.name !== 'desktop', 'crawl once');
  test.setTimeout(15 * 60_000);
  await signUp(page);

  // A meeting to open tabs on: created through the public API like the app does.
  // A meeting to open tabs on: started through the recording API exactly as the recorder does (consent first).
  const created = await page.evaluate(async () => {
    const r = await fetch('/api/recordings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'new', clientRequestId: `crawl${Date.now()}`, consent: { wordingVersion: 'draft-2026-12-01', confirmedAtClient: Date.now() }, title: 'Crawl meeting' }),
    });
    return { status: r.status, body: await r.json().catch(() => null) };
  });
  void request;
  const meetingId: string | undefined = created.body?.session?.meetingId;

  const routes = [...OWNER_ROUTES, ...(meetingId ? MEETING_TABS.map((t) => `/meetings/${meetingId}${t}`) : []), ...(meetingId ? [`/dictionary/meetings/${meetingId}`] : [])];
  const problems: string[] = [];
  const pageErrors: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.context().addCookies([{ name: 'nudge_theme', value: theme, url: 'http://localhost:3002' }]);
    for (const path of routes) {
      const r = await check(page, path);
      problems.push(...r.a11y.map((x) => `[${theme}] ${x}`));
      if (theme === 'light') pageErrors.push(...r.errors);
    }
  }
  expect(meetingId, `meeting creation: ${JSON.stringify(created)}`).toBeTruthy();
  expect({ pageErrors, a11y: problems }).toEqual({ pageErrors: [], a11y: [] });
});

test('public and auth routes render without a session', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'once');
  for (const path of ['/sign-in', '/sign-up', '/reset', '/where-your-data-goes', '/p/does-not-exist', '/book/nobody']) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(500);
    expect(await nextIssues(page), `${path} Next.js issues`).toEqual([]);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${path} ${v.id}`)).toEqual([]);
  }
});
