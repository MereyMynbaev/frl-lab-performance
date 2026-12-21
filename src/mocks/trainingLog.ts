import type { TrainingLogEntry } from '@/shared/api/contracts';
import { round } from '@/shared/lib/stats';
import type { MockDb } from './db';
import { BASE_WAIT, hash, methodFactor, mulberry32 } from './simulation';

/**
 * Generates a deterministic per-episode training log for all experiments in the mock DB.
 * Models what the Python/SUMO module would export after training: the learning signal
 * converges for DQN/FRL agents, stays flat for fixed-time control. SYNTHETIC values.
 */
export function generateTrainingLog(db: MockDb, limit: number): TrainingLogEntry[] {
  const runs = db.experiments.flatMap((e) => Array.from({ length: e.config.seeds }, (_, i) => ({ e, seed: i + 1 })));
  const episodesPerRun = Math.ceil(limit / runs.length);
  const out: TrainingLogEntry[] = [];

  for (const { e, seed } of runs) {
    const scenario = db.scenarios.find((s) => s.id === e.config.scenarioId)!;
    const { method, flowPattern, aggregationInterval } = e.config;
    const rand = mulberry32(hash(`${e.id}:${seed}:log`));
    const noise = (sd: number) => 1 + (rand() - 0.5) * 2 * sd;
    const base = BASE_WAIT[flowPattern] * (scenario.network === 'city' ? 1.16 : 1);
    const final = base * methodFactor(e.config);
    const tau = method === 'frl_fedavg' ? 16 + aggregationInterval : 28;

    for (let ep = 1; ep <= episodesPerRun && out.length < limit; ep++) {
      const learning = method === 'fixed_time' ? 0 : (base * 0.9 - final) * Math.exp(-ep / tau);
      const waitingTime = (final + learning) * noise(0.06);
      const meanQueue = waitingTime * 0.11 * noise(0.05);
      const aggregated = method === 'frl_fedavg' && ep % aggregationInterval === 0;
      out.push({
        id: `${e.id}-s${seed}-ep${ep}`,
        experimentId: e.id,
        experimentName: e.name,
        scenarioName: scenario.name,
        method,
        flowPattern,
        seed,
        episode: ep,
        reward: round(-meanQueue, 3),
        meanQueue: round(meanQueue, 3),
        waitingTime: round(waitingTime, 2),
        throughput: Math.round(scenario.intersections * 380 * (1.15 - (0.15 * waitingTime) / base) * noise(0.02)),
        epsilon: method === 'fixed_time' ? 0 : round(Math.max(0.05, 0.985 ** ep), 4),
        aggregated,
        updateMb: aggregated ? round(scenario.intersections * 0.42 * 2, 2) : 0,
        durationS: round(scenario.intersections * 2.1 * noise(0.1) + (aggregated ? 0.4 : 0), 2),
      });
    }
  }
  return out;
}
