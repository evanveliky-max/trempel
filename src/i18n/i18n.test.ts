import { expect, test } from 'vitest';
import { formatDate, formatPrice } from './format';
import { detectLocale, initI18n, SUPPORTED_LOCALES } from './index';
import { pseudo } from './pseudo';

const files = import.meta.glob<Record<string, unknown>>('../locales/*/*.json', { eager: true, import: 'default' });

/** 'en' -> set of 'file:key.path' */
function keysByLocale() {
  const all: Record<string, string[]> = {};
  const walk = (o: Record<string, unknown>, path: string, out: string[]) => {
    for (const [k, v] of Object.entries(o))
      if (typeof v === 'string') out.push(`${path}${k}`);
      else walk(v as Record<string, unknown>, `${path}${k}.`, out);
  };
  for (const [path, content] of Object.entries(files)) {
    const [, locale, file] = path.match(/locales\/([^/]+)\/(.+)\.json$/)!;
    walk(content, `${file}:`, (all[locale!] ??= []));
  }
  return all;
}
const PLURAL = /_(zero|one|two|few|many|other)$/;

test('prices follow the language and drop empty cents', () => {
  expect(formatPrice(2900, 'en')).toBe('€29');
  expect(formatPrice(2999, 'en')).toBe('€29.99');
  expect(formatPrice(0, 'en')).toBe('€0');
  expect(formatPrice(2900, 'uk')).toMatch(/^29\s€$/);
});

test('dates look like in the design', () => {
  expect(formatDate(new Date('2026-12-29T12:00:00'), 'en')).toBe('29 Dec 2026');
});

test('language: saved, then the browser, then English', () => {
  expect(detectLocale('en', ['uk'])).toBe('en');
  expect(detectLocale(null, ['uk-UA', 'en-US'])).toBe('en');
  expect(detectLocale('xx', [])).toBe('en');
});

test('pseudo language is longer and keeps placeholders and tags', () => {
  expect(pseudo('{{count}} items')).toContain('{{count}}');
  expect(pseudo('Go <1>back</1>')).toMatch(/<1>.+<\/1>/);
  expect(pseudo('Try on').length).toBeGreaterThanOrEqual(Math.ceil('Try on'.length * 1.4));
});

test('pseudo language can be switched on', async () => {
  const i18n = await initI18n('en-XA');
  expect(i18n.t('common:nav.feed')).not.toBe('Feed');
  expect(i18n.t('common:nav.feed').length).toBeGreaterThan('Feed'.length);
});

test('every supported language has texts and the page says which one it is', async () => {
  expect(Object.keys(keysByLocale()).sort()).toEqual([...SUPPORTED_LOCALES].sort());
  await initI18n('en');
  expect(document.documentElement.lang).toBe('en');
});

test('all languages have the same keys', () => {
  const all = keysByLocale();
  const base = (keys: string[]) => [...new Set(keys.map((k) => k.replace(PLURAL, '_#')))].sort();
  for (const keys of Object.values(all)) expect(base(keys)).toEqual(base(all.en!));
});

test('plural texts have every form their language needs', () => {
  for (const [locale, keys] of Object.entries(keysByLocale())) {
    const need = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    const stems = new Set(keys.filter((k) => PLURAL.test(k)).map((k) => k.replace(PLURAL, '')));
    for (const stem of stems) for (const form of need) expect(keys).toContain(`${stem}_${form}`);
  }
});
