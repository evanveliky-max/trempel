import { expect, test, type Page } from '@playwright/test';
import { seed } from '../e2e/helpers';
import { expectMatchesDesign } from './design';

async function open(page: Page, stub: string) {
  await seed(page, { picks: ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'] });
  await page.goto(`./?stub=${stub}#/try-on`);
  await expect(page.getByRole('img', { name: 'JACQUES Jacket' })).toBeVisible();
}
const generate = (page: Page) => page.getByRole('button', { name: 'Try it on' }).click();

test('try-on', async ({ page }) => {
  await open(page, 'fast');
  await expectMatchesDesign(page, 'AppTryOnPeople');
});

test('try-on failed', async ({ page }) => {
  await open(page, 'error');
  await generate(page);
  await expect(page.getByRole('alert')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'AppTryOnError');
});

test('putting the clothes on, then the finished picture', async ({ page }) => {
  await page.clock.install();
  await open(page, 'slow');
  await generate(page);
  await expect(page.getByText('Putting the clothes on')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'Generating');
  // Time stands still from here, so the next moment does not pass.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 3100));
  await expect(page.getByText('Here you go')).toBeVisible();
  await expectMatchesDesign(page, 'Reveal');
});
