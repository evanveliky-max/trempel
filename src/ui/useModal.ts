import { useLayoutEffect, useRef } from 'react';

/** Opens the browser's own dialog, which keeps the focus inside. */
export function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Closing before removal is what returns the focus to the button that opened it.
    return () => dialog.close();
  }, []);
  return ref;
}
