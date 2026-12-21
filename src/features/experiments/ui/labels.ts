import type { CheckCategory, CheckStatus, ExperimentStatus, RunMetrics, RunStatus } from '@/shared/api/contracts';
import type { Tone } from '@/shared/ui';

export const EXPERIMENT_STATUS: Record<ExperimentStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  running: { label: 'Running', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
};

export const RUN_STATUS: Record<RunStatus, { label: string; tone: Tone }> = {
  queued: { label: 'Queued', tone: 'neutral' },
  running: { label: 'Running', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'warning' },
};

export const CHECK_STATUS: Record<CheckStatus, { label: string; tone: Tone; icon: string }> = {
  passed: { label: 'Passed', tone: 'success', icon: '✓' },
  warning: { label: 'Warning', tone: 'warning', icon: '!' },
  failed: { label: 'Failed', tone: 'danger', icon: '✕' },
  pending: { label: 'Pending', tone: 'neutral', icon: '…' },
  skipped: { label: 'N/A', tone: 'neutral', icon: '–' },
};

export const CHECK_CATEGORY: Record<CheckCategory, string> = {
  input_data: 'Input data',
  update_exchange: 'Update exchange',
  action_validity: 'Action validity',
  metrics: 'Metric computation',
};

export const METRIC_META: Record<keyof RunMetrics, { label: string; unit: string }> = {
  avgWaitingTime: { label: 'Mean waiting time', unit: 's' },
  avgQueueLength: { label: 'Mean queue length', unit: 'veh' },
  throughput: { label: 'Completed trips', unit: 'veh/h' },
  unfinishedTrips: { label: 'Unfinished trips', unit: 'veh' },
  commVolumeMb: { label: 'Update traffic', unit: 'MB' },
  trainingTimeMin: { label: 'Training time', unit: 'min' },
};
