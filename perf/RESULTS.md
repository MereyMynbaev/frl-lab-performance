# Before / after results

Medians of 5 runs (runtime) and 3 runs (Lighthouse), dataset 10,000 records.
Environment: Chrome/159.0.8154.58, 12th Gen Intel(R) Core(TM) i7-12650H, 16 GB RAM, Windows_NT 10.0.26300, Node v24.11.0. Improvement = reduction for "lower is better" metrics, increase for FPS and score.

| Group | Metric | Baseline (v1) | Optimized (v2) | Improvement |
|---|---|---:|---:|---:|
| Rendering (React Profiler, 10 000 records) | React render time on mount, ms | 322 | 11.6 | +96% |
|  | Time until the table is rendered (from navigation), ms | 886 | 763 | +14% |
|  | Main-thread blocking time while loading, ms | 1,914 | 0 | +100% |
|  | Row components rendered while idle (5 s) | 60,000 | 0 | +100% |
|  | Main-thread blocking time while idle (5 s), ms | 2,328 | 0 | +100% |
|  | Row renders while typing "bologna" (7 keys) | 30,675 | 24 | +99.9% |
|  | React render time while typing (7 keys), ms | 278 | 24.5 | +91% |
|  | Row renders after selecting a row | 40,000 | 1 | +100.0% |
| Responsiveness (Event Timing) | Search: worst keystroke latency (INP-like), ms | 488 | 32 | +93% |
|  | Search: mean keystroke latency, ms | 270 | 22.9 | +92% |
|  | Sort by waiting time: click latency, ms | 2,328 | 32 | +99% |
|  | Select a row: click latency, ms | 768 | 24 | +97% |
|  | Method filter: input latency, ms | 472 | 32 | +93% |
|  | Scrolling the table: frames per second, fps | 6.7 | 68.8 | +932% |
|  | Scrolling: frames longer than 50 ms (of 180) | 177 | 0 | +100% |
| Memory / DOM | DOM elements on the page | 130,172 | 512 | +99.6% |
|  | JS heap after GC (end of session), MB | 98.8 | 10.2 | +90% |
| Lighthouse (desktop) | Training log: Performance score | 64 | 100 | +56% |
|  | Training log: Total Blocking Time, ms | 2,627 | 0 | +100% |
|  | Training log: Speed Index, ms | 2,513 | 433 | +83% |
|  | Training log: main-thread work, ms | 8,389 | 181 | +98% |
|  | User flow (search, sort, select): INP, ms | 492 | 34.9 | +93% |
|  | User flow: Total Blocking Time, ms | 649 | 0 | +100% |
| Loading (bundle) | Initial JS, raw, kB | 1,372 | 409 | +70% |
|  | Initial JS, gzip, kB | 409 | 133 | +68% |
|  | JS chunks produced by the build | 1 | 16 | — |
|  | Login page (mobile preset): JS transferred, kB | 411 | 133 | +68% |
|  | Login page (mobile preset): JS boot-up time, ms | 181 | 100 | +45% |
|  | Login page (mobile preset): Total Blocking Time, ms | 84 | 3.5 | +96% |
|  | Login page (mobile preset): LCP, ms | 756 | 756 | -0% |

## Ablation: which technique matters most

Same measurements with only one group of rendering optimizations applied (3 runs each).

| Variant | Search INP-like, ms | Sort, ms | Select, ms | Idle blocking 5 s, ms | DOM elements | Heap, MB | Scroll FPS |
|---|---:|---:|---:|---:|---:|---:|---:|
| v1 baseline | 488 | 2,328 | 768 | 2,328 | 130,172 | 98.8 | 6.7 |
| memoization only | 224 | 1,680 | 176 | 0 | 130,175 | 52.3 | 18.5 |
| virtualization only | 32 | 40 | 24 | 0 | 488 | 11.8 | 65.3 |
| v2 optimized (both) | 32 | 32 | 24 | 0 | 512 | 10.2 | 68.8 |

## Scaling with dataset size (time until the table is rendered, ms / DOM elements)

| Records | Baseline | Optimized |
|---:|---:|---:|
| 2,000 | 544 / 26,172 | 747 / 512 |
| 5,000 | 660 / 65,172 | 766 / 512 |
| 10,000 | 900 / 130,172 | 763 / 512 |
| 20,000 | 1,353 / 260,172 | 791 / 512 |
