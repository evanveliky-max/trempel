/** network: no answer. failed: the backend could not do it. bad_response: an answer that does not fit the contract. */
export type ApiErrorCode = 'network' | 'failed' | 'bad_response';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string = code, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApiError';
    this.code = code;
  }
}

/** The person left or cancelled. Not a failure, nothing to show. */
export const isAbort = (e: unknown): boolean => e instanceof Error && e.name === 'AbortError';
