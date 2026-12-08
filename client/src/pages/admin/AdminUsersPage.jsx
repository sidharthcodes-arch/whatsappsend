import {
  CheckCircle2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

function formatShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function AdminUsersPage({
  users,
  currentUserId,
  loading,
  onRefresh,
  onUpdateUser,
  onDeleteUser,
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState("user");
  const [savingEdit, setSavingEdit] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && (u.platformRole || "user") !== roleFilter) {
        return false;
      }
      const active = u.isActive !== false;
      if (statusFilter === "active" && !active) return false;
      if (statusFilter === "inactive" && active) return false;
      if (!q) return true;
      return `${u.name} ${u.email}`.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter, statusFilter]);

  function startEdit(u) {
    setEditingUser(u);
    setEditName(u.name || "");
    setEditEmail(u.email || "");
    setEditRole(u.platformRole || "user");
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      await onUpdateUser(editingUser._id, {
        name: editName.trim(),
        email: editEmail.trim(),
        platformRole: editRole,
      });
      setEditingUser(null);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleToggleActive(u) {
    const nextActive = u.isActive === false;
    setBusyId(u._id);
    try {
      await onUpdateUser(u._id, { isActive: nextActive });
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(u) {
    const confirmed = window.confirm(
      `Delete user "${u.name}" (${u.email})?\n\nThis also permanently deletes ${u.ownedWorkspaceCount} workspace(s) owned by this user and removes them from any shared workspaces.`,
    );
    if (!confirmed) return;
    setBusyId(u._id);
    try {
      await onDeleteUser(u._id);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user name or email..."
            className="w-full soft-inset rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-[#0d162d] text-sm rounded-xl px-3.5 py-2.5 text-slate-200 shadow-md focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <option value="all">All Roles ({users.length})</option>
            <option value="super_admin">Super Admins</option>
            <option value="user">Users</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0d162d] text-sm rounded-xl px-3.5 py-2.5 text-slate-200 shadow-md focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-slate-200 text-sm font-semibold shadow-md transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {editingUser && (
        <form
          onSubmit={handleSaveEdit}
          className="glass-card rounded-2xl p-5 space-y-4 shadow-[0_0_24px_rgba(14,165,233,0.22)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-white">
                Edit User: {editingUser.name}
              </h3>
              <p className="text-xs text-slate-400">
                {String(editingUser._id) === String(currentUserId)
                  ? "Your own Super Admin account cannot be demoted or deactivated."
                  : "Update account name, email, or platform role."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="p-2 rounded-xl bg-[#0d162d] text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Name
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                disabled={
                  String(editingUser._id) === String(currentUserId) &&
                  editingUser.isProtectedBootstrap
                }
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Platform Role
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                disabled={
                  String(editingUser._id) === String(currentUserId) ||
                  editingUser.isProtectedBootstrap
                }
                className="w-full soft-inset rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 disabled:opacity-60"
              >
                <option value="user" className="bg-[#0b1326]">
                  User
                </option>
                <option value="super_admin" className="bg-[#0b1326]">
                  Super Admin
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 rounded-xl bg-[#0d162d] text-slate-300 hover:text-white text-sm font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-fuchsia-600 hover:from-cyan-500 hover:to-fuchsia-500 text-white text-sm font-semibold shadow-md transition disabled:opacity-50"
            >
              {savingEdit ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No users match your filters.
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((u) => {
              const isSelf = String(u._id) === String(currentUserId);
              const isLocked = isSelf || u.isProtectedBootstrap;
              const isActive = u.isActive !== false;
              const isBusy = busyId === u._id;

              return (
                <div key={u._id} className="glass-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-semibold text-white truncate">
                          {u.name}
                        </span>
                        {isSelf && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-950/80 text-sky-300 font-medium">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {u.email}
                      </div>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${
                        isActive
                          ? "bg-emerald-950/80 text-emerald-300"
                          : "bg-rose-950/80 text-rose-300"
                      }`}
                    >
                      {isActive ? "Active" : "Deactivated"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      {u.platformRole === "super_admin" ? (
                        <span className="inline-flex items-center gap-1 text-fuchsia-300 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Super Admin
                        </span>
                      ) : (
                        "User"
                      )}
                    </span>
                    <span>
                      {u.ownedWorkspaceCount} owned · {u.memberWorkspaceCount} total
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(u)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0d162d] hover:bg-sky-950/60 text-slate-200 text-xs font-semibold transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || isLocked}
                      onClick={() => handleToggleActive(u)}
                      title={
                        isLocked
                          ? "Protected Super Admin account cannot be deactivated"
                          : undefined
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                        isActive
                          ? "bg-amber-950/70 hover:bg-amber-900/70 text-amber-200"
                          : "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200"
                      }`}
                    >
                      {isActive ? (
                        <UserX className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )}
                      <span>{isActive ? "Deactivate" : "Activate"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || isLocked}
                      onClick={() => handleDelete(u)}
                      title={
                        isLocked
                          ? "Protected Super Admin account cannot be deleted"
                          : "Delete User"
                      }
                      className="px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#081022]/90 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Workspaces</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((u) => {
                    const isSelf = String(u._id) === String(currentUserId);
                    const isLocked = isSelf || u.isProtectedBootstrap;
                    const isActive = u.isActive !== false;
                    const isBusy = busyId === u._id;

                    return (
                      <tr
                        key={u._id}
                        className="hover:bg-sky-950/20 transition"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">
                              {u.name}
                            </span>
                            {isSelf && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-950/80 text-sky-300 font-medium">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            {u.email}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {u.platformRole === "super_admin" ? (
                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-fuchsia-950/80 text-fuchsia-300 font-medium">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Super Admin
                            </span>
                          ) : (
                            <span className="text-xs px-2.5 py-1 rounded-full bg-[#0d162d] text-slate-300 font-medium">
                              User
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
                              isActive
                                ? "bg-emerald-950/80 text-emerald-300"
                                : "bg-rose-950/80 text-rose-300"
                            }`}
                          >
                            {isActive && <CheckCircle2 className="w-3 h-3" />}
                            {isActive ? "Active" : "Deactivated"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-slate-300 text-xs">
                          {u.ownedWorkspaceCount} owned /{" "}
                          {u.memberWorkspaceCount} total
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-400">
                          {formatShortDate(u.createdAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0d162d] hover:bg-sky-950/70 text-slate-200 text-xs font-semibold transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || isLocked}
                              onClick={() => handleToggleActive(u)}
                              title={
                                isLocked
                                  ? "Protected Super Admin account cannot be deactivated"
                                  : undefined
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                                isActive
                                  ? "bg-amber-950/70 hover:bg-amber-900/70 text-amber-200"
                                  : "bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200"
                              }`}
                            >
                              {isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || isLocked}
                              onClick={() => handleDelete(u)}
                              title={
                                isLocked
                                  ? "Protected Super Admin account cannot be deleted"
                                  : "Delete User"
                              }
                              className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
