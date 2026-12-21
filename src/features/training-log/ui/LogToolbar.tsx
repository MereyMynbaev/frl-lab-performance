import { memo } from 'react';
import type { FlowPattern, Method } from '@/shared/api/contracts';
import { FLOW_LABEL, FLOWS, METHOD_META, METHODS } from '@/shared/api/labels';
import { SelectField, TextField } from '@/shared/ui';
import type { LogFilters } from '../model/logView';

export const DATASET_SIZES = [2_000, 5_000, 10_000, 20_000];

interface Props {
  filters: LogFilters;
  onChange: (patch: Partial<LogFilters>) => void;
  size: number;
  onSizeChange: (size: number) => void;
}

export const LogToolbar = memo(function LogToolbar({ filters, onChange, size, onSizeChange }: Props) {
  return (
    <div className="log-toolbar">
      <div className="field--grow">
        <TextField
          label="Search"
          type="search"
          placeholder="Experiment, scenario or record id"
          value={filters.search}
          onChange={(e) => onChange({ search: e.target.value })}
        />
      </div>
      <SelectField
        label="Method"
        value={filters.method}
        onChange={(e) => onChange({ method: e.target.value as Method | 'all' })}
        options={[{ value: 'all', label: 'All methods' }, ...METHODS.map((m) => ({ value: m, label: METHOD_META[m].label }))]}
      />
      <SelectField
        label="Traffic flows"
        value={filters.flow}
        onChange={(e) => onChange({ flow: e.target.value as FlowPattern | 'all' })}
        options={[{ value: 'all', label: 'All flows' }, ...FLOWS.map((f) => ({ value: f, label: FLOW_LABEL[f] }))]}
      />
      <SelectField
        label="Dataset size"
        value={String(size)}
        onChange={(e) => onSizeChange(Number(e.target.value))}
        options={DATASET_SIZES.map((n) => ({ value: String(n), label: `${n.toLocaleString('en-US')} records` }))}
      />
      <label className="toggle">
        <input type="checkbox" checked={filters.aggregatedOnly} onChange={(e) => onChange({ aggregatedOnly: e.target.checked })} />
        FedAvg rounds only
      </label>
    </div>
  );
});
