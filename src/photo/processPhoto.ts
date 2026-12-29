import { loadImage, newCanvas, toBlob } from './image';

const MAX_SIDE = 1280;

/** not_image: another kind of file. unreadable: a picture that this browser cannot open. */
export class PhotoError extends Error {
  readonly code: 'not_image' | 'unreadable';
  constructor(code: PhotoError['code']) {
    super(code);
    this.name = 'PhotoError';
    this.code = code;
  }
}

/** Makes a small upright JPEG. Drawing it anew also leaves out what the phone wrote into the file, like the place. */
export async function processPhoto(file: File): Promise<Blob> {
  // Some phones give no type, then only opening it can tell.
  if (file.type && !file.type.startsWith('image/')) throw new PhotoError('not_image');
  try {
    const image = await loadImage(file);
    const { naturalWidth: w, naturalHeight: h } = image;
    const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    const { canvas, ctx } = newCanvas(w * scale, h * scale);
    // JPEG has no transparency, it would turn black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await toBlob(canvas, 'image/jpeg', 0.9);
  } catch {
    throw new PhotoError('unreadable');
  }
}
