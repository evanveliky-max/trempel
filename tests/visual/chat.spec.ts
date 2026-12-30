import { expect, test, type Page } from '@playwright/test';
import { expectMatchesDesign } from './design';

async function ask(page: Page) {
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
}

test('empty chat', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await expect(page.getByText('Tap an example to start')).toBeVisible();
  await expectMatchesDesign(page, 'AppChat');
});

test('stylist at work', async ({ page }) => {
  await page.goto('./?stub=slow#/chat');
  await ask(page);
  const products = page.getByText('41 products');
  await expect(products).toBeVisible();
  await expectMatchesDesign(page, 'AppWorking', { mask: [products] });
});

test('outfit from the stylist', async ({ page }) => {
  await page.goto('./?stub=fast#/chat');
  await ask(page);
  await expect(page.getByRole('link', { name: 'Open in catalog' })).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'AppOutfit');
});
