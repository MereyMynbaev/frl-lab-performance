import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from '@/app/AppProviders';
import { router } from '@/app/router';
import { createServices } from '@/app/services';
import { createAppStore } from '@/app/store';
import { restoreSession } from '@/features/auth';
import '@/shared/styles/global.css';

const store = createAppStore(createServices());
// Restore a persisted session once, before the first render (not in an effect: StrictMode would run it twice).
void store.dispatch(restoreSession());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders store={store}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
