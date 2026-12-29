import { expect, test, type Page } from '@playwright/test';
import { expectMatchesDesign } from './design';

const controls = (page: Page) => [page.getByLabel('Age group'), page.getByRole('spinbutton').locator('../..')];

test('profile, people', async ({ page }) => {
  await page.goto('./#/profile');
  await expect(page.getByRole('main').locator('img')).toHaveCount(2);
  await expectMatchesDesign(page, 'AppProfile', { mask: [page.getByRole('group', { name: 'Profile sections' })] });
});

for (const [path, picture] of [
  ['you', 'AppYouProfile'],
  ['alex', 'AppPersonProfile'],
  ['new', 'AppNewPerson'],
] as const)
  test(`profile, ${path}`, async ({ page }) => {
    await page.goto(`./#/profile/${path}`);
    await expect(page.getByRole('heading', { name: 'Photo' })).toBeVisible();
    await expectMatchesDesign(page, picture, { mask: controls(page) });
  });
