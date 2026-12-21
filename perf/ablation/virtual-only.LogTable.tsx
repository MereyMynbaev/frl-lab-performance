// Ablation variant "virtualization only": the v1 baseline page and row components
// (no memo/useMemo/useCallback, clock in the page) with a react-window table.
// Use with the v1-baseline versions of the other training-log files.
import { useEffect } from 'react';
import { List, type RowComponentProps } from 'react-window';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { perf } from '@/shared/perf';
import type { SortKey, SortState } from '../model/logView';
import { LogHeader } from './LogHeader';
import { LogRow } from './LogRow';

interface RowProps {
  rows: TrainingLogEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function VirtualRow({ index, style, rows, selectedId, onSelect }: RowComponentProps<RowProps>) {
  const entry = rows[index]!;
  return <LogRow entry={entry} selected={entry.id === selectedId} onSelect={() => onSelect(entry.id)} style={style} />;
}

interface Props extends RowProps {
  sort: SortState | null;
  onSort: (key: SortKey) => void;
}

export function LogTable({ rows, sort, onSort, selectedId, onSelect }: Props) {
  useEffect(() => {
    if (rows.length) perf.markOnce('log-table-ready');
  });
  return (
    <div className="log-table" role="table" aria-label="Training log" aria-rowcount={rows.length}>
      <LogHeader sort={sort} onSort={onSort} />
      <List
        className="log-body"
        data-testid="log-body"
        role="rowgroup"
        rowComponent={VirtualRow}
        rowCount={rows.length}
        rowHeight={34}
        rowProps={{ rows, selectedId, onSelect }}
        overscanCount={8}
        defaultHeight={540}
      />
      <div className="log-footer">{rows.length.toLocaleString('en-US')} rows</div>
    </div>
  );
}
