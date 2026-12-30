import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const PAGES = ['/', '/chat', '/chat/current', '/catalog', '/catalog/outfit', '/try-on', '/try-on/result', '/profile', '/profile?tab=liked', '/profile?tab=data', '/profile/alex', '/profile/new', '/card', '/restore'];

test.use({ actionTimeout: 4000 });

/** Fills the app through its screens: a like, a conversation with an outfit, picks and a result. */
async function fill(page: Page) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('./?stub=fast');
  await page.getByRole('button', { name: 'Show more like this' }).first().click();
  await page.goto('./?stub=fast#/chat');
  await page.getByRole('button', { name: /^Job interview/ }).click();
  await page.getByRole('button', { name: 'Put an outfit together' }).click();
  await page.getByRole('button', { name: 'Try on' }).click();
  await page.getByRole('button', { name: 'Try it on' }).click();
  await expect(page).toHaveURL(/#\/try-on\/result$/);
  await expect(page.getByTestId('total')).toBeVisible();
  await page.goto('./?stub=fast#/profile?tab=data');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save my card' }).click();
  return { name: 'card.png', mimeType: 'image/png', buffer: readFileSync(await (await download).path()) };
}

async function open(page: Page, path: string, card: Awaited<ReturnType<typeof fill>>, lang = 'en-XA') {
  await page.goto(`./?stub=fast&lang=${lang}#${path === '/restore' ? '/profile?tab=data' : path}`);
  if (path === '/restore') {
    // The page opens only with a card that was just read.
    await page.locator('main input[type=file]').setInputFiles(card);
    await expect(page).toHaveURL(/#\/restore$/);
  }
  await expect.poll(() => new URL(page.url()).hash).toBe(`#${path}`);
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('main').locator('.motion-safe\\:animate-spin, .animate-draw, .skeleton')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
}

/** Things beyond the edge of the screen, words that are cut off without an ellipsis, controls too small for a finger. */
const problems = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const name = (e: Element) => `<${e.tagName.toLowerCase()}> ${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}`;
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) found.push(`the page is ${document.documentElement.scrollWidth} wide`);
    // On a phone the browser hides its own bars when the page scrolls, and everything at the bottom trembles.
    const { scrollHeight } = document.documentElement;
    if (scrollHeight > innerHeight) found.push(`the page itself scrolls: ${scrollHeight} of ${innerHeight}`);
    const scrolls = (e: Element | null): boolean => !!e && (/(auto|scroll)/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement));
    for (const e of document.querySelectorAll('body *')) {
      if (!(e instanceof HTMLElement) || !e.checkVisibility({ visibilityProperty: true })) continue;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      if (r.width <= 1 || r.height <= 1) continue; // only for screen readers
      const words = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      if (/(auto|scroll)/.test(s.overflowY) && e.scrollWidth > e.clientWidth && s.overflowX === 'hidden') found.push(`${e.scrollWidth} wide inside: ${name(e)}`);
      if (words && (r.left < -0.5 || r.right > width + 0.5) && !scrolls(e.parentElement)) found.push(`beyond the edge: ${name(e)}`);
      if (words && e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline' && s.textOverflow !== 'ellipsis' && !scrolls(e)) found.push(`cut off: ${name(e)}`);
      if (e.matches('a, button, select, input:not([type=file]), textarea') && (r.height < 43.5 || r.width < 43.5)) {
        // A label around a small field counts as a part of it.
        const label = e.closest('label')?.getBoundingClientRect();
        if (!label || label.height < 43.5) found.push(`small, ${Math.round(r.width)}x${Math.round(r.height)}: ${name(e)}`);
      }
    }
    return found;
  });

for (const width of [320, 390])
  test(`every page with long texts at ${width} px`, async ({ page }) => {
    test.setTimeout(60_000);
    const card = await fill(page);
    await page.setViewportSize({ width, height: 640 });
    const all: string[] = [];
    for (const path of PAGES) {
      await open(page, path, card);
      all.push(...(await problems(page)).map((p) => `${path}: ${p}`));
      const { violations } = await new AxeBuilder({ page }).analyze();
      all.push(...violations.flatMap((v) => v.nodes.map((n) => `${path}: ${v.id} ${n.html.slice(0, 160)}`)));
    }
    expect(all).toEqual([]);
  });

test('on a computer the pages stand in the middle', async ({ page }) => {
  test.setTimeout(60_000);
  const card = await fill(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const all: string[] = [];
  for (const path of PAGES) {
    await open(page, path, card, 'en');
    all.push(...(await problems(page)).map((p) => `${path}: ${p}`));
    const box = await page.getByRole('main').boundingBox();
    if (!box) {
      const look = () => page.evaluate(() => `${location.hash} ${[...document.querySelectorAll('main')].map((m) => JSON.stringify(m.getBoundingClientRect()) + m.outerHTML.slice(0, 700)).join('##')} ALL ${document.body.innerText.slice(0, 200)}`);
      const first = await look();
      await page.waitForTimeout(1000);
      throw new Error(`${path}: main has no box. ${first} LATER ${await look()} BOX ${JSON.stringify(await page.getByRole('main').boundingBox())}`);
    }
    const { x, width } = box;
    if (Math.abs(x + width / 2 - 640) > 8) all.push(`${path}: the middle is at ${x + width / 2}`);
    if (path !== '/' && width > (path.startsWith('/catalog') ? 1080 : 600)) all.push(`${path}: ${width} wide`);
  }
  expect(all).toEqual([]);
});
