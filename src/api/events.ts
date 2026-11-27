import { apiClient } from './client';
import {
  CreateEventPayload,
  EventFilterParams,
  EventItem,
  PaginatedEvents,
  ParticipantItem,
  UpdateEventPayload,
} from '../types';

export const eventsApi = {
  getEvents: async (params?: EventFilterParams) => {
    const response = await apiClient.get<PaginatedEvents>('/api/v1/events/', {
      params,
    });
    return response.data;
  },

  getEventById: async (id: number) => {
    const response = await apiClient.get<EventItem>(`/api/v1/events/${id}/`);
    return response.data;
  },

  createEvent: async (payload: CreateEventPayload) => {
    const response = await apiClient.post<EventItem>('/api/v1/events/', payload);
    return response.data;
  },

  updateEvent: async (id: number, payload: UpdateEventPayload) => {
    const response = await apiClient.patch<EventItem>(`/api/v1/events/${id}/`, payload);
    return response.data;
  },

  deleteEvent: async (id: number) => {
    await apiClient.delete(`/api/v1/events/${id}/`);
  },

  closeEvent: async (id: number) => {
    const response = await apiClient.post<EventItem>(`/api/v1/events/${id}/close/`);
    return response.data;
  },

  getEventParticipants: async (id: number) => {
    const response = await apiClient.get<ParticipantItem[] | unknown>(
      `/api/v1/events/${id}/participants/`
    );
    return response.data;
  },

  sendReminders: async (id: number, type: '24h' | '1h' = '24h') => {
    const response = await apiClient.post<{
      event_id: number;
      sent_count: number;
      total_registrations: number;
      failed_count: number;
      reminder_type: string;
      error?: string;
    }>(`/api/v1/events/${id}/send-reminders/`, { type });
    return response.data;
  },
};
