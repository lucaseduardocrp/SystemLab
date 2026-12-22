import { request } from './httpClient';

export interface AuthUser { id: string; login: string; name: string | null; avatarUrl: string | null }
export interface AuthSession { user: AuthUser | null; configured: boolean; clientIdSource: 'environment' | 'saved' | null }
export interface DeviceCode { flowId: string; userCode: string; verificationUri: string; expiresIn: number; interval: number }
export type PollStatus = 'pending' | 'slow_down' | 'expired' | 'denied' | 'ok';

export const authApi = {
  session: () => request<AuthSession>('/auth/session'),
  saveClientId: (clientId: string) => request<void>('/auth/github-client', { method: 'POST', body: JSON.stringify({ clientId }) }),
  startDevice: () => request<DeviceCode>('/auth/github/device', { method: 'POST', body: '{}' }),
  poll: (flowId: string) => request<{ status: PollStatus; user?: AuthUser }>('/auth/github/poll', { method: 'POST', body: JSON.stringify({ flowId }) }),
  logout: () => request<void>('/auth/logout', { method: 'POST', body: '{}' }),
  deleteAccount: () => request<void>('/auth/account', { method: 'DELETE' }),
};
