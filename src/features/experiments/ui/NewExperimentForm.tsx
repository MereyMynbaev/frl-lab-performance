import { useState, type FormEvent } from 'react';
import type { CreateExperimentRequest, FlowPattern, Method, Scenario } from '@/shared/api/contracts';
import { FLOW_LABEL, FLOWS, METHOD_META, METHODS } from '@/shared/api/labels';
import { Button, SelectField, TextField } from '@/shared/ui';

interface Props {
  scenarios: Scenario[];
  onSubmit: (req: CreateExperimentRequest) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  error?: string;
}

/** Experiment configuration form. Mirrors the evaluation protocol: same scenario/flows for all methods, ≥ 5 seeds. */
export function NewExperimentForm({ scenarios, onSubmit, onCancel, isSubmitting, error }: Props) {
  const enabled = scenarios.filter((s) => s.enabled);
  const [name, setName] = useState('');
  const [scenarioId, setScenarioId] = useState(enabled[0]?.id ?? '');
  const [method, setMethod] = useState<Method>('frl_fedavg');
  const [flowPattern, setFlowPattern] = useState<FlowPattern>('uniform');
  const [aggregationInterval, setAggregationInterval] = useState(5);
  const [episodes, setEpisodes] = useState(200);
  const [seeds, setSeeds] = useState(5);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !scenarioId) return;
    onSubmit({ name: name.trim(), description: `${METHOD_META[method].label}, ${FLOW_LABEL[flowPattern].toLowerCase()}`, config: { scenarioId, method, flowPattern, aggregationInterval, episodes, seeds } });
  };

  return (
    <form className="card form form--grid" onSubmit={submit} aria-label="New experiment">
      <TextField label="Experiment name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus placeholder="e.g. FRL every 5 ep. · peak" />
      <SelectField label="SUMO scenario" options={enabled.map((s) => ({ value: s.id, label: `${s.name} (${s.intersections} int.)` }))} value={scenarioId} onChange={(e) => setScenarioId(e.target.value)} />
      <SelectField label="Method" options={METHODS.map((m) => ({ value: m, label: METHOD_META[m].label }))} value={method} onChange={(e) => setMethod(e.target.value as Method)} />
      <SelectField label="Traffic flows" options={FLOWS.map((f) => ({ value: f, label: FLOW_LABEL[f] }))} value={flowPattern} onChange={(e) => setFlowPattern(e.target.value as FlowPattern)} />
      <TextField
        label="Aggregation every N episodes"
        type="number"
        min={1}
        max={50}
        value={aggregationInterval}
        disabled={method !== 'frl_fedavg'}
        onChange={(e) => setAggregationInterval(Number(e.target.value))}
        hint={method === 'frl_fedavg' ? 'FedAvg round frequency' : 'Only for FRL'}
      />
      <TextField label="Training episodes" type="number" min={1} max={1000} value={episodes} disabled={method === 'fixed_time'} onChange={(e) => setEpisodes(Number(e.target.value))} />
      <TextField label="Independent runs (seeds)" type="number" min={1} max={20} value={seeds} onChange={(e) => setSeeds(Number(e.target.value))} hint={seeds < 5 ? 'Protocol requires ≥ 5 for a 95% CI' : undefined} />
      <div className="form__actions">
        <Button type="submit" loading={isSubmitting} disabled={!name.trim() || !scenarioId}>
          Create
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {error && (
        <div className="alert alert--error form__full" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
