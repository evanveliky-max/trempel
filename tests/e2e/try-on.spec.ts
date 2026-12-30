import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { acceptPhoto, expectSaved, phonePhoto, savedPhotos, seed } from './helpers';

const PICKS = ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'];
const OTHER = 'Use another photo once';
const generate = (page: Page) => page.getByRole('button', { name: 'Try it on' });
const style = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
};
const once = (page: Page) => page.getByText('Used once and not saved to anyone');
const working = (page: Page) => page.getByRole('dialog', { name: 'Making your try-on' });

async function open(page: Page, stub = 'fast', change: object = {}) {
  await seed(page, { picks: PICKS, ...change });
  await page.goto(`./?stub=${stub}#/try-on`);
  await expect(page.getByRole('img', { name: 'JACQUES Jacket' })).toBeVisible();
}
async function choose(page: Page, button: string, file: { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: button }).click();
  await (await chooser).setFiles(file);
}

test('generates and opens the result', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Your try-on appears here')).toBeVisible();
  await expect(page.getByTestId('total')).toHaveText('€844.90');
  await generate(page).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  expect((await savedPhotos(page)).map((p) => p.type).toSorted()).toEqual(['image/png', 'image/svg+xml', 'image/svg+xml']);
  await page.goBack();
  await expect(generate(page)).toBeEnabled();
});

test('cancelled try-on never opens the result', async ({ page }) => {
  await open(page, 'normal');
  await generate(page).click();
  await expect(working(page)).toContainText('Putting the clothes on');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(working(page)).toBeHidden();
  await expect(generate(page)).toBeFocused();
  await page.waitForTimeout(2200);
  await expect(page).toHaveURL(/#\/try-on$/);
  await expectSaved(page, 'result', null);
});

test('Escape and going back cancel too', async ({ page }) => {
  await open(page, 'slow');
  await generate(page).click();
  await expect(working(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(working(page)).toBeHidden();
  await generate(page).click();
  await expect(working(page)).toBeVisible();
  await page.evaluate(() => (location.hash = '#/catalog'));
  await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();
  await page.waitForTimeout(3800);
  await expect(page).toHaveURL(/#\/catalog$/);
});

test('error keeps photo and clothes', async ({ page }) => {
  await open(page, 'error');
  await generate(page).click();
  await expect(page.getByRole('alert')).toHaveText('The try-on wasn’t created. Your photo and clothes are still here.');
  await expect(page.getByText('Your try-on appears here')).toBeVisible();
  await expect(page.getByTestId('total')).toHaveText('€844.90');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport({ ratio: 1 });
});

test('person without a photo must add one first', async ({ page }) => {
  await open(page, 'fast', { peopleWithoutPhoto: ['alex'] });
  await expect(generate(page)).toBeEnabled();
  await style(page, 'Alex');
  await expect(page.getByText('Add a photo of Alex to try this on')).toBeVisible();
  await expect(generate(page)).toBeDisabled();
  await choose(page, 'Add photo', await phonePhoto(page, 600, 400));
  await acceptPhoto(page);
  await expect(generate(page)).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Change photo' })).toBeVisible();
  await generate(page).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
});

test('files that are not pictures change nothing', async ({ page }) => {
  await open(page, 'fast', { peopleWithoutPhoto: ['you'] });
  await choose(page, 'Add photo', { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByText('This file is not a picture.')).toBeVisible();
  await expect(page.getByText('Add a photo of yourself to try this on')).toBeVisible();
  await expect(generate(page)).toBeDisabled();
  await choose(page, 'Add photo', await phonePhoto(page, 600, 400));
  await acceptPhoto(page);
  await expect(generate(page)).toBeEnabled();
  const before = await savedPhotos(page);
  await choose(page, 'Change photo', { name: 'b.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') });
  await expect(page.getByText('This picture can’t be opened. Try another one.')).toBeVisible();
  await expect(generate(page)).toBeEnabled();
  expect((await savedPhotos(page)).map((p) => p.id)).toEqual(before.map((p) => p.id));
});

test('uploaded photo is upright, at most 1280 px and has no GPS data', async ({ page }) => {
  await open(page, 'fast', { peopleWithoutPhoto: ['you'] });
  const file = await phonePhoto(page, 3000, 2000);
  expect(file.buffer.includes('Exif')).toBe(true);
  await choose(page, 'Add photo', file);
  await acceptPhoto(page);
  await expect(generate(page)).toBeEnabled();
  const saved = (await savedPhotos(page)).filter((p) => p.type === 'image/jpeg');
  expect(saved).toEqual([expect.objectContaining({ width: 853, height: 1280, hasMetadata: false })]);
});

test('a photo for one time is not saved to any person', async ({ page }) => {
  await open(page);
  await choose(page, OTHER, await phonePhoto(page, 900, 600));
  await acceptPhoto(page);
  await expect(once(page)).toBeVisible();
  // Another person has their own photo.
  await style(page, 'Alex');
  await expect(once(page)).toBeHidden();
  await style(page, 'You');
  await expect(once(page)).toBeVisible();
  await generate(page).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  const state = await page.evaluate(
    () =>
      new Promise<{ people: { photoId: string }[]; result: { personId: string | null; beforeId: string } }>((resolve) => {
        const open = indexedDB.open('trempel');
        open.onsuccess = () => {
          const get = open.result.transaction('state').objectStore('state').get('app');
          get.onsuccess = () => resolve(get.result);
        };
      }),
  );
  expect(state.result.personId).toBeNull();
  expect(state.people.map((p) => p.photoId)).not.toContain(state.result.beforeId);
  // Back: the same photo is still chosen.
  await page.goBack();
  await expect(once(page)).toBeVisible();
});

test('a photo for one time is deleted when it is not used', async ({ page }) => {
  await open(page);
  const count = async () => (await savedPhotos(page)).length;
  await choose(page, OTHER, await phonePhoto(page, 600, 400));
  await acceptPhoto(page);
  await expect(once(page)).toBeVisible();
  expect(await count()).toBe(3);
  await page.getByRole('button', { name: 'Back to your photo' }).click();
  await expect(page.getByText('Your try-on appears here')).toBeVisible();
  await expect.poll(count).toBe(2);

  await choose(page, OTHER, await phonePhoto(page, 600, 400));
  await acceptPhoto(page);
  await expect(once(page)).toBeVisible();
  await page.getByRole('link', { name: 'Feed' }).click();
  await expect.poll(count).toBe(2);
});

test('removing all clothes offers Pick clothes', async ({ page }) => {
  await open(page);
  for (const name of ['JACQUES Jacket', 'Fitted white Katha shirt', 'Wide-leg navy cold wool Pat trousers', 'BROOKLIN Loafers']) await page.getByRole('button', { name: `Remove: ${name}` }).click();
  await expect(page.getByTestId('total')).toHaveText('€0');
  await expect(page.getByRole('heading', { name: 'No clothes yet' })).toBeFocused();
  await expect(generate(page)).toBeHidden();
  await page.getByRole('link', { name: 'Pick clothes' }).click();
  await expect(page).toHaveURL(/#\/catalog$/);
  await expectSaved(page, 'picks', []);
});

test('photos of the items stand beside the person on an uploaded photo', async ({ page }) => {
  await open(page);
  await choose(page, OTHER, await phonePhoto(page, 900, 600));
  await acceptPhoto(page);
  await expect(once(page)).toBeVisible(); // until it is read, the try-on takes the photo before
  await generate(page).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  const pictures = (await savedPhotos(page)).filter((p) => p.type === 'image/jpeg');
  expect(pictures).toHaveLength(2);
  expect(pictures.map((p) => [p.width, p.height])).toEqual([[600, 900], [600, 900]]);
  expect(pictures[0]!.chest).toEqual(pictures[1]!.chest);
  expect(pictures[0]!.all).not.toEqual(pictures[1]!.all);
});

test('Undo brings the picks back on this page', async ({ page }) => {
  await open(page);
  await page.goto('./?stub=fast#/');
  await page.getByRole('button', { name: 'Try-on 4 clothes picked' }).click();
  await expect(page.getByRole('img', { name: 'Brown natural dyes Daniel jacket' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('img', { name: 'JACQUES Jacket' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Brown natural dyes Daniel jacket' })).toBeHidden();
  await expect(page.getByTestId('total')).toHaveText('€844.90');
});

test('no accessibility problems in any state, nothing is cut off at 320 px', async ({ page }) => {
  await open(page, 'slow', { peopleWithoutPhoto: ['alex'] });
  const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  expect(await problems()).toEqual([]);
  await generate(page).click();
  await expect(working(page)).toBeVisible();
  // It fades in, and half-transparent text has no contrast.
  await working(page).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  expect(await problems()).toEqual([]);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await style(page, 'Alex');
  expect(await problems()).toEqual([]);

  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=fast&lang=en-XA#/try-on');
  await expect(page.getByRole('article').or(page.getByRole('listitem')).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
