import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { acceptPhoto, expectSaved, phonePhoto, readSaved, savedPhotos, seed } from './helpers';

async function upload(page: Page, button: 'Add photo' | 'Change photo') {
  const file = await phonePhoto(page, 1600, 1200);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: button }).click();
  await (await chooser).setFiles(file);
  await acceptPhoto(page);
}
const savedStyle = async (page: Page, id: string) =>
  ((await readSaved(page, 'people')) as { id: string; style: object }[]).find((p) => p.id === id)?.style;
const person = (id: string, name: string) => ({
  id,
  name,
  relationship: 'Friend',
  photoId: null,
  style: { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] },
});

test('a drawn person has the plain sign everywhere', async ({ page }) => {
  await page.goto('./?stub=fast#/profile');
  for (const name of [/^You/, /^Alex/]) await expect(page.getByRole('main').getByRole('button', { name }).locator('svg').first()).toBeVisible();
  await expect(page.locator('img')).toHaveCount(0);
});

test('edits are still there after a reload', async ({ page }) => {
  await page.goto('./#/profile/you');
  const temperature = page.getByRole('spinbutton', { name: 'Temperature' });
  const minus = page.getByRole('button', { name: 'Decrease: Temperature' });
  await minus.click();
  await minus.click();
  await minus.click();
  await expect(temperature).toHaveText('18°C');
  const snowy = page.getByRole('button', { name: 'Snowy' });
  await snowy.click();
  await expect(snowy).toHaveAttribute('aria-pressed', 'true');
  const women = page.getByRole('button', { name: 'Women' });
  await women.click();
  await expect(snowy).toHaveAttribute('aria-pressed', 'true');
  // A reload in the same moment can stop the last save.
  await expect.poll(() => savedStyle(page, 'you')).toMatchObject({ temperatureC: 18, conditions: ['snowy'], shoppingFor: 'women' });
  await page.reload();
  await expect(temperature).toHaveText('18°C');
  await expect(snowy).toHaveAttribute('aria-pressed', 'true');
  await expect(women).toHaveAttribute('aria-pressed', 'true');
});

test('add a person with a photo, then remove them with the photo', async ({ page }) => {
  await page.goto('./#/profile');
  await page.getByRole('link', { name: 'Add person' }).click();
  await page.getByLabel('Name').fill('Mum');
  await upload(page, 'Add photo');
  await expect(page.getByRole('img', { name: 'Photo of Mum' })).toBeVisible();
  await page.getByRole('button', { name: 'Save person' }).click();
  await expect(page).toHaveURL(/#\/profile$/);
  const card = page.getByRole('main').getByRole('button', { name: /^Mum/ });
  await expect(card.locator('img')).toBeVisible();
  expect(await savedPhotos(page)).toHaveLength(3);

  await page.getByRole('link', { name: 'Edit: Mum' }).click();
  const remove = page.getByRole('button', { name: 'Remove Mum' });
  await remove.click();
  await expect(page.getByRole('button', { name: 'Keep' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await remove.click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(card).toHaveCount(0);
  await expect.poll(async () => (await savedPhotos(page)).length).toBe(2);
});

test('a new photo takes the place of the old one', async ({ page }) => {
  await page.goto('./#/profile/alex');
  await upload(page, 'Change photo');
  await expect.poll(async () => (await savedPhotos(page)).map((p) => p.type).sort()).toEqual(['image/jpeg', 'image/svg+xml']);
  await expect(page.getByRole('img', { name: 'Photo of Alex' })).toBeVisible();
});

test('leaving a new person without saving leaves nothing behind', async ({ page }) => {
  await page.goto('./#/profile');
  await page.getByRole('link', { name: 'Add person' }).click();
  await upload(page, 'Add photo');
  await expect.poll(async () => (await savedPhotos(page)).length).toBe(3);
  await page.getByRole('link', { name: 'Back' }).click();
  await expect(page.getByRole('link', { name: 'Add person' })).toBeVisible();
  await expect.poll(async () => (await savedPhotos(page)).length).toBe(2);
  await expectSaved(page, 'activePersonId', 'you');
});

test('the tab stays when coming back', async ({ page }) => {
  await page.goto('./#/profile');
  await page.getByRole('button', { name: 'My data', exact: true }).click();
  await expect(page).toHaveURL(/#\/profile\?tab=data$/);
  await page.getByRole('navigation').getByRole('link', { name: 'Feed' }).click();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'My data', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('no accessibility problems, nothing is cut off at 320 px', async ({ page }) => {
  await seed(page, { people: [person('you', ''), person('a', 'Maximiliana Konstantinop'), person('b', 'WWWWWWWWWWWWWWWWWWWWWWWW')] });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['profile', 'profile/b', 'profile/new']) {
    await page.goto(`./?lang=en-XA#/${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (path === 'profile/b') await page.getByRole('button', { name: /WWW/ }).click();
    if (path === 'profile/new') await page.getByRole('region').getByRole('button').first().click();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${path} ${v.id}: ${n.html}`))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test('the editor turns and crops a new photo, Cancel keeps none', async ({ page }) => {
  await page.goto('./?stub=fast#/profile/new');
  await page.getByLabel('Name').fill('Mum');
  const editor = page.getByRole('dialog', { name: 'Edit photo' });
  const file = await phonePhoto(page, 1600, 1200); // 960 x 1280 when upright and small

  let chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add photo' }).click();
  await (await chooser).setFiles(file);
  await editor.getByRole('button', { name: 'Cancel' }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByRole('button', { name: 'Add photo' })).toBeVisible();
  const jpegs = async () => (await savedPhotos(page)).filter((p) => p.type === 'image/jpeg');
  expect(await jpegs()).toEqual([]);

  chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add photo' }).click();
  await (await chooser).setFiles(file);
  await editor.getByRole('button', { name: 'Rotate' }).click();
  const frame = (await editor.getByTestId('crop-frame').boundingBox())!;
  expect(frame.width).toBeGreaterThan(frame.height); // turned on its side
  const corner = (await editor.getByTestId('crop-se').boundingBox())!;
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
  await page.mouse.down();
  await page.mouse.move(corner.x + corner.width / 2 - frame.width / 2, corner.y + corner.height / 2, { steps: 5 });
  await page.mouse.up();
  await editor.getByRole('button', { name: 'Use photo' }).click();
  await expect(editor).toBeHidden();
  await expect(page.getByRole('img', { name: 'Photo of Mum' })).toBeVisible();
  await expect.poll(async () => (await jpegs()).length).toBe(1);
  const [saved] = await jpegs();
  expect(saved!.height).toBe(960);
  expect(Math.abs(saved!.width - 640)).toBeLessThan(8); // half, give or take where the mouse lands
});
