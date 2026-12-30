import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSaved } from './helpers';

const field = (page: Page) => page.getByRole('textbox', { name: 'Describe an outfit or occasion' });
const send = (page: Page) => page.getByRole('button', { name: 'Put an outfit together' });
const example = (page: Page) => page.getByRole('button', { name: 'Job interview, smart but not stiff, up to €850' });
const card = (page: Page, name = 'Grey jacket, white shirt, navy trousers') => page.getByRole('region', { name });
async function interview(page: Page) {
  await example(page).click();
  await send(page).click();
  await expect(card(page)).toContainText('€844.90');
}

test.beforeEach(({ page }) => page.goto('./?stub=fast#/chat'));

test('request → one row of work → three outfits, and the arrows go round them', async ({ page }) => {
  await page.goto('./?stub=slow#/chat');
  await example(page).click();
  await expect(field(page)).toHaveValue('Job interview, smart but not stiff, up to €850');
  await expect(example(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#\/chat$/);
  await send(page).click();
  await expect(page).toHaveURL(/#\/chat\/current$/);
  await expect(page.getByText('Searching the catalog')).toBeVisible();
  await expect(page.getByText('Choosing a style')).toBeHidden();
  await expect(card(page)).toContainText('€844.90', { timeout: 15_000 });
  await expect(page.getByText('Putting the outfit together')).toBeHidden();
  const next = page.getByRole('button', { name: 'Next outfit' });
  const before = await next.boundingBox();
  for (const [n, title, total] of [[2, 'Navy jacket, white T-shirt, black trousers', '€454.80'], [3, 'Striped dress, black loafers', '€354.90'], [1, 'Grey jacket, white shirt, navy trousers', '€844.90']] as const) {
    await next.click();
    await expect(card(page, title)).toContainText(total);
    await expect(page.getByText(`${n} of 3`)).toBeVisible();
    expect(await next.boundingBox()).toEqual(before); // stays under the finger
  }
  await page.getByRole('button', { name: 'Previous outfit' }).click();
  await expect(page.getByText('3 of 3')).toBeVisible();
});

test('the outfit is a list of its clothes with prices and shops', async ({ page }) => {
  await interview(page);
  const items = card(page).getByRole('listitem');
  await expect(items).toHaveText(['JACQUES JacketRouje€315', 'Fitted white Katha shirtThinking MU€99.90', 'Wide-leg navy cold wool Pat trousersThinking MU€160', 'BROOKLIN LoafersRouje€270']);
  await expect(items.first().getByRole('link', { name: 'View in shop: JACQUES Jacket' })).toBeVisible();
});

test('refining adds a new round and keeps the old one', async ({ page }) => {
  await interview(page);
  await expect(field(page)).toHaveAttribute('placeholder', 'Change something, like “no heels”');
  await field(page).fill('no heels');
  await field(page).press('Enter');
  await expect(field(page)).toHaveValue('');
  await expect(page.getByText('no heels', { exact: true })).toBeInViewport();
  const cards = page.getByRole('region').filter({ hasText: '€' });
  await expect(cards).toHaveCount(2);
  await expect(card(page)).toBeAttached();
  await expect(cards.last().getByRole('heading')).toBeInViewport({ ratio: 1 });
});

test('reload during work offers Try again', async ({ page }) => {
  await page.goto('./?stub=slow#/chat');
  await example(page).click();
  await send(page).click();
  await expect(page.getByRole('status').filter({ hasText: 'Working on your outfit' })).toBeVisible();
  await expect.poll(async () => (await page.evaluate(() => indexedDB.databases())).length).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(page.getByRole('paragraph').filter({ hasText: 'Something went wrong' })).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Working on your outfit' })).toBeVisible();
});

test('the conversation waits behind the Chat tab, Back starts a new one', async ({ page }) => {
  await interview(page);
  await page.getByRole('link', { name: 'Catalog', exact: true }).click();
  await page.getByRole('link', { name: 'Chat' }).click();
  await expect(card(page)).toBeVisible();
  await page.reload();
  await expect(card(page)).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/chat$/);
  await expect(example(page)).toBeVisible();
  await expect(field(page)).toHaveValue('');
  await expectSaved(page, 'thread', null);
});

test('empty text is not sent', async ({ page }) => {
  await send(page).click();
  await field(page).fill('   ');
  await field(page).press('Enter');
  await expect(page).toHaveURL(/#\/chat$/);
});

test('long text and markup are shown as text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const text = `<b>x</b>${'w'.repeat(492)}`;
  await field(page).fill(text);
  await send(page).click();
  await expect(page.getByText(text)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('asking from the feed starts a new conversation', async ({ page }) => {
  await interview(page);
  await page.getByRole('link', { name: 'Feed' }).click();
  // Both pages have a text field: wait for the one of the feed.
  await expect(page.getByRole('region', { name: /^Outfits/ })).toBeVisible();
  await page.getByRole('textbox').fill('Warm outfit');
  await page.getByRole('textbox').press('Enter');
  await expect(card(page, 'Green jacket, beige pullover, jeans')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test('Try on takes the outfit as it is now', async ({ page }) => {
  await interview(page);
  await page.getByRole('button', { name: 'Next outfit' }).click();
  await expect(card(page, 'Navy jacket, white T-shirt, black trousers')).toBeVisible();
  await page.getByRole('button', { name: 'Try on' }).click();
  await expect(page).toHaveURL(/#\/try-on$/);
  await expectSaved(page, 'picks', ['tm-gus-jacket', 'tm-aaron-white', 'tm-damien-pants', 'rh-gym-black']);
  await page.goBack();
  await expect(card(page, 'Navy jacket, white T-shirt, black trousers')).toBeVisible();
});

test('no accessibility problems in any state, nothing is cut off at 320 px', async ({ page }) => {
  const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  await expect(example(page)).toBeVisible();
  expect(await problems()).toEqual([]);
  await example(page).click();
  await send(page).click();
  await expect(card(page)).toBeVisible();
  expect(await problems()).toEqual([]);
  await expectSaved(page, 'thread', expect.objectContaining({ messages: [expect.anything(), expect.objectContaining({ kind: 'outfit' })] }));
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=slow&lang=en-XA#/chat/current');
  await expect(card(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('textbox').fill('x');
  await page.getByRole('textbox').press('Enter');
  await expect(page.getByText('Wórkíñg', { exact: false }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await problems()).toEqual([]);
});

test('on a low screen the outfit opens at its top', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await interview(page);
  await expect(page.getByText('JACQUES Jacket', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Next outfit' })).toBeInViewport({ ratio: 1 });
});
