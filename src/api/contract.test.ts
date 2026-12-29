import { expect, test } from 'vitest';
import { EMPTY_STYLE } from '../domain/people';
import type { TrempelApi } from './contract';
import { ApiError } from './errors';
import { runContractTests } from './runContractTests';
import { createStubApi } from './stub';
import { validated } from './validated';

const make = () => createStubApi({ delayMs: 0, fail: 'none', compose: async () => new Blob(['x'], { type: 'image/png' }) });
runContractTests('stub', make);

test('an answer that does not fit the schema is an error, not a broken page', async () => {
  const broken = {
    ...make(),
    getFeed: async () => [{ id: 'x' }],
    createTryOn: async () => ({ image: new Blob(['<html>'], { type: 'text/html' }) }),
    askStylist: async function* () {
      yield { type: 'surprise' };
    },
  } as unknown as TrempelApi;
  const api = validated(broken);
  const bad = { code: 'bad_response' };
  await expect(api.getFeed({ locale: 'en', audience: null, dislikedIds: [] })).rejects.toMatchObject(bad);
  await expect(api.createTryOn({ photo: new Blob(), productIds: [] })).rejects.toMatchObject(bad);
  const read = async () => {
    for await (const _ of api.askStylist({ locale: 'en', text: '', style: EMPTY_STYLE, previousProductIds: [] }));
  };
  await expect(read()).rejects.toMatchObject(bad);
  await expect(read()).rejects.toBeInstanceOf(ApiError);
});
