import i18n, { type Resource, type ResourceLanguage } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { LOCALE_KEY } from '../storage/names';
import { pseudo } from './pseudo';

/** Add a language: a folder in src/locales with the same files as "en", and its code here. */
export const SUPPORTED_LOCALES: readonly string[] = ['en'];
/** Long fake texts that show where the layout breaks. Only through ?lang=en-XA. */
const PSEUDO_LOCALE = 'en-XA';

const files = import.meta.glob<ResourceLanguage[string]>('../locales/*/*.json', { eager: true, import: 'default' });

export function detectLocale(saved: string | null, browser: readonly string[]): string {
  if (saved && SUPPORTED_LOCALES.includes(saved)) return saved;
  for (const tag of browser) {
    const match = SUPPORTED_LOCALES.find((l) => l === tag || l === tag.split('-')[0]);
    if (match) return match;
  }
  return 'en';
}

export function saveLocale(locale: string): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // The choice then lasts until the tab is closed.
  }
}

function startLocale(): string {
  if (new URLSearchParams(location.search).get('lang') === PSEUDO_LOCALE) return PSEUDO_LOCALE;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LOCALE_KEY);
  } catch {
    // Storage is blocked: use the browser's language.
  }
  return detectLocale(saved, navigator.languages);
}

type Texts = string | { [key: string]: Texts };
const mapTexts = (t: Texts, f: (s: string) => string): Texts =>
  typeof t === 'string' ? f(t) : Object.fromEntries(Object.entries(t).map(([k, v]) => [k, mapTexts(v, f)]));

function resources(): Resource {
  const all: Resource = {};
  for (const [path, content] of Object.entries(files)) {
    const [, locale, file] = path.match(/locales\/([^/]+)\/(.+)\.json$/)!;
    (all[locale!] ??= {})[file!] = content;
  }
  all[PSEUDO_LOCALE] = mapTexts(all.en as Texts, pseudo) as ResourceLanguage;
  return all;
}

export async function initI18n(locale: string = startLocale()) {
  if (!i18n.isInitialized) {
    i18n.on('languageChanged', (l) => {
      document.documentElement.lang = l;
    });
    await i18n.use(initReactI18next).init({
      resources: resources(),
      lng: locale,
      fallbackLng: 'en',
      defaultNS: 'common',
      interpolation: { escapeValue: false }, // React escapes
    });
  } else {
    await i18n.changeLanguage(locale);
  }
  return i18n;
}
