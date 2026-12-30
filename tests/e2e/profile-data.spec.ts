import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSaved, savedPhotos, seed } from './helpers';

const tab = (page: Page, name: string) => page.getByRole('group', { name: 'Account sections' }).getByRole('button', { name }).click();
const account = async (page: Page) => {
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('link', { name: 'Account' }).click();
};
const heart = (page: Page) => page.getByRole('region', { name: 'Outfits' }).getByRole('button', { name: 'More like this' }).first();

test('a heart in the feed puts the outfit into Liked, and takes it out', async ({ page }) => {
  await page.goto('./?stub=fast');
  await heart(page).click();
  const nav = page.getByRole('navigation');
  await account(page);
  await tab(page, 'Liked');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
  await nav.getByRole('link', { name: 'Feed' }).click();
  await heart(page).click();
  await account(page);
  await tab(page, 'Liked');
  await expect(page.getByRole('link', { name: 'Open feed' })).toBeVisible();
});

test('deleting takes everything, also after a reload', async ({ page }) => {
  await seed(page, { reactions: { 'feed-coat': 'like' }, picks: ['green-coat'], thread: { messages: [{ id: '1', kind: 'user', text: 'Hi' }] } });
  await page.goto('./?stub=fast#/profile?tab=data');
  const button = page.getByRole('button', { name: 'Delete my data' });
  await button.click();
  await expect(page.getByRole('button', { name: 'Keep my data' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expectSaved(page, 'picks', ['green-coat']);
  await button.click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Everything is deleted')).toBeVisible();
  const empty = async () => {
    expect(await savedPhotos(page)).toEqual([]);
    await expectSaved(page, 'reactions', {});
    await expectSaved(page, 'picks', []);
    await expectSaved(page, 'thread', null);
    await expectSaved(page, 'people', [
      { id: 'you', name: '', relationship: '', photoId: null, style: { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] } },
    ]);
  };
  await empty();
  await page.reload();
  await expect(button).toBeVisible();
  await empty();
});

test('can be put on the Home Screen', async ({ page, request }) => {
  await page.goto('./');
  const address = await page.locator('link[rel=manifest]').evaluate((l: HTMLLinkElement) => l.href);
  const manifest = await (await request.get(address)).json();
  expect(manifest).toMatchObject({ name: 'Trempel', display: 'standalone' });
  expect(new URL(manifest.start_url, address).pathname).toBe('/trempel/');
  const touch = await page.locator('link[rel=apple-touch-icon]').evaluate((l: HTMLLinkElement) => l.href);
  const icons: [string, number][] = [[touch, 180], ...manifest.icons.map((i: { src: string; sizes: string }) => [new URL(i.src, address).href, parseInt(i.sizes)])];
  expect(icons.map(([, size]) => size)).toEqual(expect.arrayContaining([180, 192, 512]));
  for (const [src, size] of icons) {
    const real = await page.evaluate(async (s) => {
      const image = new Image();
      image.src = s;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }, src);
    expect(real, src).toEqual([size, size]);
  }
});

test('no accessibility problems, nothing is cut off at 320 px', async ({ page }) => {
  await seed(page, { reactions: { 'feed-coat': 'like', 'feed-dress': 'like', 'feed-denim': 'like' } });
  await page.setViewportSize({ width: 320, height: 640 });
  const check = async (what: string) => {
    // The pictures are there first: a hanger that goes away with its picture ends its animation unfinished.
    await expect(page.locator('.animate-draw')).toHaveCount(0);
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${what} ${v.id}: ${n.html}`))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  };
  await page.goto('./?stub=fast&lang=en-XA#/profile?tab=liked');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await check('liked');
  await page.goto('./?stub=fast&lang=en-XA#/profile?tab=data');
  await page.getByRole('main').getByRole('button').last().click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await check('delete');
});
