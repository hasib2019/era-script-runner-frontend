"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { SystemStatus } from "@/lib/types";

const FEATURES = [
  { title: "Multi-tenant", body: "Each tenant carries its own database connections." },
  { title: "Approval or manual", body: "Admin-configurable — workflow sign-off or an assigned runner." },
  { title: "Before / after audit", body: "Every executed row change is captured and preserved." },
  { title: "Separation of duties", body: "Whoever writes a script can never run it themselves." },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [breakGlass, setBreakGlass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => { if (user) router.replace("/"); }, [user, router]);
  useEffect(() => { api.systemStatus().then(setStatus).catch(() => setStatus(null)); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username, password, breakGlass);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const showBreakGlass = status?.bootstrapLatched === true;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-[#0f172a] p-12 text-slate-200 lg:flex lg:flex-col">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{ background: "radial-gradient(1000px 500px at 10% -10%, #4338ca55, transparent), radial-gradient(800px 500px at 90% 110%, #0ea5e955, transparent)" }}
        />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-lg font-bold text-white">ERA</span>
          <div>
            <div className="text-lg font-semibold text-white">Script Runner</div>
            <div className="text-xs text-slate-400">Database change control</div>
          </div>
        </div>

        <div className="relative mt-auto">
          <h1 className="text-3xl font-semibold leading-tight text-white">
            Run database scripts<br />with control and a full audit trail.
          </h1>
          <p className="mt-3 max-w-md text-sm text-slate-400">
            Author or upload a script, route it through approval or an assigned runner, then execute
            against any registered database — with before/after capture.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-sm font-medium text-white">{f.title}</div>
                <div className="mt-1 text-xs text-slate-400">{f.body}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-10 text-xs text-slate-500">ERA Infotech · Oracle 19c primary · any database</div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-sm font-bold text-white">ERA</span>
            <span className="font-semibold">Script Runner</span>
          </div>

          <h2 className="text-2xl font-semibold">Welcome back</h2>
          <p className="mt-1 text-sm text-muted">Sign in to continue. Validated against PeopleHub in production.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="text-xs font-medium text-muted">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="alice"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                placeholder="••••••••"
              />
            </div>

            {showBreakGlass && (
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" checked={breakGlass} onChange={(e) => setBreakGlass(e.target.checked)} />
                Break-glass bootstrap login (audited recovery)
              </label>
            )}

            {error && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !username || !password}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-6 rounded-lg border border-border bg-surface p-4 text-xs text-muted">
            <div className="mb-1 font-medium text-foreground">Local dev accounts</div>
            {status && (
              <p className="mb-2">
                Bootstrap latch:{" "}
                {status.bootstrapLatched ? (
                  <span className="text-rose-500">closed</span>
                ) : (
                  <span className="text-emerald-500">open ({status.realUsersRemainingUntilLatch} until it closes)</span>
                )}
              </p>
            )}
            <p><code className="font-mono">bootstrap / bootstrap-admin</code> — seeds the system</p>
            <p><code className="font-mono">alice / alice</code>, <code className="font-mono">bob / bob</code>, <code className="font-mono">carol / carol</code> — onboard first</p>
          </div>
        </div>
      </div>
    </div>
  );
}
