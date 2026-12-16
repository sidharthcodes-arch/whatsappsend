import { useEffect, useMemo, useRef, useState } from "react";
import CsvImporterCard from "./components/CsvImporterCard";
import FiltersBar from "./components/FiltersBar";
import LeadTable from "./components/LeadTable";
import { MobileBottomNav, MobileHeader } from "./components/MobileNav";
import MobileLeadList from "./components/MobileLeadList";
import Sidebar from "./components/Sidebar";
import SocialEnrichBar from "./components/SocialEnrichBar";
import TemplateCard from "./components/TemplateCard";
import TopBar from "./components/TopBar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import AnalyticsPage from "./pages/AnalyticsPage";
import AuthPage from "./pages/AuthPage";
import CampaignsPage from "./pages/CampaignsPage";
import DashboardPage from "./pages/DashboardPage";
import SettingsPage from "./pages/SettingsPage";
import TemplatesPage from "./pages/TemplatesPage";
import AdminCredentialsPage from "./pages/admin/AdminCredentialsPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminWorkspacesPage from "./pages/admin/AdminWorkspacesPage";
import {
  apiRequest,
  importLeadsInPreview,
  loadPreviewState,
  savePreviewState,
} from "./services/api";
import { isMobileDevice, personalizeTemplate } from "./utils/whatsapp";

const DEFAULT_TEMPLATE =
  "Hi {name} team! 👋 Quick question — how are you currently handling customer inquiries and daily bookings at {name}?";

function computePreviewOverview(leads, logs, workspace) {
  const funnel = {
    total: leads.length,
    pending: 0,
    sent: 0,
    replied: 0,
    demo: 0,
    won: 0,
    ignored: 0,
    contacted: 0,
  };
  let hasWebsite = 0;
  let hasInstagram = 0;
  let hasFacebook = 0;
  const areaMap = new Map();
  const catMap = new Map();

  for (const l of leads) {
    if (funnel[l.status] !== undefined) funnel[l.status]++;
    if (l.status !== "pending") funnel.contacted++;
    if (l.socials?.website) hasWebsite++;
    if (l.socials?.instagram) hasInstagram++;
    if (l.socials?.facebook) hasFacebook++;

    const area = l.area || "General";
    const a = areaMap.get(area) || {
      area,
      total: 0,
      pending: 0,
      sent: 0,
      replied: 0,
    };
    a.total++;
    if (l.status === "pending") a.pending++;
    if (l.status === "sent") a.sent++;
    if (l.status === "replied") a.replied++;
    areaMap.set(area, a);

    if (l.category) {
      catMap.set(l.category, (catMap.get(l.category) || 0) + 1);
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const wsLogs = logs.filter((log) => log.workspaceId === workspace?._id);
  const whatsappUsed = wsLogs.filter(
    (log) =>
      log.channel === "whatsapp" &&
      String(log.sentAt || "").startsWith(todayStr),
  ).length;

  const dayCounts = new Map();
  for (const log of wsLogs) {
    const day = String(log.sentAt || "").slice(0, 10);
    if (day) dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
  }

  return {
    funnel,
    channels: {
      hasWebsite,
      noWebsite: leads.length - hasWebsite,
      hasInstagram,
      hasFacebook,
    },
    dailyQuota: {
      whatsappUsed,
      whatsappLimit: workspace?.settings?.dailyWhatsAppLimit || 15,
    },
    areas: Array.from(areaMap.values()),
    categories: Array.from(catMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    weeklyActivity: Array.from(dayCounts.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

function DashboardShell() {
  const {
    user,
    isSuperAdmin,
    activePanel,
    switchPanel,
    refreshWorkspaces,
    setPublicConfig,
    loading,
    previewMode,
  } = useAuth();
  const { activeWorkspace, switchWorkspace } = useWorkspace();

  const [activeView, setActiveView] = useState("dashboard");
  const [adminView, setAdminView] = useState("admin_dashboard");
  const [leads, setLeads] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [overview, setOverview] = useState(null);

  const [adminOverview, setAdminOverview] = useState(null);
  const [adminWorkspaces, setAdminWorkspaces] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminSettings, setAdminSettings] = useState({
    allowPublicSignup: true,
    maintenanceMode: false,
  });
  const [adminCredentials, setAdminCredentials] = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);

  const [igLaunchMode, setIgLaunchMode] = useState(() => {
    try {
      return localStorage.getItem("bb_ig_launch_mode") || "profile";
    } catch {
      return "profile";
    }
  });
  const [enrichQuotas, setEnrichQuotas] = useState(null);
  const [enrichProgress, setEnrichProgress] = useState({
    running: false,
    checked: 0,
    total: 0,
    foundIg: 0,
    foundFb: 0,
  });
  const enrichAbortRef = useRef(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);
  const selectedIdSet = useMemo(() => new Set(selectedLeadIds), [selectedLeadIds]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.isDefault) || templates[0] || null,
    [templates],
  );
  const templateText = activeTemplate?.body || DEFAULT_TEMPLATE;
  const [launchMode, setLaunchMode] = useState(
    isMobileDevice() ? "app" : "web",
  );
  const [cleanNames, setCleanNames] = useState(true);
  const [onlyMobile, setOnlyMobile] = useState(true);
  const [allowNoPhone, setAllowNoPhone] = useState(true);
  const [importBanner, setImportBanner] = useState("");
  const [toast, setToast] = useState("");
  const [cooldownSec, setCooldownSec] = useState(0);

  const [filters, setFilters] = useState({
    campaignId: "",
    area: "",
    category: "",
    status: "",
    websiteFilter: "all",
    maxReviewsEnabled: true,
    maxReviewsLimit: 200,
    sortOrder: "pending_first",
    hideContacted: false,
    search: "",
  });

  const cooldownTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3200);
  }

  async function refreshWorkspaceData() {
    if (!user || !activeWorkspace || (isSuperAdmin && activePanel === "super_admin")) {
      if (!activeWorkspace) {
        setLeads([]);
        setCampaigns([]);
        setTemplates([]);
        setOverview(null);
      }
      return;
    }
    if (previewMode) {
      const state = loadPreviewState();
      const wsLeads = state.leads.filter(
        (l) => l.workspaceId === activeWorkspace._id,
      );
      const wsCampaigns = state.campaigns
        .filter((c) => c.workspaceId === activeWorkspace._id)
        .map((c) => {
          const cLeads = wsLeads.filter(
            (l) => (l.campaignId?._id || l.campaignId) === c._id,
          );
          return {
            ...c,
            stats: {
              total: cLeads.length,
              pending: cLeads.filter((l) => l.status === "pending").length,
              sent: cLeads.filter((l) => l.status === "sent").length,
              replied: cLeads.filter((l) => l.status === "replied").length,
              won: cLeads.filter((l) => l.status === "won").length,
            },
          };
        });
      const wsTemplates = state.templates.filter(
        (t) => t.workspaceId === activeWorkspace._id,
      );
      setLeads(wsLeads);
      setCampaigns(wsCampaigns);
      setTemplates(wsTemplates);
      setOverview(
        computePreviewOverview(wsLeads, state.logs || [], activeWorkspace),
      );
      return;
    }

    try {
      const wsOpts = { headers: { "x-workspace-id": activeWorkspace._id } };
      const [leadsResp, campsResp, tplsResp, ovResp, quotaResp] =
        await Promise.all([
          apiRequest("/api/leads?limit=500", wsOpts),
          apiRequest("/api/campaigns", wsOpts),
          apiRequest("/api/templates", wsOpts),
          apiRequest("/api/analytics/overview", wsOpts),
          apiRequest("/api/leads/enrich-quota", wsOpts).catch(() => null),
        ]);
      setLeads(leadsResp.leads || []);
      setCampaigns(campsResp.campaigns || []);
      setTemplates(tplsResp.templates || []);
      setOverview(ovResp);
      if (quotaResp) setEnrichQuotas(quotaResp);
    } catch (err) {
      showToast(err.message);
    }
  }

  useEffect(() => {
    refreshWorkspaceData();
  }, [user?._id, activeWorkspace?._id, previewMode, isSuperAdmin, activePanel]);

  async function refreshAdminData() {
    if (!isSuperAdmin) return;
    setAdminLoading(true);
    try {
      const [ovResp, wsResp, usersResp, settingsResp, credsResp] =
        await Promise.all([
          apiRequest("/api/admin/overview"),
          apiRequest("/api/admin/workspaces"),
          apiRequest("/api/admin/users"),
          apiRequest("/api/admin/settings"),
          apiRequest("/api/admin/credentials"),
        ]);
      setAdminOverview(ovResp);
      setAdminWorkspaces(wsResp.workspaces || []);
      setAdminUsers(usersResp.users || []);
      if (settingsResp.settings) {
        setAdminSettings(settingsResp.settings);
      }
      if (credsResp.credentials) {
        setAdminCredentials(credsResp.credentials);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setAdminLoading(false);
    }
  }

  useEffect(() => {
    if (isSuperAdmin && activePanel === "super_admin") {
      refreshAdminData();
    }
  }, [user?._id, isSuperAdmin, activePanel]);

  async function handleSwitchPanel(nextPanel) {
    switchPanel(nextPanel);
    if (nextPanel === "workspace") {
      await refreshWorkspaces().catch(() => {});
    }
  }

  async function handleAdminUpdateWorkspace(workspaceId, payload) {
    try {
      const resp = await apiRequest(`/api/admin/workspaces/${workspaceId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setAdminWorkspaces((prev) =>
        prev.map((w) => (w._id === workspaceId ? resp.workspace : w)),
      );
      await Promise.all([refreshWorkspaces(), refreshAdminData()]);
      showToast(
        resp.workspace?.status === "suspended"
          ? "Workspace suspended"
          : "Workspace updated",
      );
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminDeleteWorkspace(workspaceId) {
    try {
      await apiRequest(`/api/admin/workspaces/${workspaceId}`, {
        method: "DELETE",
      });
      setAdminWorkspaces((prev) => prev.filter((w) => w._id !== workspaceId));
      await Promise.all([refreshWorkspaces(), refreshAdminData()]);
      showToast("Workspace deleted");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminOpenWorkspace(workspaceId) {
    await refreshWorkspaces().catch(() => {});
    await switchWorkspace(workspaceId);
    switchPanel("workspace");
    setActiveView("dashboard");
  }

  async function handleAdminUpdateUser(userId, payload) {
    try {
      const resp = await apiRequest(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u._id === userId ? resp.user : u)),
      );
      await refreshAdminData();
      showToast("User updated");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminDeleteUser(userId) {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });
      setAdminUsers((prev) => prev.filter((u) => u._id !== userId));
      await Promise.all([refreshWorkspaces(), refreshAdminData()]);
      showToast("User deleted");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminSaveSettings(payload) {
    try {
      const resp = await apiRequest("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (resp.settings) {
        setAdminSettings(resp.settings);
        setPublicConfig({
          allowPublicSignup: resp.settings.allowPublicSignup !== false,
          maintenanceMode: Boolean(resp.settings.maintenanceMode),
        });
      }
      showToast("Global settings saved");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminSaveCredentials(payload) {
    try {
      const resp = await apiRequest("/api/admin/credentials", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (resp.credentials) {
        setAdminCredentials(resp.credentials);
      }
      showToast("Credentials saved");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  async function handleAdminSendTestAlert() {
    try {
      const resp = await apiRequest("/api/admin/credentials/test-alert", {
        method: "POST",
      });
      showToast(`Test alert sent to ${resp.sentTo}`);
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  function handleIgLaunchModeChange(mode) {
    const next = mode === "dm" ? "dm" : "profile";
    setIgLaunchMode(next);
    try {
      localStorage.setItem("bb_ig_launch_mode", next);
    } catch {
      // ignore storage errors
    }
  }

  function toggleSelectLead(leadId) {
    setSelectedLeadIds((prev) =>
      prev.includes(leadId)
        ? prev.filter((id) => id !== leadId)
        : [...prev, leadId],
    );
  }

  function toggleSelectAllFiltered() {
    const visibleIds = filteredLeads.map((l) => l._id);
    if (visibleIds.length === 0) return;
    setSelectedLeadIds((prev) => {
      const prevSet = new Set(prev);
      const allVisibleSelected = visibleIds.every((id) => prevSet.has(id));
      if (allVisibleSelected) {
        const visibleSet = new Set(visibleIds);
        return prev.filter((id) => !visibleSet.has(id));
      }
      const next = new Set(prev);
      visibleIds.forEach((id) => next.add(id));
      return Array.from(next);
    });
  }

  function clearSelectedLeads() {
    setSelectedLeadIds([]);
  }

  async function handleStartEnrich({ force = false } = {}) {
    if (!activeWorkspace || previewMode) return;

    const selectedInFiltered = filteredLeads.filter((l) =>
      selectedIdSet.has(l._id),
    );
    const useSelection = selectedInFiltered.length > 0;
    const effectiveForce = useSelection ? true : force;

    const targetLeads = (useSelection ? selectedInFiltered : filteredLeads).filter(
      (l) => {
        const missingSocial = !l.socials?.instagram || !l.socials?.facebook;
        if (!missingSocial) return false;
        return effectiveForce || !l.socialsCheckedAt;
      },
    );

    if (targetLeads.length === 0) {
      showToast(
        useSelection
          ? "Selected leads already have Instagram & Facebook."
          : "No matching leads need social scanning.",
      );
      return;
    }

    enrichAbortRef.current = false;
    let checked = 0;
    let foundIg = 0;
    let foundFb = 0;

    setEnrichProgress({
      running: true,
      checked: 0,
      total: targetLeads.length,
      foundIg: 0,
      foundFb: 0,
    });

    try {
      const wsOpts = { headers: { "x-workspace-id": activeWorkspace._id } };
      for (let i = 0; i < targetLeads.length; i += 10) {
        if (enrichAbortRef.current) break;
        const batchIds = targetLeads.slice(i, i + 10).map((l) => l._id);

        const resp = await apiRequest("/api/leads/enrich-socials", {
          ...wsOpts,
          method: "POST",
          body: JSON.stringify({
            leadIds: batchIds,
            limit: 10,
            force: effectiveForce,
          }),
        });

        checked += resp.checkedCount || batchIds.length;
        for (const r of resp.results || []) {
          if (r.foundNewIg) foundIg++;
          if (r.foundNewFb) foundFb++;
        }

        if (resp.quotas) {
          setEnrichQuotas(resp.quotas);
        }
        if (Array.isArray(resp.alerts) && resp.alerts.length > 0) {
          showToast(resp.alerts[0].message);
        }

        setEnrichProgress({
          running: true,
          checked: Math.min(checked, targetLeads.length),
          total: targetLeads.length,
          foundIg,
          foundFb,
        });

        await refreshWorkspaceData();
      }

      showToast(
        enrichAbortRef.current
          ? `Scan stopped (${checked} checked)`
          : `Scan complete: ${checked} checked`,
      );
    } catch (err) {
      showToast(err.message);
    } finally {
      setEnrichProgress({
        running: false,
        checked: 0,
        total: 0,
        foundIg: 0,
        foundFb: 0,
      });
    }
  }

  function handleStopEnrich() {
    enrichAbortRef.current = true;
  }

  useEffect(() => {
    setSelectedLeadIds([]);
    const defMax = activeWorkspace?.settings?.defaultMaxReviews;
    if (typeof defMax === "number") {
      setFilters((f) => ({ ...f, maxReviewsLimit: defMax }));
    }
  }, [activeWorkspace?._id]);

  const { areaOptions, categoryOptions, filteredLeads, hiddenByReviews } =
    useMemo(() => {
      const areaMap = new Map();
      const catMap = new Map();
      leads.forEach((l) => {
        const a = l.area || "General";
        areaMap.set(a, (areaMap.get(a) || 0) + 1);
        if (l.category) catMap.set(l.category, (catMap.get(l.category) || 0) + 1);
      });

      let hiddenRev = 0;
      const now = Date.now();
      const q = filters.search.trim().toLowerCase();

      const out = leads.filter((lead) => {
        const revCount = lead.metrics?.reviewCount;
        if (
          filters.maxReviewsEnabled &&
          typeof revCount === "number" &&
          revCount > filters.maxReviewsLimit
        ) {
          hiddenRev++;
          return false;
        }
        if (filters.hideContacted && lead.status !== "pending") return false;
        const leadCampId = lead.campaignId?._id || lead.campaignId || "";
        if (filters.campaignId && leadCampId !== filters.campaignId)
          return false;
        if (filters.area && (lead.area || "General") !== filters.area)
          return false;
        if (filters.category && lead.category !== filters.category)
          return false;

        if (filters.status === "followup_due") {
          if (
            !lead.nextFollowupAt ||
            new Date(lead.nextFollowupAt).getTime() > now ||
            lead.status === "won" ||
            lead.status === "ignored"
          ) {
            return false;
          }
        } else if (filters.status && lead.status !== filters.status) {
          return false;
        }

        const socials = lead.socials || {};
        if (filters.websiteFilter === "has_website" && !socials.website)
          return false;
        if (filters.websiteFilter === "no_website" && socials.website)
          return false;
        if (filters.websiteFilter === "has_instagram" && !socials.instagram)
          return false;
        if (filters.websiteFilter === "has_facebook" && !socials.facebook)
          return false;
        if (filters.websiteFilter === "has_phone" && !lead.phone) return false;
        if (filters.websiteFilter === "no_phone" && Boolean(lead.phone))
          return false;
        if (
          filters.websiteFilter === "no_web_no_social" &&
          (socials.website || socials.instagram || socials.facebook)
        ) {
          return false;
        }

        if (q) {
          const hay =
            `${lead.businessName} ${lead.category} ${lead.area} ${lead.address} ${lead.displayPhone} ${socials.website} ${socials.instagram} ${socials.facebook} ${lead.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (filters.sortOrder === "reviews_desc") {
        out.sort(
          (a, b) =>
            (b.metrics?.reviewCount ?? -1) - (a.metrics?.reviewCount ?? -1),
        );
      } else if (filters.sortOrder === "reviews_asc") {
        out.sort(
          (a, b) =>
            (a.metrics?.reviewCount ?? Number.MAX_SAFE_INTEGER) -
            (b.metrics?.reviewCount ?? Number.MAX_SAFE_INTEGER),
        );
      } else if (filters.sortOrder === "rating_desc") {
        out.sort(
          (a, b) =>
            (parseFloat(b.metrics?.rating) || 0) -
            (parseFloat(a.metrics?.rating) || 0),
        );
      } else if (filters.sortOrder === "pending_first") {
        out.sort(
          (a, b) =>
            Number(a.status !== "pending") - Number(b.status !== "pending"),
        );
      }

      return {
        areaOptions: Array.from(areaMap.entries()).sort((a, b) =>
          a[0].localeCompare(b[0]),
        ),
        categoryOptions: Array.from(catMap.entries()).sort((a, b) =>
          a[0].localeCompare(b[0]),
        ),
        filteredLeads: out,
        hiddenByReviews: hiddenRev,
      };
    }, [leads, filters]);

  function formatImportSummary(resp) {
    const parts = [`+${resp.insertedCount} new`, `${resp.duplicateCount} dupes`];
    if (resp.skippedInvalid > 0) {
      parts.push(`${resp.skippedInvalid} skipped (missing name/phone)`);
    }
    return parts.join(" · ");
  }

  async function handleImportLeads(payload) {
    if (previewMode) {
      const state = loadPreviewState();
      const resp = importLeadsInPreview(state, activeWorkspace._id, payload);
      const summary = formatImportSummary(resp);
      const targetName = resp.campaign?.name || payload.area;
      setImportBanner(summary);
      showToast(`Imported into "${targetName}": ${summary}`);
      await refreshWorkspaceData();
      return;
    }

    const resp = await apiRequest("/api/leads/import", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const summary = formatImportSummary(resp);
    const targetName = resp.campaign?.name || payload.area;
    setImportBanner(summary);
    showToast(`Imported into "${targetName}": ${summary}`);
    await refreshWorkspaceData();
  }

  async function handlePatchLead(id, patch) {
    if (previewMode) {
      const state = loadPreviewState();
      const idx = state.leads.findIndex((l) => l._id === id);
      if (idx >= 0) {
        const cur = state.leads[idx];
        state.leads[idx] = {
          ...cur,
          ...patch,
          ...(patch.socials
            ? { socials: { ...(cur.socials || {}), ...patch.socials } }
            : {}),
        };
        savePreviewState(state);
      }
      await refreshWorkspaceData();
      showToast("Updated");
      return;
    }

    try {
      await apiRequest(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "x-workspace-id": activeWorkspace._id },
        body: JSON.stringify(patch),
      });
      await refreshWorkspaceData();
      showToast("Saved");
    } catch (err) {
      showToast(err.message);
      throw err;
    }
  }

  function startCooldown() {
    const startSec = activeWorkspace?.settings?.cooldownSec || 35;
    setCooldownSec(startSec);
    clearInterval(cooldownTimerRef.current);
    cooldownTimerRef.current = setInterval(() => {
      setCooldownSec((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  async function handleLogOutreach(id, channel = "whatsapp") {
    if (channel === "whatsapp") {
      startCooldown();
    }
    if (previewMode) {
      const state = loadPreviewState();
      const idx = state.leads.findIndex((l) => l._id === id);
      if (idx >= 0) {
        const cur = state.leads[idx];
        state.leads[idx] = {
          ...cur,
          status: cur.status === "pending" ? "sent" : cur.status,
          sentCount: (cur.sentCount || 0) + 1,
          lastChannel: channel,
          lastContactedAt: new Date().toISOString(),
        };
        state.logs = state.logs || [];
        state.logs.push({
          workspaceId: activeWorkspace._id,
          channel,
          sentAt: new Date().toISOString(),
        });
        savePreviewState(state);
      }
      await refreshWorkspaceData();
      return;
    }

    await apiRequest(`/api/leads/${id}/outreach`, {
      method: "POST",
      body: JSON.stringify({ channel }),
    });
    await refreshWorkspaceData();
  }

  async function copyToClipboard(text, successMessage) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMessage);
      return true;
    } catch {
      showToast("Copy blocked by browser");
      return false;
    }
  }

  async function handleCopyMessage(lead) {
    const msg = personalizeTemplate(templateText, lead, cleanNames);
    await copyToClipboard(msg, `Copied message for ${lead.businessName}`);
  }

  async function handleCopyTemplate(text) {
    return copyToClipboard(text, "Template copied");
  }

  async function handleCreateTemplate(payload) {
    const cleanTitle = String(payload?.title || "").trim();
    const cleanBody = String(payload?.body || "").trim();
    const cleanTag = String(payload?.stageTag || "General").trim() || "General";
    if (!cleanTitle || !cleanBody) {
      throw new Error("Template title and message body are required.");
    }

    if (previewMode) {
      const state = loadPreviewState();
      const shouldSetDefault =
        payload?.isDefault === true ||
        !state.templates.some(
          (t) => t.workspaceId === activeWorkspace._id && t.isDefault,
        );
      if (shouldSetDefault) {
        state.templates = state.templates.map((t) =>
          t.workspaceId === activeWorkspace._id ? { ...t, isDefault: false } : t,
        );
      }
      state.templates.unshift({
        _id: `tpl-${Date.now()}`,
        workspaceId: activeWorkspace._id,
        title: cleanTitle,
        stageTag: cleanTag,
        isDefault: shouldSetDefault,
        body: cleanBody,
      });
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Template saved");
      return;
    }

    await apiRequest("/api/templates", {
      method: "POST",
      body: JSON.stringify({
        title: cleanTitle,
        stageTag: cleanTag,
        body: cleanBody,
        isDefault: Boolean(payload?.isDefault),
      }),
    });
    await refreshWorkspaceData();
    showToast("Template saved");
  }

  async function handleSetDefaultTemplate(id) {
    if (!id) return;
    if (previewMode) {
      const state = loadPreviewState();
      state.templates = state.templates.map((t) =>
        t.workspaceId === activeWorkspace._id
          ? { ...t, isDefault: t._id === id }
          : t,
      );
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Default template updated");
      return;
    }

    await apiRequest(`/api/templates/${id}/default`, {
      method: "PATCH",
    });
    await refreshWorkspaceData();
    showToast("Default template updated");
  }

  async function handleUpdateTemplate(id, payload) {
    const cleanTitle = String(payload?.title || "").trim();
    const cleanBody = String(payload?.body || "").trim();
    const cleanTag = String(payload?.stageTag || "General").trim() || "General";
    if (!cleanTitle || !cleanBody) {
      throw new Error("Template title and message body are required.");
    }

    if (previewMode) {
      const state = loadPreviewState();
      state.templates = state.templates.map((t) =>
        t._id === id
          ? { ...t, title: cleanTitle, stageTag: cleanTag, body: cleanBody }
          : t,
      );
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Template updated");
      return;
    }

    await apiRequest(`/api/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: cleanTitle,
        stageTag: cleanTag,
        body: cleanBody,
      }),
    });
    await refreshWorkspaceData();
    showToast("Template updated");
  }

  async function handleDeleteTemplate(id) {
    if (previewMode) {
      const state = loadPreviewState();
      const target = state.templates.find((t) => t._id === id);
      state.templates = state.templates.filter((t) => t._id !== id);
      if (target?.isDefault) {
        const next = state.templates.find(
          (t) => t.workspaceId === activeWorkspace._id,
        );
        if (next) next.isDefault = true;
      }
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Template deleted");
      return;
    }
    await apiRequest(`/api/templates/${id}`, { method: "DELETE" });
    await refreshWorkspaceData();
    showToast("Template deleted");
  }

  async function handleCreateCampaign(payload) {
    if (previewMode) {
      const state = loadPreviewState();
      state.campaigns.unshift({
        _id: `camp-${Date.now()}`,
        workspaceId: activeWorkspace._id,
        ...payload,
        status: "active",
      });
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Campaign created");
      return;
    }
    await apiRequest("/api/campaigns", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    await refreshWorkspaceData();
    showToast("Campaign created");
  }

  async function handleDeleteCampaign(id, name) {
    if (!window.confirm(`Delete campaign "${name}" and its leads?`)) return;
    if (previewMode) {
      const state = loadPreviewState();
      state.campaigns = state.campaigns.filter((c) => c._id !== id);
      state.leads = state.leads.filter(
        (l) => (l.campaignId?._id || l.campaignId) !== id,
      );
      savePreviewState(state);
      await refreshWorkspaceData();
      return;
    }
    await apiRequest(`/api/campaigns/${id}?deleteLeads=true`, {
      method: "DELETE",
    });
    await refreshWorkspaceData();
  }

  async function handleClearAllLeads() {
    if (!window.confirm("Delete all leads in this workspace?")) return;
    if (previewMode) {
      const state = loadPreviewState();
      state.leads = state.leads.filter(
        (l) => l.workspaceId !== activeWorkspace._id,
      );
      savePreviewState(state);
      await refreshWorkspaceData();
      showToast("Workspace leads deleted");
      return;
    }
    await apiRequest("/api/leads", { method: "DELETE" });
    await refreshWorkspaceData();
    showToast("Workspace leads deleted");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070512] text-sm text-slate-400">
        Loading Bigri Batta...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const isAdminPanel = isSuperAdmin && activePanel === "super_admin";
  const currentView = isAdminPanel ? adminView : activeView;
  const handleNavigate = (view) => {
    if (isAdminPanel) {
      setAdminView(view);
    } else {
      setActiveView(view);
    }
  };

  const pageMeta = {
    admin_dashboard: [
      "Super Admin Dashboard",
      "Monitor all platform workspaces, registered users, leads, and outreach volume.",
    ],
    admin_workspaces: [
      "Workspaces",
      "View all tenant workspaces, suspend or reactivate access, open workspaces, or delete them.",
    ],
    admin_users: [
      "User Management",
      "View, edit, deactivate, or delete user accounts across the platform.",
    ],
    admin_credentials: [
      "Credentials",
      "Manage encrypted search & email API keys, waterfall priority, daily caps, and quota alerts.",
    ],
    admin_settings: [
      "Global Settings",
      "Configure platform-wide registration and maintenance mode controls.",
    ],
    dashboard: [
      "Dashboard",
      "Track contacted vs pending leads, active campaigns, daily safety quota, and recent outreach.",
    ],
    outreach: [
      "Outreach",
      "Upload your leads, separate Instagram & Facebook profiles, and start reaching out.",
    ],
    leads: [
      "Leads",
      "Filter by area, category, CRM status, website/socials, and review count.",
    ],
    campaigns: [
      "Campaigns",
      "Organize lead batches by city, area, and niche.",
    ],
    analytics: [
      "Analytics",
      "Daily safety quota, outreach funnel, areas covered, and top categories.",
    ],
    templates: [
      "Templates",
      "Save reusable outreach openers and follow-ups for your workspace.",
    ],
    settings: [
      "Settings",
      "Manage workspace limits, cooldowns, and switch or create workspaces.",
    ],
  };
  const [title, subtitle] =
    pageMeta[currentView] ||
    (isAdminPanel ? pageMeta.admin_dashboard : pageMeta.outreach);
  const statsLabel = `${
    filteredLeads.length === leads.length
      ? `${leads.length} leads`
      : `Showing ${filteredLeads.length} of ${leads.length} leads`
  }${hiddenByReviews > 0 ? ` · ${hiddenByReviews} hidden > ${filters.maxReviewsLimit} reviews` : ""}`;
  const emptyMessage =
    leads.length === 0
      ? "No leads yet. Upload a Google Maps CSV above to get started."
      : "No leads match the current filters.";

  const quotaInfo = {
    used: overview?.dailyQuota?.whatsappUsed || 0,
    limit:
      overview?.dailyQuota?.whatsappLimit ||
      activeWorkspace?.settings?.dailyWhatsAppLimit ||
      15,
  };
  quotaInfo.reached = quotaInfo.used >= quotaInfo.limit;

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row ${
        isAdminPanel ? "admin-theme" : ""
      }`}
    >
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm bg-[#16112c] text-slate-100 px-4 py-3 rounded-xl shadow-[0_14px_32px_rgba(0,0,0,0.75)] text-sm font-medium flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <Sidebar
        activePanel={activePanel}
        activeView={currentView}
        onNavigate={handleNavigate}
        leadCount={leads.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <MobileHeader
          activePanel={activePanel}
          activeView={currentView}
          onNavigate={handleNavigate}
          onSwitchPanel={handleSwitchPanel}
          cooldownSec={cooldownSec}
        />
        <TopBar
          searchQuery={filters.search}
          onSearchChange={(v) => setFilters((f) => ({ ...f, search: v }))}
          cooldownSec={cooldownSec}
          dailyQuota={overview?.dailyQuota}
          onNavigate={handleNavigate}
          onSwitchPanel={handleSwitchPanel}
        />

        <main className="flex-1 px-4 pt-5 pb-24 sm:px-6 lg:p-7 space-y-5 lg:space-y-6 max-w-[1600px] w-full mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-slate-400 mt-1 leading-relaxed">
                {subtitle}
              </p>
            </div>

          {!isAdminPanel &&
            activeWorkspace &&
            (activeView === "outreach" || activeView === "leads") && (
              <div className="flex items-center gap-2.5 shrink-0">
                <label className="hidden md:inline text-sm font-medium text-slate-400">
                  Open links in:
                </label>
                <select
                  value={launchMode}
                  onChange={(e) => setLaunchMode(e.target.value)}
                  className="bg-[#130f26] text-sm rounded-full md:rounded-xl px-3.5 py-2 text-white shadow-md focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                >
                  <option value="app">WhatsApp App</option>
                  <option value="web">WhatsApp Web</option>
                </select>
              </div>
            )}
          </div>

          {isAdminPanel ? (
            <>
              {adminView === "admin_dashboard" && (
                <AdminDashboardPage
                  overview={adminOverview}
                  loading={adminLoading}
                  onRefresh={refreshAdminData}
                  onNavigate={setAdminView}
                />
              )}

              {adminView === "admin_workspaces" && (
                <AdminWorkspacesPage
                  workspaces={adminWorkspaces}
                  loading={adminLoading}
                  onRefresh={refreshAdminData}
                  onUpdateWorkspace={handleAdminUpdateWorkspace}
                  onDeleteWorkspace={handleAdminDeleteWorkspace}
                  onOpenInWorkspacePanel={handleAdminOpenWorkspace}
                />
              )}

              {adminView === "admin_users" && (
                <AdminUsersPage
                  users={adminUsers}
                  currentUserId={user?._id}
                  loading={adminLoading}
                  onRefresh={refreshAdminData}
                  onUpdateUser={handleAdminUpdateUser}
                  onDeleteUser={handleAdminDeleteUser}
                />
              )}

              {adminView === "admin_credentials" && (
                <AdminCredentialsPage
                  credentials={adminCredentials}
                  loading={adminLoading}
                  onRefresh={refreshAdminData}
                  onSave={handleAdminSaveCredentials}
                  onSendTestAlert={handleAdminSendTestAlert}
                />
              )}

              {adminView === "admin_settings" && (
                <AdminSettingsPage
                  settings={adminSettings}
                  loading={adminLoading}
                  onSave={handleAdminSaveSettings}
                />
              )}
            </>
          ) : !activeWorkspace ? (
            <div className="space-y-5">
              <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-4 max-w-xl">
                <h3 className="text-lg font-semibold text-white">
                  No Workspaces Found
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  There are no workspaces on the platform yet. Create a
                  workspace separately or switch back to the Super Admin Panel.
                </p>
                <div className="flex flex-wrap gap-3">
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => handleSwitchPanel("super_admin")}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-semibold shadow-md transition"
                    >
                      Back to Super Admin Panel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveView("settings")}
                    className="px-4 py-2.5 rounded-xl bg-[#130f26] hover:bg-violet-950/60 text-slate-200 text-sm font-semibold shadow-md transition"
                  >
                    Create Workspace in Settings
                  </button>
                </div>
              </div>
              {activeView === "settings" && (
                <SettingsPage
                  onToast={showToast}
                  onClearAllLeads={handleClearAllLeads}
                />
              )}
            </div>
          ) : (
            <>
              {isSuperAdmin && activeWorkspace?.status === "suspended" && (
                <div className="bg-amber-950/70 text-amber-200 px-4 py-3 rounded-2xl text-sm shadow-md flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Viewing suspended workspace{" "}
                    <strong>{activeWorkspace.name}</strong>. Standard members
                    cannot access it until reactivated in Super Admin →
                    Workspaces.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleSwitchPanel("super_admin");
                      setAdminView("admin_workspaces");
                    }}
                    className="text-xs font-semibold text-amber-300 hover:underline"
                  >
                    Manage in Super Admin →
                  </button>
                </div>
              )}

              {activeView === "dashboard" && (
            <DashboardPage
              leads={leads}
              campaigns={campaigns}
              overview={overview}
              onNavigate={setActiveView}
              onOpenPendingLeads={() => {
                setFilters((f) => ({
                  ...f,
                  status: "pending",
                  hideContacted: false,
                }));
                setActiveView("leads");
              }}
              onOpenFollowupsDue={() => {
                setFilters((f) => ({
                  ...f,
                  status: "followup_due",
                  hideContacted: false,
                }));
                setActiveView("leads");
              }}
              onOpenCampaign={(campaignId) => {
                setFilters((f) => ({ ...f, campaignId, area: "" }));
                setActiveView("leads");
              }}
            />
          )}

          {(activeView === "outreach" || activeView === "leads") && (
            <div className="space-y-4 lg:space-y-5">
              {activeView === "outreach" && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 lg:gap-5">
                  <CsvImporterCard
                    campaigns={campaigns}
                    onImportLeads={handleImportLeads}
                    onlyMobile={onlyMobile}
                    onOnlyMobileChange={setOnlyMobile}
                    allowNoPhone={allowNoPhone}
                    onAllowNoPhoneChange={setAllowNoPhone}
                    cleanNames={cleanNames}
                    onCleanNamesChange={setCleanNames}
                    statsLabel={statsLabel}
                    importBanner={importBanner}
                  />
                  <TemplateCard
                    templates={templates}
                    activeTemplate={activeTemplate}
                    fallbackTemplate={templateText}
                    onSelectDefault={handleSetDefaultTemplate}
                    onUpdateTemplate={handleUpdateTemplate}
                    onCreateTemplate={handleCreateTemplate}
                    onCopyTemplate={handleCopyTemplate}
                  />
                </div>
              )}

              <SocialEnrichBar
                quotas={enrichQuotas}
                igLaunchMode={igLaunchMode}
                onIgLaunchModeChange={handleIgLaunchModeChange}
                enrichProgress={enrichProgress}
                uncheckedMissingCount={
                  filteredLeads.filter(
                    (l) =>
                      (!l.socials?.instagram || !l.socials?.facebook) &&
                      !l.socialsCheckedAt,
                  ).length
                }
                totalMissingCount={
                  filteredLeads.filter(
                    (l) => !l.socials?.instagram || !l.socials?.facebook,
                  ).length
                }
                selectedCount={
                  filteredLeads.filter((l) => selectedIdSet.has(l._id)).length
                }
                selectedMissingCount={
                  filteredLeads.filter(
                    (l) =>
                      selectedIdSet.has(l._id) &&
                      (!l.socials?.instagram || !l.socials?.facebook),
                  ).length
                }
                onClearSelection={clearSelectedLeads}
                onStartEnrich={handleStartEnrich}
                onStopEnrich={handleStopEnrich}
                previewMode={previewMode}
              />

              <FiltersBar
                filters={filters}
                onChange={setFilters}
                onReset={() =>
                  setFilters({
                    campaignId: "",
                    area: "",
                    category: "",
                    status: "",
                    websiteFilter: "all",
                    maxReviewsEnabled: true,
                    maxReviewsLimit:
                      activeWorkspace?.settings?.defaultMaxReviews ?? 200,
                    sortOrder: "pending_first",
                    hideContacted: false,
                    search: "",
                  })
                }
                campaigns={campaigns}
                areas={areaOptions}
                categories={categoryOptions}
              />

              {quotaInfo.reached && (
                <div className="bg-amber-950/70 text-amber-200 px-4 py-3 rounded-2xl text-sm shadow-md flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Daily WhatsApp safety limit reached ({quotaInfo.used}/
                    {quotaInfo.limit} sent today). Switch to Instagram/Facebook
                    DMs or wait until tomorrow.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveView("settings")}
                    className="text-xs font-semibold text-amber-300 hover:underline"
                  >
                    Adjust Limit →
                  </button>
                </div>
              )}

              <MobileLeadList
                leads={filteredLeads}
                selectedIds={selectedIdSet}
                onToggleSelectLead={toggleSelectLead}
                onToggleSelectAll={toggleSelectAllFiltered}
                template={templateText}
                launchMode={launchMode}
                igLaunchMode={igLaunchMode}
                cleanNames={cleanNames}
                quotaInfo={quotaInfo}
                onPatchLead={handlePatchLead}
                onLogOutreach={handleLogOutreach}
                onCopyMessage={handleCopyMessage}
                emptyMessage={emptyMessage}
              />

              <LeadTable
                leads={filteredLeads}
                selectedIds={selectedIdSet}
                onToggleSelectLead={toggleSelectLead}
                onToggleSelectAll={toggleSelectAllFiltered}
                template={templateText}
                launchMode={launchMode}
                igLaunchMode={igLaunchMode}
                cleanNames={cleanNames}
                quotaInfo={quotaInfo}
                onPatchLead={handlePatchLead}
                onLogOutreach={handleLogOutreach}
                onCopyMessage={handleCopyMessage}
                emptyMessage={emptyMessage}
              />
            </div>
          )}

          {activeView === "campaigns" && (
            <CampaignsPage
              campaigns={campaigns}
              onCreateCampaign={handleCreateCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              onOpenCampaignLeads={(campaignId) => {
                setFilters((f) => ({ ...f, campaignId, area: "" }));
                setActiveView("leads");
              }}
            />
          )}

          {activeView === "analytics" && (
            <AnalyticsPage
              overview={overview}
              onSelectArea={(area) => {
                setFilters((f) => ({ ...f, area, campaignId: "" }));
                setActiveView("leads");
              }}
            />
          )}

          {activeView === "templates" && (
            <TemplatesPage
              templates={templates}
              activeTemplateId={activeTemplate?._id || ""}
              defaultTemplateBody={templateText}
              onCreateTemplate={handleCreateTemplate}
              onUpdateTemplate={handleUpdateTemplate}
              onSetDefaultTemplate={handleSetDefaultTemplate}
              onUseTemplate={async (tpl) => {
                if (!tpl.isDefault) {
                  await handleSetDefaultTemplate(tpl._id);
                }
                setActiveView("outreach");
              }}
              onDeleteTemplate={handleDeleteTemplate}
            />
          )}

          {activeView === "settings" && (
            <SettingsPage
              onToast={showToast}
              onClearAllLeads={handleClearAllLeads}
            />
          )}
            </>
          )}
        </main>
      </div>

      <MobileBottomNav
        activePanel={activePanel}
        activeView={currentView}
        onNavigate={handleNavigate}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <DashboardShell />
      </WorkspaceProvider>
    </AuthProvider>
  );
}
