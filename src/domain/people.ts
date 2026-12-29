import type { Audience, Style } from './types';

export const YOU_ID = 'you';
/** More would not fit on the card. */
export const MAX_PEOPLE = 6;
export const MAX_NAME = 24;
export const EMPTY_STYLE: Style = { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] };

export const audienceOf = ({ shoppingFor }: Style): Audience | null => (shoppingFor === 'any' ? null : shoppingFor);

/** Cuts to MAX_NAME without splitting an emoji. */
export function cleanName(text: string): string {
  let out = '';
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    if (out.length + segment.length > MAX_NAME) break;
    out += segment;
  }
  return out;
}
