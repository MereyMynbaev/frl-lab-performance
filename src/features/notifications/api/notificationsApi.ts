import type { HttpClient } from '@/core/http';
import type { AppNotification } from '@/shared/api/contracts';

export const notificationsApi = {
  list: (http: HttpClient) => http.get<AppNotification[]>('/notifications'),
  markRead: (http: HttpClient, id: string) => http.patch<AppNotification>(`/notifications/${encodeURIComponent(id)}/read`),
  markAllRead: (http: HttpClient) => http.post<AppNotification[]>('/notifications/read-all'),
};
