import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PerfProfiler } from '@/shared/perf';
import { Button, ErrorState, PageHeader, Skeleton } from '@/shared/ui';
import { useTrainingLog } from '../hooks/useTrainingLog';
import { exportLogXlsx } from '../model/exportXlsx';
import { DEFAULT_FILTERS, filterEntries, nextSort, sortEntries, summarize, type LogFilters, type SortKey, type SortState } from '../model/logView';
import { LogSummary } from '../ui/LogSummary';
import { LogTable } from '../ui/LogTable';
import { LogToolbar } from '../ui/LogToolbar';
import { RowDetails } from '../ui/RowDetails';
import { SyncIndicator } from '../ui/SyncIndicator';

function TrainingLogView() {
  useDocumentTitle('Training log');
  const [params, setParams] = useSearchParams();
  const size = Number(params.get('size')) || 10_000;
  const { status, entries, error, fetchedAt, reload } = useTrainingLog(size);

  const [filters, setFilters] = useState<LogFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Expensive derived data is recomputed only when its inputs change.
  const filtered = useMemo(() => filterEntries(entries, filters), [entries, filters]);
  const rows = useMemo(() => sortEntries(filtered, sort), [filtered, sort]);
  // Statistics do not depend on the order of rows: sorting does not recompute them.
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const byId = useMemo(() => new Map<string, TrainingLogEntry>(entries.map((e) => [e.id, e])), [entries]);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;

  // Stable callback references, so memoized children (toolbar, header, rows) skip re-rendering.
  const changeFilters = useCallback((patch: Partial<LogFilters>) => setFilters((f) => ({ ...f, ...patch })), []);
  const changeSort = useCallback((key: SortKey) => setSort((s) => nextSort(s, key)), []);
  const changeSize = useCallback((n: number) => setParams({ size: String(n) }), [setParams]);
  const exportRows = useCallback(() => void exportLogXlsx(rows), [rows]);

  return (
    <>
      <PageHeader
        title="Training log"
        subtitle="Per-episode records of all runs: reward, queue, waiting time, ε and FedAvg update traffic"
        actions={
          <>
            {fetchedAt && <SyncIndicator fetchedAt={fetchedAt} />}
            <Button variant="ghost" onClick={reload} loading={status === 'loading'}>
              Refresh
            </Button>
            <Button onClick={exportRows} disabled={!rows.length}>
              Export XLSX
            </Button>
          </>
        }
      />
      <LogToolbar filters={filters} onChange={changeFilters} size={size} onSizeChange={changeSize} />
      {status === 'failed' && error ? (
        <ErrorState message={error.message} onRetry={reload} />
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
            <LogTable rows={rows} sort={sort} onSort={changeSort} selectedId={selectedId} onSelect={setSelectedId} />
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
