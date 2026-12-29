import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from '../ui/Toast';
import { PhotoError, processPhoto } from './processPhoto';
import { useFile } from './useFile';

/** Like useFile, for a photo of a person: gives it small and without hidden data, or says what is wrong with it. */
export function usePhotoFile(onPhoto: (photo: Blob) => void | Promise<void>): { field: ReactNode; reading: boolean; choose(): void } {
  const { t } = useTranslation('tryOn');
  const latest = useRef(0);
  const [reading, setReading] = useState(false);

  const read = async (file: File) => {
    const turn = ++latest.current;
    setReading(true);
    try {
      const photo = await processPhoto(file);
      // A large picture takes a while. If another one was chosen meanwhile, that one counts.
      if (turn === latest.current) await onPhoto(photo);
    } catch (e) {
      showToast(t(e instanceof PhotoError ? e.code : 'unreadable'));
    } finally {
      if (turn === latest.current) setReading(false);
    }
  };

  return { ...useFile((file) => void read(file)), reading };
}
