import { ci95, mean, relativeReduction, stdDev, tCritical95 } from './stats';

describe('statistics helpers', () => {
  it('computes mean, sample standard deviation and the 95% CI half-width (Student t)', () => {
    const xs = [10, 12, 11, 13, 9];
    expect(mean(xs)).toBe(11);
    expect(stdDev(xs)).toBeCloseTo(1.5811, 4);
    // t(0.975, df=4) = 2.776 → 2.776 * 1.5811 / √5
    expect(ci95(xs)).toBeCloseTo(1.963, 3);
    expect(tCritical95(4)).toBe(2.776);
  });

  it('handles degenerate samples and relative reduction', () => {
    expect(ci95([5])).toBe(0);
    expect(mean([])).toBe(0);
    expect(relativeReduction(80, 100)).toBeCloseTo(0.2);
  });
});
