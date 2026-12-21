import type { HttpClient } from '@/core/http';
import type { AdminUserUpdate, AuditEntry, Scenario, ScenarioUpdate, SystemStats, User } from '@/shared/api/contracts';

/** Administration endpoints. The server answers 403 for non-admin users. */
export const adminApi = {
  users: (http: HttpClient) => http.get<User[]>('/admin/users'),
  updateUser: (http: HttpClient, id: string, patch: AdminUserUpdate) => http.patch<User>(`/admin/users/${encodeURIComponent(id)}`, patch),
  scenarios: (http: HttpClient) => http.get<Scenario[]>('/scenarios'),
  updateScenario: (http: HttpClient, id: string, patch: ScenarioUpdate) => http.patch<Scenario>(`/admin/scenarios/${encodeURIComponent(id)}`, patch),
  audit: (http: HttpClient) => http.get<AuditEntry[]>('/admin/audit'),
  stats: (http: HttpClient) => http.get<SystemStats>('/admin/stats'),
};
