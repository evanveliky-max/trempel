import { expect, test } from '@playwright/test';
import { seed } from '../e2e/helpers';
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

test('liked outfits, as in the feed', async ({ page }) => {
  await seed(page, { reactions: { 'look-jacket': 'like', 'look-dress': 'like' } });
  await page.goto('about:blank');
  await page.goto('./?stub=fast#/liked/look-jacket');
  await expect(page.getByRole('link', { name: 'Back' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Brown jacket, white T-shirt, jeans, €444.80' })).toBeInViewport();
  await expectMatchesDesign(page, 'AppLiked');
});
