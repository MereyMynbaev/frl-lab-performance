import type { MetricAggregate } from '../model/selectors';
import { METRIC_META } from './labels';

export function AggregateMetrics({ metrics, completed }: { metrics: MetricAggregate[]; completed: number }) {
  return (
    <div className="kpis">
      {metrics.map((m) => (
        <div key={m.key} className="kpi">
          <span className="kpi__label">
            {METRIC_META[m.key].label}, {METRIC_META[m.key].unit}
          </span>
          <span className="kpi__value">{completed ? m.mean : '—'}</span>
          <span className="kpi__sub">{completed > 1 ? `± ${m.ci95} (95% CI, n=${completed})` : completed === 1 ? 'n=1, no CI' : 'no completed runs'}</span>
        </div>
      ))}
    </div>
  );
}
