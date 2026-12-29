import { expect, type Page } from '@playwright/test';

/** Saving takes a few milliseconds, a test can reload faster. Waits until the saved state has this value. */
export async function expectSaved(page: Page, key: string, value: unknown): Promise<void> {
  const read = () =>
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
  await expect.poll(read).toEqual(value);
}
