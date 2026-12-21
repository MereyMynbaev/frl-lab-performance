import { FetchHttpClient, MockHttpClient, type HttpClient } from '@/core/http';
import { tokenStorage } from '@/core/storage/tokenStorage';
import type { ThunkServices } from '@/core/store';
import { createMockBackend, loadPersistedDb, persistDb } from '@/mocks';
import { config } from './config';

/**
 * Composition root for infrastructure: the ONLY place that decides which
 * concrete HttpClient implementation the application uses.
 */
export function createServices(): ThunkServices {
  const http: HttpClient = config.useMockApi
    ? new MockHttpClient(createMockBackend(loadPersistedDb(), { onChange: persistDb }), tokenStorage.get)
    : new FetchHttpClient(config.apiUrl, tokenStorage.get);
  return { http };
}
