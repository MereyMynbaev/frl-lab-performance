// Ablation variant "memo only": every rendering optimization of v2 EXCEPT virtualization.
// Replace src/features/training-log/ui/LogTable.tsx with this file to reproduce.
import { memo, useEffect } from 'react';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { perf } from '@/shared/perf';
import type { SortKey, SortState } from '../model/logView';
import { LogHeader } from './LogHeader';
import { LogRow } from './LogRow';

interface Props {
  rows: TrainingLogEntry[];
  sort: SortState | null;
  onSort: (key: SortKey) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const LogTable = memo(function LogTable({ rows, sort, onSort, selectedId, onSelect }: Props) {
  useEffect(() => {
    if (rows.length) perf.markOnce('log-table-ready');
  });
  return (
    <div className="log-table" role="table" aria-label="Training log" aria-rowcount={rows.length}>
      <LogHeader sort={sort} onSort={onSort} />
      <div className="log-body" role="rowgroup" data-testid="log-body">
        {rows.map((r) => (
          <LogRow key={r.id} entry={r} selected={r.id === selectedId} onSelect={onSelect} />
        ))}
      </div>
      <div className="log-footer">{rows.length.toLocaleString('en-US')} rows</div>
    </div>
  );
});
