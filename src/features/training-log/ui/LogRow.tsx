import type { CSSProperties } from 'react';
import type { TrainingLogEntry } from '@/shared/api/contracts';
import { METHOD_META } from '@/shared/api/labels';
import { cx } from '@/shared/lib/format';
import { perf } from '@/shared/perf';

interface Props {
  entry: TrainingLogEntry;
  selected: boolean;
  onSelect: () => void;
  style?: CSSProperties;
}

export function LogRow({ entry, selected, onSelect, style }: Props) {
  perf.countRender('LogRow');
  return (
    <div
      role="row"
      aria-selected={selected}
      tabIndex={-1}
      className={cx('log-row', selected && 'log-row--selected')}
      style={style}
      onClick={onSelect}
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
      <span role="cell" className="num">{entry.throughput.toLocaleString('en-US')}</span>
      <span role="cell" className="num">{entry.epsilon.toFixed(3)}</span>
      <span role="cell" className="num">{entry.updateMb.toFixed(2)}</span>
    </div>
  );
}
