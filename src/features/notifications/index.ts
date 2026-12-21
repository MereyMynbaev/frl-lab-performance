/** Public API of the notifications feature. */
export { notificationsReducer, fetchNotifications, selectUnreadCount, type NotificationsState } from './model/notificationsSlice';
export { NotificationCenter } from './containers/NotificationCenter';
export const loadNotificationsPage = () => import('./containers/NotificationsPage');
