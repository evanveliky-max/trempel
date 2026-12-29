import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DATA_VERSION, readAppData, type AppData } from '../state/appData';
import { DATABASE } from './names';

interface Schema extends DBSchema {
  state: { key: string; value: unknown };
  // Bytes instead of a Blob: some browsers lose Blobs in IndexedDB.
  photos: { key: string; value: { type: string; bytes: ArrayBuffer; savedAt?: number } };
}

export type Opened =
  | { kind: 'data'; data: AppData }
  | { kind: 'empty' }
  | { kind: 'broken' }
  /** No storage here, or it holds data of a newer app version. Nothing is written then. */
  | { kind: 'unavailable' };

/** What the rest of the app hears about the storage. */
export interface Listener {
  /** false: changes are not saved. true: they are again. */
  onSaving(ok: boolean): void;
  /** Another tab has saved something. */
  onOtherTab(data: AppData): void;
}

const KEY = 'app';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Who saved the state last. */
interface Stamp {
  tab: string;
  id: string;
}
const stampOf = (raw: unknown) => (raw as { savedBy?: Stamp } | undefined)?.savedBy;

const tab = crypto.randomUUID();
/** The last save of another tab that is shown here. */
let seen: string | undefined;
let channel: BroadcastChannel | null = null;

/** Nothing is saved: there is no storage, or it belongs to a newer version. */
let off = true;
let connection: Promise<IDBPDatabase<Schema>> | null = null;
/** Photos of this visit. Keeps the app usable when storage is missing or full. */
const memory = new Map<string, Blob>();
/** Addresses for <img>, one per photo. */
const urls = new Map<string, string>();
let listener: Listener = { onSaving: () => {}, onOtherTab: () => {} };

function connect(): Promise<IDBPDatabase<Schema>> {
  const mine = openDB<Schema>(DATABASE, 1, {
    upgrade(d) {
      d.createObjectStore('state');
      d.createObjectStore('photos');
    },
    // A newer version of the app in another tab needs the database for itself.
    blocking: () => disconnect(mine),
    terminated: () => disconnect(mine),
  });
  return mine;
}
function disconnect(which: typeof connection): void {
  if (connection === which) connection = null;
  which?.then(
    (d) => d.close(),
    () => {},
  );
}

/** Works with the database. A phone may drop the connection of an app in the background, so it is opened again once. */
async function run<T>(fn: (d: IDBPDatabase<Schema>) => Promise<T>): Promise<T> {
  const first = (connection ??= connect());
  try {
    return await fn(await first);
  } catch (e) {
    console.warn('The database is opened again', e);
    disconnect(first);
    const second = (connection ??= connect());
    try {
      return await fn(await second);
    } catch (again) {
      disconnect(second);
      throw again;
    }
  }
}

/** Runs a write. A failure never breaks the app: the listener hears that saving does not work. */
async function write(fn: (d: IDBPDatabase<Schema>) => Promise<unknown>): Promise<boolean> {
  if (off) return true;
  try {
    await run(fn);
    listener.onSaving(true);
    return true;
  } catch (e) {
    console.warn('Saving failed', e);
    listener.onSaving(false);
    return false;
  }
}

export async function openStorage(events: Listener): Promise<Opened> {
  listener = events;
  try {
    const raw = await run((d) => d.get('state', KEY));
    off = false;
    listenToTabs();
    return understand(raw);
  } catch (e) {
    console.warn('Storage is not available', e);
    closeStorage();
    return { kind: 'unavailable' };
  }
}

function understand(raw: unknown): Opened {
  if (raw === undefined) return { kind: 'empty' };
  const version = (raw as { version?: unknown } | null)?.version;
  if (typeof version === 'number' && version > DATA_VERSION) {
    closeStorage();
    return { kind: 'unavailable' };
  }
  seen = stampOf(raw)?.id;
  const data = readAppData(raw);
  return data ? { kind: 'data', data } : { kind: 'broken' };
}

export function closeStorage(): void {
  off = true;
  disconnect(connection);
  channel?.close();
  channel = null;
  document.removeEventListener('visibilitychange', onVisible);
}

function listenToTabs(): void {
  if (typeof BroadcastChannel === 'undefined') return;
  channel = new BroadcastChannel(DATABASE);
  channel.onmessage = () => void lookAtOtherTab();
  // A sleeping page may have missed the message.
  document.addEventListener('visibilitychange', onVisible);
}
const onVisible = () => {
  if (document.visibilityState === 'visible') void lookAtOtherTab();
};

const isFromOtherTab = (raw: unknown) => {
  const stamp = stampOf(raw);
  return !!stamp && stamp.tab !== tab && stamp.id !== seen;
};

/** Takes over what another tab has saved. */
async function lookAtOtherTab(): Promise<void> {
  if (off) return;
  try {
    const raw = await run((d) => d.get('state', KEY));
    if (!isFromOtherTab(raw)) return;
    const found = understand(raw);
    if (found.kind === 'data') listener.onOtherTab(found.data);
    if (found.kind === 'unavailable') listener.onSaving(false);
  } catch (e) {
    console.warn('The other tab could not be read', e);
  }
}

/** Returns false if nothing was saved: it failed, or another tab was first and its data is shown now. */
export async function saveData(data: AppData, { replace = false } = {}): Promise<boolean> {
  let late = false;
  const ok = await write(async (d) => {
    const tx = d.transaction('state', 'readwrite');
    late = !replace && isFromOtherTab(await tx.store.get(KEY));
    await Promise.all([late || tx.store.put(stamped(data), KEY), tx.done]);
  });
  if (late) await lookAtOtherTab();
  else if (ok) channel?.postMessage('saved');
  return ok && !late;
}
const stamped = (data: AppData): AppData & { savedBy: Stamp } => ({ ...data, savedBy: { tab, id: crypto.randomUUID() } });

/** Deletes everything, also data of a newer version: the person asked for it. Returns false if it did not work. */
export async function wipeAll(data: AppData): Promise<boolean> {
  if (off) {
    try {
      await run((d) => d.count('state'));
      off = false;
      listenToTabs();
    } catch {
      forgetPhotos([...memory.keys()]);
      return true; // no storage, nothing to delete
    }
  }
  const ok = await write(async (d) => {
    const tx = d.transaction(['state', 'photos'], 'readwrite');
    await Promise.all([tx.objectStore('photos').clear(), tx.objectStore('state').put(stamped(data), KEY), tx.done]);
  });
  if (!ok) return false;
  forgetPhotos([...memory.keys()]);
  channel?.postMessage('saved');
  return true;
}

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
  if (known || off) return known ?? null;
  const row = await run((d) => d.get('photos', id));
  if (!row) return null;
  const photo = new Blob([row.bytes], { type: row.type });
  memory.set(id, photo);
  return photo;
}

/** null: they cannot be read now. */
export async function savedPhotoIds(): Promise<Set<string> | null> {
  if (off) return null;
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
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(photo));
  return urls.get(id)!;
}
