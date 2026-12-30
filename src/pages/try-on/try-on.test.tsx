import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../../api/client';
import type { TrempelApi } from '../../api/contract';
import { createStubApi } from '../../api/stub';
import { routes } from '../../app/router';
import { demoData } from '../../state/demo';
import { useApp } from '../../state/store';
import { startThreadFromProducts } from '../../state/thread';

const stub = createStubApi({ delayMs: 0, fail: 'none', compose: async () => new Blob(['made'], { type: 'image/png' }) });
const PICKS = ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'];

beforeEach(async () => useApp.setState({ ...(await demoData()), picks: PICKS }));

async function open(change: Partial<TrempelApi> = {}) {
  const router = createMemoryRouter(routes, { initialEntries: ['/try-on'] });
  render(
    <ApiContext value={{ ...stub, ...change }}>
      <RouterProvider router={router} />
    </ApiContext>,
  );
  await screen.findByRole('img', { name: 'JACQUES Jacket' });
  return router;
}
const generate = () => userEvent.click(screen.getByRole('button', { name: 'Try it on' }));

test('only createTryOn receives the photo', async () => {
  const spies = Object.fromEntries(Object.entries(stub).map(([name, fn]) => [name, vi.fn(fn as never)])) as unknown as Record<keyof TrempelApi, ReturnType<typeof vi.fn>>;
  const router = await open(spies as never);
  const { photoId } = useApp.getState().people[0]!;
  await generate();
  await waitFor(() => expect(router.state.location.pathname).toBe('/try-on/result'));
  expect(spies.createTryOn).toHaveBeenCalledTimes(1);
  expect(spies.createTryOn.mock.calls[0]![0].photo).toBeInstanceOf(Blob);
  for (const [name, spy] of Object.entries(spies)) {
    if (name === 'createTryOn') continue;
    for (const [question] of spy.mock.calls) {
      expect(Object.values(question as object).some((v) => v instanceof Blob)).toBe(false);
      expect(JSON.stringify(question)).not.toContain(photoId);
    }
  }
});

test('error keeps photo and clothes, Try again works', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const router = await open({ createTryOn: vi.fn(stub.createTryOn).mockRejectedValueOnce(new Error('no')) });
  await generate();
  expect(await screen.findByRole('alert')).toHaveTextContent('The try-on wasn’t created. Your photo and clothes are still here.');
  expect(screen.getByRole('heading', { name: '4 pieces' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/try-on/result'));
});

test('another person or other clothes take the error away', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  await open({ createTryOn: () => Promise.reject(new Error('no')) });
  await generate();
  await screen.findByRole('alert');
  await userEvent.click(screen.getByRole('button', { name: 'Styling for, account' }));
  await userEvent.click(screen.getByRole('button', { name: /Alex/ }));
  expect(screen.queryByRole('alert')).toBeNull();
  await generate();
  await screen.findByRole('alert');
  await userEvent.click(screen.getByRole('button', { name: 'Remove: JACQUES Jacket' }));
  expect(screen.queryByRole('alert')).toBeNull();
});

test('removing clothes asks the backend for nothing', async () => {
  const getByIds = vi.fn(stub.getByIds);
  await open({ getByIds });
  await userEvent.click(screen.getByRole('button', { name: 'Remove: JACQUES Jacket' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remove: Fitted white Katha shirt' }));
  expect(screen.getByTestId('total')).toHaveTextContent('€43');
  expect(getByIds).toHaveBeenCalledTimes(1);
  // Undo of replaced picks can bring in something new.
  act(() => useApp.setState({ picks: ['red-wrap-dress'] }));
  expect(await screen.findByRole('button', { name: /^Remove: Red/ })).toBeVisible();
});

test('the result knows whether these clothes are the outfit of the chat', async () => {
  const { products } = await stub.getByIds({ locale: 'en', productIds: PICKS, outfitIds: [] });
  startThreadFromProducts(products);
  await open();
  await generate();
  await waitFor(() => expect(useApp.getState().result).toMatchObject({ personId: 'you', fromChat: true, productIds: PICKS }));
});

test('one piece less and it is not the outfit of the chat', async () => {
  const { products } = await stub.getByIds({ locale: 'en', productIds: PICKS, outfitIds: [] });
  startThreadFromProducts(products);
  await open();
  await userEvent.click(screen.getByRole('button', { name: 'Remove: JACQUES Jacket' }));
  await generate();
  await waitFor(() => expect(useApp.getState().result).toMatchObject({ fromChat: false, productIds: PICKS.slice(1) }));
});
