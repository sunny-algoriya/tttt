import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { tokenStore } from "../api/client.js";
import * as authApi from "../api/auth.js";

const AuthContext = createContext(null);

function decodeJwt(token) {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const access = tokenStore.getAccess();
    if (!access) return null;
    const claims = decodeJwt(access);
    if (!claims) return null;
    return {
      id: claims.user_id ?? null,
      email: claims.email ?? null,
      username: claims.username ?? claims.email ?? "User",
    };
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "fm.access" && !e.newValue) setUser(null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = async (creds) => {
    setLoading(true);
    try {
      const data = await authApi.login(creds);
      const claims = decodeJwt(data.access);
      setUser({
        id: claims?.user_id ?? null,
        email: claims?.email ?? creds.email,
        username: claims?.username ?? creds.email,
      });
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      return await authApi.register(payload);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authApi.logout();
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, loading, isAuthed: !!user, login, register, logout }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
