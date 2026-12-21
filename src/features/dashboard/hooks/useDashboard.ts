import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import type { AnalyticsFilter } from '@/shared/api/contracts';
import { usePolling } from '@/shared/hooks';
import { fetchDashboardScenarios, fetchSummary, filterChanged, selectDashboard } from '../model/dashboardSlice';

const REFRESH_MS = 30_000;

export function useDashboard() {
  const dispatch = useAppDispatch();
  const state = useSelector(selectDashboard);
  const { scenarioId, flowPattern } = state.filter;

  useEffect(() => {
    void dispatch(fetchSummary({ scenarioId, flowPattern }));
  }, [dispatch, scenarioId, flowPattern]);
  useEffect(() => {
    void dispatch(fetchDashboardScenarios());
  }, [dispatch]);

  const refresh = useCallback(() => void dispatch(fetchSummary({ scenarioId, flowPattern })), [dispatch, scenarioId, flowPattern]);
  usePolling(refresh, REFRESH_MS);

  const setFilter = useCallback((f: Partial<AnalyticsFilter>) => dispatch(filterChanged(f)), [dispatch]);
  return { ...state, refresh, setFilter };
}
