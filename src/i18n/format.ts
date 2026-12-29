/** Intl's plain "en" is American; the design writes "29 Dec 2026". */
const intlLocale = (locale: string) => (locale === 'en' || locale === 'en-XA' ? 'en-GB' : locale);

export function formatPrice(cents: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: 'currency',
    currency: 'EUR',
    currencyDisplay: 'narrowSymbol', // some languages would write "29 EUR"
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export const formatTemperature = (celsius: number, locale: string): string =>
  new Intl.NumberFormat(intlLocale(locale), { style: 'unit', unit: 'celsius' }).format(celsius);
