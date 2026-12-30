import { z } from 'zod';
import { EMPTY_STYLE, MAX_PEOPLE, YOU_ID } from '../domain/people';
import { MAX_PICKS } from '../domain/picks';
import { outfitSchema, personFields, reactionSchema, styleFields } from '../domain/schemas';
import type { Outfit, Person, Reaction } from '../domain/types';

export type StepNumber = 1 | 2 | 3 | 4;
export interface StepState {
  step: StepNumber;
  status: 'waiting' | 'active' | 'done';
  detail: string | null;
  swatches: string[];
}
export type Message =
  | { id: string; kind: 'user'; text: string }
  | { id: string; kind: 'work'; steps: StepState[]; status: 'running' | 'failed' }
  /** outfit: the one on the screen. variants: all outfits of the answer, this one too. */
  | { id: string; kind: 'outfit'; outfit: Outfit; variants: Outfit[] };
export type WorkMessage = Extract<Message, { kind: 'work' }>;
export interface Thread {
  messages: Message[];
}

export interface TryOnResult {
  /** Photo before the try-on. */
  beforeId: string;
  /** Finished picture. */
  imageId: string;
  productIds: string[];
  /** null: a one-off photo of nobody on the list. */
  personId: string | null;
  fromChat: boolean;
}

/** Everything that is saved on the phone, except the photos themselves. */
export interface AppData {
  version: 1;
  people: Person[];
  activePersonId: string;
  picks: string[];
  reactions: Record<string, Reaction>;
  thread: Thread | null;
  result: TryOnResult | null;
}

export const DATA_VERSION = 1;

const stepSchema = z.object({
  step: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  status: z.enum(['waiting', 'active', 'done']),
  detail: z.string().nullable(),
  swatches: z.array(z.string()),
});

const messageSchema = z.discriminatedUnion('kind', [
  z.object({ id: z.string(), kind: z.literal('user'), text: z.string() }),
  z.object({ id: z.string(), kind: z.literal('work'), steps: z.array(stepSchema), status: z.enum(['running', 'failed']) }),
  z.object({ id: z.string(), kind: z.literal('outfit'), outfit: outfitSchema, variants: z.array(outfitSchema).default([]) }),
]);

const threadSchema: z.ZodType<Thread> = z.object({
  // Finished work used to stay until the outfit was opened. Now the outfit is there at once.
  messages: z.preprocess((all) => (Array.isArray(all) ? all.filter((m) => !(m?.kind === 'work' && m.status === 'done')) : all), z.array(messageSchema)),
});
const resultSchema: z.ZodType<TryOnResult> = z.object({
  beforeId: z.string(),
  imageId: z.string(),
  productIds: z.array(z.string()),
  personId: z.string().nullable(),
  fromChat: z.boolean(),
});

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const valid = <T>(schema: z.ZodType<T>, value: unknown): T[] => {
  const parsed = schema.safeParse(value);
  return parsed.success ? [parsed.data] : [];
};

/** Only the id, the name and the photo are needed. An unknown value of the rest is dropped. */
const savedPersonSchema: z.ZodType<Person> = z.object({
  id: personFields.id,
  name: personFields.name,
  photoId: personFields.photoId,
  relationship: personFields.relationship.catch(''),
  style: z
    .object({
      shoppingFor: styleFields.shoppingFor.catch(null),
      ageGroup: styleFields.ageGroup.catch(null),
      temperatureC: styleFields.temperatureC.catch(null),
      conditions: z.array(z.unknown()).transform((all) => all.flatMap((c) => valid(styleFields.conditions.element, c))),
    })
    .catch(EMPTY_STYLE),
});

/** Reads saved data part by part: one bad part must not cost the people and their photos. null: no people in it. */
export function readAppData(raw: unknown): AppData | null {
  const d = (raw ?? {}) as Partial<Record<keyof AppData, unknown>>;
  const found = list(d.people).flatMap((p) => valid(savedPersonSchema, p));
  const you = found.find((p) => p.id === YOU_ID);
  if (d.version !== DATA_VERSION || !you) return null;
  const people = [you, ...found.filter((p) => p.id !== YOU_ID)].slice(0, MAX_PEOPLE);
  return {
    version: DATA_VERSION,
    people,
    activePersonId: people.find((p) => p.id === d.activePersonId)?.id ?? YOU_ID,
    picks: list(d.picks)
      .flatMap((id) => valid(z.string(), id))
      .slice(0, MAX_PICKS),
    reactions: Object.fromEntries(Object.entries(d.reactions ?? {}).flatMap(([id, r]) => valid(reactionSchema, r).map((ok) => [id, ok]))),
    thread: valid(threadSchema, d.thread)[0] ?? null,
    result: valid(resultSchema, d.result)[0] ?? null,
  };
}

/** Photos may be lost. Then the person has none and can get a new one. */
export function withoutLostPhotos(data: AppData, saved: ReadonlySet<string>): AppData {
  const { people, result } = data;
  return {
    ...data,
    people: people.map((p) => (p.photoId && !saved.has(p.photoId) ? { ...p, photoId: null } : p)),
    result: result && saved.has(result.beforeId) && saved.has(result.imageId) ? result : null,
  };
}

/** Steps that were not finished wait again, nothing keeps turning. */
export const failed = (work: WorkMessage): WorkMessage => ({
  ...work,
  status: 'failed',
  steps: work.steps.map((s) => (s.status === 'active' ? { ...s, status: 'waiting' } : s)),
});

/** After a restart nobody works on it any more. */
export function withoutRunningWork(data: AppData): AppData {
  if (!data.thread) return data;
  const messages = data.thread.messages.map((m) => (m.kind === 'work' && m.status === 'running' ? failed(m) : m));
  return { ...data, thread: { messages } };
}
