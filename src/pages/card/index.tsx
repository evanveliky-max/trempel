import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useCard } from '../../card/useCard';
import { formatDate } from '../../i18n/format';
import { LoadState } from '../../ui/LoadState';
import { Picture } from '../../ui/Picture';

export function CardPage() {
  const { t, i18n } = useTranslation('card');
  const card = useCard();
  return (
    <Shell header={<PageHeader title={t('title')} back="/profile?tab=data" />}>
      {card.state === 'ready' ? (
        <div className="grid flex-1 place-items-center">
          <Picture
            src={card.data.png}
            alt={t('picture', { names: card.data.names.join(', '), date: formatDate(new Date(), i18n.language) })}
            className="aspect-[330/593] w-80 max-w-full"
          />
        </div>
      ) : (
        <LoadState state={card.state} onRetry={card.retry} />
      )}
    </Shell>
  );
}
