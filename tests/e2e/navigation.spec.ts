import { expect, test } from '@playwright/test';
import { expectSaved } from './helpers';

test('four tabs open and are marked', async ({ page }) => {
  await page.goto('./');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [name, hash] of [['Chat', '#/chat'], ['Catalog', '#/catalog'], ['Try-on', '#/try-on'], ['Feed', '#/']] as const) {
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

test('the chosen person stays after a reload, a drawn one has the plain sign', async ({ page }) => {
  await page.goto('./#/catalog');
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await expectSaved(page, 'activePersonId', 'alex');
  await page.reload();
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await expect(page.getByRole('button', { name: /Alex/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Alex/ }).locator('svg').first()).toBeVisible();
  await expect(page.locator('header img')).toHaveCount(0);
});

test('reload on a person page stays there', async ({ page }) => {
  await page.goto('./#/profile/alex');
  await expect(page.getByRole('heading', { level: 1, name: 'Alex' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Alex' })).toBeVisible();
});

test('the bottom bar stays while the page scrolls, and Back finds the place again', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('./?stub=fast#/profile?tab=data');
  const top = async () => (await page.getByRole('banner').boundingBox())?.y;
  const nav = page.getByRole('navigation');
  const scroll = async () => {
    // Not with the wheel: WebKit for phones has none.
    await page.getByRole('main').evaluate((main) => (main.parentElement!.parentElement!.scrollTop = 120));
    await expect.poll(top).toBe(-120);
  };
  await expect(page.getByRole('button', { name: 'Save my card' })).toBeEnabled();
  const place = await nav.boundingBox();
  await scroll();
  expect(await nav.boundingBox()).toEqual(place);

  await page.getByRole('link', { name: 'Chat' }).click();
  await expect(page).toHaveURL(/#\/chat$/);
  await expect.poll(top).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/tab=data$/);
  await expect.poll(top).toBe(-120);
  await page.reload();
  await expect.poll(top).toBe(-120);

  await page.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect.poll(top).toBe(0);
});
