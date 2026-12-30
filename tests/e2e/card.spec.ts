import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expectSaved, phonePhoto, readSaved, savedPhotos, seed } from './helpers';

const LIKES = { 'feed-coat': 'like', 'feed-denim': 'dislike', 'feed-dress': 'like' };
const PICKS = ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'];
const STYLE = { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] };
const person = (id: string, name: string) => ({ id, name, relationship: 'Family', photoId: null, style: { ...STYLE, temperatureC: -5, conditions: ['snowy'] } });
type SavedPerson = ReturnType<typeof person>;
type Picture = { name: string; mimeType: string; buffer: Buffer };

const data = (page: Page) => page.goto('./?stub=fast#/profile?tab=data');
const save = (page: Page) => page.getByRole('button', { name: 'Save my card' });
/** Without the share menu, as in most browsers. */
const noShareMenu = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));

async function saved(page: Page): Promise<Picture> {
  const download = page.waitForEvent('download');
  await save(page).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^trempel-card-\d{4}-\d\d-\d\d\.png$/);
  await expect(page.getByRole('button', { name: 'Card saved' })).toBeVisible();
  return { name: 'card.png', mimeType: 'image/png', buffer: readFileSync(await file.path()) };
}
/** What a messenger does to a picture. around: other things beside it, as on a screenshot. */
async function squeeze(page: Page, card: Picture, width: number, around = 0, turn = 0): Promise<Picture> {
  const base64 = await page.evaluate(
    async ([src, w, edge, angle]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const h = Math.round((w * image.naturalHeight) / image.naturalWidth);
      const canvas = Object.assign(document.createElement('canvas'), { width: w + 2 * edge, height: h + 7 * edge });
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Around the middle, so that the whole code stays in the picture.
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(angle);
      ctx.translate(-canvas.width / 2, -canvas.height / 2);
      ctx.drawImage(image, edge, 4 * edge, w, h);
      return canvas.toDataURL('image/jpeg', 0.6).split(',')[1]!;
    },
    [`data:image/png;base64,${card.buffer.toString('base64')}`, width, around, turn] as const,
  );
  return { name: 'card.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}
async function choose(page: Page, picture: Picture) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Restore from a card' }).click();
  await (await chooser).setFiles(picture);
}
async function wipe(page: Page) {
  await page.getByRole('button', { name: 'Delete my data' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Everything is deleted')).toBeVisible();
}

test('save, delete everything, restore brings it back', async ({ page }) => {
  await noShareMenu(page);
  await seed(page, { reactions: LIKES, picks: PICKS, activePersonId: 'alex', thread: { messages: [{ id: '1', kind: 'user', text: 'Hi' }] } });
  await data(page);
  const people = (await readSaved(page, 'people')) as SavedPerson[];
  const card = await saved(page);
  await wipe(page);
  await choose(page, card);
  await expect(page).toHaveURL(/#\/restore$/);
  await expect(page.getByRole('heading', { name: 'Found your card' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([/You.*Photo and style/, /Alex.*Photo and style/, /Outfits.*2 liked, 4 clothes picked/]);
  await page.getByRole('button', { name: 'Bring everything back' }).click();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByText('Everything is back')).toBeVisible();

  await expectSaved(page, 'reactions', { 'feed-coat': 'like', 'feed-dress': 'like' });
  await expectSaved(page, 'picks', PICKS);
  await expectSaved(page, 'thread', null);
  const back = (await readSaved(page, 'people')) as SavedPerson[];
  const facts = (list: SavedPerson[]) => list.map(({ name, relationship, style }) => ({ name, relationship, style }));
  expect(facts(back)).toEqual(facts(people));
  expect(back[0]!.id).toBe('you');
  await expectSaved(page, 'activePersonId', back[1]!.id);
  // The drawn people come back as they were, not cut out of the picture.
  expect((await savedPhotos(page)).map((p) => p.type)).toEqual(['image/svg+xml', 'image/svg+xml']);
});

for (const count of [1, 2, 6])
  test(`a squeezed card with ${count} real photos still works`, async ({ page }) => {
    await noShareMenu(page);
    const extra = Array.from({ length: count - 1 }, (_, i) => person(`p${i}`, `Мама ${i} 👩‍👧`));
    await seed(page, { people: [person('you', ''), ...extra] });
    const photo = await phonePhoto(page, 1200, 900); // 900 x 1200 when turned
    for (const id of ['you', ...extra.map((p) => p.id)]) {
      await page.goto(`./?stub=fast#/profile/${id}`);
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Add photo' }).click();
      await (await chooser).setFiles(photo);
      await expect(page.getByRole('button', { name: 'Change photo' })).toBeVisible();
    }
    await data(page);
    const card = await saved(page);
    for (const picture of [await squeeze(page, card, 660), await squeeze(page, card, 800, 60)]) {
      await data(page);
      await wipe(page);
      await choose(page, picture);
      await page.getByRole('button', { name: 'Bring everything back' }).click();
      await expect(page.getByText('Everything is back')).toBeVisible();
      expect(((await readSaved(page, 'people')) as SavedPerson[]).map((p) => p.name)).toEqual(['', ...extra.map((p) => p.name)]);
      const photos = await savedPhotos(page);
      expect(photos).toHaveLength(count);
      for (const { width, height, all, type } of photos) {
        expect(type).toBe('image/jpeg');
        expect(width / height).toBeCloseTo(0.75, 1);
        expect(height).toBeGreaterThan(150);
        // The green of phonePhoto everywhere: no white edge, no neighbour, not askew.
        const others = all.filter((c) => c.some((v, i) => Math.abs(v - [0x7f, 0x9a, 0x6b][i]!) > 12));
        expect(others).toEqual([]);
      }
    }
  });

test('looking at a found card changes nothing', async ({ page }) => {
  await noShareMenu(page);
  await seed(page, { picks: PICKS });
  await data(page);
  const card = await saved(page);
  await page.goto('./?stub=fast#/profile/alex');
  await page.getByLabel('Name').fill('Sasha');
  await data(page);
  await choose(page, card);
  await expect(page.getByRole('main').getByText('Alex')).toBeVisible();
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(save(page)).toBeVisible();
  expect(((await readSaved(page, 'people')) as SavedPerson[])[1]!.name).toBe('Sasha');
  await page.goto('./?stub=fast#/restore');
  await page.reload();
  await expect(page).toHaveURL(/#\/profile\?tab=data$/);
});

test('a picture that is not a card changes nothing and says why', async ({ page }) => {
  await data(page);
  await choose(page, await phonePhoto(page, 900, 900));
  await expect(page.getByText('No card in this picture. Choose the card you saved.')).toBeVisible();
  await expect(page).toHaveURL(/tab=data$/);
  await choose(page, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Hi') });
  await expect(page.getByText('This file is not a picture.')).toBeVisible();
  await choose(page, { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('Hi') });
  await expect(page.getByText('This picture can’t be opened. Try another one.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore from a card' })).toBeEnabled();
});

test('a tilted photo of a card is not cut askew, the person is asked for the saved picture', async ({ page }) => {
  await noShareMenu(page);
  await data(page);
  const card = await saved(page);
  await choose(page, await squeeze(page, card, 800, 60, 0.09));
  await expect(page.getByText('This card can’t be read. Try the picture you saved first, not a copy.')).toBeVisible();
  await expect(page).toHaveURL(/tab=data$/);
});

test('on an iPhone the share menu opens, closing it is not an error', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    const answers = [() => Promise.reject(new DOMException('closed', 'AbortError')), () => Promise.resolve()];
    const shared: string[] = [];
    Object.defineProperty(navigator, 'share', {
      value: ({ files }: { files: File[] }) => {
        shared.push(`${files[0]!.name} ${files[0]!.type} ${navigator.userActivation?.isActive ?? true}`);
        return answers.shift()!();
      },
    });
    Object.assign(window, { shared });
  });
  await data(page);
  await save(page).click();
  await expect(save(page)).toBeEnabled();
  await expect(page.getByRole('status').filter({ hasText: /./ })).toHaveCount(0);
  await save(page).click();
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();
  const shared = await page.evaluate(() => (window as unknown as { shared: string[] }).shared);
  expect(shared).toHaveLength(2);
  expect(shared[0]).toMatch(/^trempel-card-\d{4}-\d\d-\d\d\.png image\/png true$/);
});

test('likes without room are named', async ({ page }) => {
  const many = Array.from({ length: 150 }, (_, i) => [`${i}-${Math.sin(i + 1).toString(36).slice(3)}`, 'like']);
  await seed(page, { reactions: Object.fromEntries(many) });
  await data(page);
  await expect(page.getByText(/^\d+ of your oldest likes don’t fit on the card\.$/)).toBeVisible();
});

test('the card opens large, no accessibility problems, nothing is cut off at 320 px', async ({ page }) => {
  await noShareMenu(page);
  await seed(page, { reactions: LIKES, picks: PICKS });
  await data(page);
  const card = await saved(page);
  await page.getByRole('link', { name: /^Your card/ }).click();
  await expect(page.getByRole('img', { name: /^Your card: You, Alex/ })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  const check = async (what: string) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${what} ${v.id}: ${n.html}`))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  };
  await check('card');
  await page.goto('./?stub=fast&lang=en-XA#/profile?tab=data');
  await expect(page.getByRole('main').getByRole('link').locator('img')).toBeVisible();
  await check('data');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('main').getByRole('button').nth(4).click(); // after the three tabs and Save
  await (await chooser).setFiles(card);
  await expect(page).toHaveURL(/#\/restore$/);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3);
  await check('restore');
});

test('if the reader cannot be loaded, the card is not blamed', async ({ page }) => {
  await noShareMenu(page);
  await data(page);
  const card = await saved(page);
  await page.route(/jsQR/, (route) => route.abort());
  await choose(page, card);
  await expect(page.getByText('Something went wrong.')).toBeVisible();
  await page.unroute(/jsQR/);
});
