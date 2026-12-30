import { DATABASE } from './names';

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
let onNews: () => void = () => {};

export const stamped = <T extends object>(data: T): T & { savedBy: Stamp } => ({ ...data, savedBy: { tab, id: crypto.randomUUID() } });

export function markSeen(raw: unknown): void {
  seen = stampOf(raw)?.id;
}

/** Another tab saved this, and it is not shown here yet. */
export const isFromOtherTab = (raw: unknown): boolean => {
  const stamp = stampOf(raw);
  return !!stamp && stamp.tab !== tab && stamp.id !== seen;
};

/** Calls when another tab may have saved something. */
export function listenToTabs(news: () => void): void {
  if (typeof BroadcastChannel === 'undefined') return;
  onNews = news;
  channel = new BroadcastChannel(DATABASE);
  channel.onmessage = () => onNews();
  // A sleeping page may have missed the message.
  document.addEventListener('visibilitychange', onVisible);
}
const onVisible = () => {
  if (document.visibilityState === 'visible') onNews();
};

export function stopListening(): void {
  channel?.close();
  channel = null;
  document.removeEventListener('visibilitychange', onVisible);
}

export function tellTabs(): void {
  channel?.postMessage('saved');
}
