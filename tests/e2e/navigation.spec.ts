import { expect, test } from '@playwright/test';
import { expectSaved } from './helpers';

test('four tabs open and are marked', async ({ page }) => {
  await page.goto('./');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [name, hash] of [['Chat', '#/chat'], ['Catalog', '#/catalog'], ['You', '#/profile'], ['Feed', '#/']] as const) {
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
    await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
});

for (const [from, to] of [
  ['#/try-on/result', '#/try-on'],
  ['#/chat/current', '#/chat'],
  ['#/catalog/outfit', '#/catalog'],
  ['#/restore', '#/profile?tab=data'],
  ['#/profile/nobody', '#/profile'],
  ['#/no-such-page', '#/'],
] as const)
  test(`${from} without data leads to ${to}`, async ({ page }) => {
    await page.goto(`./${from}`);
    await expect(page.getByRole('main')).toBeVisible();
    await expect.poll(() => new URL(page.url()).hash).toBe(to);
  });

test('the demo people have faces in the menu', async ({ page }) => {
  await page.goto('./#/catalog');
  await page.getByRole('button', { name: 'Styling for, settings' }).click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await expectSaved(page, 'activePersonId', 'alex');
  await page.reload();
  await page.getByRole('button', { name: 'Styling for, settings' }).click();
  await expect(page.getByRole('button', { name: /Alex/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('header img').first()).toHaveJSProperty('complete', true);
});

test('reload on a person page stays there', async ({ page }) => {
  await page.goto('./#/profile/alex');
  await expect(page.getByRole('heading', { level: 1, name: 'Alex' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Alex' })).toBeVisible();
});
