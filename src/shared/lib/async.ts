/** Lifecycle of any asynchronous operation kept in state. */
export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/** Serializable error shape stored in Redux (Error objects are not serializable). */
export interface RequestError {
  message: string;
  status?: number;
}

export const isPending = (status: AsyncStatus) => status === 'loading';
