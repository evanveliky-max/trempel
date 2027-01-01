import { afterEach, expect, test, vi } from 'vitest';
import { sharePhoto } from './sharePhoto';

const photo = new File(['x'], 'trempel-outfit.jpg', { type: 'image/jpeg' });
afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

test('opens the share menu with the photo where the phone can share files', async () => {
  const share = vi.fn(() => Promise.resolve());
  Object.assign(navigator, { canShare: () => true, share });
  expect(await sharePhoto(photo)).toBe('shared');
  expect(share).toHaveBeenCalledWith({ files: [photo] });
});

test('closing the menu is not an error', async () => {
  Object.assign(navigator, { canShare: () => true, share: () => Promise.reject(new DOMException('', 'AbortError')) });
  expect(await sharePhoto(photo)).toBe('cancelled');
});

test('without a share menu the photo is downloaded', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  expect(await sharePhoto(photo)).toBe('downloaded');
  expect(click).toHaveBeenCalledOnce();
});
