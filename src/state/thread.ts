import type { StylistEvent } from '../api/contract';
import { sameIds } from '../domain/picks';
import type { Outfit, Product } from '../domain/types';
import { failed, type Message, type StepState, type Thread, type WorkMessage } from './appData';
import { useApp } from './store';

export type { WorkMessage };
export type OutfitMessage = Extract<Message, { kind: 'outfit' }>;

/*
 * A conversation is a list of messages. A work message is there only while the stylist works or after it failed,
 * so there is never more than one. The outfits take its place.
 */

const newId = () => crypto.randomUUID();
const waitingSteps = (): StepState[] => ([1, 2, 3, 4] as const).map((step) => ({ step, status: 'waiting', detail: null, swatches: [] }));

/** The outfit that a change is about: the last one. */
export const currentOutfit = (thread: Thread | null): Outfit | null =>
  thread?.messages.findLast((m): m is OutfitMessage => m.kind === 'outfit')?.outfit ?? null;

/** Everything the person has written since the last outfit. A detail added during the work belongs to the request. */
export function openRequest({ messages }: Thread): string {
  const start = messages.findLastIndex((m) => m.kind === 'outfit') + 1;
  return messages
    .slice(start)
    .flatMap((m) => (m.kind === 'user' ? m.text : []))
    .join('\n');
}

const withoutWork = (thread: Thread | null): Message[] => thread?.messages.filter((m) => m.kind !== 'work') ?? [];

/** Adds the text, if there is one, and new work in place of the old. */
export function withWork(thread: Thread | null, text: string | null): { thread: Thread; workId: string } {
  const workId = newId();
  const said: Message[] = text === null ? [] : [{ id: newId(), kind: 'user', text }];
  return { workId, thread: { messages: [...withoutWork(thread), ...said, { id: workId, kind: 'work', status: 'running', steps: waitingSteps() }] } };
}

const changeWork = (thread: Thread, id: string, change: (work: WorkMessage) => Partial<WorkMessage>): Thread => ({
  messages: thread.messages.map((m) => (m.kind === 'work' && m.id === id ? { ...m, ...change(m) } : m)),
});

export function withEvent(thread: Thread, workId: string, event: StylistEvent): Thread {
  if (event.type === 'outfits') {
    const { outfits } = event;
    return { messages: [...withoutWork(thread), { id: newId(), kind: 'outfit', outfit: outfits[0]!, variants: outfits }] };
  }
  const { step, status, detail, swatches } = event;
  return changeWork(thread, workId, (w) => ({ steps: w.steps.map((s) => (s.step === step ? { step, status, detail, swatches } : s)) }));
}

export const withFailure = (thread: Thread, workId: string): Thread => changeWork(thread, workId, failed);

export const withProduct = (thread: Thread, messageId: string, old: string, product: Product): Thread => ({
  messages: thread.messages.map((m) => {
    if (m.kind !== 'outfit' || m.id !== messageId) return m;
    const outfit = { ...m.outfit, products: m.outfit.products.map((p) => (p.id === old ? product : p)) };
    return { ...m, outfit, variants: m.variants.map((o) => (o.id === outfit.id ? outfit : o)) };
  }),
});

/** Shows the next or the previous outfit of an answer, round and round. */
export const withNextOutfit = (thread: Thread, messageId: string, step: 1 | -1): Thread => ({
  messages: thread.messages.map((m) => {
    if (m.kind !== 'outfit' || m.id !== messageId) return m;
    const at = m.variants.findIndex((o) => o.id === m.outfit.id);
    return { ...m, outfit: m.variants[(at + step + m.variants.length) % m.variants.length] ?? m.outfit };
  }),
});

/** Opens a conversation about these clothes. If the last one is already about them, it goes on. */
export function startThreadFromProducts(products: Product[]): void {
  const { thread, setThread } = useApp.getState();
  if (products.length === 0) return; // the shop has none of them any more
  const ids = (list: Product[]) => list.map((p) => p.id);
  if (sameIds(ids(currentOutfit(thread)?.products ?? []), ids(products))) return;
  const outfit: Outfit = { id: newId(), title: products.map((p) => p.name).join(', '), note: null, audience: null, products };
  setThread({ messages: [{ id: newId(), kind: 'outfit', outfit, variants: [outfit] }] });
}
