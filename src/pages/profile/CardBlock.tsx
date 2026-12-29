import { useEffect, useRef, useState } from 'react';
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
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const ready = card.state === 'ready' ? card.data : null;
  /** Only for the card as it is now. */
  const how = saved && saved.png === ready?.png ? saved.how : null;

  const save = async () => {
    if (!ready) return card.retry();
    const end = await saveCard(ready.png, ready.day);
    if (end !== 'cancelled') setSaved({ png: ready.png, how: end === 'shared' ? 'shared' : 'saved' });
  };
  const { field, choose } = useFile(async (file) => {
    setReading(true);
    try {
      const found = await readCard(file);
      if (!here.current) return; // the person went to another page meanwhile
      setFoundCard(found);
      void navigate('/restore');
    } catch (e) {
      if (!here.current) return;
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
      <Link to="/card" className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-[18px] rounded-[20px] bg-sheet p-4">
        <span className="block h-[213px]">{ready && <Picture src={ready.png} alt="" className="size-full" />}</span>
        <span className="flex min-w-0 flex-col gap-1.5 wrap-anywhere">
          <span className="text-[19px]/6 font-semibold">{t('title')}</span>
          <span className="text-base/[23px] text-[#d4d4d8]">{t('text')}</span>
        </span>
      </Link>
      <div className="flex flex-col gap-2.5">
        {card.state === 'error' && (
          <p role="alert" className="text-base/[23px] text-[#ff9b9b]">
            {t('common:loadError')}
          </p>
        )}
        <Button look="primary" disabled={card.state === 'loading'} onClick={() => void save()}>
          <Icon name={how ? 'check' : 'download'} size={20} className="shrink-0" />
          <span aria-live="polite">{card.state === 'error' ? t('common:tryAgain') : t(how ?? 'save')}</span>
        </Button>
        {ready && ready.leftOut > 0 && <p className="text-[15px]/[21px] text-muted">{t('leftOut', { count: ready.leftOut })}</p>}
        {field}
        <Button disabled={reading} onClick={choose}>
          <Icon name={reading ? 'spinner' : 'image'} size={20} className={`shrink-0 ${reading ? 'motion-safe:animate-spin' : ''}`} />
          {t(reading ? 'reading' : 'restore')}
        </Button>
      </div>
    </>
  );
}
