import { configureStore } from '@reduxjs/toolkit';
import { ApiError } from '@/core/http';
import type { Run } from '@/shared/api/contracts';
import { createStubHttp } from '@/test/utils';
import { aggregateRuns } from './selectors';
import { changeRunStatus, fetchRuns, runsReducer } from './runsSlice';

const run = (id: string, status: Run['status'], wait?: number): Run => ({
  id,
  experimentId: 'e1',
  seed: Number(id.slice(1)),
  status,
  progress: status === 'completed' ? 1 : 0,
  startedAt: null,
  finishedAt: null,
  metrics: wait === undefined ? null : { avgWaitingTime: wait, avgQueueLength: 1, throughput: 100, unfinishedTrips: 0, commVolumeMb: 0, trainingTimeMin: 1 },
  learningCurve: wait === undefined ? [] : [2, 1],
  error: null,
});

function setup() {
  const http = createStubHttp();
  const store = configureStore({ reducer: { runs: runsReducer }, middleware: (gdm) => gdm({ thunk: { extraArgument: { http } } }) });
  return { http, store };
}

describe('runs slice', () => {
  it('applies a cancel optimistically and rolls back when the server rejects it', async () => {
    const { http, store } = setup();
    http.get.mockResolvedValue([run('r1', 'running')]);
    await store.dispatch(fetchRuns({ experimentId: 'e1' }));

    let reject!: (e: unknown) => void;
    http.post.mockReturnValue(new Promise((_, r) => (reject = r)));
    const pending = store.dispatch(changeRunStatus({ runId: 'r1', action: 'cancel' }));
    expect(store.getState().runs.entities.r1?.status).toBe('cancelled'); // instant UI

    reject(new ApiError('Run already finished', 409));
    await pending;
    expect(store.getState().runs.entities.r1?.status).toBe('running'); // rollback
    expect(store.getState().runs.mutationError?.message).toBe('Run already finished');
  });

  it('ignores a second click on the same run while the first request is in flight', async () => {
    const { http, store } = setup();
    http.get.mockResolvedValue([run('r1', 'failed')]);
    await store.dispatch(fetchRuns({ experimentId: 'e1' }));
    http.post.mockReturnValue(new Promise(() => {}));
    void store.dispatch(changeRunStatus({ runId: 'r1', action: 'retry' }));
    void store.dispatch(changeRunStatus({ runId: 'r1', action: 'retry' }));
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('keeps the last good data when a silent background refresh fails', async () => {
    const { http, store } = setup();
    http.get.mockResolvedValueOnce([run('r1', 'running')]);
    await store.dispatch(fetchRuns({ experimentId: 'e1' }));
    http.get.mockRejectedValueOnce(new ApiError('down', 503));
    await store.dispatch(fetchRuns({ experimentId: 'e1', silent: true }));
    expect(store.getState().runs.byExperiment.e1?.status).toBe('succeeded');
    expect(store.getState().runs.ids).toEqual(['r1']);
  });
});

describe('aggregateRuns', () => {
  it('averages completed runs only and reports the 95% CI', () => {
    const agg = aggregateRuns([run('r1', 'completed', 10), run('r2', 'completed', 12), run('r3', 'failed'), run('r4', 'completed', 14)]);
    expect(agg.completed).toBe(3);
    const wait = agg.metrics.find((m) => m.key === 'avgWaitingTime')!;
    expect(wait.mean).toBe(12);
    expect(wait.ci95).toBeCloseTo(4.97, 2); // t(2)=4.303 · 2 / √3
    expect(agg.learningCurve).toEqual([2, 1]);
  });
});
