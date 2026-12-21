# Architecture & project structure

FRL Lab is the web interface of a module for testing and experimental evaluation of an FRL
(federated reinforcement learning) traffic-signal control architecture. The back end (Python, PyTorch,
SUMO via TraCI) is replaced in development by `src/mocks`, which implements the same REST contract.

## 1. Layers

| Layer | Folder | Responsibility | May import |
|---|---|---|---|
| Composition root | `src/app` | Builds the store, chooses infrastructure, defines routes, maps roles to permissions, wires features together | everything |
| Features | `src/features/*` | One business capability each (auth, dashboard, experiments, notifications, settings, admin) | `core`, `shared` |
| Core | `src/core` | App-wide infrastructure: HTTP abstraction, thunk DI types, storage, permission context | `shared` |
| Shared | `src/shared` | Generic code: UI kit, charts, hooks, statistics, CSV, API contract types and labels | nothing above |
| Mocks | `src/mocks` | Fake REST back end (seed DB, run simulation, roles, audit) used in development and tests | `core`, `shared` |

### Dependency rules

1. Dependencies point **downwards only**: `app → features → core → shared`.
2. **A feature never imports another feature.** Collaboration goes through Redux actions and the listener
   middleware in `src/app/listeners.ts` (Mediator pattern), or through props passed by the app layer.
3. Other code imports a feature **only through its `index.ts`** (public API).
4. Only `src/app/services.ts` knows which `HttpClient` implementation is used; only `src/app/AccessBridge.tsx`
   knows which role has which permission.

These rules are enforced by ESLint (`no-restricted-imports` in `eslint.config.js`); `npm run lint` fails on violation.

## 2. Inside a feature

```
features/experiments/
├── api/          experimentsApi.ts        – endpoints only, receives HttpClient as a parameter
├── model/        experimentsSlice.ts      – experiment registry, filters, create/start thunks
│                 runsSlice.ts             – runs per experiment, optimistic cancel/retry with rollback
│                 catalogSlice.ts          – SUMO scenarios, validation checks
│                 selectors.ts             – memoized read models, aggregateRuns (mean ± 95% CI)
├── hooks/        useExperiments.ts        – list + filters
│                 useExperimentDetails.ts  – details, live polling, commands
├── ui/           ExperimentCard, ExperimentFilters, NewExperimentForm, RunsTable,
│                 AggregateMetrics, ConfigSummary, ValidationChecks – presentational components
├── containers/   ExperimentsPage, ExperimentDetailsPage
└── index.ts      public API (reducers, selected thunks, lazy page loaders)
```

| Sub-layer | Knows about Redux? | Knows about HTTP? | Has side effects? |
|---|---|---|---|
| `ui/` (presenters) | no | no | no (only local UI state) |
| `containers/` | via hooks | no | navigation |
| `hooks/` | yes | no | dispatches, polling |
| `model/` | yes | via injected `HttpClient` | async thunks |
| `api/` | no | interface only | requests |

## 3. Domain model (REST contract)

`Scenario` (synthetic 2×2 grid, Bologna fragments) → `Experiment` (scenario, method `fixed_time | independent_dqn | frl_fedavg`,
flow pattern `uniform | peak | directional`, FedAvg interval, episodes, seeds) → `Run` per seed
(`queued → running → completed | failed | cancelled`, metrics, learning curve) → `ValidationCheck`
(input data, update exchange, action validity, metric computation) → `AnalyticsSummary` (per method mean ± 95% CI,
learning curves, aggregation-frequency sweep). Admin endpoints: users/roles, scenario registry, audit log, stats.

## 4. State management

* **Redux Toolkit** — domain state: `auth`, `experiments`, `runs`, `catalog`, `dashboard`, `notifications`, `admin`.
  Every async operation stores `status: 'idle' | 'loading' | 'succeeded' | 'failed'` and a serializable `error`.
* **Context API** — UI preferences (`settings/model/PreferencesContext.tsx`) and permissions (`core/access`).
* **Local component state** — form inputs, selected tab, dropdowns.

| Technique | Where |
|---|---|
| Normalized entities (`createEntityAdapter`) | experiments, runs, notifications |
| `condition` to skip duplicate / unnecessary requests | `fetchExperiments` (15 s cache), `fetchScenarios`, `changeRunStatus`, `fetchNotifications` |
| Ignore stale responses via `requestId` | `dashboardSlice.fetchSummary` |
| Optimistic update + rollback | `runsSlice.changeRunStatus`, `adminSlice.updateUser/toggleScenario`, `markNotificationRead` |
| Silent background refresh (keeps last good data) | `fetchRuns({ silent: true })` while runs are live |
| Global reset on logout, global 401 handling | `app/store.ts`, `app/listeners.ts` |

## 5. Dependency injection

```ts
// app/services.ts — the only place that chooses the implementation
const http = useMock ? new MockHttpClient(createMockBackend(...), tokenStorage.get)
                     : new FetchHttpClient(apiUrl, tokenStorage.get);

// app/store.ts
configureStore({ middleware: (gdm) => gdm({ thunk: { extraArgument: { http } } }) });

// features/experiments/model/runsSlice.ts
createAsyncThunk('runs/changeStatus', async ({ runId }, { extra }) => experimentsApi.retryRun(extra.http, runId));
```

Tests inject a stub (`createStubHttp()`) or a deterministic mock back end (`createTestHttp()` + `login(role)`).

## 6. Access control

```
app/AccessBridge:  admin → {experiments:write, admin:access}   researcher → {experiments:write}   viewer → {}
features:          useCan('experiments:write')  → show Start / Cancel / Retry / New experiment
app/router:        /admin wrapped in RequireRole(['admin'])
mock server:       403 for writes by viewers and for /admin/* by non-admins (source of truth)
```

## 7. Cross-feature communication

```
experiments ── start / cancel / retry / runs finished ──▶ listeners.ts ──▶ notifications/fetch, experiments list, dashboard/fetchSummary
admin       ── toggleScenario.fulfilled ───────────────▶ listeners.ts ──▶ experiments/fetchScenarios
any slice   ── rejected with status 401 ───────────────▶ listeners.ts ──▶ auth/signOut
```

See `docs/data-flow.png`.

## 8. Routing & code splitting

Each page is loaded with `React.lazy` from the feature's public `load*Page()` function, so every feature becomes a
separate JS chunk. `RequireAuth` guards private routes, `RequireRole` guards `/admin`, and `ErrorBoundary` isolates
rendering errors per page.

## 9. Adding a new feature (checklist)

1. Create `src/features/<name>/{api,model,hooks,ui,containers}` and `index.ts`.
2. Add contract types to `src/shared/api/contracts.ts` (and mock routes in `src/mocks/backend.ts`).
3. Register the reducer in `src/app/store.ts` and the route in `src/app/router.tsx`.
4. Add `<name>` to the `FEATURES` list in `eslint.config.js`.
5. If it must react to other features, add a listener in `src/app/listeners.ts` — never import another feature.

## 10. Training log and performance instrumentation (Assignment 2)

* `features/training-log` follows the same sub-layers. `model/logView.ts` holds pure functions (filter, sort, summarize) that are unit-tested and memoized in the page. `ui/LogTable.tsx` virtualizes the rows with react-window.
* Large data is excluded from the dev-only Redux checks (`immutableCheck` / `serializableCheck` `ignoredPaths: ['trainingLog.entries']`).
* `shared/perf` is cross-cutting instrumentation that every feature may use: `PerfProfiler` wraps a subtree in React `<Profiler>`, `perf.countRender()` counts component renders, and `PerfHud` displays them. The data is exposed on `window.__PERF__` for the measurement scripts in `/perf`.
* `PROFILE=1` (`npm run build:profile`) aliases `react-dom/client` to `react-dom/profiling`, so `<Profiler>` reports timings in a production build.
