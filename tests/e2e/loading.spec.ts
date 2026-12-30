import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const loading = (page: Page) => page.getByRole('status', { name: 'Loading' });
/** Waits long enough to look at the page while it loads, with the clock stopped. */
async function openStopped(page: Page, path: string, look = '') {
  await page.clock.install();
  await page.goto(`./?stub=slow${look}#${path}`);
  await expect(loading(page)).toBeVisible();
}

test('in reserve: the catalog shows empty cards of the same size, nothing jumps', async ({ page }) => {
  await openStopped(page, '/catalog', '&loading=skeleton');
  const cards = loading(page).locator('> div > div');
  await expect(cards).toHaveCount(6);
  const before = [await cards.nth(0).boundingBox(), await cards.nth(3).boundingBox()];
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.clock.runFor(10_000);
  const products = page.getByRole('article');
  await expect(products).toHaveCount(41);
  await expect(loading(page)).toBeHidden();
  expect([await products.nth(0).boundingBox(), await products.nth(3).boundingBox()]).toEqual(before);
});

test('in reserve: liked outfits show empty cards of the same size', async ({ page }) => {
  await page.goto('./?stub=fast');
  await page.getByRole('button', { name: 'Show more like this' }).first().click();
  await page.waitForTimeout(500); // saved
  await page.goto('about:blank');
  await openStopped(page, '/profile?tab=liked', '&loading=skeleton');
  const card = loading(page).locator('> div > div').first();
  const before = await card.boundingBox();
  await page.clock.runFor(10_000);
  const outfit = page.getByRole('main').getByRole('listitem').first();
  await expect(outfit).toBeVisible();
  expect(await outfit.boundingBox()).toEqual(before);
});

for (const path of ['/', '/catalog', '/profile?tab=liked'])
  test(`a hanger is drawn while ${path} loads`, async ({ page }) => {
    await page.goto('./?stub=fast');
    await page.getByRole('button', { name: 'Show more like this' }).first().click();
    await page.waitForTimeout(500); // saved
    await page.goto('about:blank');
    await openStopped(page, path);
    await expect(loading(page).locator('svg path.animate-draw')).toBeVisible();
    await expect(loading(page).locator('.skeleton')).toHaveCount(0);
  });
