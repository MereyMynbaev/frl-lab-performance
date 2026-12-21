import { useState } from 'react';
import { useDocumentTitle } from '@/shared/hooks';
import { Button, Card, EmptyState, ErrorState, PageHeader, PageLoader } from '@/shared/ui';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationList } from '../ui/NotificationList';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { items, unread, status, error, refresh, markRead, markAllRead } = useNotifications();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const visible = onlyUnread ? items.filter((n) => !n.read) : items;

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread`}
        actions={
          <>
            <label className="checkbox">
              <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} /> Unread only
            </label>
            <Button variant="secondary" onClick={markAllRead} disabled={unread === 0}>
              Mark all as read
            </Button>
          </>
        }
      />
      <Card>
        {status === 'failed' && error && items.length === 0 ? (
          <ErrorState message={error.message} onRetry={refresh} />
        ) : status === 'loading' && items.length === 0 ? (
          <PageLoader />
        ) : visible.length === 0 ? (
          <EmptyState title="Nothing here" />
        ) : (
          <NotificationList items={visible} onRead={markRead} />
        )}
      </Card>
    </>
  );
}
