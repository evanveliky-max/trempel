import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../api/client';
import type { TrempelApi } from '../api/contract';
import { createStubApi } from '../api/stub';
import { emptyData } from './demo';
import { useApp } from './store';
import { currentOutfit, openOutfit, startThreadFromProducts } from './thread';
import { useStylist } from './useStylist';

const stub = createStubApi({ delayMs: 0, fail: 'none' });
const thread = () => useApp.getState().thread;
const kinds = () => thread()?.messages.map((m) => (m.kind === 'work' ? `work ${m.status}` : m.kind === 'user' ? m.text : m.outfit.id));
const ids = () => currentOutfit(thread())?.products.map((p) => p.id);
const outfitMessage = () => thread()!.messages.findLast((m) => m.kind === 'outfit')!.id;

beforeEach(() => useApp.setState(emptyData()));

function start(change: Partial<TrempelApi> = {}) {
  const wrapper = ({ children }: { children: ReactNode }) => <ApiContext value={{ ...stub, ...change }}>{children}</ApiContext>;
  return renderHook(() => useStylist(), { wrapper }).result.current;
}
async function interview(stylist: ReturnType<typeof start>) {
  act(() => stylist.ask('Job interview'));
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'work done', 'chat-interview']));
}

test('asks with the style of the chosen person and keeps every step', async () => {
  const askStylist = vi.fn(stub.askStylist);
  const alex = { id: 'alex', name: 'Alex', relationship: '', photoId: null, style: { shoppingFor: 'men', ageGroup: null, temperatureC: 18, conditions: [] } } as const;
  useApp.setState((s) => ({ people: [...s.people, { ...alex, conditions: [], style: { ...alex.style, conditions: [] } }], activePersonId: 'alex' }));
  await interview(start({ askStylist }));
  expect(askStylist).toHaveBeenCalledWith(
    { locale: 'en', text: 'Job interview', style: { ...alex.style, conditions: [] }, previousProductIds: [] },
    expect.any(AbortSignal),
  );
  const work = thread()!.messages[1]!;
  expect(work.kind === 'work' && work.steps).toEqual([
    { step: 1, status: 'done', detail: 'Relaxed tailoring in navy, wine and white', swatches: ['#24327a', '#7a1430', '#fbf6ee'] },
    { step: 2, status: 'done', detail: '21 products', swatches: [] },
    { step: 3, status: 'done', detail: 'Colors, cut and the occasion', swatches: [] },
    { step: 4, status: 'done', detail: 'Jacket, top, trousers and shoes', swatches: [] },
  ]);
});

test('empty text is not sent', () => {
  const stylist = start();
  act(() => stylist.ask('   '));
  expect(thread()).toBeNull();
});

test('a change is asked together with the outfit it is about, the old outfit stays', async () => {
  const askStylist = vi.fn(stub.askStylist);
  const stylist = start({ askStylist });
  await interview(stylist);
  act(() => stylist.ask('no heels'));
  await waitFor(() => expect(kinds()?.at(-2)).toBe('work done'));
  expect(kinds()?.slice(0, 3)).toEqual(['Job interview', 'chat-interview', 'no heels']);
  expect(askStylist.mock.lastCall![0]).toMatchObject({
    text: 'no heels',
    previousProductIds: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'],
  });
});

test('a detail added during the work starts it again with both texts', async () => {
  const signals: AbortSignal[] = [];
  const texts: string[] = [];
  const stylist = start({
    async *askStylist(q, signal) {
      signals.push(signal!);
      texts.push(q.text);
      if (texts.length === 1) await new Promise(() => {}); // never answers, not even to a cancel
      yield* stub.askStylist(q, signal);
    },
  });
  act(() => stylist.ask('Job interview'));
  act(() => stylist.ask('no heels'));
  expect(signals[0]!.aborted).toBe(true);
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'no heels', 'work done', 'chat-interview']));
  expect(texts).toEqual(['Job interview', 'Job interview\nno heels']);
});

test('a failure offers another try', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const askStylist = vi.fn(stub.askStylist).mockImplementationOnce(async function* (q, s) {
    for await (const e of stub.askStylist(q, s)) {
      if (e.type === 'step' && e.step === 2) throw new Error('offline');
      yield e;
    }
  });
  const stylist = start({ askStylist });
  act(() => stylist.ask('Job interview'));
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'work failed']));
  act(() => stylist.retry());
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'work done', 'chat-interview']));
  expect(askStylist.mock.lastCall![0].text).toBe('Job interview');
});

test('an answer without an outfit is a failure', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const stylist = start({ async *askStylist() {} });
  act(() => stylist.ask('Job interview'));
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'work failed']));
});

test('a new conversation stops the work, its late answer is dropped', async () => {
  let finish = () => {};
  const stylist = start({
    async *askStylist(q) {
      await new Promise<void>((r) => (finish = r));
      yield* stub.askStylist(q);
    },
  });
  act(() => stylist.ask('Job interview'));
  act(() => stylist.startOver());
  expect(thread()).toBeNull();
  await act(async () => finish());
  expect(thread()).toBeNull();
});

test('every item goes round its options and comes back', async () => {
  const stylist = start();
  await interview(stylist);
  const first = ids()!;
  for (const [i, id] of first.entries()) {
    const seen = [id];
    do {
      await act(() => stylist.swap(outfitMessage(), ids()![i]!));
      seen.push(ids()![i]!);
    } while (seen.at(-1) !== id && seen.length < 6);
    expect(seen, id).toHaveLength(4);
    expect(new Set(seen).size, id).toBe(3);
    expect(ids()).toEqual(first);
  }
});

test('a swap never puts the same product in twice, and says when there is nothing else', async () => {
  const blazer = (await stub.getByIds({ locale: 'en', productIds: ['navy-blazer', 'green-coat'], outfitIds: [] })).products;
  const stylist = start({ getAlternatives: async () => blazer });
  act(() => startThreadFromProducts(blazer));
  let swapped = true;
  await act(async () => void (swapped = await stylist.swap(outfitMessage(), 'navy-blazer')));
  expect(swapped).toBe(false);
  expect(ids()).toEqual(['navy-blazer', 'green-coat']);
});

test('a conversation can start from clothes; the one about the same clothes goes on', async () => {
  const stylist = start();
  await interview(stylist);
  act(() => useApp.getState().setThread(openOutfit(thread()!)));
  const products = currentOutfit(thread())!.products;
  startThreadFromProducts([...products].reverse());
  expect(kinds()).toEqual(['Job interview', 'chat-interview']);
  startThreadFromProducts(products.slice(0, 2));
  expect(thread()!.messages).toHaveLength(1);
  expect(currentOutfit(thread())).toMatchObject({ title: 'Navy blazer, White T-shirt', products: products.slice(0, 2) });
});
