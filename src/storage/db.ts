import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DATABASE } from './names';

interface Schema extends DBSchema {
  state: { key: string; value: unknown };
  // Bytes instead of a Blob: some browsers lose Blobs in IndexedDB.
  photos: { key: string; value: { type: string; bytes: ArrayBuffer; savedAt?: number } };
}

/** Nothing is saved: there is no storage, or it belongs to a newer version. */
let off = true;
let connection: Promise<IDBPDatabase<Schema>> | null = null;
let onSaving: (ok: boolean) => void = () => {};

export const isOff = (): boolean => off;
export function turnOn(): void {
  off = false;
}
export function turnOff(): void {
  off = true;
  disconnect(connection);
}

/** false: changes are not saved. true: they are again. */
export function reportSaving(to: (ok: boolean) => void): void {
  onSaving = to;
}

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
export async function run<T>(fn: (d: IDBPDatabase<Schema>) => Promise<T>): Promise<T> {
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

/** Runs a write. A failure never breaks the app: it hears that saving does not work. */
export async function write(fn: (d: IDBPDatabase<Schema>) => Promise<unknown>): Promise<boolean> {
  if (off) return true;
  try {
    await run(fn);
    onSaving(true);
    return true;
  } catch (e) {
    console.warn('Saving failed', e);
    onSaving(false);
    return false;
  }
}
