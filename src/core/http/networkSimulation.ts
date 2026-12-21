export interface NetworkSimulationConfig {
  minLatencyMs: number;
  maxLatencyMs: number;
  /** Probability 0..1 that any request fails with 503. */
  failureRate: number;
}

const STORAGE_KEY = 'frl-lab.network';
const DEFAULTS: NetworkSimulationConfig = { minLatencyMs: 250, maxLatencyMs: 800, failureRate: 0 };

function load(): NetworkSimulationConfig {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<NetworkSimulationConfig>) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

let current = load();

/** Runtime-tunable settings for the mock network (exposed on the Settings page). */
export const networkSimulation = {
  get: (): NetworkSimulationConfig => current,
  set(patch: Partial<NetworkSimulationConfig>) {
    current = { ...current, ...patch };
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(current));
    } catch {
      /* ignore */
    }
  },
  reset() {
    this.set(DEFAULTS);
  },
};
