/** Error thrown by every HttpClient implementation for non-2xx responses or network failures. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }

  /** status 0 = the request never reached the server (offline, DNS, CORS…). */
  get isNetworkError() {
    return this.status === 0;
  }
}
