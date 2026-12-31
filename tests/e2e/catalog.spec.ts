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
  await expect(count(page)).toHaveText('41 products');
});

test('filters: Outerwear + Autumn leaves eight, a tag removes its filter', async ({ page }) => {
  const sheet = await openFilters(page);
  await sheet.getByLabel('Category').selectOption('Outerwear');
  await sheet.getByRole('button', { name: 'Autumn' }).click();
  await sheet.getByRole('button', { name: 'Show 8 products' }).click();
  await expect(sheet).toBeHidden();
  await expect(count(page)).toHaveText('8 products');
  expect(await names(page)).toEqual(expect.arrayContaining(['JACQUES Jacket', 'FERNAND Coat']));
  await expect(page.getByRole('button', { name: /^Filters/ })).toContainText('2');
  await page.getByRole('button', { name: 'Remove filter: Outerwear' }).click();
  await expect(count(page)).toHaveText('36 products');
  await page.getByRole('button', { name: 'Remove filter: Autumn' }).click();
  await expect(count(page)).toHaveText('41 products');
});

test('sheet button counts before applying', async ({ page }) => {
  const sheet = await openFilters(page);
  await expect(sheet.getByRole('button', { name: 'Show all products' })).toBeVisible();
  await sheet.getByLabel('Category').selectOption('Dresses');
  await expect(sheet.getByRole('button', { name: 'Show 3 products', exact: true })).toBeVisible();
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

test('nothing shows above the title when the filters scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  const sheet = await openFilters(page);
  await sheet.evaluate((d) => Promise.all(d.getAnimations({ subtree: true }).map((a) => a.finished)));
  // What a finger would touch at the very top of the panel, at several places of the scroll.
  const seen = await sheet.evaluate((d) => {
    const panel = d.firstElementChild!;
    const title = panel.firstElementChild!;
    const found = [];
    for (let y = 0; y <= panel.scrollHeight - panel.clientHeight; y += 10) {
      panel.scrollTop = y;
      const { top } = panel.getBoundingClientRect();
      const at = (py: number) => document.elementsFromPoint(100, py).find((e) => e !== panel && panel.contains(e));
      for (const py of [top + 2, top + 7]) {
        const e = at(py);
        if (e && !title.contains(e)) found.push(`${y}: ${e.textContent!.slice(0, 20)}`);
      }
    }
    return { found, scrolled: panel.scrollTop };
  });
  expect(seen.scrolled).toBeGreaterThan(50);
  expect(seen.found).toEqual([]);
});

test('closing the sheet drops unapplied changes', async ({ page }) => {
  const sheet = await openFilters(page);
  await sheet.getByRole('button', { name: 'Pink' }).click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(count(page)).toHaveText('41 products');
  await openFilters(page);
  await expect(sheet.getByRole('button', { name: 'Pink' })).toHaveAttribute('aria-pressed', 'false');
});

test('sixth item cannot be picked, picks survive a reload and go to the try-on', async ({ page }) => {
  for (const name of ['JACQUES Jacket', 'White basic Aaron t-shirt', 'Classic blue straight David jeans', 'GABIN dress', 'Sheer knit Rumy cardigan']) await pick(page, name).click();
  await expect(tab(page, 5)).toBeVisible();
  const sixth = pick(page, 'Brown natural dyes Daniel jacket');
  await expect(sixth).toHaveText(/^Max 5/);
  await sixth.click({ force: true });
  await expect(tab(page, 5)).toBeVisible();
  await page.getByRole('article', { name: 'JACQUES Jacket' }).getByRole('button', { name: /^Picked/ }).click();
  await expect(tab(page, 4)).toBeVisible();
  await expectSaved(page, 'picks', ['tm-aaron-white', 'tm-david-jeans', 'rj-gabin-dress', 'tm-rumy-cardigan']);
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
  await expect(count(page)).toHaveText('41 products');
});

test('Shopping for presets the For filter, and it can be removed', async ({ page }) => {
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await expect(page.getByRole('button', { name: 'Remove filter: Men' })).toBeVisible();
  await expect(page.getByRole('article', { name: 'JACQUES Jacket' })).toBeHidden();
  await page.getByRole('button', { name: 'Remove filter: Men' }).click();
  await expect(count(page)).toHaveText('41 products');
});

test('search and filters are still there after a visit to another page', async ({ page }) => {
  await page.getByRole('searchbox').fill('blue');
  await expect(count(page)).toHaveText('6 products');
  await page.getByRole('link', { name: 'Feed' }).click();
  await page.getByRole('link', { name: 'Catalog' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('blue');
  await expect(count(page)).toHaveText('6 products');
});

test('no accessibility problems and nothing is cut off at 320 px', async ({ page }) => {
  await pick(page, 'JACQUES Jacket').click();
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

test('Back to top shows after a screen of scrolling and goes smoothly to the top', async ({ page }) => {
  const toTop = page.getByRole('button', { name: 'Back to top' });
  const scroller = page.getByRole('main').locator('xpath=../..');
  await expect(toTop).toBeHidden();
  await scroller.evaluate((el) => (el.scrollTop = el.clientHeight + 100));
  await toTop.click();
  // Smooth: a moment later it is on its way, not at the top yet.
  expect(await scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBe(0);
  await expect(toTop).toBeHidden();
});

test('Back to top jumps at once when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const scroller = page.getByRole('main').locator('xpath=../..');
  await scroller.evaluate((el) => (el.scrollTop = el.clientHeight + 100));
  await page.getByRole('button', { name: 'Back to top' }).click();
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(0);
});
