import { ApiError } from '@/core/http';
import type { AnalyticsSummary, AppNotification, Experiment, Run, TrainingLogResponse } from '@/shared/api/contracts';
import { createTestHttp, login } from '@/test/utils';
import { DEMO_ACCOUNTS } from './db';

const newExperiment = (name: string, scenarioId = 's1') => ({
  name,
  description: '',
  config: { scenarioId, method: 'frl_fedavg', flowPattern: 'peak', aggregationInterval: 5, episodes: 100, seeds: 5 },
});

describe('mock REST backend', () => {
  afterEach(() => vi.useRealTimers());

  it('rejects wrong credentials (401) and disabled accounts (403)', async () => {
    const { http } = createTestHttp();
    await expect(http.post('/auth/login', { email: DEMO_ACCOUNTS.admin.email, password: 'nope' })).rejects.toMatchObject({ status: 401 });
    await expect(http.post('/auth/login', { email: 'arman@frl.lab', password: 'arman123' })).rejects.toMatchObject({ status: 403 });
  });

  it('protects private routes and reports unknown routes', async () => {
    const { http, setToken } = createTestHttp();
    const error = await http.get('/experiments').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    await login(http, setToken);
    await expect(http.get('/nope')).rejects.toMatchObject({ status: 404 });
  });

  it('enforces roles: viewers cannot create experiments, only admins reach /admin', async () => {
    const { http, setToken } = createTestHttp();
    await login(http, setToken, 'viewer');
    await expect(http.post('/experiments', newExperiment('x'))).rejects.toMatchObject({ status: 403 });
    await login(http, setToken, 'researcher');
    await expect(http.get('/admin/users')).rejects.toMatchObject({ status: 403 });
    await login(http, setToken, 'admin');
    await expect(http.get('/admin/users')).resolves.toHaveLength(5);
  });

  it('validates experiment configuration (422) and rejects disabled scenarios', async () => {
    const { http, setToken } = createTestHttp();
    await login(http, setToken);
    await expect(http.post('/experiments', { ...newExperiment('x'), name: ' ' })).rejects.toMatchObject({ status: 422 });
    await expect(http.post('/experiments', newExperiment('y', 's3'))).rejects.toMatchObject({ status: 422, message: expect.stringContaining('disabled') });
  });

  it('runs an experiment: queued → running → completed with metrics and a notification', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { http, setToken } = createTestHttp();
    await login(http, setToken);
    const exp = await http.post<Experiment>('/experiments', newExperiment('lifecycle'));
    expect(exp.status).toBe('draft');

    await http.post(`/experiments/${exp.id}/start`);
    expect((await http.get<Run[]>(`/experiments/${exp.id}/runs`)).every((r) => r.status === 'running')).toBe(true);

    vi.setSystemTime(Date.now() + 60_000); // simulated time passes
    const runs = await http.get<Run[]>(`/experiments/${exp.id}/runs`);
    expect(runs.every((r) => r.status === 'completed' || r.status === 'failed')).toBe(true);
    expect(runs.find((r) => r.status === 'completed')?.metrics?.avgWaitingTime).toBeGreaterThan(0);
    const [latest] = await http.get<AppNotification[]>('/notifications');
    expect(latest?.title).toBe('Experiment finished');
  });

  it('aggregates results per method with a 95% confidence interval', async () => {
    const { http, setToken } = createTestHttp();
    await login(http, setToken);
    const s = await http.get<AnalyticsSummary>('/analytics/summary?scenario=s1&flow=uniform');
    const frl = s.methods.find((m) => m.method === 'frl_fedavg')!;
    expect(frl.runs).toBeGreaterThanOrEqual(5);
    expect(frl.ci95).toBeGreaterThan(0);
    expect(s.aggregationSweep.map((r) => r.interval)).toEqual([1, 5, 10, 20]);
  });

  it('simulates network failures', async () => {
    const { http } = createTestHttp({ failureRate: 1 });
    await expect(http.post('/auth/login', DEMO_ACCOUNTS.researcher)).rejects.toMatchObject({ status: 503 });
  });

  it('serves a deterministic training log of the requested size (≥ 2 000 records)', async () => {
    const { http, setToken } = createTestHttp();
    await login(http, setToken);
    const a = await http.get<TrainingLogResponse>('/training-log?limit=2000');
    const b = await http.get<TrainingLogResponse>('/training-log?limit=2000');
    expect(a.total).toBe(2000);
    expect(new Set(a.entries.map((e) => e.id)).size).toBe(2000);
    expect(a.entries.slice(0, 50)).toEqual(b.entries.slice(0, 50));
    // FRL episodes after a FedAvg round carry update traffic; other methods never do.
    expect(a.entries.some((e) => e.method === 'frl_fedavg' && e.aggregated && e.updateMb > 0)).toBe(true);
    expect(a.entries.filter((e) => e.method !== 'frl_fedavg').every((e) => e.updateMb === 0)).toBe(true);
  });
});
