import { expect, test } from '@playwright/test';
import { expectMatchesDesign } from './design';

test('outfit from the chat in the catalog', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await expect(page.getByRole('link', { name: 'Open in catalog' })).toBeVisible();
  await page.goto('./?stub=fast#/catalog/outfit');
  await expect(page.getByText('Option 1 of 3')).toBeVisible();
  await expectMatchesDesign(page, 'AppOutfitCatalog');
});
