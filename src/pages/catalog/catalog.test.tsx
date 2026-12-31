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
import { resetCatalog } from './catalogState';

const stub = createStubApi({ delayMs: 0, fail: 'none' });
type Search = TrempelApi['searchProducts'];
type Answer = Awaited<ReturnType<Search>>;

beforeEach(() => {
  useApp.setState(emptyData());
  resetCatalog();
});

function open(searchProducts: Search) {
  render(
    <ApiContext value={{ ...stub, searchProducts }}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/catalog'] })} />
    </ApiContext>,
  );
}
const cards = () => screen.queryAllByRole('article').map((a) => a.getAttribute('aria-label'));

test('typing asks once, after a pause; the search button asks at once', async () => {
  const search = vi.fn<Search>(stub.searchProducts);
  open(search);
  await waitFor(() => expect(cards()).toHaveLength(41));
  search.mockClear();
  await userEvent.type(screen.getByRole('searchbox'), 'jacques');
  expect(search).not.toHaveBeenCalled();
  await waitFor(() => expect(cards()).toEqual(['JACQUES Jacket']));
  expect(search).toHaveBeenCalledTimes(1);
  await userEvent.type(screen.getByRole('searchbox'), 'x{Enter}');
  await waitFor(() => expect(search).toHaveBeenCalledTimes(2), { timeout: 100 });
});

test('a late answer of an old search is ignored', async () => {
  const waiting: { text: string; answer(v: Answer): void }[] = [];
  open((q) => (q.text ? new Promise((answer) => waiting.push({ text: q.text, answer })) : stub.searchProducts(q)));
  await waitFor(() => expect(cards()).toHaveLength(41));
  await userEvent.type(screen.getByRole('searchbox'), 'b{Enter}');
  await userEvent.type(screen.getByRole('searchbox'), 'jacques{Enter}');
  await waitFor(() => expect(waiting.map((w) => w.text)).toEqual(['b', 'bjacques']));
  // Meanwhile the old products stay, so that the page does not jump.
  expect(cards()).toHaveLength(41);
  const all = await stub.searchProducts({ locale: 'en', text: '', filters: { category: null, audience: null, colors: [], seasons: [], minCents: null, maxCents: null } });
  await act(async () => waiting[1]!.answer({ items: all.items.slice(0, 1), total: 1 }));
  await act(async () => waiting[0]!.answer(all));
  expect(cards()).toEqual(['JACQUES Jacket']);
});

test('a failed search says so and can be repeated', async () => {
  const search = vi.fn<Search>(stub.searchProducts).mockRejectedValueOnce(new Error('offline'));
  open(search);
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(cards()).toHaveLength(41));
});

test('if counting fails, the filters can still be applied', async () => {
  open((q) => (q.filters.category ? Promise.reject(new Error('offline')) : stub.searchProducts(q)));
  await waitFor(() => expect(cards()).toHaveLength(41));
  await userEvent.click(screen.getByRole('button', { name: /^Filters/ }));
  await userEvent.selectOptions(screen.getByLabelText('Category'), 'Shoes');
  await userEvent.click(await screen.findByRole('button', { name: 'Show products' }));
  expect(await screen.findByRole('button', { name: 'Remove filter: Shoes' })).toBeInTheDocument();
});

test('the search box says how many products there are', async () => {
  open(stub.searchProducts);
  expect(screen.getByRole('searchbox', { name: 'Search clothes' })).toHaveAttribute('placeholder', 'Search 2,345,123 products');
});
