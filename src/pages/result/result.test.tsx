import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../../api/client';
import type { TrempelApi } from '../../api/contract';
import { createStubApi } from '../../api/stub';
import { routes } from '../../app/router';
import type { TryOnResult } from '../../state/appData';
import { demoData } from '../../state/demo';
import { useApp } from '../../state/store';
import { currentOutfit, startThreadFromProducts } from '../../state/thread';
import { putPhoto } from '../../storage/photos';

const stub = createStubApi({ delayMs: 0, fail: 'none', compose: async () => new Blob(['made'], { type: 'image/png' }) });
const CLOTHES = ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'];
const products = async (productIds: string[]) => (await stub.getByIds({ locale: 'en', productIds, outfitIds: [] })).products;
const app = () => useApp.getState();

beforeEach(async () => useApp.setState({ ...(await demoData()), picks: CLOTHES, thread: null }));

async function open(result: Partial<TryOnResult> = {}, change: Partial<TrempelApi> = {}) {
  const beforeId = app().people[0]!.photoId!;
  const imageId = await putPhoto(new Blob(['first'], { type: 'image/png' }));
  useApp.setState({ result: { beforeId, imageId, productIds: CLOTHES, personId: 'you', fromChat: false, ...result } });
  const router = createMemoryRouter(routes, { initialEntries: ['/try-on/result'] });
  render(
    <ApiContext value={{ ...stub, ...change }}>
      <RouterProvider router={router} />
    </ApiContext>,
  );
  await screen.findByTestId('total');
  return router;
}
const option = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) });

test.each([
  ['you', 'On you'],
  ['alex', 'On Alex'],
  [null, 'Try-on'],
  ['somebody-removed', 'Try-on'],
])('the title for %s is %s', async (personId, title) => {
  await open({ personId });
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
});

test('another product: new picture, new total, same person and photo', async () => {
  const createTryOn = vi.fn(stub.createTryOn);
  await open({}, { createTryOn });
  const old = app().result!;
  expect(screen.getByTestId('total')).toHaveTextContent('€844.90');
  expect(await option('Wide-leg navy cold wool Pat trousers')).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(await option('Classic blue wide leg Hedda jeans'));
  await waitFor(() => expect(screen.getByTestId('total')).toHaveTextContent('€814.90'));
  expect(await option('Classic blue wide leg Hedda jeans')).toHaveAttribute('aria-pressed', 'true');
  const productIds = ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-hedda-jeans', 'rj-brooklin-loafers'];
  expect(createTryOn.mock.calls[0]![0].productIds).toEqual(productIds);
  expect(app().result).toEqual({ ...old, productIds, imageId: expect.any(String) });
  expect(app().result!.imageId).not.toBe(old.imageId);
  // The try-on page shows the same clothes.
  expect(app().picks).toEqual(productIds);
});

test('the options keep their places after a change', async () => {
  await open();
  await option('Wide-leg navy cold wool Pat trousers');
  const names = () => within(screen.getByRole('group', { name: 'Other trousers' })).getAllByRole('button').map((b) => b.textContent);
  const before = names();
  await userEvent.click(await option('JERRY Pants'));
  await waitFor(() => expect(screen.getByTestId('total')).toHaveTextContent('€834.90'));
  expect(names()).toEqual(before);
});

test('clothes without trousers offer something else', async () => {
  await open({ productIds: ['red-wrap-dress', 'black-boots'] });
  await screen.findByRole('group', { name: /^Other (dresses|shoes)$/ });
});

test('if the change fails, the old picture stays and a message says so', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  await open({}, { createTryOn: () => Promise.reject(new Error('no')) });
  const old = app().result;
  await userEvent.click(await option('Classic blue wide leg Hedda jeans'));
  expect(await screen.findByText('The new picture wasn’t created. This is still the old one.')).toBeVisible();
  expect(app().result).toBe(old);
  expect(app().picks).toEqual(CLOTHES);
  expect(await option('Wide-leg navy cold wool Pat trousers')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByTestId('total')).toHaveTextContent('€844.90');
});

test('Change in chat opens a conversation about these clothes', async () => {
  const router = await open();
  await userEvent.click(screen.getByRole('button', { name: 'Change in chat' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/chat/current'));
  expect(currentOutfit(app().thread)!.products.map((p) => p.id)).toEqual(CLOTHES);
});

test('an outfit from the chat changes there too, and its conversation goes on', async () => {
  startThreadFromProducts(await products(CLOTHES));
  const { id } = app().thread!.messages[0]!;
  const router = await open({ fromChat: true });
  await userEvent.click(await option('Classic blue wide leg Hedda jeans'));
  await waitFor(() => expect(screen.getByTestId('total')).toHaveTextContent('€814.90'));
  expect(app().thread!.messages.map((m) => m.id)).toEqual([id]);
  expect(currentOutfit(app().thread)!.products.map((p) => p.id)).toContain('tm-hedda-jeans');
  await userEvent.click(screen.getByRole('button', { name: 'View items' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/catalog/outfit'));
});

test('View items shows a list if the outfit is not the one of the chat', async () => {
  const router = await open();
  await userEvent.click(screen.getByRole('button', { name: 'View items' }));
  const sheet = await screen.findByRole('dialog', { name: 'In this outfit' });
  expect(within(sheet).getAllByRole('listitem')).toHaveLength(4);
  expect(router.state.location.pathname).toBe('/try-on/result');
});

test('View items shows the list too if the chat has moved on to another outfit', async () => {
  startThreadFromProducts(await products(['green-coat', 'black-boots']));
  await open({ fromChat: true });
  await userEvent.click(screen.getByRole('button', { name: 'View items' }));
  expect(await screen.findByRole('dialog', { name: 'In this outfit' })).toBeVisible();
  expect(currentOutfit(app().thread)!.products.map((p) => p.id)).toEqual(['green-coat', 'black-boots']);
});

test('of two quick choices the last one counts, and the first choice again stops the work', async () => {
  const slow = createStubApi({ delayMs: 0, tryOnMs: 150, fail: 'none', compose: async () => new Blob(['made'], { type: 'image/png' }) });
  await open({}, { createTryOn: slow.createTryOn });
  const old = app().result;
  await userEvent.click(await option('Classic blue wide leg Hedda jeans'));
  expect(await option('Classic blue wide leg Hedda jeans')).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(await option('Wide-leg navy cold wool Pat trousers'));
  await new Promise((r) => setTimeout(r, 250));
  expect(app().result).toBe(old);
  await userEvent.click(await option('Classic blue wide leg Hedda jeans'));
  await userEvent.click(await option('JERRY Pants'));
  await waitFor(() => expect(screen.getByTestId('total')).toHaveTextContent('€834.90'));
  await new Promise((r) => setTimeout(r, 250));
  expect(app().result!.productIds).toContain('rj-jerry-pants');
  expect(app().picks).toEqual(['rj-jacques-jacket', 'tm-katha-shirt', 'rj-jerry-pants', 'rj-brooklin-loafers']);
});

test('the photo can be shared and the links copied, once: the list of the items has no second pair', async () => {
  const writeText = vi.fn(() => Promise.resolve());
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { clipboard: { writeText } }));
  try {
    await open();
    expect(screen.getByRole('button', { name: 'Share photo' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Copy links' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^My outfit on Trempel\n\nRouje · JACQUES Jacket · €315\nhttps:/));
    await userEvent.click(screen.getByRole('button', { name: 'View items' }));
    const sheet = screen.getByRole('dialog', { name: 'In this outfit' });
    expect(within(sheet).queryByRole('button', { name: 'Copy links' })).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});
