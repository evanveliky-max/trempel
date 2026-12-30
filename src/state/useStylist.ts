import { useTranslation } from 'react-i18next';
import { useApi } from '../api/client';
import type { Thread } from './appData';
import { useApp } from './store';
import { currentOutfit, openRequest, withEvent, withFailure, withWork } from './thread';

/** The work goes on when the person looks at another page, so it does not belong to a component. */
let running: AbortController | null = null;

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
        if (event.type === 'outfits') return;
      }
      throw new Error('The stylist sent no outfits');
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
  };
}
