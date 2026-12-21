import type { HttpClient } from '@/core/http';
import type { AuthResponse, LoginRequest, ProfileUpdateRequest, User } from '@/shared/api/contracts';

/** Data-access layer of the auth feature: endpoints only, no state, no UI. */
export const authApi = {
  login: (http: HttpClient, credentials: LoginRequest) => http.post<AuthResponse>('/auth/login', credentials),
  me: (http: HttpClient) => http.get<User>('/auth/me'),
  updateProfile: (http: HttpClient, patch: ProfileUpdateRequest) => http.patch<User>('/users/me', patch),
};
