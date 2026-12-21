export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  body?: unknown;
  headers: Record<string, string>;
}

/**
 * Data-access abstraction (Dependency Inversion).
 * Feature API modules depend on this interface only; the concrete
 * implementation (real fetch or mock backend) is chosen in the composition root.
 */
export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
  patch<T>(url: string, body?: unknown): Promise<T>;
  delete<T>(url: string): Promise<T>;
}

export type TokenProvider = () => string | null;

/** Template-method base: subclasses implement only `send`. */
export abstract class BaseHttpClient implements HttpClient {
  constructor(protected readonly getToken: TokenProvider) {}

  protected abstract send<T>(request: HttpRequest): Promise<T>;

  private build(method: HttpMethod, url: string, body?: unknown): HttpRequest {
    const token = this.getToken();
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    return { method, url, body, headers };
  }

  get<T>(url: string) {
    return this.send<T>(this.build('GET', url));
  }
  post<T>(url: string, body?: unknown) {
    return this.send<T>(this.build('POST', url, body));
  }
  patch<T>(url: string, body?: unknown) {
    return this.send<T>(this.build('PATCH', url, body));
  }
  delete<T>(url: string) {
    return this.send<T>(this.build('DELETE', url));
  }
}
