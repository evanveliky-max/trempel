import { expect, test, type Page } from '@playwright/test';
import { expectMatchesDesign } from './design';

const count = (page: Page) => page.getByRole('main').getByRole('status');
async function filter(page: Page) {
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('Category').selectOption('Outerwear');
  await page.getByRole('button', { name: 'Autumn' }).click();
  await expect(page.getByRole('button', { name: 'Show 8 products' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  await expect(count(page)).toHaveText('41 products');
});

test('catalog', async ({ page }) => {
  for (const name of ['JACQUES Jacket', 'Classic blue wide leg Hedda jeans']) await page.getByRole('article', { name }).getByRole('button', { name: /^Pick/ }).click();
  await expectMatchesDesign(page, 'AppCatalog');
});

test('filters', async ({ page }) => {
  await filter(page);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'AppFilters');
});

test('filters applied', async ({ page }) => {
  await filter(page);
  await page.getByRole('button', { name: 'Show 8 products' }).click();
  await expect(count(page)).toHaveText('8 products');
  await expectMatchesDesign(page, 'AppFiltersOn');
});

test('a picture over the whole screen', async ({ page }) => {
  await page.getByRole('button', { name: 'Open picture: JACQUES Jacket' }).click();
  await expect(page.getByRole('dialog', { name: 'JACQUES Jacket' }).locator('img')).toHaveJSProperty('complete', true);
  await expect(page.getByRole('button', { name: 'Share picture' })).toBeEnabled();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'AppPicture');
});
