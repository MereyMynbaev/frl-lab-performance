import type { TrainingLogEntry } from '@/shared/api/contracts';
import { DEFAULT_FILTERS, filterEntries, nextSort, sortEntries, summarize } from './logView';

const entry = (p: Partial<TrainingLogEntry>): TrainingLogEntry => ({
  id: 'e1-s1-ep1', experimentId: 'e1', experimentName: 'Grid FRL', scenarioName: 'Synthetic 2×2 grid',
  method: 'frl_fedavg', flowPattern: 'uniform', seed: 1, episode: 1, reward: -5, meanQueue: 5, waitingTime: 40,
  throughput: 1500, epsilon: 0.9, aggregated: false, updateMb: 0, durationS: 8, ...p,
});

const rows = [
  entry({ id: 'a', waitingTime: 30, method: 'fixed_time', experimentName: 'Bologna fixed' }),
  entry({ id: 'b', waitingTime: 10, aggregated: true, updateMb: 3.36 }),
  entry({ id: 'c', waitingTime: 20, method: 'independent_dqn', flowPattern: 'peak' }),
];

describe('training log view model', () => {
  it('filters by text, method, flow and FedAvg rounds', () => {
    expect(filterEntries(rows, { ...DEFAULT_FILTERS, search: 'bologna' }).map((e) => e.id)).toEqual(['a']);
    expect(filterEntries(rows, { ...DEFAULT_FILTERS, method: 'frl_fedavg' }).map((e) => e.id)).toEqual(['b']);
    expect(filterEntries(rows, { ...DEFAULT_FILTERS, flow: 'peak' }).map((e) => e.id)).toEqual(['c']);
    expect(filterEntries(rows, { ...DEFAULT_FILTERS, aggregatedOnly: true }).map((e) => e.id)).toEqual(['b']);
  });

  it('sorts without mutating the input and cycles asc → desc → none', () => {
    expect(sortEntries(rows, { key: 'waitingTime', dir: 'asc' }).map((e) => e.id)).toEqual(['b', 'c', 'a']);
    expect(rows.map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(nextSort(null, 'reward')).toEqual({ key: 'reward', dir: 'asc' });
    expect(nextSort({ key: 'reward', dir: 'asc' }, 'reward')).toEqual({ key: 'reward', dir: 'desc' });
    expect(nextSort({ key: 'reward', dir: 'desc' }, 'reward')).toBeNull();
  });

  it('summarizes per method and builds a histogram that counts every row', () => {
    const s = summarize(rows, 4);
    expect(s.total).toBe(3);
    expect(s.methods.find((m) => m.method === 'frl_fedavg')).toMatchObject({ episodes: 1, meanWaiting: 10, updateMb: 3.36 });
    expect(s.histogram.reduce((a, b) => a + b, 0)).toBe(3);
    expect([s.minWaiting, s.maxWaiting]).toEqual([10, 30]);
  });
});
