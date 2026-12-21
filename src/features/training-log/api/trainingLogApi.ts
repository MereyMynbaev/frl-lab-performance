import type { HttpClient } from '@/core/http';
import type { TrainingLogResponse } from '@/shared/api/contracts';

/** Per-episode training log exported by the FRL evaluation module. */
export const trainingLogApi = {
  fetch: (http: HttpClient, limit: number) => http.get<TrainingLogResponse>(`/training-log?limit=${limit}`),
};
