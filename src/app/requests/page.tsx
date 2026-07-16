"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth, useRequireAuth } from "@/lib/auth";
import { useTenant } from "@/lib/tenant";
import { STATUS_STYLE } from "@/lib/styles";
import {
  ASSIGNABLE_ROLES,
  Perm,
  type ConnectionResponse,
  type RequestResponse,
} from "@/lib/types";

export default function RequestsPage() {
  const { ready } = useRequireAuth();
  const { hasPermission } = useAuth();
  const { selectedTenant } = useTenant();

  const [requests, setRequests] = useState<RequestResponse[]>([]);
  const [connections, setConnections] = useState<ConnectionResponse[]>([]);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [runnerRole, setRunnerRole] = useState("Executor");
  const [script, setScript] = useState("UPDATE accounts SET balance = balance + 500 WHERE id = 1;");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = hasPermission(Perm.ScriptsSubmit);
  const canReadConnections = hasPermission(Perm.ConnectionsRead);
  const isManual = selectedTenant?.executionMode === "Manual";

  const load = useCallback(async () => {
    const all = await api.listRequests();
    setRequests(selectedTenant ? all.filter((r) => r.tenantId === selectedTenant.id) : all);
    if (canReadConnections && selectedTenant) {
      const conns = await api.listConnections(selectedTenant.id);
      setConnections(conns);
      setTarget((t) => (conns.some((c) => c.id === t) ? t : conns[0]?.id || ""));
    }
  }, [canReadConnections, selectedTenant]);

  useEffect(() => {
    if (ready) load().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [ready, load]);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant) { setError("Select a tenant in the top bar first."); return; }
    setBusy(true);
    setError(null);
    try {
      await api.submitRequest({
        tenantId: selectedTenant.id,
        title,
        targetConnectionId: target,
        script,
        assignedRunnerRole: isManual ? runnerRole : null,
      });
      setTitle("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Script requests</h1>
        <p className="mt-1 text-sm text-muted">
          {selectedTenant ? (
            <>
              Tenant <span className="font-medium text-foreground">{selectedTenant.name}</span> runs in{" "}
              <span className="font-medium text-foreground">{selectedTenant.executionMode}</span> mode.{" "}
              {isManual
                ? "You assign a runner; that role's user (never you) runs it."
                : "An approver signs off, then an executor runs it."}
            </>
          ) : (
            "Select a tenant in the top bar."
          )}
        </p>
      </div>

      {canSubmit && (
        <form onSubmit={submit} className="card space-y-3 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-muted">Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} required className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm" placeholder="Top up account 1" />
            </label>
            <label className="block text-xs font-medium text-muted">Target database
              <select value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm">
                {connections.length === 0 && <option value="">No connections for this tenant</option>}
                {connections.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.dialect})</option>)}
              </select>
            </label>
          </div>
          {isManual && (
            <label className="block text-xs font-medium text-muted">Assign runner role (a user in this role — not you — will run it)
              <select value={runnerRole} onChange={(e) => setRunnerRole(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm sm:w-64">
                {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          )}
          <textarea value={script} onChange={(e) => setScript(e.target.value)} rows={5} spellCheck={false} className="w-full rounded-lg border border-border bg-background p-3 font-mono text-sm" />
          <button type="submit" disabled={busy || !title || !target} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            {busy ? "Submitting…" : isManual ? "Submit & assign runner" : "Submit for approval"}
          </button>
        </form>
      )}

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{error}</div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Title</th>
              <th className="px-4 py-2.5">Mode</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Risk</th>
              <th className="px-4 py-2.5">Submitter</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">No requests for this tenant yet.</td></tr>
            ) : requests.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0 hover:bg-background">
                <td className="px-4 py-2.5"><Link href={`/requests/${r.id}`} className="font-mono text-primary">{r.code}</Link></td>
                <td className="px-4 py-2.5">{r.title}</td>
                <td className="px-4 py-2.5 text-xs text-muted">{r.executionMode}</td>
                <td className="px-4 py-2.5"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                <td className="px-4 py-2.5 text-xs text-muted">{r.riskTier}</td>
                <td className="px-4 py-2.5 text-xs text-muted">{r.submitterUsername}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
