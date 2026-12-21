export function NotificationBell({ count, onClick, expanded }: { count: number; onClick: () => void; expanded: boolean }) {
  return (
    <button className="icon-btn" onClick={onClick} aria-expanded={expanded} aria-label={`Notifications, ${count} unread`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {count > 0 && <span className="icon-btn__badge">{count > 9 ? '9+' : count}</span>}
    </button>
  );
}
