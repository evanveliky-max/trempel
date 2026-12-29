import { useTranslation } from 'react-i18next';
import { MAX_PICKS } from '../../domain/picks';
import { LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';

export function PicksBar({ count }: { count: number }) {
  const { t } = useTranslation(['catalog', 'common']);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-[17px] font-medium">{t('pickedCount', { count, max: MAX_PICKS })}</span>
      <LinkButton look="primary" to="/try-on">
        <Icon name="wand" size={20} />
        {t('common:tryOn')}
      </LinkButton>
    </div>
  );
}
