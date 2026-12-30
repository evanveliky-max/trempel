import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ApiContext } from '../../api/client';
import type { TrempelApi } from '../../api/contract';
import { createStubApi } from '../../api/stub';
import { routes } from '../../app/router';
import { emptyData } from '../../state/demo';
import { useApp } from '../../state/store';

const stub = createStubApi({ delayMs: 0, fail: 'none' });
beforeEach(() => useApp.setState(emptyData()));

function open(getFeed: TrempelApi['getFeed']) {
  const router = createMemoryRouter(routes);
  render(
    <ApiContext value={{ ...stub, getFeed }}>
      <RouterProvider router={router} />
    </ApiContext>,
  );
  return router;
}

test('asks for the collections of the chosen person, disliked outfits known', async () => {
  useApp.setState({ reactions: { a: 'dislike', b: 'like' } });
  const getFeed = vi.fn(stub.getFeed);
  open(getFeed);
  await screen.findByRole('region', { name: /€444.80/ });
  expect(getFeed).toHaveBeenLastCalledWith({ locale: 'en', audience: null, dislikedIds: ['a'] }, expect.any(AbortSignal));
  const you = useApp.getState().people[0]!;
  act(() => useApp.getState().updatePerson('you', { style: { ...you.style, shoppingFor: 'women' } }));
  await waitFor(() => expect(getFeed).toHaveBeenLastCalledWith(expect.objectContaining({ audience: 'women' }), expect.anything()));
});

test('a late answer for the previous person is ignored', async () => {
  const answers: ((v: Awaited<ReturnType<TrempelApi['getFeed']>>) => void)[] = [];
  const all = await stub.getFeed({ locale: 'en', audience: null, dislikedIds: [] });
  open(() => new Promise((ok) => answers.push(ok)));
  await waitFor(() => expect(answers).toHaveLength(1));
  const you = useApp.getState().people[0]!;
  act(() => useApp.getState().updatePerson('you', { style: { ...you.style, shoppingFor: 'women' } }));
  await waitFor(() => expect(answers).toHaveLength(2));
  await act(async () => answers[1]!(all.filter((o) => o.id === 'look-dress')));
  await act(async () => answers[0]!(all));
  expect(screen.getAllByRole('region', { name: /€/ })).toHaveLength(1);
});

test('Try again loads the feed after a failure', async () => {
  const getFeed = vi.fn(stub.getFeed).mockRejectedValueOnce(new Error('offline'));
  open(getFeed);
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('region', { name: /€444.80/ })).toBeInTheDocument();
});

test('no outfits: says so and offers no try-on', async () => {
  open(async () => []);
  expect(await screen.findByText('No outfits here yet.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Try-on/ })).toBeNull();
});

test('the question goes to the chat, an empty one only opens it', async () => {
  const router = open(stub.getFeed);
  await userEvent.click(await screen.findByRole('button', { name: 'Open the chat' }));
  await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/chat' }));
  await act(() => router.navigate('/'));
  await userEvent.type(await screen.findByRole('textbox'), '  Warm outfit {Enter}');
  await waitFor(() => expect(router.state.location.pathname).toBe('/chat/current'));
  expect(useApp.getState().thread!.messages[0]).toMatchObject({ kind: 'user', text: 'Warm outfit' });
});
