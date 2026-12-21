import { Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCan } from '@/core/access';
import { useAuth } from '@/features/auth';
import { ROLE_LABEL } from '@/shared/api/labels';
import { NotificationCenter } from '@/features/notifications';
import { PerfHud, isPerfHudEnabled } from '@/shared/perf';
import { Avatar, ErrorBoundary, PageLoader } from '@/shared/ui';

const showPerfHud = isPerfHudEnabled();

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/experiments', label: 'Experiments' },
  { to: '/training-log', label: 'Training log' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/settings', label: 'Settings' },
];

/** Application shell. Composes widgets from several features without them knowing each other. */
export function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const isAdmin = useCan('admin:access');

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__logo">FL</span> FRL Lab
        </div>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-link">
              {n.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className="nav-link">
              Admin
            </NavLink>
          )}
        </nav>
      </aside>
      <div className="shell__main">
        <header className="topbar">
          <NotificationCenter />
          {user && (
            <NavLink to="/profile" className="user-chip">
              <Avatar name={user.name} color={user.avatarColor} size={30} />
              <span>
                {user.name} <small className="muted">· {ROLE_LABEL[user.role]}</small>
              </span>
            </NavLink>
          )}
          <button className="link" onClick={logout}>
            Sign out
          </button>
        </header>
        <main id="main" className="content">
          {/* A crash inside one page is contained and reset on navigation. */}
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      {showPerfHud && <PerfHud />}
    </div>
  );
}
