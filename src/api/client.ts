import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { toast } from 'sonner';

const rawBaseURL = import.meta.env.VITE_API_URL || 'https://13.61.105.126.sslip.io';
export const baseURL = typeof rawBaseURL === 'string' ? rawBaseURL.trim().replace(/\/+$/, '') : '';

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT Access Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Flag & queue to prevent concurrent refresh loops
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor for automatic token refresh & global error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ detail?: string; message?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Don't intercept refresh token or login errors with refresh flow
    const isAuthUrl =
      originalRequest?.url?.includes('/api/v1/auth/login/') ||
      originalRequest?.url?.includes('/api/v1/auth/token/refresh/');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthUrl) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refresh_token');

      if (!refreshToken) {
        isRefreshing = false;
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        return Promise.reject(error);
      }

      try {
        const refreshEndpoint = baseURL
          ? `${baseURL}/api/v1/auth/token/refresh/`
          : '/api/v1/auth/token/refresh/';

        const { data } = await axios.post<{ access: string }>(
          refreshEndpoint,
          { refresh: refreshToken }
        );

        const newAccessToken = data.access;
        localStorage.setItem('access_token', newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        processQueue(null, newAccessToken);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr as Error, null);
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        toast.error('Sessiya muddati tugadi. Iltimos, qayta kiring.');
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    // Global friendly error toast for 500 / network failure
    if (!error.response) {
      toast.error("Server bilan aloqa yo'q. Internetni tekshiring.");
    } else if (error.response.status === 403) {
      toast.error('Ushbu amalni bajarish uchun sizda yetarli huquq yo‘q.');
    } else if (error.response.status >= 500) {
      toast.error('Serverda kutilmagan xatolik yuz berdi.');
    }

    return Promise.reject(error);
  }
);
