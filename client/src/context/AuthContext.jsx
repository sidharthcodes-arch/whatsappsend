import { createContext, useContext, useEffect, useState } from "react";
import {
  apiRequest,
  buildApiUrl,
  getStoredToken,
  loadPreviewState,
  setStoredToken,
  setStoredWorkspaceId,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [health, setHealth] = useState({ dbConnected: false, checked: false });

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const h = await fetch(buildApiUrl("/api/health"))
          .then((r) => r.json())
          .catch(() => ({ ok: false, dbConnected: false }));
        if (!cancelled) setHealth({ ...h, checked: true });

        const token = getStoredToken();
        if (token && h.dbConnected) {
          const data = await apiRequest("/api/auth/me");
          if (!cancelled) {
            setUser(data.user);
            setWorkspaces(data.workspaces || []);
          }
        }
      } catch {
        setStoredToken("");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email, password) {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setPreviewMode(false);
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    return data;
  }

  async function register(name, email, password, workspaceName) {
    const data = await apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, workspaceName }),
    });
    setStoredToken(data.token);
    setPreviewMode(false);
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    return data;
  }

  function enterPreviewMode() {
    const p = loadPreviewState();
    setPreviewMode(true);
    setUser(p.user);
    setWorkspaces(p.workspaces);
    setStoredWorkspaceId(p.workspaces[0]?._id || "");
  }

  function logout() {
    setStoredToken("");
    setStoredWorkspaceId("");
    setPreviewMode(false);
    setUser(null);
    setWorkspaces([]);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        setWorkspaces,
        loading,
        previewMode,
        health,
        login,
        register,
        enterPreviewMode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
