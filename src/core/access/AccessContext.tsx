import { createContext, useContext, type ReactNode } from 'react';

/**
 * Permission-based access control shared by all features.
 * Features ask "can I do X?" without knowing about users or roles; the
 * composition root maps the signed-in user's role to permissions
 * (see src/app/AccessBridge.tsx). This keeps features independent of `auth`.
 */
export type Permission = 'experiments:write' | 'admin:access';

const AccessContext = createContext<ReadonlySet<Permission>>(new Set());

export function AccessProvider({ permissions, children }: { permissions: ReadonlySet<Permission>; children: ReactNode }) {
  return <AccessContext.Provider value={permissions}>{children}</AccessContext.Provider>;
}

export function useCan(permission: Permission): boolean {
  return useContext(AccessContext).has(permission);
}
