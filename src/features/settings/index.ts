/** Public API of the settings feature. */
export { PreferencesProvider, usePreferences, type Preferences } from './model/PreferencesContext';
export const loadSettingsPage = () => import('./containers/SettingsPage');
