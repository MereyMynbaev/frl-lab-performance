import type {
  AdminUserUpdate,
  AnalyticsSummary,
  AppNotification,
  CreateExperimentRequest,
  Experiment,
  ExperimentStatus,
  FlowPattern,
  LoginRequest,
  Method,
  ProfileUpdateRequest,
  Run,
  ScenarioUpdate,
  SystemStats,
  TrainingLogEntry,
  UserRole,
  ValidationCheck,
} from '@/shared/api/contracts';
import type { MockRequestHandler } from '@/core/http';
import { ci95, mean, relativeReduction, round } from '@/shared/lib/stats';
import { createSeedDb, type ExperimentRecord, type MockDb } from './db';
import { MockRouter } from './router';
import { simulateRun } from './simulation';
import { generateTrainingLog } from './trainingLog';

const ok = (body?: unknown) => ({ status: 200, body });
const created = (body: unknown) => ({ status: 201, body });
const fail = (status: number, message: string) => ({ status, body: { message } });
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

const METHODS: Method[] = ['fixed_time', 'independent_dqn', 'frl_fedavg'];
const FLOWS: FlowPattern[] = ['uniform', 'peak', 'directional'];
const ROLES: UserRole[] = ['admin', 'researcher', 'viewer'];
/** Demo-scale run duration (a real SUMO run takes minutes to hours). */
const runDurationMs = (seed: number) => 6_000 + seed * 1_500;

/**
 * In-process fake REST backend of the FRL evaluation module.
 * Implements the contract in src/shared/api/contracts.ts, including roles
 * (admin / researcher / viewer), validation, run lifecycle and analytics.
 */
export function createMockBackend(db: MockDb = createSeedDb(), options: { onChange?: (db: MockDb) => void } = {}): MockRequestHandler {
  const nextId = (prefix: string) => `${prefix}${++db.seq}`;
  const nowIso = () => new Date().toISOString();
  const userById = (id: string | null) => db.users.find((u) => u.id === id);
  const publicUser = (id: string) => {
    const u = userById(id);
    if (!u) return null;
    const { password: _password, ...rest } = u;
    return rest;
  };
  const notify = (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) =>
    db.notifications.unshift({ ...n, id: nextId('n'), createdAt: nowIso(), read: false });
  const audit = (userId: string | null, action: string, target: string) =>
    db.audit.unshift({ id: nextId('a'), at: nowIso(), actor: userById(userId)?.name ?? 'system', action, target });

  const runsOf = (experimentId: string) => db.runs.filter((r) => r.experimentId === experimentId);
  const statusOf = (runs: Run[]): ExperimentStatus => {
    if (runs.some((r) => r.status === 'running')) return 'running';
    if (runs.every((r) => r.status === 'queued' || r.status === 'cancelled')) return 'draft';
    if (runs.some((r) => r.status === 'queued')) return 'running';
    return runs.some((r) => r.status === 'completed') ? 'completed' : 'failed';
  };
  const toExperiment = (e: ExperimentRecord): Experiment => {
    const runs = runsOf(e.id);
    return {
      ...e,
      status: statusOf(runs),
      runCount: runs.length,
      completedRuns: runs.filter((r) => r.status === 'completed').length,
      failedRuns: runs.filter((r) => r.status === 'failed').length,
    };
  };

  /** Advances running simulations according to wall-clock time. Returns true if anything changed. */
  function tick(now = Date.now()): boolean {
    let changed = false;
    for (const run of db.runs) {
      if (run.status !== 'running' || !run.startedAt) continue;
      const elapsed = now - Date.parse(run.startedAt);
      const progress = Math.max(0, Math.min(1, elapsed / runDurationMs(run.seed)));
      if (progress !== run.progress) {
        run.progress = round(progress, 3);
        changed = true;
      }
      if (progress < 1) continue;
      const exp = db.experiments.find((e) => e.id === run.experimentId)!;
      const scenario = db.scenarios.find((s) => s.id === exp.config.scenarioId)!;
      const sim = simulateRun(exp.config, scenario, `${run.id}#${run.startedAt}`);
      run.finishedAt = new Date(now).toISOString();
      if (sim.fails) {
        run.status = 'failed';
        run.error = 'Client update missing in aggregation round; round aborted and logged for replay';
        notify({ kind: 'warning', title: 'Run failed', message: `Seed ${run.seed} of “${exp.name}” failed: ${run.error}.`, link: `/experiments/${exp.id}` });
      } else {
        run.status = 'completed';
        run.metrics = sim.metrics;
        run.learningCurve = sim.learningCurve;
        notify({ kind: 'success', title: 'Run completed', message: `Seed ${run.seed} of “${exp.name}”: mean waiting time ${sim.metrics.avgWaitingTime} s.`, link: `/experiments/${exp.id}` });
      }
      if (runsOf(exp.id).every((r) => r.status !== 'running' && r.status !== 'queued')) {
        notify({ kind: 'info', title: 'Experiment finished', message: `“${exp.name}” finished all runs.`, link: `/experiments/${exp.id}` });
      }
      changed = true;
    }
    return changed;
  }

  function checksOf(e: ExperimentRecord): ValidationCheck[] {
    const runs = runsOf(e.id);
    const done = runs.filter((r) => r.status === 'completed');
    const scenario = db.scenarios.find((s) => s.id === e.config.scenarioId)!;
    const isFrl = e.config.method === 'frl_fedavg';
    const pending = done.length === 0;
    const check = (id: string, category: ValidationCheck['category'], name: string, status: ValidationCheck['status'], details: string): ValidationCheck => ({
      id: `${e.id}-${id}`,
      category,
      name,
      status: pending && status !== 'skipped' ? 'pending' : status,
      details: pending && status !== 'skipped' ? 'Waiting for the first completed run' : details,
    });
    return [
      check('schema', 'input_data', 'Observation schema and units (veh, m/s, s, phase id)', 'passed', 'All observation vectors match the declared schema'),
      check('gaps', 'input_data', 'Missing detector values', scenario.network === 'city' ? 'warning' : 'passed',
        scenario.network === 'city' ? '2.3% of values missing; linearly interpolated (below 5% threshold)' : 'No missing values'),
      check('fedavg', 'update_exchange', 'FedAvg weights sum to 1 and match client sample counts', isFrl ? 'passed' : 'skipped',
        isFrl ? `${Math.ceil(e.config.episodes / e.config.aggregationInterval)} aggregation rounds verified` : 'Not applicable: no model exchange'),
      check('dropout', 'update_exchange', 'Missed client update is tolerated', isFrl ? (runs.some((r) => r.status === 'failed') ? 'warning' : 'passed') : 'skipped',
        isFrl ? (runs.some((r) => r.status === 'failed') ? 'A round was aborted after a missing update; see failed runs' : 'Simulated drop of 1 client per 10 rounds handled') : 'Not applicable'),
      check('phases', 'action_validity', 'Phase changes respect minimum green and yellow intervals', 'passed', '0 invalid actions issued to TraCI'),
      check('replay', 'metrics', 'Metrics recomputed from logs (seed replay) match', 'passed', 'Max deviation 0.0 s'),
      check('runs', 'metrics', 'At least 5 independent runs for the 95% CI', done.length >= 5 ? 'passed' : 'warning',
        done.length >= 5 ? `${done.length} completed runs` : `Only ${done.length} completed run(s); confidence interval is unreliable`),
    ];
  }

  const router = new MockRouter((token) => {
    const userId = token ? db.sessions.get(token) ?? null : null;
    return userId && userById(userId)?.active ? userId : null;
  });
  const roleOf = (userId: string | null) => userById(userId)?.role;
  const canWrite = (userId: string | null) => roleOf(userId) === 'admin' || roleOf(userId) === 'researcher';
  const forbidden = () => fail(403, 'You do not have permission to perform this action');

  // ---------- auth & profile ----------
  router
    .post(
      '/auth/login',
      ({ body }) => {
        const { email, password } = (body ?? {}) as Partial<LoginRequest>;
        if (!isStr(email) || !isStr(password)) return fail(400, 'Email and password are required');
        const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
        if (!user || user.password !== password) return fail(401, 'Invalid email or password');
        if (!user.active) return fail(403, 'This account is disabled. Contact the administrator.');
        const token = `tok_${crypto.randomUUID()}`;
        db.sessions.set(token, user.id);
        audit(user.id, 'auth.login', user.email);
        return ok({ token, user: publicUser(user.id) });
      },
      true,
    )
    .get('/auth/me', ({ userId }) => ok(publicUser(userId!)))
    .patch('/users/me', ({ userId, body }) => {
      const patch = (body ?? {}) as ProfileUpdateRequest;
      if (patch.name !== undefined && !isStr(patch.name)) return fail(422, 'Name cannot be empty');
      const user = userById(userId)!;
      Object.assign(user, {
        ...(patch.name !== undefined && { name: patch.name.trim() }),
        ...(patch.title !== undefined && { title: patch.title.trim() }),
        ...(patch.avatarColor !== undefined && { avatarColor: patch.avatarColor }),
      });
      return ok(publicUser(user.id));
    });

  // ---------- scenarios ----------
  router.get('/scenarios', () => ok(db.scenarios));

  // ---------- training log (large dataset: ≥ 2 000 per-episode records) ----------
  const logCache = new Map<number, TrainingLogEntry[]>();
  router.get('/training-log', ({ query }) => {
    const limit = Math.min(50_000, Math.max(100, Number(query.get('limit')) || 10_000));
    if (!logCache.has(limit)) logCache.set(limit, generateTrainingLog(db, limit));
    const entries = logCache.get(limit)!;
    return ok({ generatedAt: nowIso(), total: entries.length, entries });
  });

  // ---------- experiments & runs ----------
  router
    .get('/experiments', () => ok(db.experiments.map(toExperiment)))
    .get('/experiments/:id', ({ params }) => {
      const e = db.experiments.find((x) => x.id === params.id);
      return e ? ok(toExperiment(e)) : fail(404, 'Experiment not found');
    })
    .post('/experiments', ({ body, userId }) => {
      if (!canWrite(userId)) return forbidden();
      const req = (body ?? {}) as Partial<CreateExperimentRequest>;
      const c = req.config;
      if (!isStr(req.name)) return fail(422, 'Experiment name is required');
      if (!c) return fail(422, 'Configuration is required');
      const scenario = db.scenarios.find((s) => s.id === c.scenarioId);
      if (!scenario) return fail(422, 'Unknown scenario');
      if (!scenario.enabled) return fail(422, `Scenario “${scenario.name}” is disabled by the administrator`);
      if (!METHODS.includes(c.method) || !FLOWS.includes(c.flowPattern)) return fail(422, 'Unknown method or flow pattern');
      if (!(c.seeds >= 1 && c.seeds <= 20)) return fail(422, 'Seeds must be between 1 and 20');
      if (!(c.episodes >= 1 && c.episodes <= 1000)) return fail(422, 'Episodes must be between 1 and 1000');
      if (!(c.aggregationInterval >= 1 && c.aggregationInterval <= 50)) return fail(422, 'Aggregation interval must be between 1 and 50');
      if (db.experiments.some((e) => e.name.toLowerCase() === req.name!.trim().toLowerCase())) return fail(409, 'An experiment with this name already exists');

      const record: ExperimentRecord = {
        id: nextId('e'),
        name: req.name.trim(),
        description: req.description?.trim() ?? '',
        config: { ...c, episodes: c.method === 'fixed_time' ? 1 : c.episodes },
        createdBy: userById(userId)!.name,
        createdAt: nowIso(),
      };
      db.experiments.push(record);
      for (let seed = 1; seed <= c.seeds; seed++) {
        db.runs.push({ id: `${record.id}-r${seed}`, experimentId: record.id, seed, status: 'queued', progress: 0, startedAt: null, finishedAt: null, metrics: null, learningCurve: [], error: null });
      }
      audit(userId, 'experiment.create', record.name);
      return created(toExperiment(record));
    })
    .post('/experiments/:id/start', ({ params, userId }) => {
      if (!canWrite(userId)) return forbidden();
      const e = db.experiments.find((x) => x.id === params.id);
      if (!e) return fail(404, 'Experiment not found');
      const queued = runsOf(e.id).filter((r) => r.status === 'queued');
      if (!queued.length) return fail(409, 'There are no queued runs to start');
      const now = Date.now();
      queued.forEach((r, i) => Object.assign(r, { status: 'running', progress: 0, startedAt: new Date(now + i * 1_200).toISOString(), error: null }));
      audit(userId, 'experiment.start', e.name);
      return ok(toExperiment(e));
    })
    .get('/experiments/:id/runs', ({ params }) => {
      if (!db.experiments.some((x) => x.id === params.id)) return fail(404, 'Experiment not found');
      return ok(runsOf(params.id!));
    })
    .get('/experiments/:id/checks', ({ params }) => {
      const e = db.experiments.find((x) => x.id === params.id);
      return e ? ok(checksOf(e)) : fail(404, 'Experiment not found');
    })
    .post('/runs/:id/cancel', ({ params, userId }) => {
      if (!canWrite(userId)) return forbidden();
      const run = db.runs.find((r) => r.id === params.id);
      if (!run) return fail(404, 'Run not found');
      if (run.status !== 'running' && run.status !== 'queued') return fail(409, `Cannot cancel a ${run.status} run`);
      Object.assign(run, { status: 'cancelled', finishedAt: nowIso() });
      audit(userId, 'run.cancel', run.id);
      return ok(run);
    })
    .post('/runs/:id/retry', ({ params, userId }) => {
      if (!canWrite(userId)) return forbidden();
      const run = db.runs.find((r) => r.id === params.id);
      if (!run) return fail(404, 'Run not found');
      if (run.status !== 'failed' && run.status !== 'cancelled') return fail(409, `Cannot retry a ${run.status} run`);
      Object.assign(run, { status: 'running', progress: 0, startedAt: nowIso(), finishedAt: null, metrics: null, learningCurve: [], error: null });
      audit(userId, 'run.retry', run.id);
      return ok(run);
    });

  // ---------- analytics ----------
  router.get('/analytics/summary', ({ query }) => {
    const scenarioId = query.get('scenario') ?? 'all';
    const flowPattern = (query.get('flow') ?? 'all') as FlowPattern | 'all';
    const matching = db.experiments.filter(
      (e) => (scenarioId === 'all' || e.config.scenarioId === scenarioId) && (flowPattern === 'all' || e.config.flowPattern === flowPattern),
    );
    const completedOf = (exps: ExperimentRecord[]) =>
      exps.flatMap((e) => runsOf(e.id).filter((r) => r.status === 'completed' && r.metrics).map((r) => ({ e, r, m: r.metrics! })));
    const done = completedOf(matching);

    const methods = METHODS.map((method) => {
      const rows = done.filter((x) => x.e.config.method === method);
      const waits = rows.map((x) => x.m.avgWaitingTime);
      return {
        method,
        runs: rows.length,
        meanWaitingTime: round(mean(waits)),
        ci95: round(ci95(waits)),
        meanQueueLength: round(mean(rows.map((x) => x.m.avgQueueLength)), 2),
        meanThroughput: Math.round(mean(rows.map((x) => x.m.throughput))),
        meanCommVolumeMb: round(mean(rows.map((x) => x.m.commVolumeMb))),
      };
    });
    const byMethod = (m: Method) => methods.find((x) => x.method === m)!;
    const frl = byMethod('frl_fedavg');
    const reduction = (base: Method) => (frl.runs && byMethod(base).runs ? round(relativeReduction(frl.meanWaitingTime, byMethod(base).meanWaitingTime), 3) : null);

    const learningCurves = METHODS.map((method) => {
      const curves = done.filter((x) => x.e.config.method === method && x.r.learningCurve.length).map((x) => x.r.learningCurve);
      return { method, values: curves.length ? curves[0]!.map((_, i) => round(mean(curves.map((c) => c[i] ?? 0)), 2)) : [] };
    }).filter((c) => c.values.length);

    const intervals = [...new Set(done.filter((x) => x.e.config.method === 'frl_fedavg').map((x) => x.e.config.aggregationInterval))].sort((a, b) => a - b);
    const aggregationSweep = intervals.map((interval) => {
      const rows = done.filter((x) => x.e.config.method === 'frl_fedavg' && x.e.config.aggregationInterval === interval);
      return { interval, runs: rows.length, meanWaitingTime: round(mean(rows.map((x) => x.m.avgWaitingTime))), meanCommVolumeMb: round(mean(rows.map((x) => x.m.commVolumeMb))) };
    });

    const checks = db.experiments.flatMap(checksOf).filter((c) => c.status !== 'pending' && c.status !== 'skipped');
    const summary: AnalyticsSummary = {
      filter: { scenarioId, flowPattern },
      generatedAt: nowIso(),
      kpis: {
        experiments: matching.length,
        completedRuns: done.length,
        activeRuns: db.runs.filter((r) => r.status === 'running').length,
        frlVsFixed: reduction('fixed_time'),
        frlVsIndependent: reduction('independent_dqn'),
        validationPassRate: checks.length ? round(checks.filter((c) => c.status === 'passed').length / checks.length, 3) : 0,
      },
      methods,
      learningCurves,
      aggregationSweep,
    };
    return ok(summary);
  });

  // ---------- notifications ----------
  router
    .get('/notifications', () => ok(db.notifications))
    .patch('/notifications/:id/read', ({ params }) => {
      const n = db.notifications.find((x) => x.id === params.id);
      if (!n) return fail(404, 'Notification not found');
      n.read = true;
      return ok(n);
    })
    .post('/notifications/read-all', () => {
      db.notifications.forEach((n) => (n.read = true));
      return ok(db.notifications);
    });

  // ---------- administration (admin role only) ----------
  const adminOnly = <T>(userId: string | null, fn: () => T) => (roleOf(userId) === 'admin' ? fn() : forbidden());
  router
    .get('/admin/users', ({ userId }) => adminOnly(userId, () => ok(db.users.map((u) => publicUser(u.id)))))
    .patch('/admin/users/:id', ({ userId, params, body }) =>
      adminOnly(userId, () => {
        const target = userById(params.id!);
        if (!target) return fail(404, 'User not found');
        const patch = (body ?? {}) as AdminUserUpdate;
        if (target.id === userId && (patch.role !== undefined || patch.active === false))
          return fail(422, 'You cannot change your own role or disable your own account');
        if (patch.role !== undefined && !ROLES.includes(patch.role)) return fail(422, 'Unknown role');
        if (patch.role !== undefined && patch.role !== target.role) {
          audit(userId, 'user.role', `${target.email}: ${target.role} → ${patch.role}`);
          target.role = patch.role;
        }
        if (patch.active !== undefined && patch.active !== target.active) {
          target.active = patch.active;
          audit(userId, patch.active ? 'user.activate' : 'user.deactivate', target.email);
        }
        return ok(publicUser(target.id));
      }),
    )
    .patch('/admin/scenarios/:id', ({ userId, params, body }) =>
      adminOnly(userId, () => {
        const scenario = db.scenarios.find((s) => s.id === params.id);
        if (!scenario) return fail(404, 'Scenario not found');
        const { enabled } = (body ?? {}) as Partial<ScenarioUpdate>;
        if (typeof enabled !== 'boolean') return fail(422, '`enabled` must be a boolean');
        scenario.enabled = enabled;
        audit(userId, enabled ? 'scenario.enable' : 'scenario.disable', scenario.name);
        return ok(scenario);
      }),
    )
    .get('/admin/audit', ({ userId }) => adminOnly(userId, () => ok([...db.audit].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 100))))
    .get('/admin/stats', ({ userId }) =>
      adminOnly(userId, () => {
        const stats: SystemStats = {
          users: db.users.length,
          activeUsers: db.users.filter((u) => u.active).length,
          experiments: db.experiments.length,
          runs: db.runs.length,
          storageMb: round(db.runs.filter((r) => r.metrics).length * 3.7 + db.experiments.length * 0.4),
        };
        return ok(stats);
      }),
    );

  return (request) => {
    const advanced = tick();
    const response = router.handle(request);
    if (advanced || (request.method !== 'GET' && response.status < 400)) options.onChange?.(db);
    return response;
  };
}
