import { expect, test } from '@playwright/test';
import { expectMatchesDesign } from './design';

test.beforeEach(async ({ page }) => {
  await page.goto('./?stub=fast');
  await expect(page.getByRole('button', { name: 'Try-on 4 clothes picked' })).toBeVisible();
});

test('feed', ({ page }) => expectMatchesDesign(page, 'AppFeed'));

test('items of the outfit', async ({ page }) => {
  await page.getByRole('button', { name: 'Brown natural dyes Daniel jacket, €130. Show items' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectMatchesDesign(page, 'AppFeedItems');
});

test('who we style for', async ({ page }) => {
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await expectMatchesDesign(page, 'AppMenuPeople');
});
