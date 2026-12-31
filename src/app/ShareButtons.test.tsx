import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Product } from '../domain/types';
import { Toaster } from '../ui/Toast';
import { ShareButtons } from './ShareButtons';

const jeans: Product = {
  id: 'jeans',
  name: 'David jeans',
  shopName: 'Thinking MU',
  shopUrl: 'https://thinkingmu.com/jeans',
  priceCents: 8990,
  category: 'bottoms',
  color: 'blue',
  audiences: [],
  seasons: [],
  image: { url: '', ratio: 1 },
};

afterEach(() => {
  vi.unstubAllGlobals();
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

test('Copy links copies the items with their links and says so', async () => {
  const writeText = vi.fn(() => Promise.resolve());
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { clipboard: { writeText } }));
  render(
    <>
      <Toaster />
      <ShareButtons title="Look" products={[jeans]} photoUrl={undefined} />
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Copy links' }));
  expect(await screen.findByText('Links copied')).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Look\n\nThinking MU · David jeans · €89.90\nhttps:\/\/thinkingmu.com\/jeans\n\nTotal €89.90\nhttp/));
});

test('a refused copy is told', async () => {
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { clipboard: { writeText: () => Promise.reject(new Error('no')) } }));
  render(
    <>
      <Toaster />
      <ShareButtons title="Look" products={[jeans]} photoUrl={undefined} />
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Copy links' }));
  expect(await screen.findByText('The links couldn’t be copied.')).toBeVisible();
});

test('without a photo there is nothing to share, only links to copy', () => {
  render(<ShareButtons title="Look" products={[jeans]} photoUrl={undefined} />);
  expect(screen.queryByRole('button', { name: 'Share photo' })).toBeNull();
});

test('Share photo waits for the photo, then hands it to the share menu', async () => {
  const share = vi.fn(() => Promise.resolve());
  Object.assign(navigator, { canShare: () => true, share });
  let give: (r: Response) => void = () => {};
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((ok) => (give = ok))));
  const { rerender } = render(<ShareButtons title="Look" products={[jeans]} photoUrl={null} />);
  expect(screen.getByRole('button', { name: 'Share photo' })).toBeDisabled();
  rerender(<ShareButtons title="Look" products={[jeans]} photoUrl="blob:after" />);
  expect(fetch).toHaveBeenCalledWith('blob:after');
  expect(screen.getByRole('button', { name: 'Share photo' })).toBeDisabled();
  give({ ok: true, blob: () => Promise.resolve(new Blob(['x'], { type: 'image/jpeg' })) } as Response);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Share photo' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Share photo' }));
  await waitFor(() => expect(share).toHaveBeenCalledOnce());
  const [{ files }] = share.mock.calls[0] as unknown as [{ files: File[] }];
  expect(files[0]!.name).toBe('trempel-outfit.jpg');
  expect(files[0]!.type).toBe('image/jpeg');
});
