import { createContext, useContext, useEffect, useState } from "react";
import {
  apiRequest,
  getStoredWorkspaceId,
  loadPreviewState,
  savePreviewState,
  setStoredWorkspaceId,
} from "../services/api";
import { useAuth } from "./AuthContext";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user, workspaces, setWorkspaces, previewMode } = useAuth();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(
    getStoredWorkspaceId(),
  );

  useEffect(() => {
    if (!user || workspaces.length === 0) {
      setActiveWorkspaceId("");
      setStoredWorkspaceId("");
      return;
    }
    const stored = getStoredWorkspaceId();
    const valid =
      workspaces.find((w) => w._id === stored) ||
      workspaces.find((w) => w._id === user.defaultWorkspaceId) ||
      workspaces[0];

    if (valid) {
      if (valid._id !== activeWorkspaceId) {
        setActiveWorkspaceId(valid._id);
      }
      if (stored !== valid._id) {
        setStoredWorkspaceId(valid._id);
      }
    }
  }, [user, workspaces]);

  const activeWorkspace =
    workspaces.find((w) => w._id === activeWorkspaceId) || workspaces[0] || null;

  async function switchWorkspace(workspaceId) {
    setActiveWorkspaceId(workspaceId);
    setStoredWorkspaceId(workspaceId);
    if (!previewMode) {
      await apiRequest(`/api/workspaces/${workspaceId}/select`, {
        method: "POST",
      }).catch(() => {});
    }
  }

  async function createWorkspace(name) {
    if (previewMode) {
      const state = loadPreviewState();
      const newWs = {
        _id: `preview-ws-${Date.now()}`,
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/\s+/g, "-"),
        settings: {
          dailyWhatsAppLimit: 15,
          cooldownSec: 35,
          defaultMaxReviews: 200,
        },
        members: [{ userId: user._id, role: "owner" }],
      };
      state.workspaces.push(newWs);
      savePreviewState(state);
      setWorkspaces([...state.workspaces]);
      setActiveWorkspaceId(newWs._id);
      setStoredWorkspaceId(newWs._id);
      return newWs;
    }

    const resp = await apiRequest("/api/workspaces", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    const nextList = [...workspaces, resp.workspace];
    setWorkspaces(nextList);
    await switchWorkspace(resp.workspace._id);
    return resp.workspace;
  }

  async function updateWorkspaceSettings(workspaceId, payload) {
    if (previewMode) {
      const state = loadPreviewState();
      const idx = state.workspaces.findIndex((w) => w._id === workspaceId);
      if (idx >= 0) {
        state.workspaces[idx] = {
          ...state.workspaces[idx],
          ...(payload.name ? { name: payload.name } : {}),
          settings: {
            ...state.workspaces[idx].settings,
            ...(payload.settings || {}),
          },
        };
        savePreviewState(state);
        setWorkspaces([...state.workspaces]);
        return state.workspaces[idx];
      }
      return null;
    }

    const resp = await apiRequest(`/api/workspaces/${workspaceId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setWorkspaces((prev) =>
      prev.map((w) => (w._id === workspaceId ? resp.workspace : w)),
    );
    return resp.workspace;
  }

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        switchWorkspace,
        createWorkspace,
        updateWorkspaceSettings,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
