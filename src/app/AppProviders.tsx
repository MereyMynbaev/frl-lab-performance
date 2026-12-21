import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { PreferencesProvider } from '@/features/settings';
import { AccessBridge } from './AccessBridge';
import type { AppStore } from './store';

/** Global providers: Redux (domain/server state) + Context (UI preferences, permissions). */
export function AppProviders({ store, children }: { store: AppStore; children: ReactNode }) {
  return (
    <Provider store={store}>
      <PreferencesProvider>
        <AccessBridge>{children}</AccessBridge>
      </PreferencesProvider>
    </Provider>
  );
}
