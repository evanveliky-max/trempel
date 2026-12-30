import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { OpenPicture } from './OpenPicture';
import { Sheet } from './Sheet';

// A Response of Node cannot read a Blob of jsdom, so the answer is made by hand.
const picture = new Blob(['jpeg'], { type: 'image/jpeg' });
beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => picture }))));
afterEach(() => vi.unstubAllGlobals());

const open = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Open picture: Coat' }));
  return screen.getByRole('dialog', { name: 'Coat' });
};

test('a tap opens the picture with its title, Back closes it', async () => {
  render(<OpenPicture src="coat.jpg" title="Coat" />);
  const viewer = await open();
  expect(viewer.querySelector('img')).toHaveAttribute('src', 'coat.jpg');
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('the zoom button zooms in, then shows the whole picture again', async () => {
  render(<OpenPicture src="coat.jpg" title="Coat" />);
  const img = (await open()).querySelector('img')!;
  expect(img.style.transform).toContain('scale(1)');
  await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
  expect(img.style.transform).toContain('scale(2)');
  await userEvent.click(screen.getByRole('button', { name: 'Show the whole picture' }));
  expect(img.style.transform).toContain('scale(1)');
});

test('share gives the picture to the share menu once it is ready', async () => {
  const share = vi.fn(async () => {});
  Object.assign(navigator, { canShare: () => true, share });
  render(<OpenPicture src="coat.jpg" title="Coat" />);
  await open();
  const button = screen.getByRole('button', { name: 'Share picture' });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  expect(fetch).toHaveBeenCalledWith('coat.jpg');
  expect(share).toHaveBeenCalledWith({ files: [expect.objectContaining({ name: 'trempel-picture.jpg', type: 'image/jpeg' })] });
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

test('a picture that cannot be fetched cannot be shared', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
  render(<OpenPicture src="coat.jpg" title="Coat" />);
  await open();
  await waitFor(() => expect(fetch).toHaveBeenCalled());
  expect(screen.getByRole('button', { name: 'Share picture' })).toBeDisabled();
});

test('Escape over a sheet closes only the picture', async () => {
  const closeSheet = vi.fn();
  render(
    <Sheet open title="Items" onClose={closeSheet}>
      <OpenPicture src="coat.jpg" title="Coat" />
    </Sheet>,
  );
  const viewer = await open();
  fireEvent(viewer, new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog', { name: 'Coat' })).toBeNull();
  expect(closeSheet).not.toHaveBeenCalled();
});
