import { Link } from 'react-router-dom';
import type { AppNotification } from '@/shared/api/contracts';
import { cx, formatRelative } from '@/shared/lib/format';

const ICON = { info: 'ℹ', success: '✓', warning: '!' } as const;

export function NotificationList({ items, onRead, compact = false }: { items: AppNotification[]; onRead: (id: string) => void; compact?: boolean }) {
  return (
    <ul className={cx('notif-list', compact && 'notif-list--compact')}>
      {items.map((n) => (
        <li key={n.id} className={cx('notif', !n.read && 'notif--unread')}>
          <span className={`notif__icon notif__icon--${n.kind}`} aria-hidden="true">
            {ICON[n.kind]}
          </span>
          <div className="notif__body">
            <div className="notif__title">
              {n.link ? (
                <Link to={n.link} onClick={() => !n.read && onRead(n.id)}>
                  {n.title}
                </Link>
              ) : (
                n.title
              )}
            </div>
            <div className="muted">{n.message}</div>
            <small className="muted">{formatRelative(n.createdAt)}</small>
          </div>
          {!n.read && (
            <button className="link" onClick={() => onRead(n.id)} aria-label={`Mark “${n.title}” as read`}>
              Mark read
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
