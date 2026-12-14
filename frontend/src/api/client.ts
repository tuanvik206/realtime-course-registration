import axios from 'axios';
import { clearAuth, getAuth } from '../auth/tokenStore';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  const auth = getAuth();
  if (auth?.token) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only treat this as a session expiry if we actually had a token attached —
    // otherwise a 401 from /auth/login (wrong password) would wrongly bounce the user.
    if (error.response?.status === 401 && getAuth()) {
      clearAuth();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);
