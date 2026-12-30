import { DATA_VERSION, readAppData, type AppData } from '../state/appData';
import { isOff, reportSaving, run, turnOff, turnOn, write } from './db';
import { forgetAllPhotos } from './photos';
import { isFromOtherTab, listenToTabs, markSeen, stamped, stopListening, tellTabs } from './tabs';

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

let listener: Listener = { onSaving: () => {}, onOtherTab: () => {} };

export async function openStorage(events: Listener): Promise<Opened> {
  listener = events;
  reportSaving((ok) => events.onSaving(ok));
  try {
    const raw = await run((d) => d.get('state', KEY));
    start();
    return understand(raw);
  } catch (e) {
    console.warn('Storage is not available', e);
    closeStorage();
    return { kind: 'unavailable' };
  }
}

function start(): void {
  turnOn();
  listenToTabs(() => void lookAtOtherTab());
}

export function closeStorage(): void {
  turnOff();
  stopListening();
}

function understand(raw: unknown): Opened {
  if (raw === undefined) return { kind: 'empty' };
  const version = (raw as { version?: unknown } | null)?.version;
  if (typeof version === 'number' && version > DATA_VERSION) {
    closeStorage();
    return { kind: 'unavailable' };
  }
  markSeen(raw);
  const data = readAppData(raw);
  return data ? { kind: 'data', data } : { kind: 'broken' };
}

/** Takes over what another tab has saved. */
async function lookAtOtherTab(): Promise<void> {
  if (isOff()) return;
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
  else if (ok) tellTabs();
  return ok && !late;
}

/** Deletes everything, also data of a newer version: the person asked for it. Returns false if it did not work. */
export async function wipeAll(data: AppData): Promise<boolean> {
  if (isOff()) {
    try {
      await run((d) => d.count('state'));
      start();
    } catch {
      forgetAllPhotos();
      return true; // no storage, nothing to delete
    }
  }
  const ok = await write(async (d) => {
    const tx = d.transaction(['state', 'photos'], 'readwrite');
    await Promise.all([tx.objectStore('photos').clear(), tx.objectStore('state').put(stamped(data), KEY), tx.done]);
  });
  if (!ok) return false;
  forgetAllPhotos();
  tellTabs();
  return true;
}
