import { expect, test } from '@playwright/test';
import { expectMatchesDesign } from './design';

test('profile, people', async ({ page }) => {
  await page.goto('./#/profile');
  await expect(page.getByRole('main').getByRole('button', { name: /^Alex/ }).locator('svg')).toBeVisible();
  await expectMatchesDesign(page, 'AppProfile');
});

for (const [path, picture] of [
  ['you', 'AppYouProfile'],
  ['alex', 'AppPersonProfile'],
  ['new', 'AppNewPerson'],
] as const)
  test(`profile, ${path}`, async ({ page }) => {
    await page.goto(`./#/profile/${path}`);
    await expect(page.getByRole('heading', { name: 'Current weather' })).toBeVisible();
    await expectMatchesDesign(page, picture);
  });
