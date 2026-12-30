import { useEffect, useState } from 'react';
import { knownPhotoUrl, loadPhotoUrl } from '../storage/photos';

/** Address of a saved photo for <img>. null while it loads or when there is none. */
export function usePhotoUrl(photoId: string | null): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!photoId) return;
    let wanted = true;
    void loadPhotoUrl(photoId).then((url) => {
      if (wanted) setLoaded({ id: photoId, url });
    });
    return () => {
      wanted = false;
    };
  }, [photoId]);
  if (!photoId) return null;
  return loaded?.id === photoId ? loaded.url : knownPhotoUrl(photoId);
}
