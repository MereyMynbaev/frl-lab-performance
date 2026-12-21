import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PerfProfiler } from '@/shared/perf';
import { Button, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { useTrainingLog } from '../hooks/useTrainingLog';
import { exportLogXlsx } from '../model/exportXlsx';
import { DEFAULT_FILTERS, filterEntries, nextSort, sortEntries, summarize, type LogFilters, type SortState } from '../model/logView';
import { LogSummary } from '../ui/LogSummary';
import { LogTable } from '../ui/LogTable';
import { LogToolbar } from '../ui/LogToolbar';
import { RowDetails } from '../ui/RowDetails';

function TrainingLogView() {
  useDocumentTitle('Training log');
  const [params, setParams] = useSearchParams();
  const size = Number(params.get('size')) || 10_000;
  const { status, entries, error, fetchedAt, reload } = useTrainingLog(size);

  const [filters, setFilters] = useState<LogFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  // "Synced N s ago" label.
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const rows = sortEntries(filterEntries(entries, filters), sort);
  const summary = summarize(rows);
  const selected = entries.find((e) => e.id === selectedId) ?? null;

  return (
    <>
      <PageHeader
        title="Training log"
        subtitle="Per-episode records of all runs: reward, queue, waiting time, ε and FedAvg update traffic"
        actions={
          <>
            {fetchedAt && <span className="sync">Synced {Math.max(0, Math.round((now - fetchedAt) / 1000))} s ago</span>}
            <Button variant="ghost" onClick={() => reload()} loading={status === 'loading'}>
              Refresh
            </Button>
            <Button onClick={() => void exportLogXlsx(rows)} disabled={!rows.length}>
              Export XLSX
            </Button>
          </>
        }
      />
      <LogToolbar
        filters={filters}
        onChange={(patch) => setFilters({ ...filters, ...patch })}
        size={size}
        onSizeChange={(n) => setParams({ size: String(n) })}
      />
      {status === 'failed' && error ? (
        <ErrorState message={error.message} onRetry={() => reload()} />
      ) : !entries.length ? (
        <div className="log-table" aria-busy="true">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="log-row">
              <Skeleton />
            </div>
          ))}
        </div>
      ) : (
        <>
          <LogSummary summary={summary} />
          <div className="log-layout">
            <LogTable
              rows={rows}
              sort={sort}
              onSort={(key) => setSort(nextSort(sort, key))}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
            />
            <RowDetails entry={selected} />
          </div>
        </>
      )}
    </>
  );
}

/** The page is wrapped in React's <Profiler> so its render cost can be measured. */
export default function TrainingLogPage() {
  return (
    <PerfProfiler id="TrainingLog">
      <TrainingLogView />
    </PerfProfiler>
  );
}
