import { z } from 'zod';
import { outfitSchema, productSchema } from '../domain/schemas';
import type { StylistEvent } from './contract';

export const feedSchema = z.array(outfitSchema);
export const searchSchema = z.object({ items: z.array(productSchema), total: z.number().int().nonnegative() });
export const byIdsSchema = z.object({ products: z.array(productSchema), outfits: z.array(outfitSchema) });
export const alternativesSchema = z.array(productSchema).min(1);
export const tryOnSchema = z.object({ image: z.instanceof(Blob).refine((b) => b.size > 0 && b.type.startsWith('image/'), 'not a picture') });

export const stylistEventSchema: z.ZodType<StylistEvent> = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('step'),
    step: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    status: z.enum(['active', 'done']),
    detail: z.string().nullable(),
    swatches: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)),
  }),
  z.object({
    type: z.literal('outfits'),
    outfits: z.array(outfitSchema).min(1).refine((all) => new Set(all.map((o) => o.id)).size === all.length, 'the same id twice'),
  }),
]);
