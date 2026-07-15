import axios from 'axios';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to generate a simple UUID for cart session
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Request interceptor for token & cart session
API.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      // 1. JWT Authorization Token
      const token = localStorage.getItem('access_token');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }

      // 2. X-Cart-Session Header for guest shopping cart identification
      let cartSessionId = localStorage.getItem('cart_session_id');
      if (!cartSessionId) {
        cartSessionId = generateUUID();
        localStorage.setItem('cart_session_id', cartSessionId);
      }
      config.headers['X-Cart-Session'] = cartSessionId;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for auto-token refresh
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Avoid infinite loop if refresh token request itself fails or has already retried
    if (
      error.response &&
      error.response.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/auth/token/refresh/')
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
        if (refreshToken) {
          const res = await axios.post(
            `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000/api'}/auth/token/refresh/`,
            { refresh: refreshToken }
          );

          if (res.status === 200 && res.data.access) {
            if (typeof window !== 'undefined') {
              localStorage.setItem('access_token', res.data.access);
            }
            originalRequest.headers['Authorization'] = `Bearer ${res.data.access}`;
            return API(originalRequest);
          }
        }
      } catch (refreshError) {
        // If refresh fails, sign out user
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          // Dispatch a custom event to notify stores of logout
          window.dispatchEvent(new Event('auth_logout'));
        }
      }
    }

    return Promise.reject(error);
  }
);

export default API;
