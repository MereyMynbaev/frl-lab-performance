import type { HttpMethod, HttpRequest, MockResponse } from '@/core/http';

export interface RouteContext {
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  userId: string | null;
}

type RouteHandler = (ctx: RouteContext) => MockResponse;

interface Route {
  method: HttpMethod;
  pattern: RegExp;
  keys: string[];
  handler: RouteHandler;
  public: boolean;
}

/** Minimal Express-like router: `router.get('/experiments/:id', handler)`. */
export class MockRouter {
  private routes: Route[] = [];

  constructor(private readonly resolveUser: (token: string | null) => string | null) {}

  private add(method: HttpMethod, path: string, handler: RouteHandler, isPublic = false) {
    const keys: string[] = [];
    const pattern = new RegExp(
      '^' + path.replace(/:([a-zA-Z]+)/g, (_, key: string) => (keys.push(key), '([^/]+)')) + '$',
    );
    this.routes.push({ method, pattern, keys, handler, public: isPublic });
    return this;
  }

  get = (path: string, h: RouteHandler, isPublic?: boolean) => this.add('GET', path, h, isPublic);
  post = (path: string, h: RouteHandler, isPublic?: boolean) => this.add('POST', path, h, isPublic);
  patch = (path: string, h: RouteHandler, isPublic?: boolean) => this.add('PATCH', path, h, isPublic);
  delete = (path: string, h: RouteHandler, isPublic?: boolean) => this.add('DELETE', path, h, isPublic);

  handle = (req: HttpRequest): MockResponse => {
    const [path, search = ''] = req.url.split('?');
    for (const route of this.routes) {
      if (route.method !== req.method) continue;
      const match = route.pattern.exec(path!);
      if (!match) continue;

      const token = req.headers.Authorization?.replace(/^Bearer\s+/, '') ?? null;
      const userId = this.resolveUser(token);
      if (!route.public && !userId) return { status: 401, body: { message: 'Session expired. Please sign in again.' } };

      const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match[i + 1]!)]));
      try {
        return route.handler({ params, query: new URLSearchParams(search), body: req.body, userId });
      } catch (e) {
        return { status: 500, body: { message: e instanceof Error ? e.message : 'Internal server error' } };
      }
    }
    return { status: 404, body: { message: `Cannot ${req.method} ${path}` } };
  };
}
