import type { AuditEntry } from '@/shared/api/contracts';
import { formatRelative } from '@/shared/lib/format';

export function AuditLog({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) return <p className="muted">No entries yet.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>When</th>
            <th>Actor</th>
            <th>Action</th>
            <th>Target</th>
          </tr>
        </thead>
        <tbody>
          {entries.slice(0, 30).map((a) => (
            <tr key={a.id}>
              <td className="muted">{formatRelative(a.at)}</td>
              <td>{a.actor}</td>
              <td>
                <code>{a.action}</code>
              </td>
              <td>{a.target}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
