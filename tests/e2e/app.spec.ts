import { expect, test } from '@playwright/test';

const SHOP_PHOTO = /^https:\/\/(thinkingmu\.com|www\.rouje\.com|redcastheritage\.com)\/cdn\//;

test('app opens on the feed without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await expect(page).toHaveTitle('Trempel');
  await expect(page.locator('#root')).not.toBeEmpty();
  expect(errors).toEqual([]);
});

test('from other sites only photos of the shops are loaded', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(baseURL!).origin) && !SHOP_PHOTO.test(r.url())) foreign.push(r.url());
  });
  await page.goto('./', { waitUntil: 'networkidle' });
  expect(foreign).toEqual([]);
});
