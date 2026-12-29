import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAskInChat } from '../../state/useAskInChat';
import { Icon } from '../../ui/Icon';

export function AskBar() {
  const { t } = useTranslation('feed');
  const id = useId();
  const [text, setText] = useState('');
  const askInChat = useAskInChat();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        askInChat(text);
      }}
      className="box-border flex h-13 min-w-0 flex-1 items-center gap-2.5 rounded-[26px] border border-border bg-surface pr-1 pl-3.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-white"
    >
      <Icon name="pin" size={20} className="shrink-0" />
      <label htmlFor={id} className="sr-only">
        {t('ask')}
      </label>
      <input
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('askPlaceholder')}
        enterKeyHint="send"
        autoComplete="off"
        className="h-11 min-w-0 flex-1 text-[17px] text-ellipsis outline-none"
      />
      <button type="submit" aria-label={t('openChat')} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
        <Icon name="sparkles" size={20} />
      </button>
    </form>
  );
}
