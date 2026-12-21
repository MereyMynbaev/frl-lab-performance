import type { Scenario } from '@/shared/api/contracts';
import { Badge } from '@/shared/ui';

export function ScenarioRegistry({ scenarios, pending, onToggle }: { scenarios: Scenario[]; pending: Record<string, Scenario>; onToggle: (id: string, enabled: boolean) => void }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Scenario</th>
            <th>Network</th>
            <th className="num">Intersections</th>
            <th>Available for new experiments</th>
          </tr>
        </thead>
        <tbody>
          {scenarios.map((s) => (
            <tr key={s.id} className={s.id in pending ? 'is-saving' : undefined}>
              <td>
                <div>{s.name}</div>
                <small className="muted">{s.description}</small>
              </td>
              <td>
                <Badge tone={s.network === 'city' ? 'info' : 'neutral'}>{s.network === 'city' ? 'City (Bologna)' : 'Synthetic'}</Badge>
              </td>
              <td className="num">{s.intersections}</td>
              <td>
                <label className="toggle">
                  <input type="checkbox" checked={s.enabled} disabled={s.id in pending} onChange={(e) => onToggle(s.id, e.target.checked)} />
                  {s.enabled ? 'Enabled' : 'Disabled'}
                </label>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
