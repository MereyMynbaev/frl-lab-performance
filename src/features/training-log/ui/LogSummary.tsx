import { memo } from 'react';
import { METHOD_META } from '@/shared/api/labels';
import type { LogSummary as Summary } from '../model/logView';

const f1 = (x: number) => x.toFixed(1);

export const LogSummary = memo(function LogSummary({ summary }: { summary: Summary }) {
  const peak = Math.max(1, ...summary.histogram);
  return (
    <section className="log-summary" aria-label="Summary of visible rows">
      {summary.methods.map((m) => (
        <div key={m.method} className="log-summary__card">
          <h3>
            <span className="dot" style={{ background: METHOD_META[m.method].color }} /> {METHOD_META[m.method].label}
          </h3>
          <dl>
            <dt>Episodes</dt>
            <dd>{m.episodes.toLocaleString('en-US')}</dd>
            <dt>Waiting time, s</dt>
            <dd>{m.episodes ? `${f1(m.meanWaiting)} ± ${m.ci95Waiting.toFixed(2)}` : '—'}</dd>
            <dt>p95 waiting, s</dt>
            <dd>{m.episodes ? f1(m.p95Waiting) : '—'}</dd>
            <dt>Mean reward</dt>
            <dd>{m.episodes ? m.meanReward.toFixed(2) : '—'}</dd>
            <dt>Update traffic, MB</dt>
            <dd>{f1(m.updateMb)}</dd>
          </dl>
        </div>
      ))}
      <div className="log-summary__card">
        <h3>Waiting time distribution</h3>
        <div className="histogram" role="img" aria-label={`Histogram of ${summary.total} episodes`}>
          {summary.histogram.map((n, i) => (
            <span key={i} style={{ height: `${(n / peak) * 100}%` }} title={`${n} episodes`} />
          ))}
        </div>
        <small className="muted">
          {f1(summary.minWaiting)} s … {f1(summary.maxWaiting)} s · {summary.total.toLocaleString('en-US')} episodes
        </small>
      </div>
    </section>
  );
});
