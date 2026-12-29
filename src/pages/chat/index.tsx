import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useStylist } from '../../state/useStylist';
import { ChatInput } from './ChatInput';

const EXAMPLES = ['interview', 'weekend', 'jeans'] as const;

export function ChatPage() {
  const { t } = useTranslation(['chat', 'common']);
  const navigate = useNavigate();
  const { ask } = useStylist();
  const [text, setText] = useState('');
  const send = () => {
    ask(text);
    void navigate('/chat/current', { replace: true });
  };

  return (
    <Shell
      header={<PageHeader title={t('common:title.chat')} />}
      bar={<ChatInput value={text} placeholder={t('field')} onChange={setText} onSend={send} />}
    >
      <p className="max-w-[320px] pt-2 text-[17px]/[26px]">{t('hello')}</p>
      <div className="mt-auto flex flex-col gap-2">
        <div className="text-[15px]/5 text-muted">{t('tapExample')}</div>
        {EXAMPLES.map((key) => {
          const example = t(`examples.${key}`);
          const chosen = example === text;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={chosen}
              onClick={() => setText(example)}
              className={`min-h-11 max-w-full self-start rounded-[22px] px-4 py-2.5 text-left text-[15px]/5 font-medium ${chosen ? 'bg-primary text-on-primary' : 'bg-surface'}`}
            >
              {example}
            </button>
          );
        })}
      </div>
    </Shell>
  );
}
