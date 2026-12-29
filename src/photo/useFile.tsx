import { useRef, type ReactNode } from 'react';

/** Lets the person choose a picture. `field` must be on the page, `choose` opens the phone's own chooser. */
export function useFile(onFile: (file: File) => void): { field: ReactNode; choose(): void } {
  const input = useRef<HTMLInputElement>(null);
  return {
    choose: () => input.current?.click(),
    field: (
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = ''; // so that the same file can be chosen again
          if (file) onFile(file);
        }}
      />
    ),
  };
}
