import type { Run, RunStatus } from '@/shared/api/contracts';
import { Badge, ProgressBar } from '@/shared/ui';
import type { RunAction } from '../model/runsSlice';
import { RUN_STATUS } from './labels';

interface Props {
  runs: Run[];
  pending: Record<string, RunStatus>;
  canWrite: boolean;
  onAction: (runId: string, action: RunAction) => void;
}

/** Presentational table of runs (one row per random seed). */
export function RunsTable({ runs, pending, canWrite, onAction }: Props) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Seed</th>
            <th>Status</th>
            <th className="w-progress">Progress</th>
            <th className="num">Wait, s</th>
            <th className="num">Queue, veh</th>
            <th className="num">Trips/h</th>
            <th className="num">Updates, MB</th>
            {canWrite && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => {
            const saving = r.id in pending;
            return (
              <tr key={r.id} className={saving ? 'is-saving' : undefined} title={r.error ?? undefined}>
                <td>#{r.seed}</td>
                <td>
                  <Badge tone={RUN_STATUS[r.status].tone}>{RUN_STATUS[r.status].label}</Badge>
                </td>
                <td>
                  <ProgressBar value={r.status === 'completed' ? 1 : r.progress} label={`Seed ${r.seed} progress`} />
                </td>
                <td className="num">{r.metrics?.avgWaitingTime ?? '—'}</td>
                <td className="num">{r.metrics?.avgQueueLength ?? '—'}</td>
                <td className="num">{r.metrics?.throughput ?? '—'}</td>
                <td className="num">{r.metrics?.commVolumeMb ?? '—'}</td>
                {canWrite && (
                  <td className="actions">
                    {(r.status === 'running' || r.status === 'queued') && (
                      <button className="link" disabled={saving} onClick={() => onAction(r.id, 'cancel')}>
                        Cancel
                      </button>
                    )}
                    {(r.status === 'failed' || r.status === 'cancelled') && (
                      <button className="link" disabled={saving} onClick={() => onAction(r.id, 'retry')}>
                        Retry
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
