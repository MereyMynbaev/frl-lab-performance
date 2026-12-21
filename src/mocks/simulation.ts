import type { ExperimentConfig, FlowPattern, RunMetrics, Scenario } from '@/shared/api/contracts';
import { round } from '@/shared/lib/stats';

/**
 * Stand-in for the Python/SUMO module: produces plausible, deterministic metrics
 * for a run so the frontend can be developed and demonstrated without the
 * simulator. Values are SYNTHETIC and are not thesis results.
 */

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

const gaussian = (rand: () => number) => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());

export const BASE_WAIT: Record<FlowPattern, number> = { uniform: 58, peak: 92, directional: 76 };
const DQN_GAIN: Record<FlowPattern, number> = { uniform: 0.17, peak: 0.14, directional: 0.11 };
const FRL_EXTRA: Record<FlowPattern, number> = { uniform: 0.03, peak: 0.06, directional: 0.1 };

/** Relative waiting time of a method compared with fixed-time control (1 = same). */
export function methodFactor(config: ExperimentConfig): number {
  const { method, flowPattern, aggregationInterval } = config;
  if (method === 'fixed_time') return 1;
  if (method === 'independent_dqn') return 1 - DQN_GAIN[flowPattern];
  // FRL: sharing updates helps more when flows are heterogeneous, less when aggregation is rare.
  const intervalPenalty = 0.005 * (aggregationInterval - 1);
  return 1 - DQN_GAIN[flowPattern] - FRL_EXTRA[flowPattern] + intervalPenalty;
}

export function simulateRun(config: ExperimentConfig, scenario: Scenario, runKey: string): { metrics: RunMetrics; learningCurve: number[]; fails: boolean } {
  const rand = mulberry32(hash(runKey));
  const noise = () => 1 + gaussian(rand) * 0.035;
  const cityFactor = scenario.network === 'city' ? 1.16 : 1;
  const base = BASE_WAIT[config.flowPattern] * cityFactor;
  const wait = base * methodFactor(config) * noise();
  const queue = wait * 0.11 * noise();

  const rounds = config.method === 'frl_fedavg' ? Math.ceil(config.episodes / config.aggregationInterval) : 0;
  const metrics: RunMetrics = {
    avgWaitingTime: round(wait),
    avgQueueLength: round(queue, 2),
    throughput: Math.round(scenario.intersections * 380 * (1.15 - (0.15 * wait) / base)),
    unfinishedTrips: Math.max(0, Math.round(wait * 0.8 * noise())),
    commVolumeMb: round(rounds * scenario.intersections * 0.42 * 2),
    trainingTimeMin: round(
      config.method === 'fixed_time' ? 0.4 : config.episodes * 0.12 * (scenario.intersections / 4) * (config.method === 'frl_fedavg' ? 1.08 : 1),
    ),
  };

  // Learning curve: mean queue length per episode bucket, decaying towards the final value.
  const start = queue * 1.9;
  const k = config.method === 'frl_fedavg' ? 0.3 - 0.006 * config.aggregationInterval : 0.18;
  const learningCurve = Array.from({ length: 20 }, (_, i) =>
    round(config.method === 'fixed_time' ? queue * noise() : (queue + (start - queue) * Math.exp(-k * i)) * (1 + gaussian(rand) * 0.02), 2),
  );

  return { metrics, learningCurve, fails: Math.abs(hash(runKey)) % 13 === 0 };
}
