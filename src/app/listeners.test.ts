import { toggleScenario } from '@/features/admin';
import { changeRunStatus, fetchRuns, fetchScenarios } from '@/features/experiments';
import { fetchNotifications } from '@/features/notifications';
import { createLoggedInStore } from '@/test/utils';

describe('cross-feature communication (listener middleware)', () => {
  it('a run action in "experiments" refreshes "notifications" and the experiment list without direct coupling', async () => {
    const { store, db } = await createLoggedInStore();
    const failed = db.runs.find((r) => r.status === 'failed')!;
    await store.dispatch(fetchRuns({ experimentId: failed.experimentId }));
    expect(store.getState().notifications.status).toBe('idle');

    await store.dispatch(changeRunStatus({ runId: failed.id, action: 'retry' }));
    await vi.waitFor(() => {
      expect(store.getState().notifications.status).toBe('succeeded');
      expect(store.getState().experiments.status).toBe('succeeded');
    });
  });

  it('an admin change in "admin" refreshes the scenario catalogue in "experiments"', async () => {
    const { store } = await createLoggedInStore('admin');
    await store.dispatch(fetchScenarios());
    await store.dispatch(toggleScenario({ id: 's1', enabled: false }));
    await vi.waitFor(() => expect(store.getState().catalog.scenarios.find((s) => s.id === 's1')?.enabled).toBe(false));
  });

  it('signs the user out when the API answers 401', async () => {
    const { store, db } = await createLoggedInStore();
    store.dispatch({ type: 'auth/login/fulfilled', payload: db.users[1] }); // put a user into state
    db.sessions.clear(); // server-side session expires

    await store.dispatch(fetchNotifications());
    await vi.waitFor(() => expect(store.getState().auth.user).toBeNull());
  });
});
