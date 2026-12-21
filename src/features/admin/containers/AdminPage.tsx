import { useState } from 'react';
import { useDocumentTitle } from '@/shared/hooks';
import { Button, Card, ErrorState, PageHeader, PageLoader, Tabs } from '@/shared/ui';
import { useAdmin } from '../hooks/useAdmin';
import { AuditLog } from '../ui/AuditLog';
import { ScenarioRegistry } from '../ui/ScenarioRegistry';
import { StatsGrid } from '../ui/StatsGrid';
import { UsersTable } from '../ui/UsersTable';

type Tab = 'users' | 'scenarios' | 'audit';
const TABS = [
  { key: 'users', label: 'Users & roles' },
  { key: 'scenarios', label: 'Scenario registry' },
  { key: 'audit', label: 'Audit log' },
] as const;

/**
 * Admin console. Access is guarded twice: by the route (RequireRole, in the
 * app layer) and by the server (HTTP 403 for non-admins).
 */
export default function AdminPage({ currentUserId }: { currentUserId?: string }) {
  useDocumentTitle('Administration');
  const a = useAdmin();
  const [tab, setTab] = useState<Tab>('users');

  if (a.status === 'failed' && a.error) return <ErrorState message={a.error.message} onRetry={a.reload} />;
  if (!a.stats) return <PageLoader />;

  return (
    <div className="stack">
      <PageHeader
        title="Administration"
        subtitle="Users, roles, SUMO scenario registry and audit trail"
        actions={
          <Button variant="secondary" onClick={a.reload} loading={a.status === 'loading'}>
            Refresh
          </Button>
        }
      />
      {a.mutationError && (
        <div className="alert alert--error" role="alert">
          {a.mutationError.message} — the change was rolled back.{' '}
          <button className="link" onClick={a.dismissError}>
            Dismiss
          </button>
        </div>
      )}
      <StatsGrid stats={a.stats} />
      <Tabs items={TABS} value={tab} onChange={setTab} />
      {tab === 'users' && (
        <Card title={`Users (${a.users.length})`}>
          <UsersTable users={a.users} currentUserId={currentUserId} pending={a.pendingUsers} onChange={a.updateUser} />
        </Card>
      )}
      {tab === 'scenarios' && (
        <Card title="SUMO scenarios">
          <ScenarioRegistry scenarios={a.scenarios} pending={a.pendingScenarios} onToggle={a.toggleScenario} />
        </Card>
      )}
      {tab === 'audit' && (
        <Card title="Audit log (latest 30)">
          <AuditLog entries={a.audit} />
        </Card>
      )}
    </div>
  );
}
