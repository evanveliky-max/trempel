import { useTranslation } from 'react-i18next';
import { Icon } from '../ui/Icon';

interface Props {
  hasPhoto: boolean;
  /** Whether a chosen photo is still being read. */
  reading: boolean;
  onClick(): void;
}

export function PhotoButton({ hasPhoto, reading, onClick }: Props) {
  const { t } = useTranslation(['tryOn', 'common']);
  return (
    <button type="button" onClick={onClick} className="pill-40 flex max-w-full shrink-0 items-center gap-2 rounded-full bg-raised px-4 text-[15px] font-semibold">
      {reading && <Icon name="spinner" size={17} className="shrink-0 motion-safe:animate-spin" />}
      <span className="truncate">{reading ? t('common:readingPhoto') : t(hasPhoto ? 'changePhoto' : 'addPhoto')}</span>
    </button>
  );
}
