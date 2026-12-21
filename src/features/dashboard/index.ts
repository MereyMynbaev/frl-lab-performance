/** Public API of the dashboard (evaluation overview) feature. */
export { dashboardReducer, fetchSummary, selectDashboard, type DashboardState, type DashboardRootState } from './model/dashboardSlice';
export { default as DashboardPage } from './containers/DashboardPage';
