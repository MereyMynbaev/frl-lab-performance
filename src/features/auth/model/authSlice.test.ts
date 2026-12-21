import { configureStore } from '@reduxjs/toolkit';
import { ApiError } from '@/core/http';
import { tokenStorage } from '@/core/storage/tokenStorage';
import { createStubHttp } from '@/test/utils';
import { authReducer, restoreSession } from './authSlice';

function setup() {
  const http = createStubHttp();
  const store = configureStore({ reducer: { auth: authReducer }, middleware: (g) => g({ thunk: { extraArgument: { http } } }) });
  return { http, store };
}

describe('auth slice: restoreSession', () => {
  beforeEach(() => tokenStorage.set('tok_1'));
  afterEach(() => tokenStorage.clear());

  it('drops the token on 401', async () => {
    const { http, store } = setup();
    http.get.mockRejectedValue(new ApiError('Session expired', 401));
    await store.dispatch(restoreSession());
    expect(tokenStorage.get()).toBeNull();
    expect(store.getState().auth.sessionStatus).toBe('succeeded');
  });

  it('keeps the token on a transient network error and exposes a retryable error', async () => {
    const { http, store } = setup();
    http.get.mockRejectedValue(new ApiError('Service unavailable', 503));
    await store.dispatch(restoreSession());
    expect(tokenStorage.get()).toBe('tok_1');
    expect(store.getState().auth).toMatchObject({ sessionStatus: 'failed', sessionError: { status: 503 } });
  });
});
