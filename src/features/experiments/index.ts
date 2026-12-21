// Public API of the experiments feature. Other layers import from here only.
export { experimentsReducer, fetchExperiments, createExperiment, startExperiment, type ExperimentsState } from './model/experimentsSlice';
export { runsReducer, fetchRuns, changeRunStatus, type RunsState } from './model/runsSlice';
export { catalogReducer, fetchScenarios, type CatalogState } from './model/catalogSlice';
export { aggregateRuns } from './model/selectors';

export const loadExperimentsPage = () => import('./containers/ExperimentsPage');
export const loadExperimentDetailsPage = () => import('./containers/ExperimentDetailsPage');
