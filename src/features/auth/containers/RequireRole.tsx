import type { ReactNode } from 'react';
import { useSelector } from 'react-redux';
import type { UserRole } from '@/shared/api/contracts';
import { EmptyState } from '@/shared/ui';
import { selectCurrentUser } from '../model/selectors';

/** Route guard by role (used inside RequireAuth). The server enforces the same rule (HTTP 403). */
export function RequireRole({ roles, children }: { roles: UserRole[]; children: ReactNode }) {
  const user = useSelector(selectCurrentUser);
  if (!user || !roles.includes(user.role)) {
    return (
      <EmptyState title="Access denied (403)">
        <p className="muted">This page is available to: {roles.join(', ')}.</p>
      </EmptyState>
    );
  }
  return <>{children}</>;
}
