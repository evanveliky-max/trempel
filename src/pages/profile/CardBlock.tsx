import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { CardError } from '../../card/codec';
import { setFoundCard } from '../../card/found';
import { readCard } from '../../card/read';
import { saveCard } from '../../card/saveCard';
import { useCard } from '../../card/useCard';
import { PhotoError } from '../../photo/processPhoto';
import { useFile } from '../../photo/useFile';
import { Button } from '../../ui/Button';
import { Hanger } from '../../ui/Hanger';
import { Icon } from '../../ui/Icon';
import { Picture } from '../../ui/Picture';
import { showToast } from '../../ui/Toast';

/** The card in small, saving it and restoring from one. */
export function CardBlock() {
  const { t } = useTranslation(['card', 'common', 'tryOn']);
  const navigate = useNavigate();
  const card = useCard(); // made at once: on an iPhone the share menu opens only right after the tap
  const [saved, setSaved] = useState<{ png: Blob; how: 'shared' | 'saved' } | null>(null);
  const [reading, setReading] = useState(false);
  const ready = card.state === 'ready' ? card.data : null;
  /** Only for the card as it is now. */
  const how = saved && saved.png === ready?.png ? saved.how : null;

  const save = async () => {
    if (!ready) return card.retry();
    const end = await saveCard(ready.png, ready.day);
    if (end !== 'cancelled') setSaved({ png: ready.png, how: end === 'shared' ? 'shared' : 'saved' });
  };
  const { field, choose } = useFile(async (file) => {
    // The address changes at once, the page itself a moment later.
    const address = location.href;
    const left = () => location.href !== address;
    setReading(true);
    try {
      const found = await readCard(file);
      if (left()) return;
      setFoundCard(found);
      void navigate('/restore');
    } catch (e) {
      if (left()) return;
      if (e instanceof CardError) showToast(t(e.code));
      else if (e instanceof PhotoError) showToast(t(`tryOn:${e.code}`));
      else {
        console.warn('The card could not be read', e);
        showToast(t('common:loadError')); // not the fault of the picture
      }
    } finally {
      setReading(false);
    }
  });

  return (
    <>
      <Link to="/card" className="mx-auto flex max-w-80 flex-col items-center gap-3.5 rounded-[22px] pt-1 text-center">
        <span className="block aspect-[330/532] w-54.5">{ready && <Picture src={ready.png} alt="" className="size-full" />}</span>
        <span className="text-lg/6 font-semibold">{t('title')}</span>
        <span className="-mt-3 text-[15px]/[21px] text-muted">{t('text')}</span>
      </Link>
      <div className="flex flex-col gap-2.5">
        {card.state === 'error' && (
          <p role="alert" className="text-[15px]/[21px] text-danger">
            {t('common:loadError')}
          </p>
        )}
        <Button look="primary" disabled={card.state === 'loading'} onClick={() => void save()}>
          <Icon name={how ? 'check' : 'download'} size={18} className="shrink-0" />
          <span aria-live="polite">{card.state === 'error' ? t('common:tryAgain') : t(how ?? 'save')}</span>
        </Button>
        {ready && ready.leftOut > 0 && <p className="text-[15px]/[21px] text-muted">{t('leftOut', { count: ready.leftOut })}</p>}
        {field}
        <Button disabled={reading} onClick={choose}>
          {reading ? <Hanger size={22} /> : <Icon name="image" size={18} className="shrink-0" />}
          {t(reading ? 'reading' : 'restore')}
        </Button>
      </div>
    </>
  );
}
