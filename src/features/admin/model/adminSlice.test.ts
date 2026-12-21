import { configureStore } from '@reduxjs/toolkit';
import { createTestHttp, login } from '@/test/utils';
import { adminReducer, fetchAdminData, toggleScenario, updateUser } from './adminSlice';

async function setup(role: 'admin' | 'researcher' = 'admin') {
  const { http, setToken, db } = createTestHttp();
  await login(http, setToken, role);
  const store = configureStore({ reducer: { admin: adminReducer }, middleware: (gdm) => gdm({ thunk: { extraArgument: { http } } }) });
  return { store, db };
}

describe('admin slice', () => {
  it('loads users, scenarios, audit and stats for an admin', async () => {
    const { store } = await setup();
    await store.dispatch(fetchAdminData());
    const s = store.getState().admin;
    expect(s.status).toBe('succeeded');
    expect(s.users).toHaveLength(5);
    expect(s.stats?.experiments).toBeGreaterThan(0);
  });

  it('is forbidden for non-admins (server-side 403)', async () => {
    const { store } = await setup('researcher');
    await store.dispatch(fetchAdminData());
    expect(store.getState().admin.error?.status).toBe(403);
  });

  it('changes a role and rolls back an invalid change (cannot demote yourself)', async () => {
    const { store, db } = await setup();
    await store.dispatch(fetchAdminData());
    await store.dispatch(updateUser({ id: 'u3', patch: { role: 'researcher' } }));
    expect(db.users.find((u) => u.id === 'u3')?.role).toBe('researcher');

    await store.dispatch(updateUser({ id: 'u1', patch: { role: 'viewer' } }));
    expect(store.getState().admin.users.find((u) => u.id === 'u1')?.role).toBe('admin');
    expect(store.getState().admin.mutationError?.status).toBe(422);
  });

  it('disables a scenario', async () => {
    const { store, db } = await setup();
    await store.dispatch(fetchAdminData());
    await store.dispatch(toggleScenario({ id: 's2', enabled: false }));
    expect(db.scenarios.find((s) => s.id === 's2')?.enabled).toBe(false);
  });
});
