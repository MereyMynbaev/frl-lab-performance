import type { FlowPattern, Method, TrainingLogEntry } from '@/shared/api/contracts';
import { METHODS } from '@/shared/api/labels';
import { ci95, mean } from '@/shared/lib/stats';

export type SortKey =
  | 'episode'
  | 'experimentName'
  | 'method'
  | 'seed'
  | 'reward'
  | 'meanQueue'
  | 'waitingTime'
  | 'throughput'
  | 'epsilon'
  | 'updateMb';

export interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

export interface LogFilters {
  search: string;
  method: Method | 'all';
  flow: FlowPattern | 'all';
  aggregatedOnly: boolean;
}

export const DEFAULT_FILTERS: LogFilters = { search: '', method: 'all', flow: 'all', aggregatedOnly: false };

/** Filters entries by text (experiment, scenario or record id), method, flow pattern and FedAvg rounds. */
export function filterEntries(entries: readonly TrainingLogEntry[], f: LogFilters): TrainingLogEntry[] {
  const q = f.search.trim().toLowerCase();
  return entries.filter(
    (e) =>
      (f.method === 'all' || e.method === f.method) &&
      (f.flow === 'all' || e.flowPattern === f.flow) &&
      (!f.aggregatedOnly || e.aggregated) &&
      (!q || e.experimentName.toLowerCase().includes(q) || e.scenarioName.toLowerCase().includes(q) || e.id.includes(q)),
  );
}

/** Returns a sorted copy (stable for equal keys). */
export function sortEntries(entries: readonly TrainingLogEntry[], sort: SortState | null): TrainingLogEntry[] {
  if (!sort) return entries.slice();
  const dir = sort.dir === 'asc' ? 1 : -1;
  const { key } = sort;
  return entries.slice().sort((a, b) => {
    const x = a[key];
    const y = b[key];
    const c = typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number);
    return c * dir;
  });
}

export function nextSort(current: SortState | null, key: SortKey): SortState | null {
  if (current?.key !== key) return { key, dir: 'asc' };
  return current.dir === 'asc' ? { key, dir: 'desc' } : null;
}

export interface MethodLogSummary {
  method: Method;
  episodes: number;
  meanWaiting: number;
  ci95Waiting: number;
  p95Waiting: number;
  meanReward: number;
  updateMb: number;
}

export interface LogSummary {
  total: number;
  methods: MethodLogSummary[];
  histogram: number[];
  minWaiting: number;
  maxWaiting: number;
}

const percentile = (sorted: number[], p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]! : 0);

/** Descriptive statistics of the visible rows: per method mean ± 95% CI, p95, and a waiting-time histogram. */
export function summarize(entries: readonly TrainingLogEntry[], bins = 24): LogSummary {
  const methods = METHODS.map((method) => {
    const rows = entries.filter((e) => e.method === method);
    const waits = rows.map((e) => e.waitingTime);
    return {
      method,
      episodes: rows.length,
      meanWaiting: mean(waits),
      ci95Waiting: rows.length > 1 ? ci95(waits) : 0,
      p95Waiting: percentile(waits.slice().sort((a, b) => a - b), 0.95),
      meanReward: mean(rows.map((e) => e.reward)),
      updateMb: rows.reduce((a, e) => a + e.updateMb, 0),
    };
  });
  const waits = entries.map((e) => e.waitingTime);
  const minWaiting = waits.length ? Math.min(...waits) : 0;
  const maxWaiting = waits.length ? Math.max(...waits) : 0;
  const width = (maxWaiting - minWaiting) / bins || 1;
  const histogram = new Array<number>(bins).fill(0);
  for (const w of waits) histogram[Math.min(bins - 1, Math.floor((w - minWaiting) / width))]! += 1;
  return { total: entries.length, methods, histogram, minWaiting, maxWaiting };
}
