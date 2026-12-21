export interface BarDatum {
  label: string;
  value: number;
  /** Optional symmetric error (e.g. half-width of a 95% CI), drawn as a whisker. */
  error?: number;
  color?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  ariaLabel: string;
  format?: (v: number) => string;
  unit?: string;
}

/** Dependency-free responsive SVG bar chart with optional error bars. */
export function BarChart({ data, height = 220, ariaLabel, format = (v) => String(v), unit }: BarChartProps) {
  const width = 480;
  const pad = { top: 18, right: 8, bottom: 32, left: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...data.map((d) => d.value + (d.error ?? 0)));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1]!;
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const slot = innerW / Math.max(1, data.length);
  const barW = Math.min(64, slot * 0.55);

  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="chart__grid" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
          <text className="chart__tick" x={pad.left - 6} y={y(t) + 4} textAnchor="end">
            {t}
          </text>
        </g>
      ))}
      {unit && (
        <text className="chart__tick" x={4} y={10}>
          {unit}
        </text>
      )}
      {data.map((d, i) => {
        const x = pad.left + slot * i + (slot - barW) / 2;
        const cx = x + barW / 2;
        return (
          <g key={d.label}>
            <rect x={x} y={y(d.value)} width={barW} height={y(0) - y(d.value)} rx={4} fill={d.color ?? 'var(--accent)'}>
              <title>{`${d.label}: ${format(d.value)}${d.error ? ` ± ${format(d.error)}` : ''}`}</title>
            </rect>
            {d.error ? (
              <g className="chart__error">
                <line x1={cx} x2={cx} y1={y(d.value + d.error)} y2={y(Math.max(0, d.value - d.error))} />
                <line x1={cx - 7} x2={cx + 7} y1={y(d.value + d.error)} y2={y(d.value + d.error)} />
                <line x1={cx - 7} x2={cx + 7} y1={y(Math.max(0, d.value - d.error))} y2={y(Math.max(0, d.value - d.error))} />
              </g>
            ) : null}
            <text className="chart__value" x={cx + (d.error ? 12 : 0)} y={y(d.value + (d.error ?? 0)) - 5} textAnchor={d.error ? 'start' : 'middle'}>
              {format(d.value)}
            </text>
            <text className="chart__label" x={cx} y={height - 10} textAnchor="middle">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function niceTicks(max: number, count = 4): number[] {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-9)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const clean = step >= 1 ? step : Number(step.toPrecision(2));
  return Array.from({ length: count + 1 }, (_, i) => Number((i * clean).toPrecision(6)));
}
