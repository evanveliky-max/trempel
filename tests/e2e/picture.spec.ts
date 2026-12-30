import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { acceptPhoto, phonePhoto, seed } from './helpers';

const COAT = 'Brown jacket, white T-shirt, jeans';
const viewer = (page: Page, title: string) => page.getByRole('dialog', { name: title });
const scaleOf = (picture: Locator) => picture.evaluate((img) => /scale\(([\d.]+)\)/.exec(img.style.transform)![1]);

test('catalog: a picture opens over the whole screen, zooms with the button and two fingers', async ({ page }) => {
  await page.goto('./?stub=fast#/catalog');
  const opener = page.getByRole('button', { name: 'Open picture: JACQUES Jacket' });
  await opener.click();
  const shown = viewer(page, 'JACQUES Jacket');
  const picture = shown.locator('img');
  await expect(picture).toHaveJSProperty('complete', true);
  expect(await new AxeBuilder({ page }).analyze().then((r) => r.violations)).toEqual([]);

  // The same room above Back as between Back and the picture.
  const back = (await shown.getByRole('button', { name: 'Back' }).boundingBox())!;
  const area = (await shown.locator('div:has(> img)').boundingBox())!;
  expect(back.y).toBeCloseTo(area.y - back.y - back.height, 0);

  await shown.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => scaleOf(picture)).toBe('2');
  await shown.getByRole('button', { name: 'Show the whole picture' }).click();
  await expect.poll(() => scaleOf(picture)).toBe('1');

  // Two fingers 100 px apart move to 300 px apart: three times as large.
  await shown.locator('div:has(> img)').evaluate((box) => {
    const r = box.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    const send = (type: string, pointerId: number, dx: number) => box.dispatchEvent(new PointerEvent(type, { pointerId, clientX: x + dx, clientY: y, bubbles: true, pointerType: 'touch' }));
    send('pointerdown', 1, -50);
    send('pointerdown', 2, 50);
    send('pointermove', 1, -150);
    send('pointermove', 2, 150);
    send('pointerup', 1, -150);
    send('pointerup', 2, 150);
  });
  await expect.poll(() => scaleOf(picture)).toBe('3');

  await shown.getByRole('button', { name: 'Back' }).click();
  await expect(shown).toBeHidden();
  await expect(opener).toBeFocused();
});

test('feed: a tap on the photo opens it, a tap on a price still opens the items', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('./?stub=fast');
  const slide = page.getByRole('region', { name: `${COAT}, €444.80`, exact: true });
  await slide.getByRole('button', { name: `Open picture: ${COAT}` }).click({ position: { x: 20, y: 300 } });
  const shown = viewer(page, COAT);
  await expect(shown.locator('img')).toHaveJSProperty('complete', true);

  // Where the share menu is missing, the picture is downloaded.
  const download = page.waitForEvent('download');
  await shown.getByRole('button', { name: 'Share picture' }).click();
  expect((await download).suggestedFilename()).toBe('trempel-picture.jpg');
  await page.keyboard.press('Escape');
  await expect(shown).toBeHidden();

  await slide.getByRole('button', { name: 'White basic Aaron t-shirt, €39.90. Show items' }).click();
  await expect(page.getByRole('dialog', { name: 'In this outfit' })).toBeVisible();
});

test('the items of an outfit: a picture opens over the sheet, Escape closes only the picture', async ({ page }) => {
  await page.goto('./?stub=fast');
  await page.getByRole('region', { name: `${COAT}, €444.80`, exact: true }).getByRole('button', { name: '4 items' }).click();
  const sheet = page.getByRole('dialog', { name: 'In this outfit' });
  await sheet.getByRole('button', { name: 'Open picture: White basic Aaron t-shirt' }).click();
  const shown = viewer(page, 'White basic Aaron t-shirt');
  await expect(shown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(shown).toBeHidden();
  await expect(sheet).toBeVisible();
});

test('try-on result: a tap on the photo opens it, Before and After still work', async ({ page }) => {
  await seed(page, { picks: ['rj-jacques-jacket', 'tm-katha-shirt'] });
  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page.getByTestId('total')).toBeVisible();
  await page.getByRole('button', { name: 'Before' }).click();
  await expect(page.getByRole('button', { name: 'Before' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Open picture: On you' }).click();
  const shown = viewer(page, 'On you');
  await expect(shown.locator('img')).toHaveAttribute('src', /^blob:/);
  await shown.getByRole('button', { name: 'Back' }).click();
  await expect(shown).toBeHidden();
});

test('photos of people open too: on their page and on the try-on', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/you');
  const file = await phonePhoto(page, 1200, 1600);
  const chooser = page.waitForEvent('filechooser');
  // You of a first visit has a drawing, the silhouette does not open.
  await expect(page.getByRole('button', { name: 'Open picture: Your photo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Change photo' }).click();
  await (await chooser).setFiles(file);
  await acceptPhoto(page);
  await page.getByRole('button', { name: 'Open picture: Your photo' }).click();
  const shown = viewer(page, 'Your photo');
  await expect(shown.locator('img')).toHaveAttribute('src', /^blob:/);
  await shown.getByRole('button', { name: 'Back' }).click();
  await expect(shown).toBeHidden();

  await page.goto('./?stub=fast#/try-on');
  await page.getByRole('button', { name: 'Open picture: Your photo' }).click();
  await expect(viewer(page, 'Your photo')).toBeVisible();
});
