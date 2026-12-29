import { expect, test, type Page } from '@playwright/test';
import { expectSaved } from './helpers';

const generate = async (page: Page) => {
  await expect(page).toHaveURL(/#\/try-on$/);
  await page.getByRole('button', { name: 'Generate try-on' }).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  await expect(page.getByRole('main').getByRole('img')).toHaveJSProperty('complete', true);
  await expect(page.getByRole('heading', { name: 'On you' })).toBeVisible();
};
const total = (page: Page) => page.getByTestId('total');

test.use({ actionTimeout: 4000 });

test('feed → try-on → result', async ({ page }) => {
  await page.goto('./?stub=fast');
  await page.getByRole('button', { name: 'Try-on 4 clothes picked' }).first().click();
  await generate(page);
  await expect(total(page)).toHaveText(/^€\d+$/);
});

test('chat → outfit → try-on → its items in the catalog → try-on → result', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await page.getByRole('button', { name: 'See the outfit' }).click();
  await page.getByRole('button', { name: 'Try on' }).click();
  await generate(page);
  await expect(total(page)).toHaveText('€78');
  await page.getByRole('button', { name: 'View items' }).click();
  await expect(page).toHaveURL(/#\/catalog\/outfit$/);
  await page.getByRole('button', { name: 'Next option' }).click();
  await expect(page.getByText('4 of 4 picked')).toBeVisible(); // the new trousers took the place of the old ones
  await page.getByRole('link', { name: 'Try on' }).click();
  await expectSaved(page, 'picks', ['navy-blazer', 'white-t-shirt', 'blue-jeans', 'brown-loafers']);
  await generate(page);
  await expect(total(page)).toHaveText('€75');
});

test('chat → the latest outfit in the catalog → back to the chat', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await page.getByRole('button', { name: 'See the outfit' }).click();
  const link = page.getByRole('link', { name: 'Open in catalog' });
  await expect(link).toHaveCount(1);

  await page.getByRole('textbox').fill('no heels');
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await page.getByRole('button', { name: 'See the outfit' }).click();
  // The catalog shows the latest outfit only, so an older one has no link.
  const cards = page.getByRole('main').getByRole('region');
  await expect(cards).toHaveCount(2);
  await expect(link).toHaveCount(1);
  const title = await cards.last().getByRole('heading').innerText();
  await cards.last().getByRole('link', { name: 'Open in catalog' }).click();

  await expect(page).toHaveURL(/#\/catalog\/outfit$/);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/chat\/current$/);
  await expect(cards).toHaveCount(2);
});

test('catalog → filter → five items → try-on', async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  await page.getByRole('button', { name: /^Filters/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Filters' });
  await sheet.getByRole('button', { name: 'Autumn' }).click();
  await sheet.getByRole('button', { name: /^Show \d+ products$/ }).click();
  await expect(sheet).toBeHidden();
  for (let i = 0; i < 5; i++) await page.getByRole('article').getByRole('button', { name: /^Pick\b/ }).first().click();
  await expect(page.getByText('5 of 5 picked')).toBeVisible();
  await page.getByRole('link', { name: 'Try on' }).click();
  await generate(page);
});
