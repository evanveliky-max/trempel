import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { appDataSchema, DATA_VERSION, type AppData } from '../state/appData';

interface Schema extends DBSchema {
  state: { key: string; value: unknown };
  // Bytes instead of a Blob: some browsers lose Blobs in IndexedDB.
  photos: { key: string; value: { type: string; bytes: ArrayBuffer } };
}

export type Opened =
  | { kind: 'data'; data: AppData }
  | { kind: 'empty' }
  | { kind: 'broken' }
  /** No storage here, or it holds data of a newer app version. Nothing is written then. */
  | { kind: 'unavailable' };

const NAME = 'trempel';
const KEY = 'app';

let db: IDBPDatabase<Schema> | null = null;
/** Photos of this visit. Keeps the app usable when storage is missing or full. */
const memory = new Map<string, Blob>();
/** Addresses for <img>, one per photo. */
const urls = new Map<string, string>();
let onProblem: () => void = () => {};

const open = async () =>
  openDB<Schema>(NAME, 1, {
    upgrade(d) {
      d.createObjectStore('state');
      d.createObjectStore('photos');
    },
  });

/** Runs a write. A failure never breaks the app: it only reports that saving does not work. */
async function write(fn: (d: IDBPDatabase<Schema>) => Promise<unknown>): Promise<void> {
  if (!db) return;
  try {
    await fn(db);
  } catch (e) {
    console.warn('Saving failed', e);
    onProblem();
  }
}

export async function openStorage(problem: () => void): Promise<Opened> {
  onProblem = problem;
  try {
    db = await open();
    const raw = await db.get('state', KEY);
    if (raw === undefined) return { kind: 'empty' };
    const version = (raw as { version?: unknown } | null)?.version;
    if (typeof version === 'number' && version > DATA_VERSION) {
      closeStorage();
      return { kind: 'unavailable' };
    }
    const parsed = appDataSchema.safeParse(raw);
    return parsed.success ? { kind: 'data', data: parsed.data } : { kind: 'broken' };
  } catch (e) {
    console.warn('Storage is not available', e);
    closeStorage();
    return { kind: 'unavailable' };
  }
}

export function closeStorage(): void {
  db?.close();
  db = null;
}

export const saveData = (data: AppData): Promise<void> => write((d) => d.put('state', data, KEY));

/** Deletes everything, also data of a newer version: the person asked for it. */
export async function wipeAll(): Promise<void> {
  memory.clear();
  for (const id of [...urls.keys()]) forgetUrl(id);
  try {
    db ??= await open();
  } catch {
    return;
  }
  await write(async (d) => {
    const tx = d.transaction(['state', 'photos'], 'readwrite');
    await Promise.all([tx.objectStore('state').clear(), tx.objectStore('photos').clear(), tx.done]);
  });
}

export async function putPhoto(photo: Blob): Promise<string> {
  const id = crypto.randomUUID();
  memory.set(id, photo);
  const bytes = await photo.arrayBuffer();
  await write((d) => d.put('photos', { type: photo.type, bytes }, id));
  return id;
}

export async function getPhoto(id: string): Promise<Blob | null> {
  const seen = memory.get(id);
  if (seen) return seen;
  try {
    const row = await db?.get('photos', id);
    if (!row) return null;
    const photo = new Blob([row.bytes], { type: row.type });
    memory.set(id, photo);
    return photo;
  } catch {
    return null;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  memory.delete(id);
  forgetUrl(id);
  await write((d) => d.delete('photos', id));
}

export async function deletePhotosExcept(keep: ReadonlySet<string>): Promise<void> {
  await write(async (d) => {
    for (const id of await d.getAllKeys('photos')) if (!keep.has(id)) await d.delete('photos', id);
  });
}

function forgetUrl(id: string): void {
  const url = urls.get(id);
  if (url) URL.revokeObjectURL(url);
  urls.delete(id);
}

/** The address if this photo was already shown, so that pages do not flicker. */
export const knownPhotoUrl = (id: string): string | null => urls.get(id) ?? null;

export async function loadPhotoUrl(id: string): Promise<string | null> {
  const photo = await getPhoto(id);
  if (!photo) return null;
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(photo));
  return urls.get(id)!;
}
