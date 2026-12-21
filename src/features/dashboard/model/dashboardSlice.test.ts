import { configureStore } from '@reduxjs/toolkit';
import type { AnalyticsFilter, AnalyticsSummary } from '@/shared/api/contracts';
import { createStubHttp } from '@/test/utils';
import { dashboardReducer, fetchSummary } from './dashboardSlice';

const summary = (filter: AnalyticsFilter) => ({ filter }) as AnalyticsSummary;

describe('dashboard slice', () => {
  it('ignores a stale response that arrives after a newer request', async () => {
    const http = createStubHttp();
    const store = configureStore({
      reducer: { dashboard: dashboardReducer },
      middleware: (gdm) => gdm({ thunk: { extraArgument: { http } } }),
    });
    const resolvers: Array<(v: AnalyticsSummary) => void> = [];
    http.get.mockImplementation(() => new Promise((r) => resolvers.push(r)));

    const uniform: AnalyticsFilter = { scenarioId: 'all', flowPattern: 'uniform' };
    const peak: AnalyticsFilter = { scenarioId: 'all', flowPattern: 'peak' };
    const slow = store.dispatch(fetchSummary(uniform)); // user picks "uniform"
    const fast = store.dispatch(fetchSummary(peak)); // …then quickly "peak"

    resolvers[1]!(summary(peak));
    await fast;
    resolvers[0]!(summary(uniform)); // the old request finishes last
    await slow;

    expect(store.getState().dashboard.summary?.filter.flowPattern).toBe('peak');
    expect(store.getState().dashboard.status).toBe('succeeded');
  });
});
