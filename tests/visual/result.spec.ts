import { expect, test } from '@playwright/test';
import { seed } from '../e2e/helpers';
import { expectMatchesDesign } from './design';

test('try-on result', async ({ page }) => {
  await seed(page, { picks: ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'] });
  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page.getByRole('button', { name: /^JERRY Pants/ })).toBeVisible();
  await expectMatchesDesign(page, 'AppResult');
});
