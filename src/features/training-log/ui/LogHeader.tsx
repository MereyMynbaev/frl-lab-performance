import { memo } from 'react';
import type { SortKey, SortState } from '../model/logView';

export const COLUMNS: Array<{ label: string; key?: SortKey; numeric?: boolean }> = [
  { label: 'Episode', key: 'episode', numeric: true },
  { label: 'Experiment', key: 'experimentName' },
  { label: 'Method', key: 'method' },
  { label: 'Seed', key: 'seed', numeric: true },
  { label: 'FedAvg', numeric: true },
  { label: 'Reward', key: 'reward', numeric: true },
  { label: 'Queue', key: 'meanQueue', numeric: true },
  { label: 'Wait, s', key: 'waitingTime', numeric: true },
  { label: 'Veh/h', key: 'throughput', numeric: true },
  { label: 'ε', key: 'epsilon', numeric: true },
  { label: 'MB', key: 'updateMb', numeric: true },
];

export const LogHeader = memo(function LogHeader({ sort, onSort }: { sort: SortState | null; onSort: (key: SortKey) => void }) {
  return (
    <div className="log-row log-row--head" role="row">
      {COLUMNS.map((c) => {
        const active = !!c.key && sort?.key === c.key;
        return (
          <span
            key={c.label}
            role="columnheader"
            aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
            className={c.numeric ? 'num' : undefined}
          >
            {c.key ? (
              <button onClick={() => onSort(c.key!)}>
                {c.label}
                {active ? (sort!.dir === 'asc' ? ' ▲' : ' ▼') : ''}
              </button>
            ) : (
              c.label
            )}
          </span>
        );
      })}
    </div>
  );
});
