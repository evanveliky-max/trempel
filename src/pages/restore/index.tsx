import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Face } from '../../app/Avatar';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { foundCard, restore, setFoundCard } from '../../card/found';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { Picture } from '../../ui/Picture';
import { showToast } from '../../ui/Toast';

export function RestorePage() {
  const { t } = useTranslation(['card', 'common']);
  const navigate = useNavigate();
  const [card] = useState(foundCard);
  const started = useRef(false);
  if (!card) return null; // the route does not open then
  const { people, likedIds, picks } = card.data;

  const bringBack = async () => {
    if (started.current) return; // a double tap
    started.current = true;
    try {
      await restore(card);
    } catch (e) {
      console.warn('The card could not be restored', e);
      started.current = false;
      return showToast(t('notRestored'));
    }
    setFoundCard(null);
    showToast(t('isBack'));
    void navigate('/profile', { replace: true });
  };

  return (
    <Shell header={<PageHeader title={t('common:title.restore')} back="/profile?tab=data" />}>
      <Picture src={card.picture} alt={t('foundPicture')} className="mx-auto h-[255px] max-w-full object-contain" />
      <h2 className="text-center text-[21px]/[27px] font-semibold">{t('found')}</h2>
      <ul className="border-b border-line">
        {people.map((p, i) => (
          <Row key={i} picture={<Face src={card.photos[i]!} size={48} />} title={p.name || t('common:you')} text={t(card.photos[i] ? 'photoAndStyle' : 'styleOnly')} />
        ))}
        <Row
          picture={
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#2b2b30]">
              <Icon name="heart" size={21} />
            </span>
          }
          title={t('outfits')}
          text={t('outfitsFound', { liked: t('liked', { count: likedIds.length }), picked: t('picked', { count: picks.length }) })}
        />
      </ul>
      <Button look="primary" onClick={() => void bringBack()}>
        {t('bringBack')}
      </Button>
      <p className="text-center text-[15px]/[21px] text-muted">{t('replaces')}</p>
    </Shell>
  );
}

function Row({ picture, title, text }: { picture: ReactNode; title: string; text: string }) {
  return (
    <li className="flex items-center gap-3.5 border-t border-line py-2.5">
      {picture}
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="block text-[17px]/[22px] font-medium">{title}</span> <span className="block text-[15px]/5 text-muted">{text}</span>
      </span>
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
        <Icon name="check" size={15} stroke={2.8} />
      </span>
    </li>
  );
}
