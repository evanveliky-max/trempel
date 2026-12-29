export type Category = 'tops' | 'bottoms' | 'outerwear' | 'dresses' | 'shoes' | 'accessories';
export type Color = 'black' | 'white' | 'grey' | 'beige' | 'brown' | 'navy' | 'blue' | 'green' | 'red' | 'pink';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Audience = 'women' | 'men';
export type Condition = 'rainy' | 'snowy' | 'windy' | 'humid';
export type AgeGroup = '18-34' | '35-54' | '55+';
export type Reaction = 'like' | 'dislike';

export const CATEGORIES: readonly Category[] = ['tops', 'bottoms', 'outerwear', 'dresses', 'shoes', 'accessories'];
export const COLORS: readonly Color[] = ['black', 'white', 'grey', 'beige', 'brown', 'navy', 'blue', 'green', 'red', 'pink'];
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const AUDIENCES: readonly Audience[] = ['women', 'men'];
export const CONDITIONS: readonly Condition[] = ['rainy', 'snowy', 'windy', 'humid'];
export const AGE_GROUPS: readonly AgeGroup[] = ['18-34', '35-54', '55+'];

export interface Product {
  id: string;
  name: string;
  shopName: string;
  shopUrl: string | null;
  priceCents: number;
  category: Category;
  color: Color;
  audiences: Audience[];
  seasons: Season[];
  /** ratio = width / height */
  image: { url: string; ratio: number };
}

export interface Outfit {
  id: string;
  title: string;
  note: string | null;
  audience: Audience | null;
  products: Product[];
}

export interface Style {
  shoppingFor: Audience | 'any' | null;
  ageGroup: AgeGroup | null;
  temperatureC: number | null;
  conditions: Condition[];
}

export interface Person {
  id: string;
  /** Empty for You: the interface shows the translated word. */
  name: string;
  relationship: string;
  style: Style;
  photoId: string | null;
}

export interface Filters {
  category: Category | null;
  audience: Audience | null;
  colors: Color[];
  seasons: Season[];
  minCents: number | null;
  maxCents: number | null;
}
