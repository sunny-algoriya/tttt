import axios from "axios";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8088/api";

// Origin without the trailing /api so we can resolve media URLs that the
// backend exposes at /media/...
export const MEDIA_ORIGIN = BASE_URL.replace(/\/api\/?$/, "");

/** Resolve a media path returned by the backend to a fully-qualified URL. */
export const resolveMediaUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${MEDIA_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};

export const TOKEN_KEY = "fm.access";
export const REFRESH_KEY = "fm.refresh";

export const tokenStore = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: ({ access, refresh }) => {
    if (access) localStorage.setItem(TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const access = tokenStore.getAccess();
  if (access) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${access}`;
  }
  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const refresh = tokenStore.getRefresh();
  if (!refresh) throw new Error("No refresh token");
  const res = await axios.post(`${BASE_URL}/token/refresh/`, { refresh });
  tokenStore.set({ access: res.data.access });
  return res.data.access;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    const isAuthRoute =
      original?.url?.includes("/token/") ||
      original?.url?.includes("/users/login") ||
      original?.url?.endsWith("/users/") ||
      original?.url?.endsWith("/users/register/");

    if (status === 401 && !original._retry && !isAuthRoute) {
      original._retry = true;
      try {
        if (!refreshPromise) refreshPromise = refreshAccessToken();
        const newAccess = await refreshPromise;
        refreshPromise = null;
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch (e) {
        refreshPromise = null;
        tokenStore.clear();
        if (typeof window !== "undefined") {
          const path = window.location.pathname;
          if (path !== "/login" && path !== "/register") {
            window.location.assign("/login");
          }
        }
        return Promise.reject(e);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
