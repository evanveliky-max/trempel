import { expect, test } from '@playwright/test';
import { seed } from '../e2e/helpers';
import { expectMatchesDesign } from './design';

test('try-on result', async ({ page }) => {
  await seed(page, { picks: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'] });
  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Generate try-on' }).click();
  await expect(page.getByRole('button', { name: /^Grey trousers/ })).toBeVisible();
  await expectMatchesDesign(page, 'AppResult');
});
