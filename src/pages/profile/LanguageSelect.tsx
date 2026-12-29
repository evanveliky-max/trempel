import { useTranslation } from 'react-i18next';
import { saveLocale, SUPPORTED_LOCALES } from '../../i18n';
import { Select } from '../../ui/Select';

/** Each language by its own name, so that it can be found in any of them. */
const nameOf = (locale: string) => new Intl.DisplayNames(locale, { type: 'language' }).of(locale) ?? locale;

/** Appears by itself when the app gets a second language. */
export function LanguageSelect({ locales = SUPPORTED_LOCALES }: { locales?: readonly string[] }) {
  const { t, i18n } = useTranslation('profile');
  if (locales.length < 2) return null;
  return (
    <Select
      label={t('language')}
      value={i18n.language}
      options={locales.map((value) => ({ value, label: nameOf(value) }))}
      onChange={(locale) => {
        saveLocale(locale);
        void i18n.changeLanguage(locale);
      }}
    />
  );
}
