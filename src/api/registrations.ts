import { apiClient } from './client';
import { PaginatedMyRegistrations } from '../types';

export const registrationsApi = {
  registerForEvent: async (eventId: number) => {
    const response = await apiClient.post(`/api/v1/events/${eventId}/register/`);
    return response.data;
  },

  unregisterFromEvent: async (eventId: number) => {
    const response = await apiClient.post(`/api/v1/events/${eventId}/unregister/`);
    return response.data;
  },

  getMyRegistrations: async (params?: { page?: number; status?: string }) => {
    const response = await apiClient.get<PaginatedMyRegistrations>('/api/v1/me/registrations/', {
      params,
    });
    return response.data;
  },
};
