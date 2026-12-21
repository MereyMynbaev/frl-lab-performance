import { memo, useEffect, useState } from 'react';

/**
 * "Synced N s ago". The 1-second clock lives here (state colocation), so the tick
 * re-renders this <span> only — not the page with its table and statistics.
 */
export const SyncIndicator = memo(function SyncIndicator({ fetchedAt }: { fetchedAt: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <span className="sync">Synced {Math.max(0, Math.round((now - fetchedAt) / 1000))} s ago</span>;
});
