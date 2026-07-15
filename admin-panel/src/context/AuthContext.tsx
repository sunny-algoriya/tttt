import React, { createContext, useContext, useState, useEffect } from "react"
import { api } from "@/lib/api"
import toast from "react-hot-toast"

interface UserProfile {
  id: number
  email: string
  first_name: string
  last_name: string
  full_name: string
  mobile_no: string | null
  is_staff: boolean
  is_superuser: boolean
  permissions: any[]
}

interface AuthContextType {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const refreshProfile = async () => {
    try {
      const res = await api.get("/users/me/")
      const profile = res.data

      if (!profile.is_staff && !profile.is_superuser) {
        toast.error("Access denied: You do not have admin permissions.")
        logout()
        return
      }

      setUser(profile)
      setIsAuthenticated(true)
    } catch (err) {
      console.error("Failed to load user profile", err)
      logout()
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem("admin_access_token")
      if (token) {
        await refreshProfile()
      }
      setIsLoading(false)
    }
    initAuth()
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true)
    try {
      const res = await api.post("/auth/token/", { email, password })
      const { access, refresh } = res.data
      
      localStorage.setItem("admin_access_token", access)
      localStorage.setItem("admin_refresh_token", refresh)
      
      // Fetch user profile info
      const meRes = await api.get("/users/me/")
      const profile = meRes.data

      if (!profile.is_staff && !profile.is_superuser) {
        toast.error("Access denied: You do not have admin privileges.")
        localStorage.removeItem("admin_access_token")
        localStorage.removeItem("admin_refresh_token")
        setIsLoading(false)
        return false
      }

      setUser(profile)
      setIsAuthenticated(true)
      toast.success("Login successful!")
      setIsLoading(false)
      return true
    } catch (err: any) {
      console.error("Login failed", err)
      const errorMsg = err.response?.data?.detail || "Invalid email or password."
      toast.error(errorMsg)
      setIsLoading(false)
      return false
    }
  }

  const logout = () => {
    localStorage.removeItem("admin_access_token")
    localStorage.removeItem("admin_refresh_token")
    setUser(null)
    setIsAuthenticated(false)
    toast.success("Logged out successfully.")
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
