import { expect, test } from '@playwright/test';

test('app opens on the feed without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page).toHaveTitle('Trempel');
  await expect(page.locator('#root')).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test('nothing is loaded from other sites', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(baseURL!).origin)) foreign.push(r.url());
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  expect(foreign).toEqual([]);
});
