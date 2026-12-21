import { ApiError } from './ApiError';
import { BaseHttpClient, type HttpRequest, type TokenProvider } from './HttpClient';
import { networkSimulation, type NetworkSimulationConfig } from './networkSimulation';

export interface MockResponse {
  status: number;
  body?: unknown;
}

/** Anything that can answer an HTTP request in-process (the mock backend). */
export type MockRequestHandler = (request: HttpRequest) => MockResponse | Promise<MockResponse>;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * HttpClient that talks to an in-memory backend instead of the network.
 * It reproduces realistic network behaviour — latency and random failures —
 * so loading and error states can be demonstrated without a server.
 */
export class MockHttpClient extends BaseHttpClient {
  constructor(
    private readonly handler: MockRequestHandler,
    getToken: TokenProvider,
    private readonly config: { get(): NetworkSimulationConfig } = networkSimulation,
  ) {
    super(getToken);
  }

  protected async send<T>(request: HttpRequest): Promise<T> {
    const { minLatencyMs, maxLatencyMs, failureRate } = this.config.get();
    await delay(minLatencyMs + Math.random() * Math.max(0, maxLatencyMs - minLatencyMs));

    if (Math.random() < failureRate) {
      throw new ApiError('Simulated network failure (503 Service Unavailable)', 503);
    }

    // JSON round-trip: the client never shares object references with the "server".
    const wireRequest = { ...request, body: request.body === undefined ? undefined : JSON.parse(JSON.stringify(request.body)) };
    const { status, body } = await this.handler(wireRequest);
    const payload = body === undefined ? undefined : JSON.parse(JSON.stringify(body));

    if (status >= 400) {
      const message = payload && typeof payload === 'object' && 'message' in payload ? String(payload.message) : `HTTP ${status}`;
      throw new ApiError(message, status);
    }
    return payload as T;
  }
}
