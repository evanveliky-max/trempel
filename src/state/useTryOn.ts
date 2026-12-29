import { useEffect, useRef, useState } from 'react';
import { useApi } from '../api/client';
import { deletePhoto, getPhoto, putPhoto } from '../storage/db';
import type { TryOnResult } from './appData';
import { useApp } from './store';

export interface TryOnInput {
  photoId: string;
  productIds: string[];
  personId: string | null;
  fromChat: boolean;
}
interface Now {
  state: 'idle' | 'generating' | 'reveal' | 'error';
  /** The finished picture, during the reveal. */
  imageId: string | null;
}

const IDLE: Now = { state: 'idle', imageId: null };

/**
 * Puts clothes on a photo and saves the result. Leaving the page cancels it.
 * With revealMs the finished picture is shown that long before onDone. The reveal then stays until the page changes.
 */
export function useTryOn(onDone: (result: TryOnResult) => void, revealMs = 0) {
  const api = useApi();
  const [now, setNow] = useState<Now>(IDLE);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const work = async ({ photoId, productIds, personId, fromChat }: TryOnInput, signal: AbortSignal) => {
    let imageId: string | null = null;
    try {
      const photo = await getPhoto(photoId);
      if (!photo) throw new Error('The photo is gone');
      const { image } = await api.createTryOn({ photo, productIds }, signal);
      signal.throwIfAborted();
      imageId = await putPhoto(image);
      signal.throwIfAborted();
      if (revealMs) {
        setNow({ state: 'reveal', imageId });
        await new Promise((done) => setTimeout(done, revealMs));
        signal.throwIfAborted();
      }
      const result = { beforeId: photoId, imageId, productIds, personId, fromChat };
      useApp.getState().setResult(result);
      if (!revealMs) setNow(IDLE);
      onDone(result);
    } catch (e) {
      if (imageId) void deletePhoto(imageId);
      if (signal.aborted) return;
      console.warn('The try-on failed', e);
      setNow({ state: 'error', imageId: null });
    }
  };

  return {
    ...now,
    run: (input: TryOnInput) => {
      running.current?.abort();
      running.current = new AbortController();
      setNow({ state: 'generating', imageId: null });
      void work(input, running.current.signal);
    },
    /** Stops the work and also takes an error away. */
    cancel: () => {
      running.current?.abort();
      setNow(IDLE);
    },
  };
}
