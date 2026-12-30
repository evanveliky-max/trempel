import { expect, test } from '@playwright/test';
import { LIKES, PEOPLE, PICKS } from '../fixtures/cards/cards';
import { expectSaved, readSaved, savedPhotos } from './helpers';

type Saved = { id: string; name: string; relationship: string; style: object; photoId: string | null };

for (const [folder, day] of [['', '29'], ['v2/', '30']] as const) for (const file of ['demo', 1, 3, 6] as const)
  test(`a card saved on ${day} Dec 2026 can still be read: ${file}`, async ({ page }) => {
    await page.goto('./?stub=fast#/profile?tab=data');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Restore from a card' }).click();
    await (await chooser).setFiles(`tests/fixtures/cards/${folder}${file}.png`);
    await page.getByRole('button', { name: 'Bring everything back' }).click();
    await expect(page.getByText('Everything is back')).toBeVisible();
    await expectSaved(page, 'picks', PICKS);
    await expectSaved(page, 'reactions', Object.fromEntries(LIKES.map((id) => [id, 'like'])));
    const people = (await readSaved(page, 'people')) as Saved[];
    const photos = new Map((await savedPhotos(page)).map((p) => [p.id, p]));
    if (file === 'demo') {
      expect(people.map((p) => p.name)).toEqual(['', 'Alex']);
      expect(people.map((p) => photos.get(p.photoId!)?.type)).toEqual(['image/svg+xml', 'image/svg+xml']);
      return;
    }
    await expectSaved(page, 'activePersonId', people.at(-1)!.id);
    const wanted = PEOPLE.slice(0, file);
    expect(people.map(({ name, relationship, style }) => ({ name, relationship, style }))).toEqual(wanted.map(({ name, relationship, style }) => ({ name, relationship, style })));
    for (const [i, { colour, size, name }] of wanted.entries()) {
      const photo = photos.get(people[i]!.photoId ?? '');
      if (!colour) {
        expect(photo).toBeUndefined();
        continue;
      }
      // The whole photo of this person and nothing else: every place has its colour.
      const wrong = photo!.all.filter((c) => c.some((v, k) => Math.abs(v - colour[k]!) > 12));
      expect(wrong, name).toEqual([]);
      expect(photo!.width / photo!.height).toBeCloseTo(size[0] / size[1], 1);
    }
  });
