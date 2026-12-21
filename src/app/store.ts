import { combineReducers, configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { ThunkServices } from '@/core/store';
import { adminReducer } from '@/features/admin';
import { authReducer, loggedOut } from '@/features/auth';
import { dashboardReducer } from '@/features/dashboard';
import { catalogReducer, experimentsReducer, runsReducer } from '@/features/experiments';
import { notificationsReducer } from '@/features/notifications';
import { trainingLogReducer } from '@/features/training-log';
import { createListeners } from './listeners';

/** Each feature contributes one (or more) slice reducer: the root reducer is composed here. */
const appReducer = combineReducers({
  auth: authReducer,
  dashboard: dashboardReducer,
  experiments: experimentsReducer,
  runs: runsReducer,
  catalog: catalogReducer,
  notifications: notificationsReducer,
  admin: adminReducer,
  trainingLog: trainingLogReducer,
});

export type RootState = ReturnType<typeof appReducer>;

/** On logout every slice returns to its initial state: no data leaks between sessions. */
const rootReducer = (state: RootState | undefined, action: UnknownAction): RootState =>
  appReducer(loggedOut.match(action) ? undefined : state, action);

/**
 * Store factory (not a singleton) so tests and the app can inject different services,
 * e.g. a mock backend with a fixed seed or a failing HTTP client.
 */
export function createAppStore(services: ThunkServices, preloadedState?: Partial<RootState>) {
  const listeners = createListeners();
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: services },
        // Dev-only state checks would walk the 10k-record training log on every action.
        immutableCheck: { ignoredPaths: ['trainingLog.entries'] },
        serializableCheck: { ignoredPaths: ['trainingLog.entries'], ignoredActionPaths: ['meta.arg', 'meta.baseQueryMeta', 'payload.entries'] },
      }).prepend(listeners.middleware),
    devTools: import.meta.env.DEV,
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
