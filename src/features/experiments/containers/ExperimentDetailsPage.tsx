import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCan } from '@/core/access';
import { METHOD_META } from '@/shared/api/labels';
import { downloadText, toCsv } from '@/shared/lib/csv';
import { useDocumentTitle } from '@/shared/hooks';
import { Badge, BarChart, Button, Card, EmptyState, ErrorState, LineChart, PageHeader, PageLoader, Tabs } from '@/shared/ui';
import { useExperimentDetails } from '../hooks/useExperimentDetails';
import { AggregateMetrics } from '../ui/AggregateMetrics';
import { ConfigSummary } from '../ui/ConfigSummary';
import { EXPERIMENT_STATUS } from '../ui/labels';
import { RunsTable } from '../ui/RunsTable';
import { ValidationChecks } from '../ui/ValidationChecks';

type Tab = 'results' | 'runs' | 'checks';
const TABS = [
  { key: 'results', label: 'Results' },
  { key: 'runs', label: 'Runs' },
  { key: 'checks', label: 'Validation checks' },
] as const;

/** Container: one experiment — configuration, live runs, mean ± 95% CI, validation checks. */
export default function ExperimentDetailsPage() {
  const { experimentId = '' } = useParams();
  const d = useExperimentDetails(experimentId);
  const canWrite = useCan('experiments:write');
  const [tab, setTab] = useState<Tab>('results');
  useDocumentTitle(d.experiment?.name ?? 'Experiment');

  if (d.status === 'failed' && d.error) {
    return d.error.status === 404 ? (
      <EmptyState title="Experiment not found">
        <Link to="/experiments">Back to experiments</Link>
      </EmptyState>
    ) : (
      <ErrorState message={d.error.message} onRetry={d.reload} />
    );
  }
  if (!d.experiment || (d.status !== 'succeeded' && d.runs.length === 0)) return <PageLoader />;

  const e = d.experiment;
  const queued = d.runs.filter((r) => r.status === 'queued').length;
  const exportCsv = () =>
    downloadText(
      `${e.id}-runs.csv`,
      toCsv(d.runs.map((r) => ({ experiment: e.name, method: e.config.method, seed: r.seed, status: r.status, ...(r.metrics ?? {}) }))),
    );

  return (
    <div className="stack">
      <PageHeader
        title={e.name}
        subtitle={
          <>
            <Link to="/experiments">Experiments</Link> / <Badge tone={EXPERIMENT_STATUS[e.status].tone}>{EXPERIMENT_STATUS[e.status].label}</Badge>{' '}
            {d.isLive && <span className="live-dot">live</span>}
          </>
        }
        actions={
          <>
            <Button variant="ghost" onClick={exportCsv} disabled={!d.runs.some((r) => r.metrics)}>
              Export CSV
            </Button>
            {canWrite && queued > 0 && (
              <Button loading={d.isStarting} onClick={() => void d.start()}>
                ▶ Start {queued} run{queued > 1 ? 's' : ''}
              </Button>
            )}
          </>
        }
      />
      {d.mutationError && (
        <div className="alert alert--error" role="alert">
          {d.mutationError.message} — the change was rolled back.{' '}
          <button className="link" onClick={d.dismissError}>
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid--2-1">
        <Card title="Aggregated metrics (mean ± 95% CI over seeds)">
          <AggregateMetrics metrics={d.aggregate.metrics} completed={d.aggregate.completed} />
        </Card>
        <Card title="Configuration">
          <ConfigSummary experiment={e} scenario={d.scenario} />
        </Card>
      </div>

      <Tabs items={TABS} value={tab} onChange={setTab} />
      {tab === 'results' && (
        <div className="grid grid--2">
          <Card title="Learning curve: mean queue length during training">
            {d.aggregate.learningCurve.length ? (
              <LineChart
                ariaLabel="Learning curve"
                unit="veh"
                xTitle="episodes →"
                labels={d.aggregate.learningCurve.map((_, i) => String(Math.round(((i + 1) * e.config.episodes) / d.aggregate.learningCurve.length)))}
                series={[{ name: METHOD_META[e.config.method].label, color: METHOD_META[e.config.method].color, values: d.aggregate.learningCurve }]}
              />
            ) : (
              <p className="muted">No completed runs yet.</p>
            )}
          </Card>
          <Card title="Mean waiting time per seed">
            {d.runs.some((r) => r.metrics) ? (
              <BarChart
                ariaLabel="Mean waiting time per seed"
                unit="s"
                data={d.runs.filter((r) => r.metrics).map((r) => ({ label: `seed ${r.seed}`, value: r.metrics!.avgWaitingTime, color: METHOD_META[e.config.method].color }))}
              />
            ) : (
              <p className="muted">No completed runs yet.</p>
            )}
          </Card>
        </div>
      )}
      {tab === 'runs' && (
        <Card title={`Runs (${d.runs.length} seeds)`}>
          <RunsTable runs={d.runs} pending={d.pending} canWrite={canWrite} onAction={(id, a) => void d.runAction(id, a)} />
        </Card>
      )}
      {tab === 'checks' && (
        <Card title="Automated validation of the experiment pipeline">
          {d.checks?.items.length ? <ValidationChecks checks={d.checks.items} /> : <p className="muted">Loading checks…</p>}
        </Card>
      )}
    </div>
  );
}
