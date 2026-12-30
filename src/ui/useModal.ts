import { useLayoutEffect, useRef } from 'react';

/**
 * Opens the browser's own dialog, which keeps the focus inside. The focus starts on its first button,
 * or with focusSelf on the dialog: then no button is framed before anybody has used the keyboard.
 */
export function useModal(focusSelf = false) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    if (focusSelf) {
      dialog.tabIndex = -1;
      dialog.focus({ preventScroll: true });
    }
    // Closing before removal is what returns the focus to the button that opened it.
    return () => dialog.close();
  }, [focusSelf]);
  return ref;
}
