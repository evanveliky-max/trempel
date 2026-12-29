import { useTranslation } from 'react-i18next';
import { useApi } from '../api/client';
import type { Product } from '../domain/types';
import type { Thread } from './appData';
import { useApp } from './store';
import { currentOutfit, openRequest, withEvent, withFailure, withProduct, withWork } from './thread';

/** The work goes on when the person looks at another page, so it does not belong to a component. */
let running: AbortController | null = null;
/** What an item can be changed for, in the order first shown. Without it the round would start anew after each swap. */
const rounds = new Map<string, Product[]>();

/** The stylist of the chat. Everything it does ends up in the saved conversation. */
export function useStylist() {
  const api = useApi();
  const { i18n } = useTranslation();
  const locale = i18n.language;

  const work = async (old: Thread | null, text: string | null) => {
    running?.abort();
    const { signal } = (running = new AbortController());
    const { people, activePersonId, setThread } = useApp.getState();
    const { thread, workId } = withWork(old, text);
    const change = (fn: (thread: Thread) => Thread) => {
      const now = useApp.getState().thread;
      if (!signal.aborted && now?.messages.some((m) => m.id === workId)) setThread(fn(now));
    };
    const question = {
      locale,
      text: openRequest(thread),
      style: people.find((p) => p.id === activePersonId)!.style,
      previousProductIds: currentOutfit(thread)?.products.map((p) => p.id) ?? [],
    };
    setThread(thread);
    try {
      for await (const event of api.askStylist(question, signal)) {
        change((t) => withEvent(t, workId, event));
        if (event.type === 'outfit') return;
      }
      throw new Error('The stylist sent no outfit');
    } catch (e) {
      if (!signal.aborted) console.warn('The stylist failed', e);
      change((t) => withFailure(t, workId));
    }
  };

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (trimmed) void work(useApp.getState().thread, trimmed);
  };
  const startOver = () => {
    running?.abort();
    rounds.clear();
    useApp.getState().setThread(null);
  };

  return {
    /** Starts a conversation or goes on with it. During the work this adds a detail and starts again. */
    ask,
    askAnew: (text: string) => {
      if (!text.trim()) return;
      startOver();
      ask(text);
    },
    retry: () => void work(useApp.getState().thread, null),
    startOver,
    /** Puts in the next option for this item. false: there is no other. */
    swap: async (messageId: string, productId: string): Promise<boolean> => {
      const find = () => {
        const m = useApp.getState().thread?.messages.find((x) => x.id === messageId);
        return m?.kind === 'outfit' ? m.outfit.products : [];
      };
      const place = `${messageId} ${find().findIndex((p) => p.id === productId)}`;
      const keepIds = find().flatMap((p) => (p.id === productId ? [] : p.id));
      let round = rounds.get(place);
      if (!round?.some((p) => p.id === productId)) round = await api.getAlternatives({ locale, productId, keepIds });
      rounds.set(place, round);
      const at = round.findIndex((p) => p.id === productId);
      const next = [...round.slice(at + 1), ...round.slice(0, at)].find((p) => !find().some((q) => q.id === p.id));
      const { thread, setThread } = useApp.getState();
      if (!next || !thread) return false;
      setThread(withProduct(thread, messageId, productId, next));
      return true;
    },
  };
}
