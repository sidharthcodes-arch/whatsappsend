import { ShieldAlert, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";

export default function AdminSettingsPage({ settings, loading, onSave }) {
  const [allowPublicSignup, setAllowPublicSignup] = useState(
    settings?.allowPublicSignup !== false,
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    Boolean(settings?.maintenanceMode),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAllowPublicSignup(settings?.allowPublicSignup !== false);
    setMaintenanceMode(Boolean(settings?.maintenanceMode));
  }, [settings]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ allowPublicSignup, maintenanceMode });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <form
        onSubmit={handleSubmit}
        className="glass-card rounded-2xl p-6 space-y-5"
      >
        <div>
          <h3 className="text-lg font-semibold text-white">
            Platform Global Controls
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Control public registration and platform-wide maintenance access.
          </p>
        </div>

        <label className="soft-tile rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-950/70 text-cyan-300 shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                Allow Public Signup
              </div>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                When turned off, new users cannot register on the login page
                (existing users and Super Admins can still sign in).
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={allowPublicSignup}
            onChange={(e) => setAllowPublicSignup(e.target.checked)}
            className="mt-1 h-5 w-5 accent-cyan-500 rounded cursor-pointer shrink-0"
          />
        </label>

        <label className="soft-tile rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-950/70 text-amber-300 shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                Maintenance Mode
              </div>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Temporarily blocks standard users from logging in or calling
                workspace APIs. Super Admins retain full access to manage the
                platform and turn maintenance off.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="mt-1 h-5 w-5 accent-amber-500 rounded cursor-pointer shrink-0"
          />
        </label>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="submit"
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-fuchsia-600 hover:from-cyan-500 hover:to-fuchsia-500 text-white text-sm font-semibold shadow-md transition disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Global Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
