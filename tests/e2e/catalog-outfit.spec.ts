import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSaved } from './helpers';

async function openOutfit(page: Page, example: RegExp) {
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: example }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await expect(page.getByRole('link', { name: 'Open in catalog' })).toBeVisible();
  await page.goto('./?stub=fast#/catalog/outfit');
  await expect(option(page)).toHaveText(/^Option 1 of/);
}
const option = (page: Page) => page.getByRole('main').getByRole('status').filter({ hasText: /^Option/ });
const total = (page: Page) => page.getByTestId('total');
const names = (page: Page) => page.getByRole('article').getByRole('heading').allTextContents();

test('the arrows change the trousers and the total, and go round', async ({ page }) => {
  await openOutfit(page, /^Job interview/);
  expect(await names(page)).toEqual(['JACQUES Jacket', 'Fitted white Katha shirt', 'Wide-leg navy cold wool Pat trousers', 'BROOKLIN Loafers']);
  const next = page.getByRole('button', { name: 'Next option' });
  await expect(total(page)).toHaveText('€844.90');
  for (const [n, sum] of [[2, '€814.90'], [3, '€834.90'], [1, '€844.90']] as const) {
    await next.click();
    await expect(option(page)).toHaveText(`Option ${n} of 3`);
    await expect(total(page)).toHaveText(sum);
  }
  await page.getByRole('button', { name: 'Previous option' }).click();
  await expect(option(page)).toHaveText('Option 3 of 3');
  expect(await names(page)).toEqual(['JACQUES Jacket', 'Fitted white Katha shirt', 'JERRY Pants', 'BROOKLIN Loafers']);
  // The chat shows the same outfit.
  await page.goto('./?stub=fast#/chat/current');
  await expect(page.getByRole('region', { name: /^Grey jacket/ })).toContainText('€834.90');
});

test('Pick all, then Try on; a picked item stays picked when the option changes', async ({ page }) => {
  await openOutfit(page, /^Job interview/);
  await expect(page.getByText('0 of 4 picked')).toBeVisible();
  await page.getByRole('article', { name: 'Wide-leg navy cold wool Pat trousers' }).getByRole('button', { name: /^Pick/ }).click();
  await page.getByRole('button', { name: 'Next option' }).click();
  await expect(page.getByRole('article', { name: 'Classic blue wide leg Hedda jeans' }).getByRole('button', { name: /^Picked/ })).toBeVisible();
  await expect(page.getByText('1 of 4 picked')).toBeVisible();
  await page.getByRole('button', { name: 'Pick all 4' }).click();
  await expect(page.getByText('4 of 4 picked')).toBeVisible();
  await expect(page.getByText('Your picks were replaced')).toBeHidden();
  await expectSaved(page, 'picks', ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-hedda-jeans', 'rj-brooklin-loafers']);
  await page.getByRole('link', { name: 'Try on' }).click();
  await expect(page).toHaveURL(/#\/try-on$/);
});

test('Pick all in place of other picks can be undone', async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  await page.getByRole('article', { name: 'White basic Aaron t-shirt', exact: true }).getByRole('button', { name: /^Pick/ }).click();
  await openOutfit(page, /^Job interview/);
  await page.getByRole('button', { name: 'Pick all 4' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('0 of 4 picked')).toBeVisible();
  await expectSaved(page, 'picks', ['tm-aaron-white']);
});

test('the cross opens the whole catalog', async ({ page }) => {
  await openOutfit(page, /^Job interview/);
  await page.getByRole('link', { name: /^Outfit from chat/ }).click();
  await expect(page).toHaveURL(/#\/catalog$/);
  await expect(page.getByRole('main').getByRole('status')).toHaveText('41 products');
});

test('an outfit without trousers changes its first item', async ({ page }) => {
  await openOutfit(page, /black jeans/);
  expect(await names(page)).toEqual(['Japan Blue JMGJ1203 12oz Type II Selvedge Denim Jacket', 'White basic Aaron t-shirt', 'Moonstar Gym Classic Hi White']);
  await page.getByRole('button', { name: 'Next option' }).click();
  await expect.poll(() => names(page)).toEqual(['Brown natural dyes Daniel jacket', 'White basic Aaron t-shirt', 'Moonstar Gym Classic Hi White']);
  await expect(page.getByRole('button', { name: 'Pick all 3' })).toBeVisible();
});

test('no accessibility problems, nothing is cut off at 320 px', async ({ page }) => {
  await openOutfit(page, /^Job interview/);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=fast&lang=en-XA#/catalog/outfit');
  await expect(page.getByRole('article')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
