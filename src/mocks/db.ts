import type { AppNotification, AuditEntry, ExperimentConfig, Run, Scenario, User } from '@/shared/api/contracts';
import { simulateRun } from './simulation';

/** Server-side records (the "tables" of the fake backend). */
export interface ExperimentRecord {
  id: string;
  name: string;
  description: string;
  config: ExperimentConfig;
  createdBy: string;
  createdAt: string;
}

export interface MockDb {
  users: Array<User & { password: string }>;
  sessions: Map<string, string>; // token -> userId
  scenarios: Scenario[];
  experiments: ExperimentRecord[];
  runs: Run[];
  notifications: AppNotification[];
  audit: AuditEntry[];
  seq: number;
}

const DAY = 86_400_000;

export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@frl.lab', password: 'admin123' },
  researcher: { email: 'researcher@frl.lab', password: 'research123' },
  viewer: { email: 'viewer@frl.lab', password: 'viewer123' },
} as const;

export function createSeedDb(now = Date.now()): MockDb {
  const iso = (ms: number) => new Date(ms).toISOString();

  const users: MockDb['users'] = [
    { id: 'u1', name: 'Lab Administrator', email: DEMO_ACCOUNTS.admin.email, password: DEMO_ACCOUNTS.admin.password, title: 'System administrator', role: 'admin', avatarColor: '#ef4444', active: true, createdAt: iso(now - 120 * DAY) },
    { id: 'u2', name: 'Demo Researcher', email: DEMO_ACCOUNTS.researcher.email, password: DEMO_ACCOUNTS.researcher.password, title: 'MSc researcher', role: 'researcher', avatarColor: '#6366f1', active: true, createdAt: iso(now - 90 * DAY) },
    { id: 'u3', name: 'Guest Reviewer', email: DEMO_ACCOUNTS.viewer.email, password: DEMO_ACCOUNTS.viewer.password, title: 'Reviewer', role: 'viewer', avatarColor: '#10b981', active: true, createdAt: iso(now - 30 * DAY) },
    { id: 'u4', name: 'Dana Sarsen', email: 'dana@frl.lab', password: 'dana123', title: 'Data engineer', role: 'researcher', avatarColor: '#f59e0b', active: true, createdAt: iso(now - 60 * DAY) },
    { id: 'u5', name: 'Arman Bek', email: 'arman@frl.lab', password: 'arman123', title: 'Intern', role: 'viewer', avatarColor: '#0ea5e9', active: false, createdAt: iso(now - 15 * DAY) },
  ];

  const scenarios: Scenario[] = [
    { id: 's1', name: 'Synthetic 2×2 grid', description: 'Four signalised intersections used for debugging and calibration', network: 'synthetic', intersections: 4, enabled: true },
    { id: 's2', name: 'Bologna — Acosta fragment', description: 'Compatible fragment of the open Bologna SUMO scenario (city topology)', network: 'city', intersections: 7, enabled: true },
    { id: 's3', name: 'Bologna — Pasubio fragment', description: 'Second Bologna fragment, reserved for final hold-out evaluation', network: 'city', intersections: 8, enabled: false },
  ];

  const plan: Array<[string, string, ExperimentConfig, number]> = [
    ['Baseline · fixed-time · uniform', 'Fixed signal plan as the reference baseline', { scenarioId: 's1', method: 'fixed_time', flowPattern: 'uniform', aggregationInterval: 1, episodes: 1, seeds: 5 }, 40],
    ['Independent DQN · uniform', 'Local DQN agents without exchanging updates', { scenarioId: 's1', method: 'independent_dqn', flowPattern: 'uniform', aggregationInterval: 1, episodes: 200, seeds: 5 }, 38],
    ['FRL FedAvg every 5 ep. · uniform', 'Federated DQN, FedAvg every 5 episodes', { scenarioId: 's1', method: 'frl_fedavg', flowPattern: 'uniform', aggregationInterval: 5, episodes: 200, seeds: 5 }, 36],
    ['Baseline · fixed-time · peak', 'Fixed plan under peak demand', { scenarioId: 's1', method: 'fixed_time', flowPattern: 'peak', aggregationInterval: 1, episodes: 1, seeds: 5 }, 30],
    ['Independent DQN · peak', 'Local DQN agents under peak demand', { scenarioId: 's1', method: 'independent_dqn', flowPattern: 'peak', aggregationInterval: 1, episodes: 200, seeds: 5 }, 28],
    ['FRL FedAvg every 5 ep. · peak', 'Federated DQN under peak demand', { scenarioId: 's1', method: 'frl_fedavg', flowPattern: 'peak', aggregationInterval: 5, episodes: 200, seeds: 5 }, 26],
    ['Aggregation sweep · every 1 ep.', 'Effect of aggregation frequency (uniform)', { scenarioId: 's1', method: 'frl_fedavg', flowPattern: 'uniform', aggregationInterval: 1, episodes: 200, seeds: 5 }, 20],
    ['Aggregation sweep · every 10 ep.', 'Effect of aggregation frequency (uniform)', { scenarioId: 's1', method: 'frl_fedavg', flowPattern: 'uniform', aggregationInterval: 10, episodes: 200, seeds: 5 }, 19],
    ['Aggregation sweep · every 20 ep.', 'Effect of aggregation frequency (uniform)', { scenarioId: 's1', method: 'frl_fedavg', flowPattern: 'uniform', aggregationInterval: 20, episodes: 200, seeds: 5 }, 18],
    ['Bologna · independent DQN · directional', 'Heterogeneous, direction-dependent flows on city topology', { scenarioId: 's2', method: 'independent_dqn', flowPattern: 'directional', aggregationInterval: 1, episodes: 300, seeds: 5 }, 10],
    ['Bologna · FRL every 5 ep. · directional', 'Heterogeneous flows on city topology — main hypothesis check', { scenarioId: 's2', method: 'frl_fedavg', flowPattern: 'directional', aggregationInterval: 5, episodes: 300, seeds: 5 }, 9],
    ['Bologna · fixed-time · directional', 'Baseline for the city scenario (not started yet)', { scenarioId: 's2', method: 'fixed_time', flowPattern: 'directional', aggregationInterval: 1, episodes: 1, seeds: 5 }, -1],
  ];

  const experiments: ExperimentRecord[] = [];
  const runs: Run[] = [];
  plan.forEach(([name, description, config, daysAgo], i) => {
    const id = `e${i + 1}`;
    experiments.push({ id, name, description, config, createdBy: 'Demo Researcher', createdAt: iso(now - (Math.max(daysAgo, 1) + 1) * DAY) });
    const scenario = scenarios.find((s) => s.id === config.scenarioId)!;
    for (let seed = 1; seed <= config.seeds; seed++) {
      const runId = `${id}-r${seed}`;
      if (daysAgo < 0) {
        runs.push({ id: runId, experimentId: id, seed, status: 'queued', progress: 0, startedAt: null, finishedAt: null, metrics: null, learningCurve: [], error: null });
        continue;
      }
      const sim = simulateRun(config, scenario, runId);
      const started = now - daysAgo * DAY + seed * 3_600_000;
      runs.push({
        id: runId,
        experimentId: id,
        seed,
        status: sim.fails ? 'failed' : 'completed',
        progress: 1,
        startedAt: iso(started),
        finishedAt: iso(started + sim.metrics.trainingTimeMin * 60_000),
        metrics: sim.fails ? null : sim.metrics,
        learningCurve: sim.fails ? [] : sim.learningCurve,
        error: sim.fails ? 'TraCI connection to SUMO lost; round aborted and logged for replay' : null,
      });
    }
  });

  const notifications: AppNotification[] = [
    { id: 'n1', kind: 'info', title: 'Welcome to FRL Lab', message: 'Compare fixed-time, independent DQN and FRL on the Overview page.', createdAt: iso(now - 3 * DAY), read: true },
    { id: 'n2', kind: 'warning', title: 'Missing detector data', message: 'Bologna — Acosta: 2.3% of detector values were interpolated.', createdAt: iso(now - 9 * DAY), read: false, link: '/experiments/e11' },
    { id: 'n3', kind: 'success', title: 'Experiment finished', message: '“Bologna · FRL every 5 ep. · directional” completed all runs.', createdAt: iso(now - 8 * DAY), read: false, link: '/experiments/e11' },
  ];

  const audit: AuditEntry[] = [
    { id: 'a1', at: iso(now - 9 * DAY), actor: 'Demo Researcher', action: 'experiment.start', target: 'Bologna · FRL every 5 ep. · directional' },
    { id: 'a2', at: iso(now - 20 * DAY), actor: 'Lab Administrator', action: 'scenario.disable', target: 'Bologna — Pasubio fragment' },
    { id: 'a3', at: iso(now - 15 * DAY), actor: 'Lab Administrator', action: 'user.deactivate', target: 'arman@frl.lab' },
  ];

  return { users, sessions: new Map(), scenarios, experiments, runs, notifications, audit, seq: 1000 };
}

// ---------- persistence (so the demo survives page reloads) ----------
const STORAGE_KEY = 'frl-lab.mockdb.v1';

export function loadPersistedDb(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Omit<MockDb, 'sessions'> & { sessions: Array<[string, string]> };
      return { ...data, sessions: new Map(data.sessions) };
    }
  } catch {
    /* corrupted or unavailable storage: fall back to seed */
  }
  return createSeedDb();
}

export function persistDb(db: MockDb) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...db, sessions: [...db.sessions] }));
  } catch {
    /* ignore quota errors */
  }
}

export function resetPersistedDb() {
  localStorage.removeItem(STORAGE_KEY);
}
