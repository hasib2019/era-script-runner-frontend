"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { useTenant } from "@/lib/tenant";
import {
  DIALECTS,
  ENVIRONMENTS,
  Perm,
  type CapabilityProbeResult,
  type ConnectionResponse,
  type ConnectionTestResult,
  type DatabaseDialect,
  type TargetEnvironment,
} from "@/lib/types";

const ENV_STYLES: Record<TargetEnvironment, string> = {
  Development: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  Test: "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200",
  Uat: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  Staging: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  Production: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
};

interface ActionState {
  test?: ConnectionTestResult;
  probe?: CapabilityProbeResult;
}

const EMPTY_FORM = {
  name: "",
  dialect: "Oracle" as DatabaseDialect,
  environment: "Development" as TargetEnvironment,
  host: "",
  port: "1521",
  serviceName: "",
  username: "",
  password: "",
  secretRef: "",
  rawConnectionString: "",
};

export default function ConnectionsPage() {
  const { ready } = useRequireAuth(Perm.ConnectionsRead);
  const { selectedTenant } = useTenant();
  const [connections, setConnections] = useState<ConnectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, ActionState>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setConnections(await api.listConnections(selectedTenant?.id));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [selectedTenant?.id]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    if (!selectedTenant) {
      setFormError("Select a tenant in the top bar first.");
      setSubmitting(false);
      return;
    }
    try {
      await api.registerConnection({
        tenantId: selectedTenant.id,
        name: form.name,
        dialect: form.dialect,
        environment: form.environment,
        host: form.host || null,
        port: form.port ? Number(form.port) : null,
        serviceName: form.serviceName || null,
        username: form.username || null,
        password: form.password || null,
        secretRef: form.secretRef || null,
        rawConnectionString: form.rawConnectionString || null,
      });
      setForm(EMPTY_FORM);
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const runTest = async (id: string) => {
    setBusyId(id);
    try {
      const test = await api.testConnection(id);
      setResults((r) => ({ ...r, [id]: { ...r[id], test } }));
    } finally {
      setBusyId(null);
    }
  };

  const runProbe = async (id: string) => {
    setBusyId(id);
    try {
      const probe = await api.probeConnection(id);
      setResults((r) => ({ ...r, [id]: { ...r[id], probe } }));
      await load(); // capabilities get cached on the connection
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      await api.deleteConnection(id);
      setResults((r) => {
        const next = { ...r };
        delete next[id];
        return next;
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const field =
    <K extends keyof typeof EMPTY_FORM>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Connections</h1>
        <p className="mt-1 text-sm text-muted">
          Register target databases and verify them through the provider abstraction. The password
          is never stored here — only a <code className="font-mono">secretRef</code> into the secret store.
        </p>
      </div>

      {/* Register form */}
      <form
        onSubmit={submit}
        className="grid gap-3 rounded-lg border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Labeled label="Name *">
          <input required value={form.name} onChange={field("name")} className={inputCls} placeholder="CBS-PROD-Oracle" />
        </Labeled>
        <Labeled label="Dialect">
          <select value={form.dialect} onChange={field("dialect")} className={inputCls}>
            {DIALECTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Labeled>
        <Labeled label="Environment">
          <select value={form.environment} onChange={field("environment")} className={inputCls}>
            {ENVIRONMENTS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </Labeled>
        <Labeled label="Host">
          <input value={form.host} onChange={field("host")} className={inputCls} placeholder="db.internal" />
        </Labeled>
        <Labeled label="Port">
          <input value={form.port} onChange={field("port")} className={inputCls} inputMode="numeric" placeholder="1521" />
        </Labeled>
        <Labeled label="Service / DB name">
          <input value={form.serviceName} onChange={field("serviceName")} className={inputCls} placeholder="ORCLPDB1" />
        </Labeled>
        <Labeled label="Username">
          <input value={form.username} onChange={field("username")} className={inputCls} placeholder="app_user" />
        </Labeled>
        <Labeled label="DB password">
          <input type="password" value={form.password} onChange={field("password")} className={inputCls} placeholder="••••••••" />
        </Labeled>
        <Labeled label="Secret ref (or leave blank if password set)">
          <input value={form.secretRef} onChange={field("secretRef")} className={inputCls} placeholder="cbs-prod" />
        </Labeled>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-medium text-muted">
            Connection string (optional — overrides the fields above; may include the password)
            <textarea
              value={form.rawConnectionString}
              onChange={(e) => setForm((f) => ({ ...f, rawConnectionString: e.target.value }))}
              rows={2}
              spellCheck={false}
              className={`mt-1 ${inputCls} font-mono`}
              placeholder="Data Source=192.183.155.12:1535/stlbas;User Id=STLBAS;Password=STLBAS"
            />
          </label>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting || !form.name.trim()}
            className="w-full rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Registering…" : "Register connection"}
          </button>
        </div>
        {formError && (
          <div className="sm:col-span-2 lg:col-span-3 rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
            {formError}
          </div>
        )}
      </form>

      {/* List */}
      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : loadError ? (
        <div className="rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
          {loadError}
        </div>
      ) : connections.length === 0 ? (
        <p className="text-sm text-muted">No connections registered yet.</p>
      ) : (
        <div className="space-y-3">
          {connections.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-surface">
              <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="font-medium">{c.name}</span>
                <span className={`rounded px-2 py-0.5 text-xs font-medium ${ENV_STYLES[c.environment]}`}>
                  {c.environment}
                </span>
                <span className="rounded bg-border px-2 py-0.5 text-xs text-muted">{c.dialect}</span>
                <span className="font-mono text-xs text-muted">
                  {c.host}:{c.port}/{c.serviceName}
                </span>
                {c.probedCapabilities && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">
                    {c.probedCapabilities.serverVersion}
                  </span>
                )}
                <div className="ml-auto flex gap-2">
                  <ActionButton onClick={() => runTest(c.id)} disabled={busyId === c.id}>Test</ActionButton>
                  <ActionButton onClick={() => runProbe(c.id)} disabled={busyId === c.id}>Probe</ActionButton>
                  <ActionButton onClick={() => remove(c.id)} disabled={busyId === c.id} danger>Delete</ActionButton>
                </div>
              </div>

              {(results[c.id]?.test || results[c.id]?.probe) && (
                <div className="space-y-3 border-t border-border px-4 py-3 text-sm">
                  {results[c.id]?.test && <TestPanel result={results[c.id]!.test!} />}
                  {results[c.id]?.probe && <ProbePanel result={results[c.id]!.probe!} />}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded border border-border bg-background px-2 py-1.5 text-sm";

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-muted">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded border px-3 py-1 text-xs font-medium disabled:opacity-40 ${
        danger
          ? "border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950"
          : "border-border hover:bg-border"
      }`}
    >
      {children}
    </button>
  );
}

function TestPanel({ result }: { result: ConnectionTestResult }) {
  return (
    <div>
      <div className="mb-1 font-medium">
        Connectivity test:{" "}
        {result.succeeded ? (
          <span className="text-emerald-600 dark:text-emerald-400">succeeded</span>
        ) : (
          <span className="text-rose-600 dark:text-rose-400">failed</span>
        )}{" "}
        <span className="text-muted">({result.latencyMs} ms)</span>
      </div>
      {result.succeeded ? (
        <div className="text-muted">Server: {result.serverVersion}</div>
      ) : (
        <div className="font-mono text-xs text-rose-600 dark:text-rose-400">
          {result.errorCode}: {result.errorMessage}
        </div>
      )}
    </div>
  );
}

function ProbePanel({ result }: { result: CapabilityProbeResult }) {
  if (!result.succeeded || !result.capabilities) {
    return (
      <div className="font-mono text-xs text-rose-600 dark:text-rose-400">
        Probe failed — {result.errorCode}: {result.errorMessage}
      </div>
    );
  }
  const caps = result.capabilities;
  return (
    <div className="space-y-1">
      <div className="font-medium">Capabilities <span className="text-muted">({result.latencyMs} ms)</span></div>
      <ul className="grid gap-x-6 gap-y-0.5 text-muted sm:grid-cols-2">
        <li>Version: <span className="text-foreground">{caps.serverVersion}</span></li>
        <li>Transactional DDL: <span className="text-foreground">{String(caps.supportsTransactionalDdl)}</span></li>
        <li>Savepoints: <span className="text-foreground">{String(caps.supportsSavepoints)}</span></li>
        <li>Flashback mode: <span className="text-foreground">{caps.flashbackMode}</span></li>
      </ul>
      {caps.notes.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted">
          {caps.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
    </div>
  );
}
