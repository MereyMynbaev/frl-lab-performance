import { useMemo, type ReactNode } from 'react';
import { AccessProvider, type Permission } from '@/core/access';
import { useAuth } from '@/features/auth';
import type { UserRole } from '@/shared/api/contracts';

/** Role → permission policy. Lives in the app layer so features depend only on `core/access`. */
const POLICY: Record<UserRole, Permission[]> = {
  admin: ['experiments:write', 'admin:access'],
  researcher: ['experiments:write'],
  viewer: [],
};

export function AccessBridge({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const permissions = useMemo(() => new Set(user ? POLICY[user.role] : []), [user]);
  return <AccessProvider permissions={permissions}>{children}</AccessProvider>;
}
