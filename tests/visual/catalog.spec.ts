import { expect, test, type Page } from '@playwright/test';
import { expectMatchesDesign } from './design';

const count = (page: Page) => page.getByRole('main').getByRole('status');
async function filter(page: Page) {
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('Category').selectOption('Outerwear');
  await page.getByRole('button', { name: 'Autumn' }).click();
  await expect(page.getByRole('button', { name: 'Show 2 products' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  await expect(count(page)).toHaveText('21 products');
});

test('catalog', async ({ page }) => {
  for (const name of ['Navy blazer', 'Blue jeans']) await page.getByRole('article', { name }).getByRole('button', { name: /^Pick/ }).click();
  // The design has six products, the app has more: the next row looks out above the bar.
  await page.addStyleTag({ content: 'article:nth-of-type(n + 7) { visibility: hidden }' });
  await expectMatchesDesign(page, 'AppCatalog', { mask: [count(page)] });
});

test('filters applied', async ({ page }) => {
  await filter(page);
  await page.getByRole('button', { name: 'Show 2 products' }).click();
  await expect(count(page)).toHaveText('2 products');
  // The design says "Jackets", which is shorter and moves the next tag.
  await expectMatchesDesign(page, 'AppFiltersOn', { mask: [page.getByRole('button', { name: /^Remove filter/ }).first(), page.getByRole('button', { name: /^Remove filter/ }).last()] });
});
