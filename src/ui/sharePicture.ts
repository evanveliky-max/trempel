/** The picture as a file. Made when the picture opens: on an iPhone the share menu opens only right after a tap. */
export async function pictureFile(src: string): Promise<File> {
  const answer = await fetch(src);
  if (!answer.ok) throw new Error(`The picture could not be loaded: ${answer.status}`);
  const blob = await answer.blob();
  const type = blob.type.startsWith('image/') ? blob.type : 'image/jpeg';
  return new File([blob], `trempel-picture.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
}

/** The phone's share menu, or a download where there is none. */
export async function sharePicture(file: File): Promise<void> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      // Closed by the person, or a second tap while the menu is open.
      if (e instanceof DOMException && ['AbortError', 'InvalidStateError'].includes(e.name)) return;
      console.warn('Sharing failed', e);
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
