import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { seed } from './helpers';

const PICKS = ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'];
const picture = (page: Page) => page.getByRole('main').getByRole('img');
const total = (page: Page) => page.getByTestId('total');

async function open(page: Page, picks = PICKS) {
  await seed(page, { picks });
  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  await expect(total(page)).toBeVisible();
}

test('Before and After change the picture', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { name: 'On you' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'After' })).toHaveAttribute('aria-pressed', 'true');
  await expect(picture(page)).toHaveAttribute('alt', 'You in the outfit');
  const after = await picture(page).getAttribute('src');
  await page.getByRole('button', { name: 'Before' }).click();
  await expect(picture(page)).toHaveAttribute('alt', 'Your photo');
  await expect(picture(page)).not.toHaveAttribute('src', after!);
  await page.getByRole('button', { name: 'After' }).click();
  await expect(picture(page)).toHaveAttribute('src', after!);
});

test('Before and After are fully visible on a phone', async ({ page }) => {
  await open(page);
  const toggle = (await page.getByRole('button', { name: 'After' }).boundingBox())!;
  const bar = (await page.getByRole('region', { name: 'Actions' }).boundingBox())!;
  expect(toggle.y + toggle.height).toBeLessThan(bar.y);
  // The feet stay visible above the buttons.
  const figure = (await picture(page).boundingBox())!;
  expect(figure.y + figure.height).toBeLessThanOrEqual(toggle.y);
});

test('other trousers: new picture and total, a reload keeps them', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Before' }).click();
  const before = await picture(page).getAttribute('src');
  await page.getByRole('button', { name: /^Classic blue wide leg Hedda jeans/ }).click();
  await expect(total(page)).toHaveText('€814.90');
  // The new picture is what the person wants to see.
  await expect(page.getByRole('button', { name: 'After' })).toHaveAttribute('aria-pressed', 'true');
  await expect(picture(page)).not.toHaveAttribute('src', before!);
  await page.reload();
  await expect(total(page)).toHaveText('€814.90');
  await expect(page.getByRole('button', { name: /^Classic blue wide leg Hedda jeans/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(picture(page)).toHaveJSProperty('complete', true);
});

test('from the chat to the result, the catalog and back into the conversation', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await page.getByRole('button', { name: 'Try on' }).click();
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  await page.getByRole('button', { name: /^Classic blue wide leg Hedda jeans/ }).click();
  await expect(total(page)).toHaveText('€814.90');
  await page.getByRole('button', { name: 'View items' }).click();
  await expect(page).toHaveURL(/#\/catalog\/outfit$/);
  await expect(page.getByRole('article', { name: 'Classic blue wide leg Hedda jeans' })).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Change in chat' }).click();
  await expect(page).toHaveURL(/#\/chat\/current$/);
  await expect(page.getByText('Job interview, smart but not stiff, up to €850')).toBeVisible();
  await expect(page.getByText('Classic blue wide leg Hedda jeans', { exact: true })).toBeVisible();
});

test('no accessibility problems, nothing is cut off at 320 px', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('button', { name: /^Classic blue wide leg Hedda jeans/ })).toBeVisible();
  const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  expect(await problems()).toEqual([]);
  await page.getByRole('button', { name: 'View items' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await problems()).toEqual([]);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=fast&lang=en-XA#/try-on/result');
  await expect(page.getByRole('button', { name: /^Classic blue wide leg Hedda jeans/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
