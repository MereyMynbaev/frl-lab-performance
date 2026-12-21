import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import { fetchScenarios } from '../model/catalogSlice';
import { fetchExperiments, filtersChanged, type ExperimentFilters } from '../model/experimentsSlice';
import { selectExperimentFilters, selectExperimentsMeta, selectScenarioMap, selectVisibleExperiments } from '../model/selectors';

/** Loads experiments and scenarios on mount and exposes the filtered list with its async status. */
export function useExperiments() {
  const dispatch = useAppDispatch();
  const experiments = useSelector(selectVisibleExperiments);
  const { status, error, ids } = useSelector(selectExperimentsMeta);
  const filters = useSelector(selectExperimentFilters);
  const scenarios = useSelector(selectScenarioMap);

  useEffect(() => {
    void dispatch(fetchExperiments());
    void dispatch(fetchScenarios());
  }, [dispatch]);

  const reload = useCallback(() => dispatch(fetchExperiments({ force: true })), [dispatch]);
  const setFilters = useCallback((f: Partial<ExperimentFilters>) => dispatch(filtersChanged(f)), [dispatch]);

  return { experiments, scenarios, totalCount: ids.length, status, error, filters, setFilters, reload };
}
