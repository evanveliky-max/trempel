import { z } from 'zod';
import type { TrempelApi } from './contract';
import { ApiError } from './errors';
import { alternativesSchema, byIdsSchema, feedSchema, searchSchema, stylistEventSchema, tryOnSchema } from './schemas';

function check<T>(schema: z.ZodType<T>, answer: unknown): T {
  const parsed = schema.safeParse(answer);
  if (parsed.success) return parsed.data;
  throw new ApiError('bad_response', z.prettifyError(parsed.error));
}

/** Checks every answer, so that a mistake of a backend shows up at once and not three screens later. */
export function validated(api: TrempelApi): TrempelApi {
  return {
    getFeed: async (q, s) => check(feedSchema, await api.getFeed(q, s)),
    searchProducts: async (q, s) => check(searchSchema, await api.searchProducts(q, s)),
    getByIds: async (q, s) => check(byIdsSchema, await api.getByIds(q, s)),
    getAlternatives: async (q, s) => check(alternativesSchema, await api.getAlternatives(q, s)),
    createTryOn: async (q, s) => check(tryOnSchema, await api.createTryOn(q, s)),
    async *askStylist(q, s) {
      for await (const event of api.askStylist(q, s)) yield check(stylistEventSchema, event);
    },
  };
}
