import { lazy, type ComponentType } from 'react';
import { useSelector } from 'react-redux';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { loadAdminPage } from '@/features/admin';
import { LoginPage, loadProfilePage, RequireAuth, RequireRole, selectCurrentUser, type DemoAccount } from '@/features/auth';
import { loadDashboardPage } from '@/features/dashboard';
import { loadExperimentDetailsPage, loadExperimentsPage } from '@/features/experiments';
import { loadNotificationsPage } from '@/features/notifications';
import { loadSettingsPage } from '@/features/settings';
import { loadTrainingLogPage } from '@/features/training-log';
import { DEMO_ACCOUNTS } from '@/mocks';
import { config } from './config';
import { AppLayout } from './layout/AppLayout';

// React.lazy: every feature page except the entry (login) route is a separate JS chunk,
// downloaded on first navigation (the layout's <Suspense> shows a loader meanwhile).
const page = <P extends object>(loader: () => Promise<{ default: ComponentType<P> }>) => lazy(loader);
const DashboardPage = page(loadDashboardPage);
const ExperimentsPage = page(loadExperimentsPage);
const ExperimentDetailsPage = page(loadExperimentDetailsPage);
const TrainingLogPage = page(loadTrainingLogPage);
const NotificationsPage = page(loadNotificationsPage);
const SettingsPage = page(loadSettingsPage);
const ProfilePage = page(loadProfilePage);
const AdminPage = page(loadAdminPage);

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
