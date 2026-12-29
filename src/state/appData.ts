import { z } from 'zod';
import { MAX_PEOPLE, YOU_ID } from '../domain/people';
import { MAX_PICKS } from '../domain/picks';
import { outfitSchema, personSchema, reactionSchema } from '../domain/schemas';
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
  | { id: string; kind: 'work'; steps: StepState[]; status: 'running' | 'done' | 'failed' }
  | { id: string; kind: 'outfit'; outfit: Outfit };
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
  z.object({ id: z.string(), kind: z.literal('work'), steps: z.array(stepSchema), status: z.enum(['running', 'done', 'failed']) }),
  z.object({ id: z.string(), kind: z.literal('outfit'), outfit: outfitSchema }),
]);

export const appDataSchema: z.ZodType<AppData> = z
  .object({
    version: z.literal(DATA_VERSION),
    people: z.array(personSchema).min(1).max(MAX_PEOPLE),
    activePersonId: z.string(),
    picks: z.array(z.string()).max(MAX_PICKS),
    reactions: z.record(z.string(), reactionSchema),
    thread: z.object({ messages: z.array(messageSchema) }).nullable(),
    result: z
      .object({
        beforeId: z.string(),
        imageId: z.string(),
        productIds: z.array(z.string()),
        personId: z.string().nullable(),
        fromChat: z.boolean(),
      })
      .nullable(),
  })
  .refine((d) => d.people[0]!.id === YOU_ID && d.people.some((p) => p.id === d.activePersonId));

/** After a restart nobody works on it any more. */
export function withoutRunningWork(data: AppData): AppData {
  if (!data.thread) return data;
  const messages = data.thread.messages.map((m) => (m.kind === 'work' && m.status === 'running' ? { ...m, status: 'failed' as const } : m));
  return { ...data, thread: { messages } };
}
