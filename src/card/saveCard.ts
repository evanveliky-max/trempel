const isIPhoneOrIPad = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

export const fileName = (day: string) => `trempel-card-${day}.png`;

/**
 * On an iPhone the share menu can put a picture into the photos, a download cannot. Elsewhere the menu often has no way to save.
 * The menu opens only right after a tap, so the picture must be ready before.
 */
export async function saveCard(png: Blob, day: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([png], fileName(day), { type: 'image/png' });
  if (isIPhoneOrIPad() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      // Closed by the person, or a second tap while the menu is open.
      if (e instanceof DOMException && ['AbortError', 'InvalidStateError'].includes(e.name)) return 'cancelled';
      console.warn('Sharing failed', e);
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
