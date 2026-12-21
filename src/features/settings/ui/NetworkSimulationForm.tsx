import type { NetworkSimulationConfig } from '@/core/http';

export function NetworkSimulationForm({ value, onChange }: { value: NetworkSimulationConfig; onChange: (p: Partial<NetworkSimulationConfig>) => void }) {
  return (
    <div className="form">
      <div className="field">
        <label htmlFor="failure-rate">Failure rate: {Math.round(value.failureRate * 100)}%</label>
        <input
          id="failure-rate"
          type="range"
          min={0}
          max={0.8}
          step={0.05}
          value={value.failureRate}
          onChange={(e) => onChange({ failureRate: Number(e.target.value) })}
        />
        <small className="field__hint">Share of mock API requests that fail with HTTP 503 — use it to demonstrate error states and rollbacks.</small>
      </div>
      <div className="field">
        <label htmlFor="latency">Max latency: {value.maxLatencyMs} ms</label>
        <input
          id="latency"
          type="range"
          min={100}
          max={4000}
          step={100}
          value={value.maxLatencyMs}
          onChange={(e) => onChange({ maxLatencyMs: Number(e.target.value), minLatencyMs: Math.min(value.minLatencyMs, Number(e.target.value)) })}
        />
      </div>
    </div>
  );
}
