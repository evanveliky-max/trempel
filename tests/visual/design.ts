import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const dir = join(import.meta.dirname, '../../design/reference');

type Mask = Pick<Locator, 'boundingBox'>;

/** The QR code on a picture of the card: the design holds other data. */
export const codeOf = (card: Locator): Mask => ({
  boundingBox: async () => {
    const { x, y, width } = (await card.boundingBox())!;
    const s = width / 330;
    return { x: x + 31 * s, y: y + 371 * s, width: 130 * s, height: 130 * s };
  },
});

/**
 * Compares the page with its approved picture (design/reference/<name>.png).
 * With UPDATE_REFERENCE=1 it takes a new picture instead: look at it before you commit it.
 * Masked places are painted the same colour in both pictures, so only the rest counts.
 */
export async function expectMatchesDesign(
  page: Page,
  reference: string,
  { mask = [], maxDiffRatio = 0.005 }: { mask?: Mask[]; maxDiffRatio?: number } = {},
): Promise<void> {
  const want = PNG.sync.read(readFileSync(join(dir, `${reference}.png`)));
  await page.setViewportSize({ width: want.width, height: want.height });
  await page.evaluate(() => document.fonts.ready);
  // A click may have scrolled the page while the window was smaller.
  await page.getByRole('main').evaluateAll((all) => all.forEach((main) => (main.parentElement!.parentElement!.scrollTop = 0)));
  await page.waitForLoadState('networkidle');
  // Photos of the shops come from their sites. Those further down load only when they are near.
  await page.waitForFunction(() => [...document.images].every((i) => i.complete || i.loading === 'lazy'));
  const buffer = await page.screenshot({ animations: 'disabled' });
  if (process.env.UPDATE_REFERENCE) return writeFileSync(join(dir, `${reference}.png`), buffer);
  const got = PNG.sync.read(buffer);
  expect({ width: got.width, height: got.height }).toEqual({ width: want.width, height: want.height });

  for (const m of mask) {
    const box = await m.boundingBox();
    if (!box) throw new Error(`Nothing to mask: ${m}`);
    for (const png of [got, want]) paint(png, box);
  }

  const diff = new PNG({ width: want.width, height: want.height });
  const pixels = pixelmatch(want.data, got.data, diff.data, want.width, want.height, { threshold: 0.1 });
  const ratio = pixels / (want.width * want.height);
  await test.info().attach(`${reference}-got`, { body: buffer, contentType: 'image/png' });
  await test.info().attach(`${reference}-diff`, { body: PNG.sync.write(diff), contentType: 'image/png' });
  if (process.env.SHOW_DIFF) console.log(`${reference}: ${(ratio * 100).toFixed(2)}% differs`);
  expect(ratio, `${reference} differs from its picture`).toBeLessThanOrEqual(maxDiffRatio);
}

function paint(png: PNG, box: { x: number; y: number; width: number; height: number }) {
  const x1 = Math.min(png.width, Math.ceil(box.x + box.width));
  const y1 = Math.min(png.height, Math.ceil(box.y + box.height));
  for (let y = Math.max(0, Math.floor(box.y)); y < y1; y++)
    for (let x = Math.max(0, Math.floor(box.x)); x < x1; x++) png.data.set([255, 0, 255, 255], (y * png.width + x) * 4);
}
