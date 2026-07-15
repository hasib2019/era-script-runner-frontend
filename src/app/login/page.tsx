"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { SystemStatus } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [breakGlass, setBreakGlass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);

  useEffect(() => {
    api.systemStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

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

  return (
    <div className="mx-auto mt-6 max-w-md">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        Validated against PeopleHub in production; the Dev identity provider is used locally.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-lg border border-border bg-surface p-6">
        <label className="block text-sm">
          <span className="text-muted">Username</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
            className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
            placeholder="alice"
          />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded border border-border bg-background px-3 py-2"
          />
        </label>

        {status?.bootstrapLatched === false && status.activatedRealUsers < 2 && (
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={breakGlass} onChange={(e) => setBreakGlass(e.target.checked)} />
            Break-glass (bootstrap recovery)
          </label>
        )}
        {status?.bootstrapLatched && (
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={breakGlass} onChange={(e) => setBreakGlass(e.target.checked)} />
            Break-glass bootstrap login (audited recovery)
          </label>
        )}

        {error && (
          <div className="rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !username || !password}
          className="w-full rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-4 rounded-lg border border-border bg-surface p-4 text-xs text-muted">
        <div className="mb-1 font-medium text-foreground">Local dev accounts</div>
        {status && (
          <p className="mb-2">
            Bootstrap latch:{" "}
            {status.bootstrapLatched ? (
              <span className="text-rose-500">closed</span>
            ) : (
              <span className="text-emerald-500">
                open ({status.realUsersRemainingUntilLatch} real user(s) until it closes)
              </span>
            )}
          </p>
        )}
        <ul className="space-y-0.5">
          <li>
            <code className="font-mono">bootstrap / bootstrap-admin</code> — seeds the system (until 2 users)
          </li>
          <li><code className="font-mono">alice / alice</code>, <code className="font-mono">bob / bob</code>, <code className="font-mono">carol / carol</code> — onboard them first</li>
        </ul>
      </div>
    </div>
  );
}
