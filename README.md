# FRL Lab — performance profiling and optimization (Assignment 2)

Assignment 2 ("Performance Profiling and Optimization of a Data-Intensive Frontend Application").
It continues **FRL Lab** from Assignment 1, the React interface of the master's thesis module
*"A Software Module for Testing and Experimental Evaluation of an FRL Architecture Using Urban
Transportation Data"*.

The data-intensive part is the new **Training log** page. It shows one record per training
episode of every run (experiment, method, seed, episode, reward, queue, waiting time,
throughput, ε, FedAvg round, update traffic). The default size is **10 000 records**, and you
can switch between 2 000 and 20 000. The page has search, filters, sorting, per-method
statistics (mean ± 95% CI, p95, histogram), row details and XLSX export.

> The back end (Python, PyTorch, SUMO) is replaced by a mock REST API. All values are
> **synthetic demo data**, not thesis results.

## Two versions

| Version | Where | What it is |
|---|---|---|
| **v1 — baseline** | tag `v1-baseline`, branch `baseline` | The Training log written in a straightforward way. It renders all rows, recomputes data on every render, re-renders the whole page every second, passes new callbacks per row, and puts every page plus ExcelJS into one bundle. |
| **v2 — optimized** | tag `v2-optimized`, branch `main` | `React.memo`, `useMemo`, `useCallback`, state colocation, react-window virtualization, `React.lazy` + `Suspense` routes, and on-demand ExcelJS. |

Both versions have the same features, data, styles and instrumentation. Compare them with
`git diff v1-baseline v2-optimized -- src`.

## Results (10 000 records, medians)

| Metric | v1 | v2 | Change |
|---|---:|---:|---:|
| Worst keystroke latency in search (INP-like) | 488 ms | 32 ms | −93% |
| Sort by a column | 2 328 ms | 32 ms | −99% |
| Select a row | 768 ms | 24 ms | −97% |
| Main-thread blocking while idle (5 s) | 2 328 ms | 0 ms | −100% |
| Row renders while idle (5 s) | 60 000 | 0 | −100% |
| Scrolling | 6.7 FPS | 68.8 FPS | +932% |
| DOM elements | 130 172 | 512 | −99.6% |
| JS heap after GC | 98.8 MB | 10.2 MB | −90% |
| Lighthouse score / TBT (Training log) | 64 / 2 627 ms | 100 / 0 ms | |
| Lighthouse user flow INP | 492 ms | 35 ms | −93% |
| Initial JS (gzip) | 409 kB | 133 kB | −68% |

Full results:
- [perf/RESULTS.md](perf/RESULTS.md): 30 metrics, the ablation study, and how the page scales with dataset size.
- [Technical report](docs/Technical_Report.pdf) ([docx](docs/Technical_Report.docx)).
- Charts are in `perf/charts/`, screenshots in `perf/screenshots/`, Lighthouse reports in `perf/lighthouse/`, bundle treemaps in `perf/bundle/`.
- DevTools traces are in `perf/traces/`. Open them in Chrome DevTools: Performance → Load profile.

## Getting started

Requirements: **Node.js 20+** and npm.

```bash
npm install
npm run dev                 # http://localhost:5173 → Training log
```

Sign in with the **Researcher** button (`researcher@frl.lab` / `research123`). Other demo
accounts: `admin@frl.lab` / `admin123`, `viewer@frl.lab` / `viewer123`.

**Perf HUD.** Open `/training-log?perf=1` to show a small panel with React commits, render time,
row renders and DOM size (hide it with `?perf=0`). It shows render times only in the profiling
build:

```bash
npm run build:profile && npm run preview   # http://localhost:4173/training-log?perf=1
```

You can also profile with the **React DevTools** browser extension (Profiler tab) in `npm run dev`.

## Optimizations (where to look)

| Technique | Code |
|---|---|
| `useMemo` for filtering, sorting, statistics, id lookup | `src/features/training-log/containers/TrainingLogPage.tsx` |
| `useCallback` for stable handlers (functional `setState`) | same file, `hooks/useTrainingLog.ts` |
| `React.memo` for row, header, toolbar, summary, details, table | `src/features/training-log/ui/*` |
| State colocation (1 s clock) | `ui/SyncIndicator.tsx` |
| Virtualization (react-window 2, fixed row height) | `ui/LogTable.tsx` |
| Formatter hoisted out of render | `ui/LogRow.tsx` |
| Route-level `React.lazy` + `Suspense` (the login page stays eager) | `src/app/router.tsx`, `src/app/layout/AppLayout.tsx`, `src/features/*/index.ts` |
| On-demand `import('exceljs')` | `src/features/training-log/model/exportXlsx.ts` |

## Reproducing the measurements

The scripts use puppeteer-core with the installed Chrome. Set `CHROME_PATH` to use another
Chromium-based browser. They start `vite preview` on port 4173 themselves.

```bash
git checkout v1-baseline        # or v2-optimized (main)
npm ci
npx cross-env ANALYZE=baseline vite build && node perf/bundle-stats.mjs --label baseline
node perf/lighthouse.mjs --label baseline        # 3 runs: login (desktop/mobile), Training log, user flow
npm run build:profile && node perf/measure.mjs --label baseline   # 5 runs + dataset-size sweep
node perf/screenshots.mjs --label baseline --what reports
node perf/compare.mjs                            # perf/RESULTS.md and perf/charts/*.png (needs both labels)
```

| Script | Measures |
|---|---|
| `perf/measure.mjs` | React `<Profiler>` commits and render time, row render counts, Event Timing interaction latency (INP basis), Long Tasks blocking time, scroll FPS, DOM nodes, JS heap (CDP), optional DevTools trace |
| `perf/lighthouse.mjs` | Lighthouse 13 navigation reports (desktop and mobile) and a user-flow timespan (INP, TBT) |
| `perf/bundle-stats.mjs` | Raw, gzip and brotli size of every chunk, and the JS downloaded on first load |
| `perf/compare.mjs` | Before/after table, improvement %, charts |
| `perf/ablation/` | The two intermediate variants used to measure each technique separately |

## Other scripts

| Command | Purpose |
|---|---|
| `npm run build` | Type-check and production build |
| `npm run build:profile` | Production build with `react-dom/profiling` (keeps `<Profiler>` timings) |
| `npm test` | Vitest: 30 tests, including the Training log view model and mock endpoint |
| `npm run lint` | ESLint, including the feature-boundary rules from Assignment 1 |

## Project structure (additions to Assignment 1)

```
src/features/training-log/   api, model (slice, logView, exportXlsx), hooks, ui, containers
src/shared/perf/             perfStore, PerfProfiler (<Profiler>), PerfHud
src/mocks/trainingLog.ts     deterministic per-episode log generator (≤ 50 000 records)
perf/                        measurement scripts, results, charts, screenshots, reports, traces
docs/                        technical report, architecture (from Assignment 1)
```
