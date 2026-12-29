import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from '../ui/Toast';
import { PhotoError, processPhoto } from './processPhoto';

/** Lets the person choose a picture. `field` must be on the page, `choose` opens the phone's own chooser. */
export function usePhotoFile(onPhoto: (photo: Blob) => void): { field: ReactNode; choose(): void } {
  const { t } = useTranslation('tryOn');
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(0);

  const read = async (file: File) => {
    const turn = ++latest.current;
    try {
      const photo = await processPhoto(file);
      // A large picture takes a while. If another one was chosen meanwhile, that one counts.
      if (turn === latest.current) onPhoto(photo);
    } catch (e) {
      showToast(t(e instanceof PhotoError ? e.code : 'unreadable'));
    }
  };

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
          if (file) void read(file);
        }}
      />
    ),
  };
}
