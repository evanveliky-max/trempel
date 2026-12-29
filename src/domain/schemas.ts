import { z } from 'zod';
import { AGE_GROUPS, AUDIENCES, CATEGORIES, COLORS, CONDITIONS, SEASONS, type Outfit, type Person, type Product, type Reaction } from './types';

/** Checks for data that comes from outside the code: saved data and API answers. */
export const productSchema: z.ZodType<Product> = z.object({
  id: z.string().min(1),
  name: z.string(),
  shopName: z.string(),
  shopUrl: z.string().nullable(),
  priceCents: z.number().int().nonnegative(),
  category: z.enum(CATEGORIES),
  color: z.enum(COLORS),
  audiences: z.array(z.enum(AUDIENCES)),
  seasons: z.array(z.enum(SEASONS)),
  image: z.object({ url: z.string(), ratio: z.number().positive() }),
});

const tagSchema = z.object({
  productId: z.string(),
  side: z.enum(['left', 'right']),
  x: z.number(),
  y: z.number(),
  line: z.string(),
});

export const outfitSchema: z.ZodType<Outfit> = z.object({
  id: z.string().min(1),
  title: z.string(),
  note: z.string().nullable(),
  audience: z.enum(AUDIENCES).nullable(),
  products: z.array(productSchema).min(1),
  figure: z.object({ url: z.string(), background: z.tuple([z.number(), z.number(), z.number()]), tags: z.array(tagSchema) }).nullable(),
});

export const personSchema: z.ZodType<Person> = z.object({
  id: z.string().min(1),
  name: z.string(),
  relationship: z.string(),
  photoId: z.string().nullable(),
  style: z.object({
    shoppingFor: z.enum([...AUDIENCES, 'any']).nullable(),
    ageGroup: z.enum(AGE_GROUPS).nullable(),
    temperatureC: z.number().int().nullable(),
    conditions: z.array(z.enum(CONDITIONS)),
  }),
});

export const reactionSchema: z.ZodType<Reaction> = z.enum(['like', 'dislike']);
