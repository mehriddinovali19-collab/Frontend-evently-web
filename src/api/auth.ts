import { apiClient } from './client';
import { TokenPair, User, UserUpdatePayload } from '../types';

export interface RegisterPayload {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  phone_number: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  register: async (payload: RegisterPayload) => {
    const response = await apiClient.post<User>('/api/v1/auth/register/', payload);
    return response.data;
  },

  login: async (payload: LoginPayload) => {
    const response = await apiClient.post<TokenPair>('/api/v1/auth/login/', payload);
    return response.data;
  },

  refreshToken: async (refresh: string) => {
    const response = await apiClient.post<{ access: string }>('/api/v1/auth/token/refresh/', {
      refresh,
    });
    return response.data;
  },

  getMe: async () => {
    const response = await apiClient.get<User>('/api/v1/auth/me/');
    return response.data;
  },

  updateMe: async (payload: UserUpdatePayload) => {
    const response = await apiClient.patch<User>('/api/v1/auth/me/', payload);
    return response.data;
  },
};
