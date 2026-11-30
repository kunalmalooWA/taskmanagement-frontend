import { createContext, useContext, useEffect, useState } from "react";
import { api, clearStoredAuth, getStoredAuth, setStoredAuth } from "../api/client";

const AuthContext = createContext(null);

function loadValidAuth() {
  const stored = getStoredAuth();
  if (!stored) return null;
  // expiresAt is UTC from the server
  if (new Date(stored.expiresAt) <= new Date()) {
    clearStoredAuth();
    return null;
  }
  return stored;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadValidAuth);

  useEffect(() => {
    const onExpired = () => setAuth(null);
    window.addEventListener("auth:expired", onExpired);
    return () => window.removeEventListener("auth:expired", onExpired);
  }, []);

  async function login(email, password) {
    const result = await api("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    setStoredAuth(result);
    setAuth(result);
  }

  function logout() {
    clearStoredAuth();
    setAuth(null);
  }

  return (
    <AuthContext.Provider value={{ auth, isAuthenticated: !!auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
