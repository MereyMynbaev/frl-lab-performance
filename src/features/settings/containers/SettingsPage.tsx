import { useState } from 'react';
import { networkSimulation } from '@/core/http';
import { useDocumentTitle } from '@/shared/hooks';
import { Button, Card, PageHeader, SelectField } from '@/shared/ui';
import { usePreferences, type ThemePreference } from '../model/PreferencesContext';
import { NetworkSimulationForm } from '../ui/NetworkSimulationForm';

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsPage({ mockApiEnabled }: { mockApiEnabled: boolean }) {
  useDocumentTitle('Settings');
  const { preferences, update, reset } = usePreferences();
  const [network, setNetwork] = useState(networkSimulation.get());

  const changeNetwork = (patch: Parameters<typeof networkSimulation.set>[0]) => {
    networkSimulation.set(patch);
    setNetwork(networkSimulation.get());
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance and developer options" />
      <div className="grid grid--2">
        <Card title="Appearance" actions={<Button variant="ghost" size="sm" onClick={reset}>Reset</Button>}>
          <div className="form">
            <SelectField label="Theme" options={THEME_OPTIONS} value={preferences.theme} onChange={(e) => update({ theme: e.target.value as ThemePreference })} />
            <label className="checkbox">
              <input type="checkbox" checked={preferences.compact} onChange={(e) => update({ compact: e.target.checked })} /> Compact density
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={preferences.reducedMotion} onChange={(e) => update({ reducedMotion: e.target.checked })} /> Reduce motion
            </label>
          </div>
        </Card>
        <Card title="Network simulation (mock API)">
          {mockApiEnabled ? (
            <NetworkSimulationForm value={network} onChange={changeNetwork} />
          ) : (
            <p className="muted">The app is connected to a real API (VITE_USE_MOCK_API=false).</p>
          )}
        </Card>
      </div>
    </>
  );
}
