import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSaved } from './helpers';

const COAT = 'Brown jacket, white T-shirt, jeans, €444.80';
const DRESS = 'Blue dress, beige ballerinas, €465';
const slide = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const next = (page: Page) => page.getByRole('region', { name: 'Outfits, swipe up for the next one' }).evaluate((el) => el.scrollBy({ top: el.clientHeight, behavior: 'instant' }));

test.beforeEach(({ page }) => page.goto('./?stub=fast'));

test('a tap on an item opens the list with that item highlighted', async ({ page }) => {
  const tag = slide(page, COAT).getByRole('button', { name: 'White basic Aaron t-shirt, €39.90. Show items' });
  await tag.click();
  const sheet = page.getByRole('dialog', { name: 'In this outfit' });
  await expect(sheet).toContainText('€444.80');
  await expect(sheet.getByRole('listitem')).toHaveCount(4);
  await expect(sheet.locator('[aria-current=true]')).toHaveText(/White basic Aaron t-shirt/);

  // The sheet keeps the focus and gives it back.
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest('dialog'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(tag).toBeFocused();
});

for (const [width, height] of [[390, 664], [390, 844], [320, 568]] as const)
  test(`no price on a photo is cut off, and each can be tapped at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const looks = page.getByRole('region', { name: /€/ });
    await expect(looks).toHaveCount(5);
    for (const look of await looks.all()) {
      await look.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
      for (const tag of await look.getByRole('button', { name: /\. Show items$/ }).all()) {
        const seen = await tag.evaluate((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          const onTop = document.elementFromPoint(left + (right - left) * 0.75, (top + bottom) / 2) === el;
          return { whole: left >= 0 && right <= innerWidth, onTop };
        });
        expect(seen, (await tag.getAttribute('aria-label'))!).toEqual({ whole: true, onTop: true });
      }
    }
  });

test('the items rise from the bottom without a jump, and no button is framed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    const frames: { top: number; scrolled: number }[] = [];
    Object.assign(window, { frames });
    const look = () => {
      const dialog = document.querySelector('dialog');
      if (dialog) frames.push({ top: dialog.firstElementChild!.getBoundingClientRect().top, scrolled: dialog.scrollTop });
      requestAnimationFrame(look);
    };
    look();
  });
  await slide(page, COAT).getByRole('button', { name: 'Moonstar Gym Classic Hi White, €185. Show items' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeFocused();
  await sheet.evaluate((d) => Promise.all(d.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  const frames = await page.evaluate(() => (window as unknown as { frames: { top: number; scrolled: number }[] }).frames);
  expect(frames.map((f) => f.scrolled).filter((n) => n !== 0)).toEqual([]);
  expect(frames[0]!.top).toBeGreaterThan(frames.at(-1)!.top + 50);
  const tops = frames.map((f) => f.top);
  expect(tops).toEqual(tops.toSorted((a, b) => b - a));
});

test('a tap outside closes the items', async ({ page }) => {
  await slide(page, COAT).getByRole('button', { name: '4 items' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.locator('[aria-current=true]')).toHaveCount(0);
  await page.mouse.click(195, 100);
  await expect(sheet).toBeHidden();
});

test('dislike moves on, clears a like, and the outfit comes last next time', async ({ page }) => {
  const like = slide(page, COAT).getByRole('button', { name: 'Show more like this' });
  const dislike = slide(page, COAT).getByRole('button', { name: 'Show less like this' });
  await like.click();
  await expect(like).toHaveAttribute('aria-pressed', 'true');
  await dislike.click();
  await expect(slide(page, DRESS)).toBeInViewport({ ratio: 0.9 });
  await expect(like).toHaveAttribute('aria-pressed', 'false');
  await expect(dislike).toHaveAttribute('aria-pressed', 'true');
  await expectSaved(page, 'reactions', { 'look-jacket': 'dislike' });
  await page.reload();
  await expect(slide(page, DRESS)).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole('region', { name: /€/ }).last()).toHaveAccessibleName(COAT);
});

test('feed follows the chosen person', async ({ page }) => {
  await expect(page.getByRole('region', { name: /€/ })).toHaveCount(5);
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  await page.getByRole('button', { name: /Alex/ }).click();
  await expect(page.getByRole('region', { name: /€/ })).toHaveCount(2);
  await expect(slide(page, 'Green shirt, grey trousers, sneakers, €379.80')).toBeAttached();
});

test('try-on takes the outfit on the screen, and Back returns to it', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Try-on 4 clothes picked' })).toBeVisible();
  await next(page);
  await page.getByRole('button', { name: 'Try-on 2 clothes picked' }).click();
  await expect(page).toHaveURL(/#\/try-on$/);
  await expectSaved(page, 'picks', ['rj-gabin-dress', 'rj-nicoise-ballerinas']);
  await expect(page.getByRole('img', { name: 'GABIN dress' })).toBeVisible();
  await expect(page.getByText('Your picks were replaced')).toBeHidden();
  await page.goBack();
  await expect(slide(page, DRESS)).toBeInViewport({ ratio: 0.9 });
});

test('replaced picks can be brought back', async ({ page }) => {
  await page.getByRole('button', { name: 'Try-on 4 clothes picked' }).click();
  await page.goBack();
  await next(page);
  await page.getByRole('button', { name: 'Try-on 2 clothes picked' }).click();
  await expect(page.getByText('Your picks were replaced')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expectSaved(page, 'picks', ['tm-daniel-jacket', 'tm-aaron-white', 'tm-david-jeans', 'rh-gym-hi-white']);
});

test('the shop button leads to the product in its shop', async ({ page }) => {
  await slide(page, COAT).getByRole('button', { name: '4 items' }).click();
  const link = page.getByRole('link', { name: 'View in shop: Classic blue straight David jeans' });
  await expect(link).toHaveAttribute('href', 'https://thinkingmu.com/en/products/tusa-denim-david-pants');
  await expect(link).toHaveAttribute('target', '_blank');
});

test('the feed has no text box, asking lives in the chat', async ({ page }) => {
  await expect(slide(page, COAT)).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('without a connection there is a retry that works', async ({ page }) => {
  await page.goto('./?stub=offline');
  await expect(page.getByRole('alert')).toContainText('Something went wrong.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();
  // The rest of the page still works.
  await expect(page.getByRole('button', { name: 'Styling for, account' })).toBeVisible();
});

test('no accessibility problems, also with the sheet and the menu open', async ({ page }) => {
  await expect(slide(page, COAT)).toBeVisible();
  const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]!.html}`);
  expect(await problems()).toEqual([]);
  await page.getByRole('button', { name: 'Styling for, account' }).click();
  expect(await problems()).toEqual([]);
  await page.keyboard.press('Escape');
  await slide(page, COAT).getByRole('button', { name: '4 items' }).click();
  await page.getByRole('dialog').evaluate((d) => Promise.all(d.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  expect(await problems()).toEqual([]);
});

test('nothing is cut off at 320 px, also with long texts', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?stub=fast&lang=en-XA');
  await expect(page.getByRole('region', { name: /€/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('on a low screen the sheet scrolls to the item, its cross stays', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  // Try-on lies over the left half of this button, the tap goes to the shoe.
  await slide(page, COAT).getByRole('button', { name: 'Moonstar Gym Classic Hi White, €185. Show items' }).click({ position: { x: 90, y: 22 } });
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('listitem').last()).toBeInViewport({ ratio: 0.9 });
  await expect(sheet.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
});
