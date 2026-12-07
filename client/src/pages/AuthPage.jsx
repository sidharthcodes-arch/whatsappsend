import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const { login, register, enterPreviewMode, health } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password, workspaceName);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#070512] relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(124,58,237,0.22), transparent 45%), radial-gradient(circle at 80% 80%, rgba(79,70,229,0.18), transparent 45%)",
        }}
      />

      <div className="relative w-full max-w-md glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <img
            src="/logo.png"
            alt="Bigri Batta"
            className="h-12 w-auto object-contain"
          />
          <p className="text-xs text-slate-400">
            Multi-workspace lead outreach, social separation &amp; CRM
          </p>
        </div>

        <div className="grid grid-cols-2 bg-[#090714] border border-violet-950/80 rounded-xl p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`py-2 rounded-lg transition ${
              mode === "login"
                ? "bg-violet-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`py-2 rounded-lg transition ${
              mode === "register"
                ? "bg-violet-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Siddharth"
                  className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Initial Workspace Name
                </label>
                <input
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Bigri Batta Outreach"
                  className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#090714] border border-violet-900/60 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          {error && (
            <div className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/50 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !health.dbConnected}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition shadow-lg shadow-violet-950/60"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Workspace Account"}
          </button>
        </form>

        <div className="pt-3 border-t border-violet-950/70 space-y-2.5 text-center">
          {!health.dbConnected && (
            <p className="text-[11px] text-amber-300/90">
              Backend database is not connected yet (`MONGODB_URI` not set). You
              can preview the full UI locally right now:
            </p>
          )}
          <button
            type="button"
            onClick={enterPreviewMode}
            className="w-full py-2 rounded-xl bg-[#130f26] hover:bg-violet-950/60 border border-violet-800/60 text-violet-200 text-xs font-semibold transition"
          >
            Enter Local Preview Mode (No DB Required)
          </button>
        </div>
      </div>
    </div>
  );
}
