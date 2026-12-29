import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from '../ui/Toast';
import { PhotoError, processPhoto } from './processPhoto';
import { useFile } from './useFile';

/** Like useFile, for a photo of a person: gives it small and without hidden data, or says what is wrong with it. */
export function usePhotoFile(onPhoto: (photo: Blob) => void): { field: ReactNode; choose(): void } {
  const { t } = useTranslation('tryOn');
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

  return useFile((file) => void read(file));
}
