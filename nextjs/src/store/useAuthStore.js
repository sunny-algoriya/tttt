import { create } from 'zustand';
import API from '../services/api';

const useAuthStore = create((set, get) => {
  // Safe helper to access localStorage on the client side
  const getLocalStorage = (key) => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  };

  const setLocalStorage = (key, value) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, value);
    }
  };

  const removeLocalStorage = (key) => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(key);
    }
  };

  // Safe helper to parse user object
  const getStoredUser = () => {
    const userStr = getLocalStorage('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        return null;
      }
    }
    return null;
  };

  return {
    user: getStoredUser(),
    accessToken: getLocalStorage('access_token'),
    refreshToken: getLocalStorage('refresh_token'),
    isAuthenticated: !!getLocalStorage('access_token'),
    loading: false,
    error: null,

    // Credentials login
    login: async (email, password) => {
      set({ loading: true, error: null });
      try {
        // Send both email and username as some configurations standardise on username
        const res = await API.post('/auth/token/', {
          email,
          username: email,
          password,
        });

        const { access, refresh } = res.data;
        setLocalStorage('access_token', access);
        setLocalStorage('refresh_token', refresh);

        // Fetch storefront user profile to store user data
        const profileRes = await API.get('/storefront/profile/');
        const userData = profileRes.data;

        setLocalStorage('user', JSON.stringify(userData));
        set({
          user: userData,
          accessToken: access,
          refreshToken: refresh,
          isAuthenticated: true,
          loading: false,
        });
        return { success: true };
      } catch (err) {
        const errorMsg = err.response?.data?.detail || err.response?.data?.non_field_errors?.[0] || 'Login failed. Please check your credentials.';
        set({ error: errorMsg, loading: false });
        return { success: false, error: errorMsg };
      }
    },

    // Google Sign-In
    googleLogin: async (idToken) => {
      set({ loading: true, error: null });
      try {
        const res = await API.post('/auth/google/', { id_token: idToken });
        const { access, refresh, user: userData } = res.data;

        setLocalStorage('access_token', access);
        setLocalStorage('refresh_token', refresh);
        setLocalStorage('user', JSON.stringify(userData));

        set({
          user: userData,
          accessToken: access,
          refreshToken: refresh,
          isAuthenticated: true,
          loading: false,
        });
        return { success: true };
      } catch (err) {
        const errorMsg = err.response?.data?.detail || 'Google Login failed.';
        set({ error: errorMsg, loading: false });
        return { success: false, error: errorMsg };
      }
    },

    // Credentials registration
    register: async (userData) => {
      set({ loading: true, error: null });
      try {
        const res = await API.post('/users/register/', userData);
        const { access, refresh, user } = res.data;

        setLocalStorage('access_token', access);
        setLocalStorage('refresh_token', refresh);
        setLocalStorage('user', JSON.stringify(user));

        set({
          user,
          accessToken: access,
          refreshToken: refresh,
          isAuthenticated: true,
          loading: false,
        });
        return { success: true };
      } catch (err) {
        let errorMsg = 'Registration failed.';
        if (err.response?.data) {
          errorMsg = Object.values(err.response.data).flat().join(' ') || errorMsg;
        }
        set({ error: errorMsg, loading: false });
        return { success: false, error: errorMsg };
      }
    },

    // Refresh profile details
    fetchProfile: async () => {
      try {
        const res = await API.get('/storefront/profile/');
        setLocalStorage('user', JSON.stringify(res.data));
        set({ user: res.data });
      } catch (err) {
        console.error('Failed to fetch profile', err);
      }
    },

    // Logout
    logout: () => {
      removeLocalStorage('access_token');
      removeLocalStorage('refresh_token');
      removeLocalStorage('user');
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        error: null,
      });
    },
  };
});

export default useAuthStore;
