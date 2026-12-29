import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../state/store';
import { Button } from '../../ui/Button';
import { Confirm } from '../../ui/Confirm';
import { Icon } from '../../ui/Icon';
import { showToast } from '../../ui/Toast';
import { LanguageSelect } from './LanguageSelect';

export function DataTab() {
  const { t } = useTranslation('profile');
  const [asking, setAsking] = useState(false);
  return (
    <>
      <div data-testid="card" className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-[18px] rounded-[20px] bg-sheet p-4">
        <div className="relative h-[213px] bg-[#dcdce0] text-bg [clip-path:polygon(21px_0,111px_0,100%_21px,100%_100%,0_100%,0_21px)]">
          <span className="absolute top-1.5 left-[60px] size-[11px] rounded-full bg-bg" />
          <span className="absolute inset-0 grid place-items-center">
            <Icon name="pin" size={48} stroke={1.6} />
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 wrap-anywhere">
          <h2 className="text-[19px]/6 font-semibold">{t('card')}</h2>
          <p className="text-base/[23px] text-[#d4d4d8]">{t('cardText')}</p>
          <p className="text-[15px]/[21px] text-muted">{t('cardLater')}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <Button look="primary" disabled>
          <Icon name="download" size={20} />
          {t('saveCard')}
        </Button>
        <Button disabled>
          <Icon name="image" size={20} />
          {t('restoreCard')}
        </Button>
      </div>
      <p className="text-base/[23px] text-[#d4d4d8]">{t('staysHere')}</p>
      <LanguageSelect />
      <section className="border-t border-line pt-5">
        <Button look="warning" className="w-full" onClick={() => setAsking(true)}>
          {t('deleteData')}
        </Button>
      </section>
      {asking && (
        <Confirm
          title={t('deleteTitle')}
          text={t('deleteText')}
          keepLabel={t('keepData')}
          confirmLabel={t('delete')}
          onKeep={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            void useApp
              .getState()
              .wipe()
              .then(() => showToast(t('deleted')));
          }}
        />
      )}
    </>
  );
}
