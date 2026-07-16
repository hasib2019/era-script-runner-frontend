"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth, useRequireAuth } from "@/lib/auth";
import { useTenant } from "@/lib/tenant";
import { DIALECTS, Perm, type DatabaseDialect, type ExecutionMode } from "@/lib/types";

const DEFAULT_PORT: Record<string, string> = {
  Oracle: "1521",
  PostgreSql: "5432",
  SqlServer: "1433",
  MySql: "3306",
  Sqlite: "",
};

export default function TenantsPage() {
  const { ready } = useRequireAuth();
  const { hasPermission } = useAuth();
  const { tenants, refresh } = useTenant();

  // Tenant fields
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [mode, setMode] = useState<ExecutionMode>("Workflow");

  // Optional inline database connection (structured fields)
  const [addConn, setAddConn] = useState(true);
  const [connName, setConnName] = useState("");
  const [connDialect, setConnDialect] = useState<DatabaseDialect>("Oracle");
  const [connHost, setConnHost] = useState("");
  const [connPort, setConnPort] = useState("1521");
  const [connService, setConnService] = useState("");
  const [connUser, setConnUser] = useState("");
  const [connPass, setConnPass] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canAdmin = hasPermission(Perm.SystemAdmin);
  const canManageConn = hasPermission(Perm.ConnectionsManage);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const onDialectChange = (d: DatabaseDialect) => {
    setConnDialect(d);
    setConnPort(DEFAULT_PORT[d] ?? "");
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const tenant = await api.createTenant(code, name, mode);
      if (addConn && canManageConn && connName.trim() && connHost.trim() && connService.trim()) {
        await api.registerConnection({
          tenantId: tenant.id,
          name: connName.trim(),
          dialect: connDialect,
          environment: "Production",
          host: connHost.trim(),
          port: connPort ? Number(connPort) : null,
          serviceName: connService.trim(),
          username: connUser.trim() || null,
          password: connPass || null,
        });
      }
      setCode(""); setName(""); setConnName(""); setConnHost(""); setConnService(""); setConnUser(""); setConnPass("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const setTenantMode = async (id: string, m: ExecutionMode) => {
    setError(null);
    try {
      await api.setTenantExecutionMode(id, m);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const input = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
  const serviceLabel = connDialect === "Oracle" ? "Service name" : "Database";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Tenants</h1>
        <p className="mt-1 text-sm text-muted">
          Each tenant owns its database connections. When you add a tenant you can enter its database
          connection here. Execution mode decides workflow (approval) vs manual (assigned runner).
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{error}</div>
      )}

      {canAdmin && (
        <form onSubmit={create} className="card space-y-5 p-6">
          <div>
            <div className="text-sm font-semibold">New tenant</div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-medium text-muted">Code
                <input value={code} onChange={(e) => setCode(e.target.value)} required className={input} placeholder="BASIA" />
              </label>
              <label className="block text-xs font-medium text-muted">Name
                <input value={name} onChange={(e) => setName(e.target.value)} required className={input} placeholder="Bank Asia" />
              </label>
              <label className="block text-xs font-medium text-muted">Execution mode
                <select value={mode} onChange={(e) => setMode(e.target.value as ExecutionMode)} className={input}>
                  <option value="Workflow">Workflow (approval)</option>
                  <option value="Manual">Manual (assigned runner)</option>
                </select>
              </label>
            </div>
          </div>

          {canManageConn && (
            <div className="border-t border-border pt-4">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={addConn} onChange={(e) => setAddConn(e.target.checked)} />
                Database connection (optional)
              </label>

              {addConn && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block text-xs font-medium text-muted">Connection name
                    <input value={connName} onChange={(e) => setConnName(e.target.value)} className={input} placeholder="BANK-ASIA-ORA" />
                  </label>
                  <label className="block text-xs font-medium text-muted">Engine
                    <select value={connDialect} onChange={(e) => onDialectChange(e.target.value as DatabaseDialect)} className={input}>
                      {DIALECTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-muted">Host
                    <input value={connHost} onChange={(e) => setConnHost(e.target.value)} className={input} placeholder="192.183.155.12" />
                  </label>
                  <label className="block text-xs font-medium text-muted">Port
                    <input value={connPort} onChange={(e) => setConnPort(e.target.value)} inputMode="numeric" className={input} placeholder="1535" />
                  </label>
                  <label className="block text-xs font-medium text-muted">{serviceLabel}
                    <input value={connService} onChange={(e) => setConnService(e.target.value)} className={input} placeholder="stlbas" />
                  </label>
                  <label className="block text-xs font-medium text-muted">DB user
                    <input value={connUser} onChange={(e) => setConnUser(e.target.value)} className={input} placeholder="STLBAS" />
                  </label>
                  <label className="block text-xs font-medium text-muted">DB password
                    <input type="password" value={connPass} onChange={(e) => setConnPass(e.target.value)} className={input} placeholder="••••••••" />
                  </label>
                  <p className="text-xs text-muted sm:col-span-2 lg:col-span-3">
                    The password is stored with the connection. To keep it out of the database instead, leave it blank
                    and set a Secret Ref on the Connections page (password lives in the server&apos;s <code className="font-mono">.env</code>).
                  </p>
                </div>
              )}
            </div>
          )}

          <button type="submit" disabled={busy || !code || !name} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            {busy ? "Creating…" : "Create tenant"}
          </button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tenants.map((t) => (
          <div key={t.id} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">{t.name}</div>
                <div className="text-xs text-muted">{t.code}</div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.executionMode === "Workflow" ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200" : "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200"}`}>
                {t.executionMode}
              </span>
            </div>
            {canAdmin && (
              <div className="mt-4 flex gap-2">
                {(["Workflow", "Manual"] as ExecutionMode[]).map((m) => (
                  <button key={m} onClick={() => setTenantMode(t.id, m)} disabled={t.executionMode === m}
                    className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium ${t.executionMode === m ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-background"}`}>
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {tenants.length === 0 && <p className="text-sm text-muted">No tenants yet.</p>}
      </div>
    </div>
  );
}
