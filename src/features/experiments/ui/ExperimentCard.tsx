import { memo } from 'react';
import { Link } from 'react-router-dom';
import type { Experiment, Scenario } from '@/shared/api/contracts';
import { FLOW_LABEL, METHOD_META } from '@/shared/api/labels';
import { formatDate } from '@/shared/lib/format';
import { Badge, ProgressBar } from '@/shared/ui';
import { EXPERIMENT_STATUS } from './labels';

export const ExperimentCard = memo(function ExperimentCard({ experiment, scenario }: { experiment: Experiment; scenario?: Scenario }) {
  const { config } = experiment;
  const done = experiment.completedRuns + experiment.failedRuns;
  const status = EXPERIMENT_STATUS[experiment.status];
  return (
    <Link to={`/experiments/${experiment.id}`} className="project-card" style={{ borderTopColor: METHOD_META[config.method].color }}>
      <div className="project-card__head">
        <h3>{experiment.name}</h3>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <div className="tags">
        <span className="tag" style={{ color: METHOD_META[config.method].color }}>
          {METHOD_META[config.method].short}
        </span>
        <span className="tag">{scenario?.name ?? config.scenarioId}</span>
        <span className="tag">{FLOW_LABEL[config.flowPattern]}</span>
        {config.method === 'frl_fedavg' && <span className="tag">FedAvg / {config.aggregationInterval} ep.</span>}
      </div>
      <ProgressBar value={experiment.runCount ? done / experiment.runCount : 0} color={METHOD_META[config.method].color} label={`${experiment.name} runs`} />
      <div className="project-card__meta">
        <span>
          {experiment.completedRuns}/{experiment.runCount} runs{experiment.failedRuns ? ` · ${experiment.failedRuns} failed` : ''}
        </span>
        <span>{formatDate(experiment.createdAt)}</span>
      </div>
    </Link>
  );
});
