import axios from "axios"

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8081/api"

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor to attach access token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("admin_access_token")
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      const refreshToken = localStorage.getItem("admin_refresh_token")

      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/auth/token/refresh/`, {
            refresh: refreshToken,
          })

          const { access } = res.data
          localStorage.setItem("admin_access_token", access)

          originalRequest.headers.Authorization = `Bearer ${access}`
          return api(originalRequest)
        } catch (refreshError) {
          // Refresh token expired or invalid, logout user
          localStorage.removeItem("admin_access_token")
          localStorage.removeItem("admin_refresh_token")
          window.location.href = "/login"
          return Promise.reject(refreshError)
        }
      } else {
        window.location.href = "/login"
      }
    }

    return Promise.reject(error)
  }
)
