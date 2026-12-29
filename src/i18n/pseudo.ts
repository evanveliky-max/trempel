const ACCENTS: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', y: 'ý', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', n: 'ñ', c: 'ç' };

/** Fake translation for tests: accented and about 50% longer. {{placeholders}} and <tags> stay as they are. */
export function pseudo(text: string): string {
  const body = text
    .split(/(\{\{.*?\}\}|<[^>]+>)/)
    .map((part, i) => (i % 2 ? part : [...part].map((ch) => ACCENTS[ch] ?? ch).join('')))
    .join('');
  return `${body} ${'~'.repeat(Math.max(1, Math.ceil(text.length * 0.5) - 1))}`;
}
