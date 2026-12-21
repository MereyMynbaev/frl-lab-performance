import { Profiler, type ProfilerOnRenderCallback, type ReactNode } from 'react';
import { perf } from './perfStore';

const onRender: ProfilerOnRenderCallback = (id, phase, actualDuration, baseDuration, _startTime, commitTime) =>
  perf.recordCommit({ id, phase, actualDuration, baseDuration, commitTime });

/**
 * Wraps a subtree in React's <Profiler>. In a normal production build React strips
 * profiling, so measurements are taken from the profiling build (`npm run build:profile`).
 */
export function PerfProfiler({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Profiler id={id} onRender={onRender}>
      {children}
    </Profiler>
  );
}
