import type { FlowPattern } from '@/shared/api/contracts';
import { FLOW_LABEL, FLOWS } from '@/shared/api/labels';
import { useDocumentTitle } from '@/shared/hooks';
import { formatRelative } from '@/shared/lib/format';
import { Button, Card, ErrorState, PageHeader, SelectField, Skeleton } from '@/shared/ui';
import { useDashboard } from '../hooks/useDashboard';
import { AggregationSweepTable, LearningCurvesChart, MethodComparisonChart, MethodTable } from '../ui/Charts';
import { KpiGrid } from '../ui/KpiGrid';

/** Container: comparison of control methods across all experiments (mean ± 95% CI). */
export default function DashboardPage() {
  useDocumentTitle('Overview');
  const { summary, status, error, filter, scenarios, setFilter, refresh } = useDashboard();

  const header = (
    <>
      <PageHeader
        title="Evaluation overview"
        subtitle={summary ? `Updated ${formatRelative(summary.generatedAt)} · synthetic demo data` : 'Fixed-time vs independent DQN vs FRL'}
        actions={
          <Button variant="secondary" onClick={refresh} loading={status === 'loading'}>
            Refresh
          </Button>
        }
      />
      <div className="filters">
        <SelectField
          label="Scenario"
          value={filter.scenarioId}
          onChange={(e) => setFilter({ scenarioId: e.target.value })}
          options={[{ value: 'all', label: 'All scenarios' }, ...scenarios.map((s) => ({ value: s.id, label: s.name }))]}
        />
        <SelectField
          label="Traffic flows"
          value={filter.flowPattern}
          onChange={(e) => setFilter({ flowPattern: e.target.value as FlowPattern | 'all' })}
          options={[{ value: 'all', label: 'All flow patterns' }, ...FLOWS.map((f) => ({ value: f, label: FLOW_LABEL[f] }))]}
        />
      </div>
    </>
  );

  if (!summary && status === 'failed' && error) {
    return (
      <div className="stack">
        {header}
        <ErrorState message={error.message} onRetry={refresh} />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="stack">
        {header}
        <div className="kpis">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} height={84} />
          ))}
        </div>
        <div className="grid grid--2">
          <Skeleton height={280} />
          <Skeleton height={280} />
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      {header}
      {status === 'failed' && error && (
        <div className="alert alert--error" role="alert">
          Could not refresh analytics: {error.message}. Showing the last successful result.
        </div>
      )}
      <div className={status === 'loading' ? 'stack is-refreshing' : 'stack'}>
        <KpiGrid kpis={summary.kpis} />
        <div className="grid grid--2">
          <Card title="Mean waiting time per method (± 95% CI)">
            <MethodComparisonChart methods={summary.methods} />
          </Card>
          <Card title="Learning curves: mean queue length">
            <LearningCurvesChart curves={summary.learningCurves} />
          </Card>
        </div>
        <Card title="Method comparison">
          <MethodTable methods={summary.methods} />
        </Card>
        <Card title="FRL: aggregation frequency vs quality and update traffic">
          <AggregationSweepTable rows={summary.aggregationSweep} />
        </Card>
      </div>
    </div>
  );
}
