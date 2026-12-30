import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { ApiContext } from '../api/client';
import type { TrempelApi } from '../api/contract';
import { createStubApi } from '../api/stub';
import { getPhoto, putPhoto } from '../storage/photos';
import { emptyData } from './demo';
import { useApp } from './store';
import { useTryOn } from './useTryOn';

const png = (text: string) => new Blob([text], { type: 'image/png' });
const stub = createStubApi({ delayMs: 0, fail: 'none', compose: async () => png('made') });
const CLOTHES = ['blue-shirt', 'black-boots'];
const later = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

beforeEach(() => useApp.setState(emptyData()));

async function start(change: Partial<TrempelApi> = {}, revealMs = 0) {
  const onDone = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => <ApiContext value={{ ...stub, ...change }}>{children}</ApiContext>;
  const hook = renderHook(() => useTryOn(onDone, revealMs), { wrapper });
  const photoId = await putPhoto(png('me'));
  const input = { photoId, productIds: CLOTHES, personId: 'you', fromChat: false };
  return { ...hook, onDone, input, state: () => hook.result.current.state };
}

test('sends the photo and the clothes, keeps the picture and says when it is done', async () => {
  const createTryOn = vi.fn(stub.createTryOn);
  const { result, input, onDone, state } = await start({ createTryOn });
  expect(state()).toBe('idle');
  act(() => void result.current.run(input));
  expect(state()).toBe('generating');
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  const [{ photo, productIds }] = createTryOn.mock.calls[0]!;
  expect(await photo.text()).toBe('me');
  expect(productIds).toEqual(CLOTHES);
  const saved = useApp.getState().result!;
  expect(saved).toEqual({ beforeId: input.photoId, imageId: expect.any(String), productIds: CLOTHES, personId: 'you', fromChat: false });
  expect(await (await getPhoto(saved.imageId))!.text()).toBe('made');
  expect(state()).toBe('idle');
});

test('shows the finished picture for a moment before it is done', async () => {
  const { result, input, onDone, state } = await start({}, 80);
  act(() => void result.current.run(input));
  await waitFor(() => expect(state()).toBe('reveal'));
  expect(await (await getPhoto(result.current.imageId!))!.text()).toBe('made');
  expect(onDone).not.toHaveBeenCalled();
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
});

test.each([
  ['during the work', 'generating'],
  ['during the reveal', 'reveal'],
] as const)('cancelled %s it leaves nothing behind', async (_, when) => {
  const slow = createStubApi({ delayMs: 200, fail: 'none', compose: async () => png('made') });
  const { result, input, onDone, state } = await start(slow, 200);
  act(() => void result.current.run(input));
  await waitFor(() => expect(state()).toBe(when));
  const { imageId } = result.current;
  act(() => result.current.cancel());
  expect(state()).toBe('idle');
  await later(500);
  expect(onDone).not.toHaveBeenCalled();
  expect(useApp.getState().result).toBeNull();
  expect(state()).toBe('idle');
  if (imageId) expect(await getPhoto(imageId)).toBeNull();
});

test('leaving the page cancels the try-on', async () => {
  const slow = createStubApi({ delayMs: 200, fail: 'none', compose: async () => png('made') });
  let signal: AbortSignal | undefined;
  const { result, input, onDone, unmount } = await start({ createTryOn: (q, s) => slow.createTryOn(q, (signal = s)) });
  act(() => void result.current.run(input));
  await waitFor(() => expect(signal).toBeDefined());
  unmount();
  expect(signal!.aborted).toBe(true);
  await later(300);
  expect(onDone).not.toHaveBeenCalled();
  expect(useApp.getState().result).toBeNull();
});

test('after an error it can be tried again', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const createTryOn = vi.fn(stub.createTryOn).mockRejectedValueOnce(new Error('no'));
  const { result, input, onDone, state } = await start({ createTryOn });
  act(() => void result.current.run(input));
  await waitFor(() => expect(state()).toBe('error'));
  expect(useApp.getState().result).toBeNull();
  act(() => void result.current.run(input));
  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
});

test('a photo that is gone is an error', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { result, input, state } = await start();
  act(() => void result.current.run({ ...input, photoId: 'gone' }));
  await waitFor(() => expect(state()).toBe('error'));
});
