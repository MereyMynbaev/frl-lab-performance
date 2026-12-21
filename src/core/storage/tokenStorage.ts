const KEY = 'frl-lab.token';

/** Persists the session token. Kept behind a tiny facade so it can move to cookies later. */
export const tokenStorage = {
  get: (): string | null => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => localStorage.setItem(KEY, token),
  clear: () => localStorage.removeItem(KEY),
};
