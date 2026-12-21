/**
 * Public API of the auth feature. Everything not exported here is private
 * to the feature and may change without affecting the rest of the app.
 */
export { authReducer, login, loggedOut, restoreSession, signOut, updateProfile, type AuthState } from './model/authSlice';
export { selectCurrentUser, selectIsAuthenticated, type AuthRootState } from './model/selectors';
export { useAuth } from './hooks/useAuth';
export { RequireAuth } from './containers/RequireAuth';
export { RequireRole } from './containers/RequireRole';
export type { DemoAccount } from './containers/LoginPage';
export { LoginForm } from './ui/LoginForm';

// The login page is the entry route for new visitors: it ships in the initial bundle,
// because lazy-loading it would add a request waterfall before the first paint.
export { default as LoginPage } from './containers/LoginPage';
// Other route-level components are lazy-loaded by the router (code splitting per feature).
export const loadProfilePage = () => import('./containers/ProfilePage');
