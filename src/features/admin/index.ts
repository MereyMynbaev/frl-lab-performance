/** Public API of the admin feature. */
export { adminReducer, updateUser, toggleScenario, type AdminState } from './model/adminSlice';
export const loadAdminPage = () => import('./containers/AdminPage');
