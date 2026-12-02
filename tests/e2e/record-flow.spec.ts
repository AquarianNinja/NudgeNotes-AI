import { test, expect } from '@playwright/test';

/**
 * Browser recording end to end with Edge's fake microphone (440 Hz tone):
 * consent gate → record → bookmark → stop → chunks uploaded and verified → meeting has canonical audio.
 * [APP07-F016] [APP02-F039] [APP01-F007] [APP01-F007.3] [APP01-F059]
 */
test('[APP07-F016][APP02-F039][APP01-F007] record in the browser, stop, upload is verified and audio is in the meeting', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'once');
  test.setTimeout(4 * 60_000);
  const email = `rec-${Date.now()}@example.com`;
  await page.goto('/sign-up');
  await page.getByLabel('Your name').fill('Rec Tester');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('rec-password-123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/home');

  await page.goto('/record');
  await page.getByLabel('Title (optional)').fill('Browser flow test');
  await page.getByRole('button', { name: 'Start recording' }).click();

  // Rule A: nothing is captured before consent is confirmed.
  const consent = page.getByRole('dialog', { name: /Confirm consent to record/ });
  await expect(consent).toBeVisible();
  await consent.getByRole('button', { name: 'Confirm and record' }).click();

  await page.waitForURL(/\/record\/[^/?]+/);
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(page.getByText('Recording', { exact: true }).first()).toBeVisible({ timeout: 20_000 });

  // Longer than the 15 s short-recording threshold so no Keep/Discard prompt appears.
  await page.waitForTimeout(8_000);
  await page.getByRole('button', { name: 'Bookmark' }).click();
  await page.waitForTimeout(10_000);
  await page.getByRole('group', { name: 'Recording controls' }).getByRole('button', { name: 'Stop' }).click();

  await expect(page.getByRole('heading', { name: 'Recording saved' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/verified in your cloud library/)).toBeVisible({ timeout: 90_000 });

  await page.getByRole('link', { name: 'Open meeting' }).click();
  await page.waitForURL(/\/meetings\/[^/]+$/);
  const meetingId = new URL(page.url()).pathname.split('/').pop()!;

  // The meeting now holds one channel with assembled canonical audio of roughly the recorded length.
  const media = await page.evaluate(async (id) => (await fetch(`/api/media/meetings/${id}`)).json(), meetingId);
  expect(media.channels?.length).toBeGreaterThanOrEqual(1);
  const ch = media.channels[0];
  expect(ch.assets.length).toBeGreaterThanOrEqual(1);
  expect(ch.durationMs).toBeGreaterThan(12_000);

  // The bookmark made during recording is an anchor on the meeting (APP01-F059 bookmark API).
  const marks = await page.evaluate(async (id) => (await fetch(`/api/meetings/${id}/bookmarks`)).json(), meetingId);
  expect(marks.bookmarks.length).toBe(1);

  await page.goto(`/meetings/${meetingId}/audio`);
  await expect(page.getByRole('heading', { name: /no audio/i })).toHaveCount(0);
});
