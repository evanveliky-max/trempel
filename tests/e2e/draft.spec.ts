import { expect, test, type Page } from '@playwright/test';

/** The draft has the same origin as the real app, so without care both would share all saved data. */
const deleteAll = async (page: Page) => {
  await page.goto('./draft/?stub=fast#/profile?tab=data');
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Everything is deleted')).toBeVisible();
};
const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort());

test('the draft never touches the people of the real app', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/new');
  await page.getByLabel('Name').fill('Mum');
  await page.getByRole('button', { name: 'Save person' }).click();
  const mum = page.getByRole('main').getByRole('button', { name: /^Mum/ });
  await expect(mum).toBeVisible();

  await page.goto('./draft/?stub=fast#/profile');
  await expect(page.getByRole('main').getByRole('button', { name: /^Alex/ })).toBeVisible();
  await expect(mum).toHaveCount(0);
  await deleteAll(page);

  await page.goto('./?stub=fast#/profile');
  await expect(mum).toBeVisible();
  expect(await databases(page)).toEqual(['trempel', 'trempel-draft']);
});
