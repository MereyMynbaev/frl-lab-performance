import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useCan } from '@/core/access';
import { useAppDispatch } from '@/core/store';
import { useDocumentTitle } from '@/shared/hooks';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { useExperiments } from '../hooks/useExperiments';
import { createExperiment, createFeedbackCleared } from '../model/experimentsSlice';
import { selectExperimentsMeta, selectScenarios } from '../model/selectors';
import { ExperimentCard } from '../ui/ExperimentCard';
import { ExperimentFilters } from '../ui/ExperimentFilters';
import { NewExperimentForm } from '../ui/NewExperimentForm';

/** Container: experiment registry with filters and the "new experiment" form. */
export default function ExperimentsPage() {
  useDocumentTitle('Experiments');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canWrite = useCan('experiments:write');
  const { experiments, scenarios, totalCount, status, error, filters, setFilters, reload } = useExperiments();
  const scenarioList = useSelector(selectScenarios);
  const { createStatus, createError } = useSelector(selectExperimentsMeta);
  const [showForm, setShowForm] = useState(false);

  const closeForm = () => {
    setShowForm(false);
    dispatch(createFeedbackCleared());
  };

  return (
    <div className="stack">
      <PageHeader
        title="Experiments"
        subtitle={`${totalCount} experiments · fixed-time vs independent DQN vs FRL (FedAvg)`}
        actions={canWrite && !showForm && <Button onClick={() => setShowForm(true)}>+ New experiment</Button>}
      />
      {showForm && (
        <NewExperimentForm
          scenarios={scenarioList}
          isSubmitting={createStatus === 'loading'}
          error={createError?.message}
          onCancel={closeForm}
          onSubmit={(req) =>
            void dispatch(createExperiment(req))
              .unwrap()
              .then((e) => {
                closeForm();
                navigate(`/experiments/${e.id}`);
              })
              .catch(() => {
                /* rendered from state */
              })
          }
        />
      )}
      <ExperimentFilters value={filters} onChange={setFilters} />

      {status === 'failed' && error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : status !== 'succeeded' && totalCount === 0 ? (
        <div className="grid grid--cards">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} height={150} />
          ))}
        </div>
      ) : experiments.length === 0 ? (
        <EmptyState title="No experiments match the filters" />
      ) : (
        <div className="grid grid--cards">
          {experiments.map((e) => (
            <ExperimentCard key={e.id} experiment={e} scenario={scenarios[e.config.scenarioId]} />
          ))}
        </div>
      )}
    </div>
  );
}
