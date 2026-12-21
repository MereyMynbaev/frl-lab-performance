import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import { NotificationBell } from '../ui/NotificationBell';
import { NotificationList } from '../ui/NotificationList';

/** Header widget: bell + dropdown with the 5 latest notifications. Polls the API. */
export function NotificationCenter() {
  const { items, unread, markRead } = useNotifications({ poll: true });
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="dropdown" ref={ref}>
      <NotificationBell count={unread} expanded={open} onClick={() => setOpen((o) => !o)} />
      {open && (
        <div className="dropdown__panel" role="dialog" aria-label="Recent notifications">
          {items.length ? <NotificationList compact items={items.slice(0, 5)} onRead={markRead} /> : <p className="muted">You're all caught up.</p>}
          <Link className="dropdown__footer" to="/notifications" onClick={() => setOpen(false)}>
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
