import type { HttpClient } from '@/core/http';
import type { AnalyticsFilter, AnalyticsSummary, Scenario } from '@/shared/api/contracts';

export const analyticsApi = {
  summary: (http: HttpClient, f: AnalyticsFilter) =>
    http.get<AnalyticsSummary>(`/analytics/summary?scenario=${encodeURIComponent(f.scenarioId)}&flow=${encodeURIComponent(f.flowPattern)}`),
  scenarios: (http: HttpClient) => http.get<Scenario[]>('/scenarios'),
};
