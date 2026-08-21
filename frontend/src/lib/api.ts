'use client';

import axios from 'axios';
import { useAuthStore } from './auth-store';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<{ accessToken: string; refreshToken: string }> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const { refreshToken, setTokens, logout } = useAuthStore.getState();
      if (!refreshToken) {
        logout();
        return Promise.reject(error);
      }
      try {
        // Backend rotates refresh tokens (old one is invalidated on use),
        // so we must persist BOTH new tokens from the response.
        refreshPromise =
          refreshPromise ??
          axios
            .post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/refresh`, { refreshToken })
            .then((r) => ({
              accessToken: r.data.accessToken as string,
              refreshToken: r.data.refreshToken as string,
            }))
            .finally(() => (refreshPromise = null));
        const { accessToken: newAccess, refreshToken: newRefresh } = await refreshPromise;
        if (!newAccess || !newRefresh) throw new Error('Refresh failed');
        setTokens(newAccess, newRefresh);
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch {
        logout();
        // Avoid a redirect loop if we are already on /login
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export function getApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data?.message) {
      return Array.isArray(data.message) ? data.message.join(', ') : data.message;
    }
    return err.message;
  }
  return 'An unexpected error occurred';
}
