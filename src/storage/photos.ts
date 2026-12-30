import { silhouette } from '../photo/silhouette';
import { isOff, run, write } from './db';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Photos of this visit. Keeps the app usable when storage is missing or full. */
const memory = new Map<string, Blob>();
/** Addresses for <img>, one per photo. */
const urls = new Map<string, string>();

/** Keeps a photo. If there is no room, it lives until the tab is closed: enough for a try-on. */
export async function putPhoto(photo: Blob): Promise<string> {
  const id = crypto.randomUUID();
  await store(id, photo);
  memory.set(id, photo);
  return id;
}

/** Saves a photo that takes the place of another. Fails when there is no room, so that the old one is not given up. */
export async function savePhoto(photo: Blob): Promise<string> {
  const id = crypto.randomUUID();
  if (!(await store(id, photo))) throw new Error('No room for the photo');
  memory.set(id, photo);
  return id;
}

async function store(id: string, photo: Blob): Promise<boolean> {
  const bytes = await photo.arrayBuffer();
  return write((d) => d.put('photos', { type: photo.type, bytes, savedAt: Date.now() }, id));
}

/** null: there is no such photo. Fails when the storage cannot be read. */
export async function getPhoto(id: string): Promise<Blob | null> {
  const known = memory.get(id);
  if (known || isOff()) return known ?? null;
  const row = await run((d) => d.get('photos', id));
  if (!row) return null;
  const photo = new Blob([row.bytes], { type: row.type });
  memory.set(id, photo);
  return photo;
}

/** null: they cannot be read now. */
export async function savedPhotoIds(): Promise<Set<string> | null> {
  if (isOff()) return null;
  try {
    return new Set(await run((d) => d.getAllKeys('photos')));
  } catch {
    return null;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  forgetPhotos([id]);
  await write((d) => d.delete('photos', id));
}

/** Deletes photos that belong to nobody. New ones stay: another tab may be about to save them. */
export async function deleteOldPhotosExcept(keep: ReadonlySet<string>): Promise<void> {
  await write(async (d) => {
    for (const id of await d.getAllKeys('photos')) {
      if (keep.has(id)) continue;
      const row = await d.get('photos', id);
      if ((row?.savedAt ?? 0) < Date.now() - DAY_MS) await d.delete('photos', id);
    }
  });
}

/** Frees the memory. The photos stay in the storage. */
export function forgetPhotos(ids: string[]): void {
  for (const id of ids) {
    memory.delete(id);
    forgetUrl(id);
  }
}

export const forgetAllPhotos = (): void => forgetPhotos([...memory.keys()]);

function forgetUrl(id: string): void {
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
}

/** The address if this photo was already shown, so that pages do not flicker. */
export const knownPhotoUrl = (id: string): string | null => urls.get(id) ?? null;

export async function loadPhotoUrl(id: string): Promise<string | null> {
  const photo = await getPhoto(id).catch(() => null);
  if (!photo) return null;
  const shown = await silhouette(photo);
  // Deleted meanwhile: an address made now would never be freed.
  if (!memory.has(id)) return null;
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(shown));
  return urls.get(id)!;
}
