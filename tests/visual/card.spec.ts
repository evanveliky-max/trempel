import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { seed } from '../e2e/helpers';
import { codeOf, expectMatchesDesign } from './design';

async function open(page: Page, path: string) {
  await page.clock.setFixedTime('2026-12-29T12:00:00');
  await seed(page, {
    picks: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'],
    reactions: { 'feed-coat': 'like', 'feed-dress': 'like', 'feed-denim': 'like' },
  });
  await page.goto(`./?stub=fast#${path}`);
}
test('your card', async ({ page }) => {
  await open(page, '/card');
  await expect(page.getByRole('img', { name: /^Your card/ })).toBeVisible();
  await expectMatchesDesign(page, 'AppCard', { mask: [codeOf(page.getByRole('img', { name: /^Your card/ }))] });
});

test('found your card', async ({ page }) => {
  await open(page, '/profile?tab=data');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save my card' }).click();
  const buffer = readFileSync(await (await download).path());
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Restore from a card' }).click();
  await (await chooser).setFiles({ name: 'card.png', mimeType: 'image/png', buffer });
  await expect(page.getByRole('heading', { name: 'Found your card' })).toBeVisible();
  await expectMatchesDesign(page, 'AppRestore', { mask: [codeOf(page.getByRole('img', { name: 'The card you chose' }))] });
});
