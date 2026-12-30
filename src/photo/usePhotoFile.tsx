import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from '../ui/Toast';
import { PhotoEditor } from './PhotoEditor';
import { PhotoError, processPhoto } from './processPhoto';
import { useFile } from './useFile';

/**
 * Like useFile, for a photo of a person: gives it small and without hidden data, or says what is wrong with it.
 * Before onPhoto gets it, the person can crop, turn and mirror it in PhotoEditor, or cancel.
 */
export function usePhotoFile(onPhoto: (photo: Blob) => void | Promise<void>): { field: ReactNode; reading: boolean; choose(): void } {
  const { t } = useTranslation('tryOn');
  const latest = useRef(0);
  const [reading, setReading] = useState(false);
  const [editing, setEditing] = useState<Blob | null>(null);

  const read = async (file: File) => {
    const turn = ++latest.current;
    setReading(true);
    try {
      const photo = await processPhoto(file);
      // A large picture takes a while. If another one was chosen meanwhile, that one counts.
      if (turn === latest.current) setEditing(photo);
    } catch (e) {
      showToast(t(e instanceof PhotoError ? e.code : 'unreadable'));
    } finally {
      if (turn === latest.current) setReading(false);
    }
  };

  const use = async (photo: Blob) => {
    setEditing(null);
    const turn = ++latest.current;
    setReading(true);
    try {
      await onPhoto(photo);
    } finally {
      if (turn === latest.current) setReading(false);
    }
  };

  const { field, choose } = useFile((file) => void read(file));
  return {
    choose,
    reading,
    field: (
      <>
        {field}
        {editing && (
          <PhotoEditor
            photo={editing}
            onCancel={() => setEditing(null)}
            onDone={(photo) => void use(photo)}
            onFail={() => {
              setEditing(null);
              showToast(t('unreadable'));
            }}
          />
        )}
      </>
    ),
  };
}
