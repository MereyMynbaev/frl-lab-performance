import { memo, useEffect } from 'react';
import { List, type RowComponentProps } from 'react-window';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { perf } from '@/shared/perf';
import type { SortKey, SortState } from '../model/logView';
import { LogHeader } from './LogHeader';
import { LogRow } from './LogRow';

const ROW_HEIGHT = 34;

interface RowProps {
  rows: TrainingLogEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Rendered by react-window only for the rows inside the viewport (+ overscan).
 * The positioned wrapper receives react-window's style object, so the memoized
 * LogRow inside it keeps shallow-equal props and skips re-rendering.
 */
function VirtualRow({ index, style, rows, selectedId, onSelect }: RowComponentProps<RowProps>) {
  const entry = rows[index]!;
  return (
    <div style={style} role="presentation">
      <LogRow entry={entry} selected={entry.id === selectedId} onSelect={onSelect} />
    </div>
  );
}

const rowKey = (index: number, { rows }: RowProps) => rows[index]!.id;

interface Props extends RowProps {
  sort: SortState | null;
  onSort: (key: SortKey) => void;
}

/** Virtualized table: the DOM holds ~30 rows regardless of the dataset size. */
export const LogTable = memo(function LogTable({ rows, sort, onSort, selectedId, onSelect }: Props) {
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
        rowHeight={ROW_HEIGHT}
        rowKey={rowKey}
        rowProps={{ rows, selectedId, onSelect }}
        overscanCount={8}
        defaultHeight={540}
      />
      <div className="log-footer">{rows.length.toLocaleString('en-US')} rows</div>
    </div>
  );
});
