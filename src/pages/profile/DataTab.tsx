import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../state/store';
import { Button } from '../../ui/Button';
import { Confirm } from '../../ui/Confirm';
import { showToast } from '../../ui/Toast';
import { CardBlock } from './CardBlock';
import { LanguageSelect } from './LanguageSelect';

export function DataTab() {
  const { t } = useTranslation('profile');
  const [asking, setAsking] = useState(false);
  return (
    <>
      <CardBlock />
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
              .then(
                () => showToast(t('deleted')),
                () => showToast(t('notDeleted')),
              );
          }}
        />
      )}
    </>
  );
}
