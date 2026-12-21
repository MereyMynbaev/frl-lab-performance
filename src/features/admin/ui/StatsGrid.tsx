import type { SystemStats } from '@/shared/api/contracts';

export function StatsGrid({ stats }: { stats: SystemStats }) {
  const items = [
    { label: 'Users', value: stats.users, sub: `${stats.activeUsers} active` },
    { label: 'Experiments', value: stats.experiments },
    { label: 'Runs (all seeds)', value: stats.runs },
    { label: 'Stored logs & checkpoints', value: `${stats.storageMb} MB` },
  ];
  return (
    <div className="kpis">
      {items.map((k) => (
        <div key={k.label} className="kpi">
          <span className="kpi__label">{k.label}</span>
          <span className="kpi__value">{k.value}</span>
          {k.sub && <span className="kpi__sub">{k.sub}</span>}
        </div>
      ))}
    </div>
  );
}
