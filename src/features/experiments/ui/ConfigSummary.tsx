import type { Experiment, Scenario } from '@/shared/api/contracts';
import { FLOW_LABEL, METHOD_META } from '@/shared/api/labels';

export function ConfigSummary({ experiment, scenario }: { experiment: Experiment; scenario?: Scenario }) {
  const c = experiment.config;
  const rows: Array<[string, string]> = [
    ['Method', METHOD_META[c.method].label],
    ['Scenario', scenario ? `${scenario.name} · ${scenario.intersections} intersections` : c.scenarioId],
    ['Traffic flows', FLOW_LABEL[c.flowPattern]],
    ['Aggregation', c.method === 'frl_fedavg' ? `FedAvg every ${c.aggregationInterval} episodes` : '—'],
    ['Episodes', c.method === 'fixed_time' ? '— (no training)' : String(c.episodes)],
    ['Seeds', String(c.seeds)],
    ['Reward', '− mean queue length'],
    ['Created by', experiment.createdBy],
  ];
  return (
    <dl className="kv">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
