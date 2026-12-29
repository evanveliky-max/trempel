import { create } from 'zustand';
import { MAX_PEOPLE, YOU_ID } from '../domain/people';
import { MAX_PICKS, togglePick } from '../domain/picks';
import { toggleReaction } from '../domain/reactions';
import type { Person, Reaction } from '../domain/types';
import { deletePhoto, deletePhotosExcept, openStorage, saveData, wipeAll } from '../storage/db';
import { withoutRunningWork, type AppData, type Thread, type TryOnResult } from './appData';
import { demoData, emptyData } from './demo';

interface AppState extends AppData {
  /** false: changes live only until the tab is closed. */
  storageOk: boolean;
  setActivePerson(id: string): void;
  togglePick(id: string): void;
  /** Returns true if this dropped other picks, so the screen can offer Undo. */
  replacePicks(ids: string[]): boolean;
  undoPicks(): void;
  /** Another product takes the place of a picked one. */
  swapPick(oldId: string, newId: string): void;
  react(outfitId: string, reaction: Reaction): void;
  /** Returns the new id, or null when the list is full. */
  addPerson(person: Omit<Person, 'id'>): string | null;
  updatePerson(id: string, change: Partial<Omit<Person, 'id'>>): void;
  removePerson(id: string): Promise<void>;
  setThread(thread: Thread | null): void;
  setResult(result: TryOnResult | null): void;
  /** Deletes a photo unless something still shows it. */
  dropPhoto(id: string): void;
  wipe(): Promise<void>;
  replaceAll(data: AppData): Promise<void>;
}

const usedPhotos = (d: AppData): Set<string> =>
  new Set([...d.people.map((p) => p.photoId), d.result?.beforeId, d.result?.imageId].filter((id): id is string => !!id));

let previousPicks: string[] = [];

export const useApp = create<AppState>()((set, get) => {
  /** Changes the state, then deletes the photos that this change left without an owner. */
  const setAndTidy = async (change: Partial<AppData>) => {
    const before = usedPhotos(get());
    set(change);
    const after = usedPhotos(get());
    await Promise.all([...before].filter((id) => !after.has(id)).map(deletePhoto));
  };

  return {
    ...emptyData(),
    storageOk: true,
    setActivePerson: (id) => get().people.some((p) => p.id === id) && set({ activePersonId: id }),
    togglePick: (id) => set({ picks: togglePick(get().picks, id) }),
    replacePicks: (ids) => {
      const old = get().picks;
      const next = [...new Set(ids)].slice(0, MAX_PICKS);
      set({ picks: next });
      const replaced = old.some((id) => !next.includes(id));
      if (replaced) previousPicks = old;
      return replaced;
    },
    undoPicks: () => set({ picks: previousPicks }),
    swapPick: (oldId, newId) => set({ picks: [...new Set(get().picks.map((id) => (id === oldId ? newId : id)))] }),
    react: (outfitId, reaction) => set({ reactions: toggleReaction(get().reactions, outfitId, reaction) }),
    addPerson: (person) => {
      const { people } = get();
      if (people.length >= MAX_PEOPLE) return null;
      const id = crypto.randomUUID();
      set({ people: [...people, { ...person, id }] });
      return id;
    },
    updatePerson: (id, change) => void setAndTidy({ people: get().people.map((p) => (p.id === id ? { ...p, ...change } : p)) }),
    removePerson: async (id) => {
      if (id === YOU_ID) return;
      const { people, activePersonId, result } = get();
      await setAndTidy({
        people: people.filter((p) => p.id !== id),
        activePersonId: activePersonId === id ? YOU_ID : activePersonId,
        result: result?.personId === id ? null : result, // it shows this person
      });
    },
    setThread: (thread) => set({ thread }),
    setResult: (result) => void setAndTidy({ result }),
    dropPhoto: (id) => {
      if (!usedPhotos(get()).has(id)) void deletePhoto(id);
    },
    wipe: async () => {
      await wipeAll();
      previousPicks = [];
      set(emptyData());
      await saveNow();
    },
    replaceAll: async (data) => {
      previousPicks = [];
      await setAndTidy(withoutRunningWork(data));
      await saveNow();
    },
  };
});

function appData(s: AppState): AppData {
  const { version, people, activePersonId, picks, reactions, thread, result } = s;
  return { version, people, activePersonId, picks, reactions, thread, result };
}

export const saveNow = (): Promise<void> => saveData(appData(useApp.getState()));

/** Loads the saved data, or the demo people on the first visit, and keeps saving from then on. */
export async function bootstrap(): Promise<void> {
  const opened = await openStorage(() => useApp.setState({ storageOk: false }));
  const storageOk = opened.kind !== 'unavailable';
  if (opened.kind === 'broken') await wipeAll();
  const data = opened.kind === 'data' ? withoutRunningWork(opened.data) : await demoData();
  useApp.setState({ ...data, storageOk });
  if (storageOk) await deletePhotosExcept(usedPhotos(data));
  await saveNow();

  // Saved at once, not after a pause: a phone may close the page right after a tap.
  useApp.subscribe(() => void saveNow());
}
