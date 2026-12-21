import { MockHttpClient, type HttpClient } from '@/core/http';
import { createMockBackend, createSeedDb, DEMO_ACCOUNTS } from '@/mocks';
import type { UserRole } from '@/shared/api/contracts';
import { createAppStore } from '@/app/store';

/** Mock HTTP client without latency or random failures (deterministic tests). */
export function createTestHttp(opts: { failureRate?: number } = {}) {
  let token: string | null = null;
  const db = createSeedDb();
  const http = new MockHttpClient(createMockBackend(db), () => token, {
    get: () => ({ minLatencyMs: 0, maxLatencyMs: 0, failureRate: opts.failureRate ?? 0 }),
  });
  return { http, db, setToken: (t: string | null) => (token = t) };
}

export async function login(http: HttpClient, setToken: (t: string) => void, role: UserRole = 'researcher') {
  const { token } = await http.post<{ token: string }>('/auth/login', DEMO_ACCOUNTS[role]);
  setToken(token);
}

export async function createLoggedInStore(role: UserRole = 'researcher') {
  const { http, db, setToken } = createTestHttp();
  await login(http, setToken, role);
  return { store: createAppStore({ http }), http, db };
}

/** HttpClient stub whose methods are vi.fn() — for unit-testing thunks in isolation. */
export function createStubHttp(): { [K in keyof HttpClient]: ReturnType<typeof vi.fn> } & HttpClient {
  return { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } as never;
}
