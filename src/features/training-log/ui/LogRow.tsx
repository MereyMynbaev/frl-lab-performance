import { memo } from 'react';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { METHOD_META } from '@/shared/api/labels';
import { cx } from '@/shared/lib/format';
import { perf } from '@/shared/perf';

// Created once per module instead of once per cell per render.
const intFmt = new Intl.NumberFormat('en-US');

interface Props {
  entry: TrainingLogEntry;
  selected: boolean;
  /** Stable callback (useCallback in the page) that receives the row id. */
  onSelect: (id: string) => void;
}

/** One table row. Memoized: re-renders only when its entry, its selection state or the callback change. */
export const LogRow = memo(function LogRow({ entry, selected, onSelect }: Props) {
  perf.countRender('LogRow');
  return (
    <div
      role="row"
      aria-selected={selected}
      tabIndex={-1}
      className={cx('log-row', selected && 'log-row--selected')}
      onClick={() => onSelect(entry.id)}
    >
      <span role="cell" className="num">{entry.episode}</span>
      <span role="cell" title={entry.scenarioName}>{entry.experimentName}</span>
      <span role="cell">
        <span className="dot" style={{ background: METHOD_META[entry.method].color }} /> {METHOD_META[entry.method].short}
      </span>
      <span role="cell" className="num">{entry.seed}</span>
      <span role="cell" className="num">{entry.aggregated ? '✓' : '—'}</span>
      <span role="cell" className="num">{entry.reward.toFixed(3)}</span>
      <span role="cell" className="num">{entry.meanQueue.toFixed(2)}</span>
      <span role="cell" className="num">{entry.waitingTime.toFixed(2)}</span>
      <span role="cell" className="num">{intFmt.format(entry.throughput)}</span>
      <span role="cell" className="num">{entry.epsilon.toFixed(3)}</span>
      <span role="cell" className="num">{entry.updateMb.toFixed(2)}</span>
    </div>
  );
});
