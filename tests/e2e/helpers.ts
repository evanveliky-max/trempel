import { expect, type Page } from '@playwright/test';

/** What is saved under this key now. */
export const readSaved = (page: Page, key: string): Promise<unknown> =>
  page.evaluate(
    (k) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('trempel');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction('state').objectStore('state').get('app');
          get.onsuccess = () => {
            open.result.close();
            resolve(get.result?.[k]);
          };
        };
      }),
    key,
  );

/** Saving takes a few milliseconds, a test can reload faster. Waits until the saved state has this value. */
export async function expectSaved(page: Page, key: string, value: unknown): Promise<void> {
  await expect.poll(() => readSaved(page, key)).toEqual(value);
}

/** Starts with this saved data, as if the person had done it before. */
export async function seed(page: Page, change: object): Promise<void> {
  await page.goto('./?stub=fast#/catalog');
  await expect(page.getByRole('article').first()).toBeVisible();
  await expectSaved(page, 'version', 1);
  await page.evaluate(
    (c) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('trempel');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('state', 'readwrite');
          const store = tx.objectStore('state');
          const get = store.get('app');
          get.onsuccess = () => {
            const app = get.result;
            const { peopleWithoutPhoto = [], ...rest } = c as { peopleWithoutPhoto?: string[] };
            for (const p of app.people) if (peopleWithoutPhoto.includes(p.id)) p.photoId = null;
            store.put({ ...app, ...rest }, 'app');
          };
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
    change,
  );
  await page.goto('about:blank');
}

export interface SavedPhoto {
  id: string;
  type: string;
  width: number;
  height: number;
  hasMetadata: boolean;
  /** Colour in the middle of the chest. */
  chest: number[];
  /** Colours all over the picture. */
  all: number[][];
}

/** The pictures in the storage of the app, as the browser shows them. */
export const savedPhotos = (page: Page): Promise<SavedPhoto[]> =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('trempel');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => resolve(open.result);
    });
    const store = db.transaction('photos').objectStore('photos');
    const get = <T>(r: IDBRequest<T>) =>
      new Promise<T>((resolve) => {
        r.onsuccess = () => resolve(r.result);
      });
    const [keys, rows] = await Promise.all([get(store.getAllKeys()), get(store.getAll() as IDBRequest<{ type: string; bytes: ArrayBuffer }[]>)]);
    db.close();
    return Promise.all(
      rows.map(async ({ type, bytes }, i) => {
        const image = new Image();
        image.src = URL.createObjectURL(new Blob([bytes], { type }));
        await image.decode();
        const { naturalWidth: width, naturalHeight: height } = image;
        const canvas = Object.assign(document.createElement('canvas'), { width, height });
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(image, 0, 0);
        const chest = [...ctx.getImageData(Math.round(width / 2), Math.round(height * 0.25), 1, 1).data.slice(0, 3)];
        // From edge to edge, but not the corners: the tiles of the card are round.
        const places = [0.02, 0.25, 0.5, 0.75, 0.98];
        const inside = places.flatMap((x) => places.map((y) => [x, y] as const)).filter(([x, y]) => Math.abs(x - 0.5) + Math.abs(y - 0.5) < 0.9);
        const all = inside.map(([x, y]) => [...ctx.getImageData(Math.floor(width * x), Math.floor(height * y), 1, 1).data.slice(0, 3)]);
        return { id: String(keys[i]), type, width, height, chest, all, hasMetadata: new TextDecoder('latin1').decode(bytes).includes('Exif') };
      }),
    );
  });

/** The editor opens after a photo is chosen: take the photo as it is. */
export const acceptPhoto = (page: Page) => page.getByRole('dialog', { name: 'Edit photo' }).getByRole('button', { name: 'Use photo' }).click();

/** A JPEG like from a phone: taken sideways, with the place where it was taken inside. */
export async function phonePhoto(page: Page, width: number, height: number) {
  const base64 = await page.evaluate(
    ([w, h]) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#7f9a6b';
      ctx.fillRect(0, 0, w!, h!);
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]!;
    },
    [width, height],
  );
  const jpeg = Buffer.from(base64, 'base64');
  const entry = (tag: number, type: number, count: number, value: number[]) => {
    const e = Buffer.alloc(12);
    e.writeUInt16BE(tag, 0);
    e.writeUInt16BE(type, 2);
    e.writeUInt32BE(count, 4);
    Buffer.from(value).copy(e, 8);
    return e;
  };
  const end = Buffer.alloc(4);
  const tiff = Buffer.concat([
    Buffer.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8]),
    Buffer.from([0, 2]),
    entry(0x0112, 3, 1, [0, 6]), // turned by 90 degrees
    entry(0x8825, 4, 1, [0, 0, 0, 38]), // the GPS block starts at byte 38
    end,
    Buffer.from([0, 2]),
    entry(1, 2, 2, [0x4e, 0]), // N
    entry(3, 2, 2, [0x45, 0]), // E
    end,
  ]);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const size = Buffer.alloc(2);
  size.writeUInt16BE(body.length + 2);
  const buffer = Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1]), size, body, jpeg.subarray(2)]);
  return { name: 'me.jpg', mimeType: 'image/jpeg', buffer };
}
