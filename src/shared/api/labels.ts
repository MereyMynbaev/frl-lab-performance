import type { FlowPattern, Method, UserRole } from './contracts';

/** Human-readable labels and colours for contract enums, shared by every feature. */
export const METHOD_META: Record<Method, { label: string; short: string; color: string }> = {
  fixed_time: { label: 'Fixed-time plan', short: 'Fixed-time', color: 'var(--c-slate)' },
  independent_dqn: { label: 'Independent DQN', short: 'Indep. DQN', color: 'var(--c-amber)' },
  frl_fedavg: { label: 'FRL (DQN + FedAvg)', short: 'FRL', color: 'var(--c-blue)' },
};

export const FLOW_LABEL: Record<FlowPattern, string> = {
  uniform: 'Uniform load',
  peak: 'Peak demand',
  directional: 'Directional (heterogeneous)',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrator',
  researcher: 'Researcher',
  viewer: 'Viewer',
};

export const METHODS = Object.keys(METHOD_META) as Method[];
export const FLOWS = Object.keys(FLOW_LABEL) as FlowPattern[];
