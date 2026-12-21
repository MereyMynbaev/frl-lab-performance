import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import type { AdminUserUpdate } from '@/shared/api/contracts';
import { adminErrorDismissed, fetchAdminData, fetchAudit, selectAdmin, toggleScenario, updateUser } from '../model/adminSlice';

export function useAdmin() {
  const dispatch = useAppDispatch();
  const state = useSelector(selectAdmin);

  useEffect(() => {
    void dispatch(fetchAdminData());
  }, [dispatch]);

  // Every successful admin change is written to the audit log on the server: refresh it.
  const afterChange = useCallback(() => void dispatch(fetchAudit()), [dispatch]);

  return {
    ...state,
    reload: useCallback(() => void dispatch(fetchAdminData()), [dispatch]),
    updateUser: useCallback((id: string, patch: AdminUserUpdate) => void dispatch(updateUser({ id, patch })).then(afterChange), [dispatch, afterChange]),
    toggleScenario: useCallback((id: string, enabled: boolean) => void dispatch(toggleScenario({ id, enabled })).then(afterChange), [dispatch, afterChange]),
    dismissError: useCallback(() => dispatch(adminErrorDismissed()), [dispatch]),
  };
}
