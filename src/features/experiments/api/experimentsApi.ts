import type { HttpClient } from '@/core/http';
import type { CreateExperimentRequest, Experiment, Run, Scenario, ValidationCheck } from '@/shared/api/contracts';

const id = encodeURIComponent;

/** Data-access layer of the experiments feature: endpoints only, no state, no UI. */
export const experimentsApi = {
  list: (http: HttpClient) => http.get<Experiment[]>('/experiments'),
  get: (http: HttpClient, experimentId: string) => http.get<Experiment>(`/experiments/${id(experimentId)}`),
  create: (http: HttpClient, req: CreateExperimentRequest) => http.post<Experiment>('/experiments', req),
  start: (http: HttpClient, experimentId: string) => http.post<Experiment>(`/experiments/${id(experimentId)}/start`),
  runs: (http: HttpClient, experimentId: string) => http.get<Run[]>(`/experiments/${id(experimentId)}/runs`),
  checks: (http: HttpClient, experimentId: string) => http.get<ValidationCheck[]>(`/experiments/${id(experimentId)}/checks`),
  cancelRun: (http: HttpClient, runId: string) => http.post<Run>(`/runs/${id(runId)}/cancel`),
  retryRun: (http: HttpClient, runId: string) => http.post<Run>(`/runs/${id(runId)}/retry`),
  scenarios: (http: HttpClient) => http.get<Scenario[]>('/scenarios'),
};
