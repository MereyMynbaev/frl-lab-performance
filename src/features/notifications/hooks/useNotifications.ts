import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import { usePolling } from '@/shared/hooks';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  selectAllNotifications,
  selectNotificationsMeta,
  selectUnreadCount,
} from '../model/notificationsSlice';

const POLL_MS = 30_000;

/** Shared by the header bell and the notifications page: one source of truth, no prop drilling. */
export function useNotifications({ poll = false }: { poll?: boolean } = {}) {
  const dispatch = useAppDispatch();
  const items = useSelector(selectAllNotifications);
  const unread = useSelector(selectUnreadCount);
  const { status, error } = useSelector(selectNotificationsMeta);

  const refresh = useCallback(() => void dispatch(fetchNotifications()), [dispatch]);
  useEffect(refresh, [refresh]);
  usePolling(refresh, POLL_MS, poll);

  return {
    items,
    unread,
    status,
    error,
    refresh,
    markRead: useCallback((id: string) => dispatch(markNotificationRead(id)), [dispatch]),
    markAllRead: useCallback(() => dispatch(markAllNotificationsRead()), [dispatch]),
  };
}
