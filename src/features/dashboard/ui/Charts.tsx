import type { AnalyticsSummary, MethodSummary } from '@/shared/api/contracts';
import { METHOD_META } from '@/shared/api/labels';
import { BarChart, LineChart } from '@/shared/ui';

/** Main comparison: mean waiting time per method with 95% CI whiskers. */
export function MethodComparisonChart({ methods }: { methods: MethodSummary[] }) {
  const data = methods
    .filter((m) => m.runs > 0)
    .map((m) => ({ label: `${METHOD_META[m.method].short} (n=${m.runs})`, value: m.meanWaitingTime, error: m.ci95, color: METHOD_META[m.method].color }));
  return data.length ? <BarChart data={data} unit="s" ariaLabel="Mean waiting time per method with 95% confidence intervals" /> : <p className="muted">No completed runs for this filter.</p>;
}

export function LearningCurvesChart({ curves }: { curves: AnalyticsSummary['learningCurves'] }) {
  const longest = Math.max(0, ...curves.map((c) => c.values.length));
  if (!longest) return <p className="muted">No learning curves yet.</p>;
  return (
    <LineChart
      ariaLabel="Mean queue length during training"
      unit="veh"
      xTitle="training progress →"
      labels={Array.from({ length: longest }, (_, i) => `${Math.round(((i + 1) / longest) * 100)}%`)}
      series={curves.map((c) => ({ name: METHOD_META[c.method].label, color: METHOD_META[c.method].color, values: c.values }))}
    />
  );
}

/** Trade-off of FRL: aggregation frequency vs waiting time vs communication volume. */
export function AggregationSweepTable({ rows }: { rows: AnalyticsSummary['aggregationSweep'] }) {
  if (!rows.length) return <p className="muted">No FRL runs for this filter.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>FedAvg every</th>
            <th className="num">Runs</th>
            <th className="num">Mean waiting time, s</th>
            <th className="num">Update traffic per run, MB</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.interval}>
              <td>{r.interval} episode{r.interval > 1 ? 's' : ''}</td>
              <td className="num">{r.runs}</td>
              <td className="num">{r.meanWaitingTime}</td>
              <td className="num">{r.meanCommVolumeMb}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MethodTable({ methods }: { methods: MethodSummary[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Method</th>
            <th className="num">Runs</th>
            <th className="num">Waiting time, s (95% CI)</th>
            <th className="num">Queue, veh</th>
            <th className="num">Trips/h</th>
            <th className="num">Updates, MB</th>
          </tr>
        </thead>
        <tbody>
          {methods.map((m) => (
            <tr key={m.method}>
              <td>
                <span className="dot" style={{ background: METHOD_META[m.method].color }} /> {METHOD_META[m.method].label}
              </td>
              <td className="num">{m.runs}</td>
              <td className="num">{m.runs ? `${m.meanWaitingTime} ± ${m.ci95}` : '—'}</td>
              <td className="num">{m.runs ? m.meanQueueLength : '—'}</td>
              <td className="num">{m.runs ? m.meanThroughput : '—'}</td>
              <td className="num">{m.runs ? m.meanCommVolumeMb : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
