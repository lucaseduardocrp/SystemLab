import type { CompletedNode, JourneyHistory, JourneyState, JourneyUpdate } from '@shared/journey/types';
import { request } from '../../api/httpClient';

export const journeyApi = {
  state: async () => (await request<{ state: JourneyState }>('/journey')).state,
  updateProfile: (input: { goals?: string[]; dailyGoalMinutes?: number; timeZone?: string }) => request<JourneyUpdate>('/journey/profile', { method: 'PUT', body: JSON.stringify(input) }),
  heartbeat: (timeZone: string) => request<JourneyUpdate>('/journey/heartbeat', { method: 'POST', body: JSON.stringify({ timeZone }) }),
  sync: (completed: CompletedNode[]) => request<JourneyUpdate>('/journey/sync', { method: 'POST', body: JSON.stringify({ completed }) }),
  history: (days = 120) => request<JourneyHistory>(`/journey/history?days=${days}`),
};
