import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import { fetchTrainingLog, selectTrainingLog } from '../model/trainingLogSlice';

/** Loads the training log for the requested dataset size. */
export function useTrainingLog(limit: number) {
  const dispatch = useAppDispatch();
  const state = useSelector(selectTrainingLog);

  useEffect(() => {
    void dispatch(fetchTrainingLog({ limit }));
  }, [dispatch, limit]);

  const reload = useCallback(() => void dispatch(fetchTrainingLog({ limit, force: true })), [dispatch, limit]);
  return { ...state, reload };
}
