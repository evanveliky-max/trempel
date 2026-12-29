import { createContext, useContext } from 'react';
import type { TrempelApi } from './contract';
import { createStubApi, type StubOptions } from './stub';
import { validated } from './validated';

const NORMAL: StubOptions = { delayMs: 600, stepMs: 2200, tryOnMs: 1250, fail: 'none' };

/** ?stub=slow | error | offline | fast, before the #. Shows any state without a backend. */
export function stubOptions(search: string): StubOptions {
  switch (new URLSearchParams(search).get('stub')) {
    case 'slow':
      return { delayMs: 3000, fail: 'none' };
    case 'fast':
      return { delayMs: 0, fail: 'none' };
    case 'error':
      return { ...NORMAL, fail: 'try-on' };
    case 'offline':
      return { ...NORMAL, fail: 'all' };
    default:
      return NORMAL;
  }
}

// A real backend goes here: write its client, let it pass runContractTests, replace createStubApi.
const api = validated(createStubApi(stubOptions(location.search)));

/** Tests put their own API here. */
export const ApiContext = createContext<TrempelApi>(api);

/** The only way for screens to reach the backend. */
export const useApi = (): TrempelApi => useContext(ApiContext);
