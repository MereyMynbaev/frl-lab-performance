import type { AnalyticsKpis } from '@/shared/api/contracts';
import { formatPercent } from '@/shared/lib/format';

const pct = (v: number | null) => (v === null ? '—' : `${v > 0 ? '−' : '+'}${formatPercent(Math.abs(v))}`);

export function KpiGrid({ kpis }: { kpis: AnalyticsKpis }) {
  const items = [
    { label: 'Experiments', value: kpis.experiments, sub: `${kpis.activeRuns} runs in progress` },
    { label: 'Completed runs', value: kpis.completedRuns, sub: 'all seeds, all methods' },
    { label: 'FRL vs fixed-time', value: pct(kpis.frlVsFixed), sub: 'mean waiting time', good: (kpis.frlVsFixed ?? 0) > 0 },
    { label: 'FRL vs independent DQN', value: pct(kpis.frlVsIndependent), sub: 'mean waiting time', good: (kpis.frlVsIndependent ?? 0) > 0 },
    { label: 'Validation checks passed', value: formatPercent(kpis.validationPassRate), sub: 'data · exchange · actions · metrics' },
  ];
  return (
    <div className="kpis">
      {items.map((k) => (
        <div key={k.label} className="kpi">
          <span className="kpi__label">{k.label}</span>
          <span className={k.good ? 'kpi__value text-success' : 'kpi__value'}>{k.value}</span>
          <span className="kpi__sub">{k.sub}</span>
        </div>
      ))}
    </div>
  );
}
