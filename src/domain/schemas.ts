import { z } from 'zod';
import { AGE_GROUPS, AUDIENCES, CATEGORIES, COLORS, CONDITIONS, SEASONS, type Outfit, type Product, type Reaction } from './types';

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

const share = z.number().min(0).max(1);

export const outfitSchema: z.ZodType<Outfit> = z.object({
  id: z.string().min(1),
  title: z.string(),
  note: z.string().nullable(),
  audience: z.enum(AUDIENCES).nullable(),
  products: z.array(productSchema).min(1),
  photo: z
    .object({
      url: z.string(),
      ratio: z.number().positive(),
      tags: z.array(z.object({ productId: z.string(), left: share, right: share, y: share })),
    })
    .optional(),
});

export const styleFields = {
  shoppingFor: z.enum([...AUDIENCES, 'any']).nullable(),
  ageGroup: z.enum(AGE_GROUPS).nullable(),
  temperatureC: z.number().int().nullable(),
  conditions: z.array(z.enum(CONDITIONS)),
};
export const personFields = {
  id: z.string().min(1),
  name: z.string(),
  relationship: z.string(),
  photoId: z.string().nullable(),
  style: z.object(styleFields),
};

export const reactionSchema: z.ZodType<Reaction> = z.enum(['like', 'dislike']);
