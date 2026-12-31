import { download } from './download';

/** The phone's share menu with the photo, or a download where there is none. The menu opens only right after a tap, so the photo must be ready before. */
export async function sharePhoto(photo: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (navigator.canShare?.({ files: [photo] })) {
    try {
      await navigator.share({ files: [photo] });
      return 'shared';
    } catch (e) {
      // Closed by the person, or a second tap while the menu is open.
      if (e instanceof DOMException && ['AbortError', 'InvalidStateError'].includes(e.name)) return 'cancelled';
      console.warn('Sharing failed', e);
    }
  }
  download(photo);
  return 'downloaded';
}
