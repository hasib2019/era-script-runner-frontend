"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import { Perm, type AudExecution, type AudRowChange, type ExecutionDetail } from "@/lib/types";

const OP_STYLE: Record<string, string> = {
  Insert: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  Update: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  Delete: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
};

const fmt = (v: unknown) =>
  v === null || v === undefined ? "∅" : typeof v === "string" ? v : JSON.stringify(v);

export default function AuditPage() {
  const { ready } = useRequireAuth(Perm.AuditRead);
  const [executions, setExecutions] = useState<AudExecution[]>([]);
  const [detail, setDetail] = useState<ExecutionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(async (id: string) => {
    setError(null);
    try {
      setDetail(await api.getExecution(id));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    api
      .listExecutions()
      .then((list) => {
        setExecutions(list);
        const exec = new URLSearchParams(window.location.search).get("exec");
        if (exec) open(exec);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [ready, open]);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Audit</h1>
        <p className="mt-1 text-sm text-muted">
          Every execution with its captured before/after row images and the executed script blob.
        </p>
      </div>

      {error && (
        <div className="rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{error}</div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2">When</th>
              <th className="px-4 py-2">Target</th>
              <th className="px-4 py-2">By</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Rows / captured</th>
              <th className="px-4 py-2">Fidelity</th>
            </tr>
          </thead>
          <tbody>
            {executions.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">No executions yet.</td></tr>
            ) : executions.map((e) => (
              <tr key={e.id} onClick={() => open(e.id)} className={`cursor-pointer border-b border-border last:border-0 hover:bg-background ${detail?.execution.id === e.id ? "bg-background" : ""}`}>
                <td className="px-4 py-2 text-xs text-muted">{new Date(e.startedUtc).toLocaleString()}</td>
                <td className="px-4 py-2">{e.connectionName}</td>
                <td className="px-4 py-2 text-xs text-muted">{e.executedByUsername}</td>
                <td className="px-4 py-2">
                  <span className={e.status === "Success" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>{e.status}</span>
                </td>
                <td className="px-4 py-2 text-xs text-muted">{e.rowsAffected} / {e.rowChangesCaptured}</td>
                <td className="px-4 py-2 text-xs text-muted">{e.fidelityTier}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="space-y-4 rounded-lg border border-border bg-surface p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">Execution detail</h2>
            <span className="text-xs text-muted">{detail.execution.rowChangesCaptured} row change(s) · {detail.execution.durationMs} ms</span>
          </div>

          {detail.execution.error && (
            <div className="rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{detail.execution.error}</div>
          )}

          {detail.rowChanges.length === 0 ? (
            <p className="text-sm text-muted">No per-row changes captured.</p>
          ) : (
            <div className="space-y-3">
              {detail.rowChanges.map((c) => <RowChangeCard key={c.id} change={c} />)}
            </div>
          )}

          {detail.script && (
            <div>
              <div className="mb-1 text-xs font-medium text-muted">Executed script (blob)</div>
              <pre className="overflow-x-auto rounded border border-border bg-background p-3 font-mono text-xs whitespace-pre-wrap">{detail.script.scriptText}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RowChangeCard({ change }: { change: AudRowChange }) {
  const cols = Array.from(
    new Set([...Object.keys(change.oldValues ?? {}), ...Object.keys(change.newValues ?? {})]),
  );
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex items-center gap-2 border-b border-border bg-background px-3 py-1.5 text-xs">
        <span className="font-mono">{change.tableName}</span>
        <span className={`rounded px-1.5 py-0.5 font-medium ${OP_STYLE[change.operation]}`}>{change.operation}</span>
        <span className="text-muted">row {change.rowKey}</span>
        {change.changedColumns.length > 0 && (
          <span className="text-muted">· changed: {change.changedColumns.join(", ")}</span>
        )}
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr><th className="px-3 py-1">Column</th><th className="px-3 py-1">Old</th><th className="px-3 py-1">New</th></tr>
        </thead>
        <tbody>
          {cols.map((col) => {
            const changed = change.changedColumns.includes(col);
            return (
              <tr key={col} className={changed ? "bg-amber-50 dark:bg-amber-950/40" : ""}>
                <td className="px-3 py-1 font-mono text-xs">{col}</td>
                <td className="px-3 py-1 font-mono text-xs">{fmt(change.oldValues?.[col])}</td>
                <td className="px-3 py-1 font-mono text-xs">{fmt(change.newValues?.[col])}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
