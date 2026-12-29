import { Fragment, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import type { Thread } from '../../state/appData';
import { useApp } from '../../state/store';
import { openOutfit, type OutfitMessage } from '../../state/thread';
import { useStylist } from '../../state/useStylist';
import { Button } from '../../ui/Button';
import { ChatInput } from '../chat/ChatInput';
import { OutfitCard } from './OutfitCard';
import { WorkCard } from './WorkCard';

export function ConversationPage() {
  const { t } = useTranslation(['chat', 'common']);
  const thread = useApp((s) => s.thread);
  const { ask, startOver } = useStylist();
  const [text, setText] = useState('');
  const working = !!thread?.messages.some((m) => m.kind === 'work');
  const send = () => {
    ask(text);
    setText('');
  };
  return (
    <Shell
      header={<PageHeader title={t('common:title.chat')} back="/chat" onBack={startOver} />}
      bar={<ChatInput value={text} placeholder={t(working ? 'addDetail' : 'change')} onChange={setText} onSend={send} />}
    >
      {thread && <Messages thread={thread} />}
    </Shell>
  );
}

function Messages({ thread }: { thread: Thread }) {
  const { t } = useTranslation(['chat', 'common']);
  const { retry } = useStylist();
  const { messages } = thread;
  const latest = messages.findLast((m) => m.kind === 'outfit');

  // The last question goes to the top, with its answer below. The first one is there already.
  const lastQuestion = useRef<HTMLDivElement>(null);
  const questions = messages.filter((m) => m.kind === 'user');
  const lastId = questions.length > 1 ? questions.at(-1)!.id : null;
  useEffect(() => {
    if (lastId) lastQuestion.current?.scrollIntoView?.({ block: 'start' });
  }, [lastId]);

  const see = (outfit: OutfitMessage) => {
    flushSync(() => useApp.getState().setThread(openOutfit(thread)));
    // The button is gone, so the focus goes to what it opened.
    const card = document.getElementById(outfit.id);
    card?.focus({ preventScroll: true });
    // The button was below the steps. On a low screen the top of the outfit is then out of sight.
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
  };

  return messages.map((m, i) => {
    if (m.kind === 'user')
      return (
        <div
          key={m.id}
          ref={m.id === lastId ? lastQuestion : undefined}
          className="max-w-[290px] scroll-mt-3 self-end rounded-[18px_18px_4px_18px] bg-[#3e3e46] px-4 py-3 text-[17px]/6 wrap-anywhere"
        >
          {m.text}
        </div>
      );
    if (m.kind === 'work') {
      const next = messages[i + 1];
      const outfit = next?.kind === 'outfit' ? next : null;
      return (
        <Fragment key={m.id}>
          <WorkCard work={m} outfit={outfit?.outfit ?? null} />
          {outfit && (
            <Button look="primary" onClick={() => see(outfit)}>
              {t('seeOutfit')}
            </Button>
          )}
          {m.status === 'failed' && (
            <Button look="primary" onClick={retry}>
              {t('common:tryAgain')}
            </Button>
          )}
        </Fragment>
      );
    }
    // Waits behind the button above.
    if (messages[i - 1]?.kind === 'work') return null;
    return <OutfitCard key={m.id} message={m} latest={m === latest} />;
  });
}
