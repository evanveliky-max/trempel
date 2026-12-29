import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { phonePhoto, savedPhotos, seed } from './helpers';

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
async function squeeze(page: Page, card: Picture, width: number, around = 0): Promise<Picture> {
  const base64 = await page.evaluate(
    async ([src, w, edge]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const h = Math.round((w * image.naturalHeight) / image.naturalWidth);
      const canvas = Object.assign(document.createElement('canvas'), { width: w + 2 * edge, height: h + 7 * edge });
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, edge, 4 * edge, w, h);
      return canvas.toDataURL('image/jpeg', 0.6).split(',')[1]!;
    },
    [`data:image/png;base64,${card.buffer.toString('base64')}`, width, around] as const,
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


const grid = (page: Page, p: { mimeType: string; buffer: Buffer }, n = 11) =>
  page.evaluate(async ([src, n]) => {
    const image = new Image(); image.src = src; await image.decode();
    const c = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight }); const x = c.getContext('2d')!; x.drawImage(image, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; const rows = [];
    for (let r = 0; r < n * 1.6; r++) { let l = ''; for (let k = 0; k < n; k++) { const o = 4 * (Math.floor(((r + 0.5) / (n * 1.6)) * c.height) * c.width + Math.floor(((k + 0.5) / n) * c.width)); l += [d[o], d[o + 1], d[o + 2]].map((v) => v!.toString(16).padStart(2, '0')).join('') + ' '; } rows.push(l); }
    return `${c.width}x${c.height}\n` + rows.join('\n');
  }, [`data:${p.mimeType};base64,${p.buffer.toString('base64')}`, n] as const);

const restored = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => { const o = indexedDB.open('trempel'); o.onsuccess = () => ok(o.result); });
    const get = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); });
    const app = await get(db.transaction('state').objectStore('state').get('app')); const out = [];
    for (const p of app.people) { const row = await get(db.transaction('photos').objectStore('photos').get(p.photoId)); let b = ''; for (const c of new Uint8Array(row.bytes)) b += String.fromCharCode(c); out.push(btoa(b)); }
    db.close(); return out;
  });

for (const count of [1, 2, 3])
  test(`diagnose ${count}`, async ({ page }) => {
    await noShareMenu(page);
    const extra = Array.from({ length: count - 1 }, (_, i) => person(`p${i}`, `Мама ${i} 👩‍👧`));
    await seed(page, { people: [person('you', ''), ...extra] });
    const photo = await phonePhoto(page, 1200, 900);
    for (const id of ['you', ...extra.map((p) => p.id)]) {
      await page.goto(`./?stub=fast#/profile/${id}`);
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Upload' }).click();
      await (await chooser).setFiles(photo);
      await expect(page.getByRole('button', { name: 'Change' })).toBeVisible();
    }
    await data(page);
    const card = await saved(page);
    const picture = await squeeze(page, card, 800, 60);
    console.log(`B64 ${count} ${picture.buffer.toString('base64')}`);
    await choose(page, picture);
    await page.getByRole('button', { name: 'Bring everything back' }).click();
    await expect(page.getByText('Everything is back')).toBeVisible();
    for (const [i, b64] of (await restored(page)).entries()) console.log(`GRID ${count} person ${i}\n${await grid(page, { mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }, 8)}`);
  });
