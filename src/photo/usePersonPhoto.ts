import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { savePhoto } from '../storage/photos';
import { showToast } from '../ui/Toast';
import { usePhotoFile } from './usePhotoFile';

/** Asks for a photo and saves it. onChange gets its id. Who keeps the photo also deletes the old one. */
export function usePersonPhoto(onChange: (photoId: string) => void): { field: ReactNode; reading: boolean; choose(): void } {
  const { t } = useTranslation();
  return usePhotoFile(async (photo) => {
    try {
      onChange(await savePhoto(photo));
    } catch {
      showToast(t('photoNotSaved')); // the old photo is still there
    }
  });
}
