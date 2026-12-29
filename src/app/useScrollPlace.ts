import { useEffect, useLayoutEffect, useRef, type RefObject, type UIEvent } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { SCROLL_KEY } from '../storage/names';

/** How far each page of this visit was scrolled. The browser and the router remember that only for the whole window. */
const places = new Map<string, number>(read());

function read(): [string, number][] {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '[]') as [string, number][];
  } catch {
    return [];
  }
}
function save(): void {
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify([...places]));
  } catch {
    // Without a storage a reloaded page starts at the top.
  }
}

/** A new page starts at the top. Back, Forward and a reload find the place again. */
export function useScrollPlace(): { ref: RefObject<HTMLDivElement | null>; onScroll(e: UIEvent<HTMLDivElement>): void } {
  const { key } = useLocation();
  const returned = useNavigationType() === NavigationType.Pop;
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current!.scrollTop = returned ? (places.get(key) ?? 0) : 0;
  }, [key, returned]);
  useEffect(() => {
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, []);
  return {
    ref,
    onScroll: (e) => {
      if (e.target === e.currentTarget) places.set(key, e.currentTarget.scrollTop);
    },
  };
}
