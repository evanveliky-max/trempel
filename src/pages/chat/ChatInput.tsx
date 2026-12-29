import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../ui/Icon';

interface Props {
  value: string;
  placeholder: string;
  onChange(text: string): void;
  onSend(): void;
}

export function ChatInput({ value, placeholder, onChange, onSend }: Props) {
  const { t } = useTranslation('chat');
  const id = useId();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSend();
      }}
      className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 pl-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-white"
    >
      <label htmlFor={id} className="sr-only">
        {t('field')}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        enterKeyHint="send"
        autoComplete="off"
        className="h-11 min-w-0 flex-1 text-[17px] text-ellipsis outline-none"
      />
      <button type="submit" aria-label={t('send')} className="grid size-11 shrink-0 place-items-center rounded-[11px] bg-primary text-on-primary">
        <Icon name="sparkles" size={20} />
      </button>
    </form>
  );
}
