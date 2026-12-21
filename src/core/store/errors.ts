import type { RequestError } from '@/shared/lib/async';
import { ApiError } from '@/core/http';

/** Converts anything thrown inside a thunk into a serializable RequestError. */
export function toRequestError(error: unknown): RequestError {
  if (error instanceof ApiError) return { message: error.message, status: error.status };
  if (error instanceof Error) return { message: error.message };
  return { message: 'Unexpected error' };
}
