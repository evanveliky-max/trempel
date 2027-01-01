import { expect, test, type Page } from '@playwright/test';
import { seed } from './helpers';

/** A share menu and a clipboard that keep what they get. The menu opens only while the tap counts, as on an iPhone. */
const listen = (page: Page) =>
  page.addInitScript(() => {
    const kept: string[] = [];
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async ({ files }: { files: File[] }) => {
        kept.push(`${files[0]!.name} ${files[0]!.type} ${files[0]!.size > 1000} ${navigator.userActivation?.isActive ?? true}`);
      },
    });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => void kept.push(text) } });
    Object.assign(window, { kept });
  });
const kept = (page: Page) => page.evaluate(() => (window as unknown as { kept: string[] }).kept);
const APP = /\nhttp:\/\/[\w.]+:\d+\/trempel\/$/;

test('the outfit of the feed: its photo to the share menu, its clothes with links to the clipboard', async ({ page }) => {
  await listen(page);
  await page.goto('./?stub=fast');
  await page.getByRole('region', { name: 'Brown jacket, white T-shirt, jeans, €444.80' }).getByRole('button', { name: /4 items/ }).click();
  const sheet = page.getByRole('dialog', { name: 'In this outfit' });
  await sheet.getByRole('button', { name: 'Copy links' }).click();
  await expect(page.getByText('Links copied')).toBeVisible();
  await sheet.getByRole('button', { name: 'Share photo' }).click();
  await expect.poll(() => kept(page)).toHaveLength(2);
  const [text, photo] = await kept(page);
  expect(text).toMatch(/^Brown jacket, white T-shirt, jeans\n\nThinking MU · Brown natural dyes Daniel jacket · €130\nhttps:\/\/thinkingmu\.com\/\S+\n\n/);
  expect(text).toContain('\n\nTotal €444.80');
  expect(text).toMatch(APP);
  expect(photo).toBe('trempel-outfit.jpg image/jpeg true true');
});

test('the try-on: the photo with the clothes on goes to the share menu right after the tap', async ({ page }) => {
  await listen(page);
  await seed(page, { picks: ['rj-jacques-jacket', 'tm-katha-shirt'] });
  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  await page.getByRole('button', { name: 'Share photo' }).click();
  await page.getByRole('button', { name: 'Copy links' }).click();
  await expect.poll(() => kept(page)).toHaveLength(2);
  const [photo, text] = await kept(page);
  expect(photo).toMatch(/^trempel-outfit\.(jpg image\/jpeg|png image\/png) true true$/);
  expect(text).toMatch(/^My outfit on Trempel\n\nRouje · JACQUES Jacket · €315\nhttps:/);
  expect(text).toMatch(APP);
});

test('without a share menu the photo is downloaded', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('./?stub=fast');
  await page.getByRole('region', { name: 'Brown jacket, white T-shirt, jeans, €444.80' }).getByRole('button', { name: /4 items/ }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share photo' }).click();
  expect((await download).suggestedFilename()).toBe('trempel-outfit.jpg');
});

test('Liked: a tap opens the liked outfits as in the feed, Back returns, an unliked one is gone then', async ({ page }) => {
  await seed(page, { reactions: { 'look-jacket': 'like', 'look-dress': 'like' } });
  await page.goto('./?stub=fast#/profile?tab=liked');
  await page.getByRole('button', { name: /^Brown jacket/ }).click();
  await expect(page).toHaveURL(/#\/liked\/look-jacket$/);
  const jacket = page.getByRole('region', { name: 'Brown jacket, white T-shirt, jeans, €444.80' });
  await expect(jacket).toBeInViewport();
  await jacket.getByRole('button', { name: 'Show more like this' }).click();
  await expect(jacket).toBeInViewport();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/profile\?tab=liked$/);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1);
});
