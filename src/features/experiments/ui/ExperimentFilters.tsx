import { useEffect, useState } from 'react';
import { METHOD_META, METHODS } from '@/shared/api/labels';
import { useDebounce } from '@/shared/hooks';
import { SelectField, TextField } from '@/shared/ui';
import type { ExperimentFilters as Filters } from '../model/experimentsSlice';
import { EXPERIMENT_STATUS } from './labels';

const STATUS_OPTIONS = [{ value: 'all', label: 'All statuses' }, ...Object.entries(EXPERIMENT_STATUS).map(([value, s]) => ({ value, label: s.label }))];
const METHOD_OPTIONS = [{ value: 'all', label: 'All methods' }, ...METHODS.map((m) => ({ value: m, label: METHOD_META[m].label }))];

export function ExperimentFilters({ value, onChange }: { value: Filters; onChange: (f: Partial<Filters>) => void }) {
  // Local input state + debounce: typing does not dispatch on every keystroke.
  const [query, setQuery] = useState(value.query);
  const debounced = useDebounce(query, 250);

  useEffect(() => {
    if (debounced !== value.query) onChange({ query: debounced });
  }, [debounced, value.query, onChange]);

  return (
    <div className="filters">
      <TextField label="Search" placeholder="Search experiments…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <SelectField label="Method" options={METHOD_OPTIONS} value={value.method} onChange={(e) => onChange({ method: e.target.value as Filters['method'] })} />
      <SelectField label="Status" options={STATUS_OPTIONS} value={value.status} onChange={(e) => onChange({ status: e.target.value as Filters['status'] })} />
    </div>
  );
}
