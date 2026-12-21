import { ApiError } from './ApiError';
import { BaseHttpClient, type HttpRequest, type TokenProvider } from './HttpClient';

/** Production implementation over the browser Fetch API. */
export class FetchHttpClient extends BaseHttpClient {
  constructor(
    private readonly baseUrl: string,
    getToken: TokenProvider,
    private readonly timeoutMs = 15_000,
  ) {
    super(getToken);
  }

  protected async send<T>({ method, url, body, headers }: HttpRequest): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${url}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === 'AbortError';
      throw new ApiError(aborted ? 'Request timed out' : 'Network error: server is unreachable', 0);
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 204) return undefined as T;
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        payload && typeof payload === 'object' && 'message' in payload
          ? String((payload as { message: unknown }).message)
          : response.statusText || `HTTP ${response.status}`;
      throw new ApiError(message, response.status);
    }
    return payload as T;
  }
}
