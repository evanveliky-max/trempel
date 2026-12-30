import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../api/client';
import type { TrempelApi } from '../api/contract';
import { createStubApi } from '../api/stub';
import { emptyData } from './demo';
import { useApp } from './store';
import { currentOutfit, startThreadFromProducts, withNextOutfit, withProduct } from './thread';
import { useStylist } from './useStylist';

const stub = createStubApi({ delayMs: 0, fail: 'none' });
const thread = () => useApp.getState().thread;
const kinds = () => thread()?.messages.map((m) => (m.kind === 'work' ? `work ${m.status}` : m.kind === 'user' ? m.text : m.outfit.id));
const ids = () => currentOutfit(thread())?.products.map((p) => p.id);

beforeEach(() => useApp.setState(emptyData()));

function start(change: Partial<TrempelApi> = {}) {
  const wrapper = ({ children }: { children: ReactNode }) => <ApiContext value={{ ...stub, ...change }}>{children}</ApiContext>;
  return renderHook(() => useStylist(), { wrapper }).result.current;
}
async function interview(stylist: ReturnType<typeof start>) {
  act(() => stylist.ask('Job interview'));
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'ask-interview']));
}

test('asks with the style of the chosen person', async () => {
  const askStylist = vi.fn(stub.askStylist);
  const alex = { id: 'alex', name: 'Alex', relationship: '', photoId: null, style: { shoppingFor: 'men', ageGroup: null, temperatureC: 18, conditions: [] } } as const;
  useApp.setState((s) => ({ people: [...s.people, { ...alex, conditions: [], style: { ...alex.style, conditions: [] } }], activePersonId: 'alex' }));
  await interview(start({ askStylist }));
  expect(askStylist).toHaveBeenCalledWith(
    { locale: 'en', text: 'Job interview', style: { ...alex.style, conditions: [] }, previousProductIds: [] },
    expect.any(AbortSignal),
  );
});

test('keeps every step while it works', async () => {
  const stylist = start({
    async *askStylist(q, signal) {
      for await (const e of stub.askStylist(q, signal)) {
        yield e;
        if (e.type === 'step' && e.step === 2) await new Promise(() => {});
      }
    },
  });
  act(() => stylist.ask('Job interview'));
  await waitFor(() => {
    const work = thread()!.messages[1]!;
    expect(work.kind === 'work' && work.steps.slice(0, 3)).toEqual([
      { step: 1, status: 'done', detail: 'Relaxed tailoring in grey, white and navy', swatches: ['#3a3b3d', '#ffffff', '#2b2d42'] },
      { step: 2, status: 'active', detail: '41 products', swatches: [] },
      { step: 3, status: 'waiting', detail: null, swatches: [] },
    ]);
  });
});

test('an answer has several outfits: they go round, and a changed one stays changed', async () => {
  await interview(start());
  const { id } = thread()!.messages.at(-1)!;
  const go = (step: 1 | -1) => useApp.getState().setThread(withNextOutfit(thread()!, id, step));
  const [jeans] = (await stub.getByIds({ locale: 'en', productIds: ['tm-hedda-jeans'], outfitIds: [] })).products;
  useApp.getState().setThread(withProduct(thread()!, id, 'tm-pat-trousers', jeans!));
  const seen = [1, 1, 1].map(() => (go(1), currentOutfit(thread())!.id));
  expect(seen).toEqual(['ask-interview-2', 'ask-interview-3', 'ask-interview']);
  expect(ids()).toEqual(['rj-jacques-jacket', 'tm-katha-shirt', 'tm-hedda-jeans', 'rj-brooklin-loafers']);
  go(-1);
  expect(currentOutfit(thread())!.id).toBe('ask-interview-3');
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
  await waitFor(() => expect(thread()!.messages.filter((m) => m.kind === 'outfit')).toHaveLength(2));
  expect(kinds()?.slice(0, 3)).toEqual(['Job interview', 'ask-interview', 'no heels']);
  expect(askStylist.mock.lastCall![0]).toMatchObject({
    text: 'no heels',
    previousProductIds: ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'],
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
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'no heels', 'ask-interview']));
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
  await waitFor(() => expect(kinds()).toEqual(['Job interview', 'ask-interview']));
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

test('a conversation can start from clothes; the one about the same clothes goes on', async () => {
  const stylist = start();
  await interview(stylist);
  const products = currentOutfit(thread())!.products;
  startThreadFromProducts([...products].reverse());
  expect(kinds()).toEqual(['Job interview', 'ask-interview']);
  startThreadFromProducts(products.slice(0, 2));
  expect(thread()!.messages).toHaveLength(1);
  expect(currentOutfit(thread())).toMatchObject({ title: 'JACQUES Jacket, Fitted white Katha shirt', products: products.slice(0, 2) });
});
