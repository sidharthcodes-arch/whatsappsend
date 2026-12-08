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
  const [activePanel, setActivePanel] = useState("workspace");
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [health, setHealth] = useState({ dbConnected: false, checked: false });
  const [publicConfig, setPublicConfig] = useState({
    allowPublicSignup: true,
    maintenanceMode: false,
  });

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [h, cfg] = await Promise.all([
          fetch(buildApiUrl("/api/health"))
            .then((r) => r.json())
            .catch(() => ({ ok: false, dbConnected: false })),
          fetch(buildApiUrl("/api/auth/public-config"))
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        if (!cancelled) {
          setHealth({ ...h, checked: true });
          if (cfg) {
            setPublicConfig({
              allowPublicSignup: cfg.allowPublicSignup !== false,
              maintenanceMode: Boolean(cfg.maintenanceMode),
            });
          }
        }

        const token = getStoredToken();
        if (token && h.dbConnected) {
          const data = await apiRequest("/api/auth/me");
          if (!cancelled) {
            setUser(data.user);
            setWorkspaces(data.workspaces || []);
            setActivePanel(
              data.user?.platformRole === "super_admin"
                ? "super_admin"
                : "workspace",
            );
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

  async function refreshPublicConfig() {
    const cfg = await fetch(buildApiUrl("/api/auth/public-config"))
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (cfg) {
      setPublicConfig({
        allowPublicSignup: cfg.allowPublicSignup !== false,
        maintenanceMode: Boolean(cfg.maintenanceMode),
      });
    }
  }

  async function refreshWorkspaces() {
    if (previewMode) return;
    const data = await apiRequest("/api/workspaces");
    setWorkspaces(data.workspaces || []);
    return data.workspaces || [];
  }

  async function login(email, password) {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.token);
    setPreviewMode(false);
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    setActivePanel(
      data.user?.platformRole === "super_admin" ? "super_admin" : "workspace",
    );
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
    setActivePanel(
      data.user?.platformRole === "super_admin" ? "super_admin" : "workspace",
    );
    return data;
  }

  function enterPreviewMode() {
    const p = loadPreviewState();
    setPreviewMode(true);
    setUser(p.user);
    setWorkspaces(p.workspaces);
    setActivePanel("workspace");
    setStoredWorkspaceId(p.workspaces[0]?._id || "");
  }

  function logout() {
    setStoredToken("");
    setStoredWorkspaceId("");
    setPreviewMode(false);
    setUser(null);
    setWorkspaces([]);
    setActivePanel("workspace");
    refreshPublicConfig();
  }

  const isSuperAdmin = !previewMode && user?.platformRole === "super_admin";

  function switchPanel(nextPanel) {
    if (!isSuperAdmin) {
      setActivePanel("workspace");
      return;
    }
    setActivePanel(nextPanel === "super_admin" ? "super_admin" : "workspace");
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isSuperAdmin,
        activePanel,
        switchPanel,
        workspaces,
        setWorkspaces,
        refreshWorkspaces,
        loading,
        previewMode,
        health,
        publicConfig,
        setPublicConfig,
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
