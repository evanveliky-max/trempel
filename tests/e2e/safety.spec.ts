import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { acceptPhoto, expectSaved, phonePhoto, readSaved, savedPhotos, seed } from './helpers';

/** The phone is full: photos cannot be written any more, everything else can. */
const noRoomForPhotos = (page: Page) =>
  page.evaluate(() => {
    const real = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (names, mode, options) {
      if (mode === 'readwrite' && [names].flat().includes('photos')) throw new DOMException('full', 'QuotaExceededError');
      return real.call(this, names, mode, options);
    };
  });
const names = async (page: Page) => ((await readSaved(page, 'people')) as { name: string }[]).map((p) => p.name);
async function choose(page: Page, button: string, file: { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: button }).click();
  await (await chooser).setFiles(file);
}
async function saveCard(page: Page) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save my card' }).click();
  return { name: 'card.png', mimeType: 'image/png', buffer: readFileSync(await (await download).path()) };
}

test('two tabs show the same people, and none of them is lost', async ({ page, context }) => {
  await page.goto('./?stub=fast#/profile');
  const other = await context.newPage();
  await other.goto('./?stub=fast#/profile/new');
  await other.getByLabel('Name').fill('Mum');
  await other.getByRole('button', { name: 'Save person' }).click();
  await expect(page.getByRole('button', { name: /^Mum/ })).toBeVisible();
  await page.getByRole('button', { name: /^Alex/ }).click();
  await expectSaved(page, 'activePersonId', 'alex');
  expect(await names(page)).toEqual(['', 'Alex', 'Mum']);
});

test('without room for a new photo the old one stays', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/alex');
  const photo = page.getByRole('img', { name: 'Photo of Alex' });
  await expect(photo).toBeVisible();
  await expectSaved(page, 'version', 1);
  const before = (await savedPhotos(page)).map((p) => p.id);
  await noRoomForPhotos(page);
  await choose(page, 'Change photo', await phonePhoto(page, 900, 900));
  await acceptPhoto(page);
  await expect(page.getByText('The photo couldn’t be saved. Nothing was changed.')).toBeVisible();
  await page.reload();
  await expect(photo).toBeVisible();
  expect((await savedPhotos(page)).map((p) => p.id)).toEqual(before);
});

test('without room a card is not restored and nothing is lost', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('./?stub=fast#/profile?tab=data');
  const card = await saveCard(page);
  const before = (await savedPhotos(page)).map((p) => p.id);
  await choose(page, 'Restore from a card', card);
  await noRoomForPhotos(page);
  const bringBack = page.getByRole('button', { name: 'Bring everything back' });
  for (let i = 0; i < 2; i++) {
    await bringBack.click();
    await expect(page.getByText('The card couldn’t be restored. Nothing was changed.')).toBeVisible();
  }
  expect((await savedPhotos(page)).map((p) => p.id)).toEqual(before);
  expect(await names(page)).toEqual(['', 'Alex']);
});

test('no card without the photos: if they cannot be read, the person is told', async ({ page }) => {
  await page.goto('./?stub=fast#/profile?tab=data');
  await expectSaved(page, 'version', 1);
  await page.addInitScript(() => {
    const real = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (names, mode, options) {
      if ([names].flat().includes('photos')) throw new DOMException('gone', 'InvalidStateError');
      return real.call(this, names, mode, options);
    };
  });
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Something went wrong.');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save my card' })).toHaveCount(0);
});

test('a second tap while the share menu is open does nothing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    let open = false;
    Object.defineProperty(navigator, 'share', {
      value: () => {
        if (open) return Promise.reject(new DOMException('already open', 'InvalidStateError'));
        open = true;
        return new Promise(() => {});
      },
    });
  });
  await page.goto('./?stub=fast#/profile?tab=data');
  const downloads: unknown[] = [];
  page.on('download', (d) => downloads.push(d));
  const save = page.getByRole('button', { name: 'Save my card' });
  await save.click();
  await save.click();
  await page.waitForTimeout(300);
  expect(downloads).toEqual([]);
  await expect(save).toBeVisible();
});

test('a new person waits for the photo that is being read', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/new');
  await page.getByLabel('Name').fill('Mum');
  const photo = await phonePhoto(page, 900, 900);
  await page.evaluate(() => {
    const real = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      await new Promise((done) => setTimeout(done, 700)); // a large photo
      return real.call(this);
    };
  });
  await choose(page, 'Add photo', photo);
  const save = page.getByRole('button', { name: 'Save person' });
  await expect(page.getByRole('button', { name: 'Reading the photo' })).toBeVisible();
  await expect(save).toBeDisabled();
  await acceptPhoto(page);
  await save.click();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByRole('main').getByRole('button', { name: /^Mum/ }).locator('img')).toBeVisible();
});

test('leaving while a card is read does not bring the person back', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('./?stub=fast#/profile?tab=data');
  const card = await saveCard(page);
  // The worst moment: the card is read right after the tap on Chat, before the new page is drawn.
  await page.evaluate(() => {
    const real = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function () {
      const bytes = await real.call(this);
      await new Promise((done) => Object.assign(window, { finish: done }));
      return bytes;
    };
  });
  await choose(page, 'Restore from a card', card);
  await expect(page.getByRole('button', { name: 'Reading the card' })).toBeVisible();
  await page.waitForFunction(() => 'finish' in window);
  await page.getByRole('link', { name: 'Chat' }).evaluate((chat: HTMLElement) => {
    chat.click();
    const next = new MessageChannel();
    next.port1.onmessage = () => (window as unknown as { finish(): void }).finish();
    next.port2.postMessage(null);
  });
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/#\/chat$/);
});

test('Back works after an address that led somewhere else', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/nobody');
  await expect(page).toHaveURL(/#\/profile$/);
  await page.getByRole('link', { name: 'Edit: Alex' }).click();
  await expect(page).toHaveURL(/#\/profile\/alex$/);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page).toHaveURL(/#\/profile$/);
});

test('a very tall picture without a card is refused soon', async ({ page }) => {
  await page.goto('./?stub=fast#/profile?tab=data');
  const base64 = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 300, height: 9000 });
    const x = c.getContext('2d')!;
    for (let i = 0; i < 60000; i++) {
      x.fillStyle = `hsl(${(i * 47) % 360} 50% ${20 + (i % 60)}%)`;
      x.fillRect((i * 37) % 300, (i * 911) % 9000, 8, 8);
    }
    return c.toDataURL('image/jpeg', 0.8).split(',')[1]!;
  });
  const start = Date.now();
  await choose(page, 'Restore from a card', { name: 'tall.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') });
  await expect(page.getByText('No card in this picture. Choose the card you saved.')).toBeVisible({ timeout: 15_000 });
  expect(Date.now() - start).toBeLessThan(4000);
});

test('clothes that the shop no longer has do not break the conversation', async ({ page }) => {
  await seed(page, { thread: { messages: [{ id: 'o', kind: 'outfit', outfit: { id: 'x', title: 'Old', note: null, audience: null, products: [], figure: null } }] } });
  await page.goto('./?stub=fast#/profile');
  await expect(page.getByRole('main').getByRole('button', { name: /^Alex/ })).toBeVisible();
  await page.getByRole('link', { name: 'Chat' }).click();
  await expect(page).toHaveURL(/#\/chat$/);
});
