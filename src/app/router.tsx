import { useSelector } from 'react-redux';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AdminPage } from '@/features/admin';
import { LoginPage, ProfilePage, RequireAuth, RequireRole, selectCurrentUser, type DemoAccount } from '@/features/auth';
import { DashboardPage } from '@/features/dashboard';
import { ExperimentDetailsPage, ExperimentsPage } from '@/features/experiments';
import { NotificationsPage } from '@/features/notifications';
import { SettingsPage } from '@/features/settings';
import { TrainingLogPage } from '@/features/training-log';
import { DEMO_ACCOUNTS } from '@/mocks';
import { config } from './config';
import { AppLayout } from './layout/AppLayout';

// All pages are imported statically and end up in the single initial bundle.
const demoAccounts: DemoAccount[] = config.useMockApi
  ? [
      { label: 'Admin', ...DEMO_ACCOUNTS.admin },
      { label: 'Researcher', ...DEMO_ACCOUNTS.researcher },
      { label: 'Viewer', ...DEMO_ACCOUNTS.viewer },
    ]
  : [];

/** The app layer passes the current user id into the admin feature (features do not read each other's state). */
function AdminRoute() {
  const user = useSelector(selectCurrentUser);
  return (
    <RequireRole roles={['admin']}>
      <AdminPage currentUserId={user?.id} />
    </RequireRole>
  );
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage demoAccounts={demoAccounts} />,
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'experiments', element: <ExperimentsPage /> },
      { path: 'experiments/:experimentId', element: <ExperimentDetailsPage /> },
      { path: 'training-log', element: <TrainingLogPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'settings', element: <SettingsPage mockApiEnabled={config.useMockApi} /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'admin', element: <AdminRoute /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
