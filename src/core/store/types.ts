import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import type { RequestError } from '@/shared/lib/async';
import type { HttpClient } from '@/core/http';

/**
 * Services injected into every thunk through `thunk.extraArgument`.
 * This is the DI container of the Redux layer: thunks never import a
 * concrete HTTP client, which makes them trivially testable.
 */
export interface ThunkServices {
  http: HttpClient;
}

/** Standard config for createAsyncThunk across all features. */
export interface AppThunkConfig {
  extra: ThunkServices;
  rejectValue: RequestError;
}

/** Dispatch type that understands thunks, without depending on the concrete RootState. */
export type CoreDispatch = ThunkDispatch<unknown, ThunkServices, UnknownAction>;
