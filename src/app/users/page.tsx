"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import {
  ASSIGNABLE_ROLES,
  Perm,
  type SystemStatus,
  type UserResponse,
  type UserStatus,
} from "@/lib/types";

const STATUS_STYLE: Record<UserStatus, string> = {
  Active: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  Pending: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  Disabled: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
};

const EMPTY_FORM = { username: "", email: "", displayName: "", externalId: "", role: "Author", activate: true };

export default function UsersPage() {
  const { ready } = useRequireAuth(Perm.UsersManage);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [u, s] = await Promise.all([api.listUsers(), api.systemStatus()]);
    setUsers(u);
    setStatus(s);
  }, []);

  useEffect(() => {
    if (ready) load().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [ready, load]);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createUser({
        username: form.username,
        email: form.email,
        displayName: form.displayName,
        externalId: form.externalId || null,
        roles: [form.role],
        activate: form.activate,
      });
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const activate = async (id: string) => {
    setBusy(true);
    try {
      await api.activateUser(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded border border-border bg-background px-2 py-1.5 text-sm";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Users &amp; roles</h1>
        {status && (
          <p className="mt-1 text-sm text-muted">
            Bootstrap latch:{" "}
            {status.bootstrapLatched ? (
              <span className="font-medium text-rose-500">closed</span>
            ) : (
              <span className="font-medium text-emerald-500">
                open — {status.realUsersRemainingUntilLatch} more activated user(s) will close it
              </span>
            )}{" "}
            · {status.activatedRealUsers} activated real user(s)
          </p>
        )}
      </div>

      <form onSubmit={create} className="grid gap-3 rounded-lg border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-xs font-medium text-muted">Username *
          <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={`mt-1 ${input}`} placeholder="alice" />
        </label>
        <label className="block text-xs font-medium text-muted">Email
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`mt-1 ${input}`} placeholder="alice@erainfotechbd.com" />
        </label>
        <label className="block text-xs font-medium text-muted">Display name
          <input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className={`mt-1 ${input}`} placeholder="Alice Rahman" />
        </label>
        <label className="block text-xs font-medium text-muted">External ID (PeopleHub)
          <input value={form.externalId} onChange={(e) => setForm({ ...form, externalId: e.target.value })} className={`mt-1 ${input}`} placeholder="PH-1001" />
        </label>
        <label className="block text-xs font-medium text-muted">Role
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={`mt-1 ${input}`}>
            {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={form.activate} onChange={(e) => setForm({ ...form, activate: e.target.checked })} />
            Activate now
          </label>
          <button type="submit" disabled={busy || !form.username} className="ml-auto rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {busy ? "Saving…" : "Onboard"}
          </button>
        </div>
        {error && (
          <div className="sm:col-span-2 lg:col-span-3 rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
            {error}
          </div>
        )}
      </form>

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2">User</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Roles</th>
              <th className="px-4 py-2">Last login</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-border last:border-0">
                <td className="px-4 py-2">
                  <div className="font-medium">{u.displayName || u.username}</div>
                  <div className="text-xs text-muted">
                    {u.username}
                    {u.isBootstrap && <span className="ml-1 text-amber-600 dark:text-amber-400">bootstrap</span>}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[u.status]}`}>{u.status}</span>
                </td>
                <td className="px-4 py-2 text-xs text-muted">{u.roles.map((r) => r.roleCode).join(", ") || "—"}</td>
                <td className="px-4 py-2 text-xs text-muted">
                  {u.lastLoginUtc ? new Date(u.lastLoginUtc).toLocaleString() : "—"}
                </td>
                <td className="px-4 py-2 text-right">
                  {u.status === "Pending" && (
                    <button onClick={() => activate(u.id)} disabled={busy} className="rounded border border-border px-3 py-1 text-xs font-medium hover:bg-border">
                      Activate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
