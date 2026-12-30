import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSaved } from './helpers';

const names = (page: Page) => page.getByRole('article').getByRole('heading').allTextContents();
const count = (page: Page) => page.getByRole('main').getByRole('status');
const pick = (page: Page, name: string) => page.getByRole('article', { name, exact: true }).getByRole('button', { name: /^(Pick|Max)/ });
/** The try-on tab, it says how many clothes are picked. */
const tab = (page: Page, count: number) => page.getByRole('link', { name: `Try-on ${count} pieces` });
const openFilters = async (page: Page) => {
  await page.getByRole('button', { name: /^Filters/ }).click();
  return page.getByRole('dialog', { name: 'Filters' });
};

test.beforeEach(async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  await expect(count(page)).toHaveText('21 products');
});

test('filters: Outerwear + Autumn leaves two, a tag removes its filter', async ({ page }) => {
  const sheet = await openFilters(page);
  await sheet.getByLabel('Category').selectOption('Outerwear');
  await sheet.getByRole('button', { name: 'Autumn' }).click();
  await sheet.getByRole('button', { name: 'Show 2 products' }).click();
  await expect(sheet).toBeHidden();
  await expect(count(page)).toHaveText('2 products');
  expect(await names(page)).toEqual(['Navy blazer', 'Green coat']);
  await expect(page.getByRole('button', { name: /^Filters/ })).toContainText('2');
  await page.getByRole('button', { name: 'Remove filter: Outerwear' }).click();
  await expect(count(page)).toHaveText('17 products');
  await page.getByRole('button', { name: 'Remove filter: Autumn' }).click();
  await expect(count(page)).toHaveText('21 products');
});

test('sheet button counts before applying', async ({ page }) => {
  const sheet = await openFilters(page);
  await expect(sheet.getByRole('button', { name: 'Show all products' })).toBeVisible();
  await sheet.getByLabel('Category').selectOption('Dresses');
  await expect(sheet.getByRole('button', { name: 'Show 1 product', exact: true })).toBeVisible();
  await sheet.getByLabel('Maximum price').fill('10 euros');
  await expect(sheet.getByLabel('Maximum price')).toHaveValue('10');
  const none = sheet.getByRole('button', { name: 'No products fit' });
  await expect(none).toHaveAttribute('aria-disabled', 'true');
  // A forced click does not wait until the sheet has risen.
  await sheet.evaluate((d) => Promise.all(d.getAnimations({ subtree: true }).map((a) => a.finished)));
  await none.click({ force: true });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Reset' }).click();
  await expect(sheet.getByRole('button', { name: 'Show all products' })).toBeVisible();
  await expect(sheet.getByLabel('Maximum price')).toHaveValue('');
});

test('closing the sheet drops unapplied changes', async ({ page }) => {
  const sheet = await openFilters(page);
  await sheet.getByRole('button', { name: 'Pink' }).click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(count(page)).toHaveText('21 products');
  await openFilters(page);
  await expect(sheet.getByRole('button', { name: 'Pink' })).toHaveAttribute('aria-pressed', 'false');
});

test('sixth item cannot be picked, picks survive a reload and go to the try-on', async ({ page }) => {
  for (const name of ['Navy blazer', 'Striped knit', 'Blue jeans', 'Green coat', 'Blue shirt']) await pick(page, name).click();
  await expect(tab(page, 5)).toBeVisible();
  const sixth = pick(page, 'White sneakers');
  await expect(sixth).toHaveText(/^Max 5/);
  await sixth.click({ force: true });
  await expect(tab(page, 5)).toBeVisible();
  await page.getByRole('article', { name: 'Navy blazer' }).getByRole('button', { name: /^Remove/ }).click();
  await expect(tab(page, 4)).toBeVisible();
  await expectSaved(page, 'picks', ['striped-knit', 'blue-jeans', 'green-coat', 'blue-shirt']);
  await page.reload();
  await expect(tab(page, 4)).toBeVisible();
  await tab(page, 4).click();
  await expect(page).toHaveURL(/#\/try-on$/);
});

test('search with no match can be cleared', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search clothes' });
  await search.fill('zzz');
  await expect(page.getByText('No products found')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search and filters' }).click();
  await expect(search).toHaveValue('');
  await expect(count(page)).toHaveText('21 products');
});

test('Shopping for presets the For filter, and it can be removed', async ({ page }) => {
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await expect(page.getByRole('button', { name: 'Remove filter: Men' })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Navy blazer' })).toBeHidden();
  await page.getByRole('button', { name: 'Remove filter: Men' }).click();
  await expect(count(page)).toHaveText('21 products');
});

test('search and filters are still there after a visit to another page', async ({ page }) => {
  await page.getByRole('searchbox').fill('blue');
  await expect(count(page)).toHaveText('3 products');
  await page.getByRole('link', { name: 'Feed' }).click();
  await page.getByRole('link', { name: 'Catalog' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('blue');
  await expect(count(page)).toHaveText('3 products');
});

test('no accessibility problems and nothing is cut off at 320 px', async ({ page }) => {
  await pick(page, 'Navy blazer').click();
  const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  expect(await problems()).toEqual([]);
  const sheet = await openFilters(page);
  await sheet.evaluate((d) => Promise.all(d.getAnimations({ subtree: true }).map((a) => a.finished)));
  expect(await problems()).toEqual([]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=fast&lang=en-XA#/catalog');
  await expect(page.getByRole('article').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
