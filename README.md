# FRL Lab — performance profiling and optimization (Assignment 2)

> **This commit is `v1-baseline`: the intentionally unoptimized version.** The Training log page
> renders all 10 000 rows, recomputes filtering/sorting/statistics on every render, re-renders the
> whole page every second, creates new callbacks per row and ships every page plus ExcelJS in one
> initial bundle. See the `main` branch / tag `v2-optimized` for the optimized version and the report.

# FRL Lab — modular frontend for evaluating an FRL traffic-signal architecture

FRL Lab is a single-page application for **testing and experimental evaluation of a federated reinforcement
learning (FRL) architecture for traffic-signal control**. It is the web interface of the master's thesis
*"A Software Module for Testing and Experimental Evaluation of an FRL Architecture Using Urban Transportation Data"*
and was built for **Assignment 1 — Design and Implementation of a Modular Frontend Application Architecture**.

Researchers configure experiments (SUMO scenario, control method, traffic-flow pattern, FedAvg aggregation interval,
episodes, seeds), start runs and watch them live, inspect automated validation checks and compare
**fixed-time control vs independent DQN vs FRL (DQN + FedAvg)** as **mean ± 95% confidence interval**.
An administrator manages users, roles and the scenario registry.

> The Python/PyTorch/SUMO back end is replaced by an in-memory mock REST API with the same contract.
> All numbers shown in the app are **synthetic demo data**, not thesis results.

The focus is the architecture: **feature-based modules**, **Container/Presenter**, **Redux Toolkit** for
domain state, **Context API** for UI preferences and permissions, and **dependency injection** of the data-access layer.

![Architecture](docs/architecture.png)

## Features

| Module | What it does |
|---|---|
| **auth** | Sign in, session restore, route guard, role guard (`admin` / `researcher` / `viewer`), profile editing |
| **experiments** | Experiment registry with search/filters, new-experiment form, start runs, live progress (polling), cancel/retry runs with optimistic update & rollback, mean ± 95% CI per metric, learning curve, validation checks, CSV export |
| **dashboard** | Method comparison with CI error bars, learning curves, method table, FedAvg aggregation-frequency sweep; filters by scenario and flow pattern |
| **notifications** | Header bell with unread badge, run finished/failed and data-quality alerts, mark read / mark all read |
| **admin** | Users & roles (change role, enable/disable), SUMO scenario registry (enable/disable), audit log, system statistics |
| **settings** | Theme, density, reduced motion (Context API); **network simulation** for the mock API (failure rate, latency) |

## Tech stack

React 19 · TypeScript (strict) · Vite 6 · Redux Toolkit 2 (slices, `createAsyncThunk`, entity adapters, listener middleware) · React Router 7 (lazy routes) · Vitest + Testing Library · ESLint 9 (architecture boundaries enforced).
Charts are dependency-free SVG components (bar chart with confidence-interval whiskers, line chart).

## Getting started

Requirements: **Node.js 20+** and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Demo accounts (one-click buttons on the login page):

| Role | Email | Password | Can do |
|---|---|---|---|
| Admin | `admin@frl.lab` | `admin123` | everything + **Admin** console |
| Researcher | `researcher@frl.lab` | `research123` | create/start experiments, cancel/retry runs |
| Viewer | `viewer@frl.lab` | `viewer123` | read-only |

No backend is required. Data persists in `localStorage`; to reset the demo data, clear the site's local storage.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Run unit and integration tests (Vitest) |
| `npm run lint` | ESLint, including the architecture boundary rules |
| `npm run typecheck` | TypeScript only |

### Using the real API

Copy `.env.example` to `.env` and set:

```
VITE_USE_MOCK_API=false
VITE_API_URL=https://your-api.example.com/api
```

The server (the Python evaluation module) must implement the contract in
[`src/shared/api/contracts.ts`](src/shared/api/contracts.ts). Only `src/app/services.ts` changes behaviour.

## Demo scenario

1. Sign in as **Researcher** → **Overview**: FRL vs fixed-time and vs independent DQN, CI whiskers, learning curves, aggregation sweep. Filter by *Peak demand*.
2. **Experiments** → open *Bologna · fixed-time · directional* (draft) → **Start 5 runs** → *Runs* tab: progress bars update live; when runs finish the metrics, CI and the notification badge update.
3. Open an experiment with a failed seed → *Runs* → **Retry** (optimistic). *Validation checks* tab shows data, update-exchange, action and metric checks.
4. **Settings → Network simulation**: failure rate 80% → skeletons, error panels with *Try again*, rollback of a run action. Set back to 0%.
5. Sign in as **Admin** → **Admin**: change a role, disable the *Bologna — Acosta* scenario (it disappears from the new-experiment form), see the audit log.
6. Sign in as **Viewer**: no Admin link, no Start/Retry buttons; `/admin` shows *Access denied (403)*.

## Project structure

```
src/
├── app/            composition root: store, listeners (cross-feature events), router, services, AccessBridge, layout
├── features/       independent vertical slices
│   ├── auth/            api/ model/ hooks/ ui/ containers/ index.ts
│   ├── dashboard/
│   ├── experiments/
│   ├── notifications/
│   ├── settings/
│   └── admin/
├── core/           infrastructure: HttpClient + implementations, thunk DI types, token storage, access (useCan)
├── shared/         business-agnostic: UI kit, charts, hooks, stats (95% CI), CSV, API contract, styles
├── mocks/          in-memory REST backend (seed DB, run simulation, router, roles, audit)
└── test/           test utilities
```

Details: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** · Technical report: **[docs/Technical_Report.docx](docs/Technical_Report.docx)** ([PDF](docs/Technical_Report.pdf)).

## Quality

- `npm test` — 26 tests: statistics (Student-t 95% CI), run slice (optimistic cancel + rollback, double-click guard, silent refresh),
  run aggregation, dashboard race-condition guard, auth session restore, admin slice (403, role change, rollback),
  mock backend contract (roles, validation, run lifecycle, analytics), listener-middleware integration, presenter and hook tests.
- `npm run lint` — fails if a feature imports another feature, or a lower layer imports a higher one.
- TypeScript `strict` mode, no `any`.
