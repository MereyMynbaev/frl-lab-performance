/** Small statistics toolkit used for experiment aggregation (mean ± 95% CI). */

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Sample standard deviation (n − 1). */
export function stdDev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

// Two-sided 97.5% quantiles of Student's t for df = 1..30.
const T_975 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101,
  2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042,
];

export const tCritical95 = (df: number) => (df < 1 ? NaN : df <= 30 ? T_975[df - 1]! : 1.96);

/** Half-width of the 95% confidence interval of the mean (Student t, small samples). */
export function ci95(xs: number[]): number {
  if (xs.length < 2) return 0;
  return (tCritical95(xs.length - 1) * stdDev(xs)) / Math.sqrt(xs.length);
}

/** Relative reduction of `value` compared to `baseline` (positive = better/lower). */
export const relativeReduction = (value: number, baseline: number) => (baseline > 0 ? 1 - value / baseline : 0);

export const round = (x: number, digits = 1) => Math.round(x * 10 ** digits) / 10 ** digits;
