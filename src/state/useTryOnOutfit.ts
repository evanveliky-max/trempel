import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { showToast } from '../ui/Toast';
import { useApp } from './store';

/** Puts these products on: they replace the picks. If other picks were lost, the person can take them back. */
export function useTryOnOutfit(): (productIds: string[]) => void {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (productIds) => {
    const { replacePicks, undoPicks } = useApp.getState();
    if (replacePicks(productIds)) showToast(t('picksReplaced'), { label: t('undo'), run: undoPicks });
    void navigate('/try-on');
  };
}
