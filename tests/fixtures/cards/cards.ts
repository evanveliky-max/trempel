/**
 * Cards as people have them in their photos, saved by the app on 29 Dec 2026 (TRM1). Never make them anew:
 * those in v2 on 30 Dec 2026 (TRM2, the garment bag);
 * they prove that a card which was saved once can still be read. A new format gets new files beside them.
 */
const style = (shoppingFor: string | null, ageGroup: string | null, temperatureC: number | null, conditions: string[]) => ({ shoppingFor, ageGroup, temperatureC, conditions });

export const LIKES = ['feed-coat', 'feed-dress'];
export const PICKS = ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'];

/** colour: of the whole photo. null: no photo. */
export const PEOPLE = [
  { name: '', relationship: '', style: style('women', '18-34', -5, ['snowy']), colour: [0xb0, 0x50, 0x50], size: [900, 1200] },
  { name: 'Мама 👩‍👧', relationship: 'Family', style: style('women', '55+', 21, ['humid', 'windy']), colour: [0x50, 0xa0, 0x60], size: [720, 1280] },
  { name: 'Maximiliana Konstantinop', relationship: 'Friend', style: style('any', null, null, []), colour: [0x50, 0x60, 0xb0], size: [1200, 900] },
  { name: 'Kim', relationship: '', style: style(null, null, null, []), colour: null, size: null },
  { name: '李雷', relationship: 'Partner', style: style('men', '35-54', 40, ['rainy']), colour: [0xb0, 0xa0, 0x40], size: [1000, 1000] },
  { name: 'Олександр', relationship: 'Friend', style: style('men', '18-34', 0, []), colour: [0x90, 0x50, 0xa0], size: [900, 1200] },
] as const;
