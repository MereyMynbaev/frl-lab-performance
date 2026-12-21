import type { AdminUserUpdate, User, UserRole } from '@/shared/api/contracts';
import { ROLE_LABEL } from '@/shared/api/labels';
import { formatDate } from '@/shared/lib/format';
import { Avatar, Badge } from '@/shared/ui';

interface Props {
  users: User[];
  currentUserId?: string;
  pending: Record<string, User>;
  onChange: (id: string, patch: AdminUserUpdate) => void;
}

export function UsersTable({ users, currentUserId, pending, onChange }: Props) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>User</th>
            <th>Role</th>
            <th>Status</th>
            <th>Created</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const self = u.id === currentUserId;
            const saving = u.id in pending;
            return (
              <tr key={u.id} className={saving ? 'is-saving' : undefined}>
                <td>
                  <div className="user-cell">
                    <Avatar name={u.name} color={u.avatarColor} />
                    <div>
                      <div>
                        {u.name} {self && <small className="muted">(you)</small>}
                      </div>
                      <small className="muted">{u.email}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <select aria-label={`Role of ${u.name}`} value={u.role} disabled={self || saving} onChange={(e) => onChange(u.id, { role: e.target.value as UserRole })}>
                    {Object.entries(ROLE_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <Badge tone={u.active ? 'success' : 'neutral'}>{u.active ? 'Active' : 'Disabled'}</Badge>
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td className="actions">
                  {!self && (
                    <button className="link" disabled={saving} onClick={() => onChange(u.id, { active: !u.active })}>
                      {u.active ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
