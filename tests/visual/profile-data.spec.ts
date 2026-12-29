import { expect, test } from '@playwright/test';
import { codeOf, expectMatchesDesign } from './design';

test('my data, then the question before deleting', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-29T12:00:00');
  await page.goto('./#/profile?tab=data');
  const tabs = page.getByRole('group', { name: 'Account sections' });
  const card = page.getByRole('link', { name: /^Your card/ }).locator('img');
  await expect(card).toBeVisible();
  const mask = [tabs, codeOf(card)];
  await expectMatchesDesign(page, 'AppSettings', { mask });
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expectMatchesDesign(page, 'DeleteConfirm', { mask });
});
