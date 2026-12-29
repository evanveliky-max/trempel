import { expect, test } from '@playwright/test';
import { expectMatchesDesign } from './design';

test('my data, then the question before deleting', async ({ page }) => {
  await page.goto('./#/profile?tab=data');
  const mask = [page.getByRole('group', { name: 'Profile sections' }), page.getByTestId('card'), page.getByRole('button', { name: 'Save my card' })];
  await expect(mask[1]!).toBeVisible();
  await expectMatchesDesign(page, 'AppSettings', { mask });
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'DeleteConfirm', { mask });
});
