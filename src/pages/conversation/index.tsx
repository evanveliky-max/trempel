import { Fragment, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import type { Thread } from '../../state/appData';
import { useApp } from '../../state/store';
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

  // The last question goes to the top, with its answer below, and again when the outfits are there: only then the page
  // is long enough. The first one is there already.
  const lastQuestion = useRef<HTMLDivElement>(null);
  const questions = messages.filter((m) => m.kind === 'user');
  const lastId = questions.length > 1 ? questions.at(-1)!.id : null;
  useEffect(() => {
    if (lastId) lastQuestion.current?.scrollIntoView?.({ block: 'start' });
  }, [lastId, latest?.id]);

  const last = messages.at(-1)?.kind;
  const work = messages.find((m) => m.kind === 'work');
  return (
    <>
      <span role="status" className="sr-only">
        {work ? t(work.status === 'failed' ? 'failed' : 'working') : last === 'outfit' && t('ready')}
      </span>
      {messages.map((m) => {
        if (m.kind === 'user')
          return (
            <div
              key={m.id}
              ref={m.id === lastId ? lastQuestion : undefined}
              className="max-w-[280px] scroll-mt-3 self-end rounded-[22px] bg-surface px-4 py-2.5 text-base/6 wrap-anywhere"
            >
              {m.text}
            </div>
          );
        if (m.kind === 'outfit') return <OutfitCard key={m.id} message={m} latest={m === latest} />;
        return (
          <Fragment key={m.id}>
            <WorkCard work={m} />
            {m.status === 'failed' && (
              <Button look="primary" onClick={retry}>
                {t('common:tryAgain')}
              </Button>
            )}
          </Fragment>
        );
      })}
    </>
  );
}
