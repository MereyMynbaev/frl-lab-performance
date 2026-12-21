/** Runtime configuration read from Vite env variables (see .env.example). */
export const config = {
  useMockApi: import.meta.env.VITE_USE_MOCK_API !== 'false',
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
} as const;
