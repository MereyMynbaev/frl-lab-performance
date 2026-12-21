/**
 * Lightweight in-page profiling store (Assignment 2).
 * Collects React <Profiler> commits and per-component render counts so that the
 * same numbers can be read by the on-screen HUD and by the automated measurement
 * scripts in /perf (window.__PERF__). Identical in the baseline and optimized versions.
 */
export interface CommitRecord {
  id: string;
  phase: 'mount' | 'update' | 'nested-update';
  actualDuration: number;
  baseDuration: number;
  commitTime: number;
}

export interface PerfData {
  commits: CommitRecord[];
  renders: Record<string, number>;
  marks: Record<string, number>;
}

declare global {
  interface Window {
    __PERF__?: PerfData;
  }
}

const empty = (): PerfData => ({ commits: [], renders: {}, marks: {} });

function store(): PerfData {
  if (typeof window === 'undefined') return empty();
  return (window.__PERF__ ??= empty());
}

export const perf = {
  recordCommit(record: CommitRecord) {
    const s = store();
    s.commits.push(record);
    if (s.commits.length > 5_000) s.commits.splice(0, s.commits.length - 5_000);
  },
  /** Called from a component body: counts how many times it rendered. */
  countRender(name: string) {
    const r = store().renders;
    r[name] = (r[name] ?? 0) + 1;
  },
  /** Records a named timestamp (ms since navigation start) once. */
  markOnce(name: string) {
    const m = store().marks;
    if (m[name] === undefined) {
      m[name] = performance.now();
      performance.mark(name);
    }
  },
  snapshot(): PerfData {
    return store();
  },
  reset() {
    const s = store();
    s.commits = [];
    s.renders = {};
  },
};
