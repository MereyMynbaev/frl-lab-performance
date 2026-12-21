import { memo } from 'react';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { FLOW_LABEL, METHOD_META } from '@/shared/api/labels';
import { Card } from '@/shared/ui';

export const RowDetails = memo(function RowDetails({ entry }: { entry: TrainingLogEntry | null }) {
  return (
    <Card title="Episode details" className="log-details">
      {entry ? (
        <dl>
          <dt>Record</dt>
          <dd><code>{entry.id}</code></dd>
          <dt>Experiment</dt>
          <dd>{entry.experimentName}</dd>
          <dt>Scenario</dt>
          <dd>{entry.scenarioName}</dd>
          <dt>Method</dt>
          <dd>{METHOD_META[entry.method].label}</dd>
          <dt>Flows</dt>
          <dd>{FLOW_LABEL[entry.flowPattern]}</dd>
          <dt>Seed / episode</dt>
          <dd>{entry.seed} / {entry.episode}</dd>
          <dt>Reward</dt>
          <dd>{entry.reward.toFixed(3)}</dd>
          <dt>Waiting time</dt>
          <dd>{entry.waitingTime.toFixed(2)} s</dd>
          <dt>Throughput</dt>
          <dd>{entry.throughput} veh/h</dd>
          <dt>ε</dt>
          <dd>{entry.epsilon.toFixed(3)}</dd>
          <dt>FedAvg round</dt>
          <dd>{entry.aggregated ? `yes, ${entry.updateMb} MB sent` : 'no'}</dd>
          <dt>Duration</dt>
          <dd>{entry.durationS.toFixed(2)} s</dd>
        </dl>
      ) : (
        <p className="muted">Click a row to see the episode.</p>
      )}
    </Card>
  );
});
