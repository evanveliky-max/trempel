import type { StylistEvent } from '../api/contract';
import { sameIds } from '../domain/picks';
import type { Outfit, Product } from '../domain/types';
import type { Message, StepState, Thread } from './appData';
import { useApp } from './store';

export type WorkMessage = Extract<Message, { kind: 'work' }>;
export type OutfitMessage = Extract<Message, { kind: 'outfit' }>;

/*
 * A conversation is a list of messages. A work message is there only while the stylist works and until the person
 * has opened the outfit, so there is never more than one. The outfit it led to waits behind it, not yet shown.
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

export const openOutfit = (thread: Thread): Thread => ({ messages: withoutWork(thread) });

const changeWork = (thread: Thread, id: string, change: (work: WorkMessage) => Partial<WorkMessage>): Thread => ({
  messages: thread.messages.map((m) => (m.kind === 'work' && m.id === id ? { ...m, ...change(m) } : m)),
});

export function withEvent(thread: Thread, workId: string, event: StylistEvent): Thread {
  if (event.type === 'outfit') {
    const { messages } = changeWork(thread, workId, () => ({ status: 'done' }));
    return { messages: [...messages, { id: newId(), kind: 'outfit', outfit: event.outfit }] };
  }
  const { step, status, detail, swatches } = event;
  return changeWork(thread, workId, (w) => ({ steps: w.steps.map((s) => (s.step === step ? { step, status, detail, swatches } : s)) }));
}

/** Steps that were not finished wait again, nothing keeps turning. */
export const withFailure = (thread: Thread, workId: string): Thread =>
  changeWork(thread, workId, (w) => ({ status: 'failed', steps: w.steps.map((s) => (s.status === 'active' ? { ...s, status: 'waiting' } : s)) }));

export const withProduct = (thread: Thread, messageId: string, old: string, product: Product): Thread => ({
  messages: thread.messages.map((m) =>
    m.kind === 'outfit' && m.id === messageId
      ? { ...m, outfit: { ...m.outfit, products: m.outfit.products.map((p) => (p.id === old ? product : p)) } }
      : m,
  ),
});

/** Opens a conversation about these clothes. If the last one is already about them, it goes on. */
export function startThreadFromProducts(products: Product[]): void {
  const { thread, setThread } = useApp.getState();
  const ids = (list: Product[]) => list.map((p) => p.id);
  if (sameIds(ids(currentOutfit(thread)?.products ?? []), ids(products))) return;
  const outfit: Outfit = { id: newId(), title: products.map((p) => p.name).join(', '), note: null, audience: null, products, figure: null };
  setThread({ messages: [{ id: newId(), kind: 'outfit', outfit }] });
}
