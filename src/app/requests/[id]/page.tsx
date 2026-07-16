"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth, useRequireAuth } from "@/lib/auth";
import { RISK_STYLE, STATUS_STYLE } from "@/lib/styles";
import { Perm, type AudExecution, type DryRunOutcome, type RequestResponse } from "@/lib/types";

export default function RequestDetailPage() {
  const { ready } = useRequireAuth();
  const { user, hasPermission } = useAuth();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [request, setRequest] = useState<RequestResponse | null>(null);
  const [execution, setExecution] = useState<AudExecution | null>(null);
  const [dryRun, setDryRun] = useState<DryRunOutcome | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setRequest(await api.getRequest(id));
  }, [id]);

  useEffect(() => {
    if (ready) load().catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [ready, load]);

  if (!ready || !request) return <p className="text-sm text-muted">Loading…</p>;

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const isSubmitter = user?.id === request.submitterId;
  const isWorkflow = request.executionMode === "Workflow";
  const canApprove = isWorkflow && hasPermission(Perm.ScriptsApprove) && request.status === "Submitted" && !isSubmitter;
  const canExecute = isWorkflow && hasPermission(Perm.ScriptsExecute) && request.status === "Approved";
  const canRunManual = !isWorkflow && request.status === "Submitted" && !isSubmitter;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/requests" className="text-sm text-primary">← All requests</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="font-mono text-muted">{request.code}</span>
          <h1 className="text-xl font-semibold">{request.title}</h1>
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[request.status]}`}>{request.status}</span>
          <span className={`rounded px-2 py-0.5 text-xs font-medium ${RISK_STYLE[request.riskTier]}`}>risk: {request.riskTier}</span>
        </div>
        <p className="mt-2 text-xs text-muted">
          v{request.version} · {request.dialect} · {request.executionMode} mode · submitted by {request.submitterUsername}
          {isWorkflow && <> · <span className="font-medium text-foreground">{request.receivedApprovals}/{request.requiredApprovals} approvals</span></>}
          {!isWorkflow && request.assignedRunnerRole && <> · runner role: {request.assignedRunnerRole}</>}
          {request.approverUsername && <> · {isWorkflow ? "approved by" : "run by"} {request.approverUsername}</>}
          {" · "}hash {request.contentHash.slice(0, 16)}…
        </p>
      </div>

      <pre className="overflow-x-auto rounded-lg border border-border bg-surface p-4 font-mono text-sm whitespace-pre-wrap">{request.script}</pre>

      {error && (
        <div className="rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{error}</div>
      )}

      {(canApprove || canExecute || canRunManual) && (
        <div className="card space-y-3 p-5">
          {canApprove && (
            <>
              <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comment (optional)" className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm" />
              <div className="flex gap-2">
                <button disabled={busy} onClick={() => act(() => api.approveRequest(id, request.contentHash, comment))} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Approve</button>
                <button disabled={busy} onClick={() => act(() => api.rejectRequest(id, comment))} className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:hover:bg-rose-950">Reject</button>
              </div>
              <button disabled={busy} onClick={() => act(async () => { setDryRun(await api.dryRunRequest(id)); })} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-background disabled:opacity-50">
                {busy ? "Running…" : "Dry-run preview (no commit)"}
              </button>
            </>
          )}
          {canExecute && (
            <button
              disabled={busy}
              onClick={() => act(async () => { setExecution(await api.executeRequest(id)); })}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? "Executing…" : "Execute against target"}
            </button>
          )}
          {canRunManual && (
            <>
              <p className="text-xs text-muted">Manual mode — if you are the assigned runner, run it directly.</p>
              <button
                disabled={busy}
                onClick={() => act(async () => { setExecution(await api.executeRequest(id)); })}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {busy ? "Running…" : "Run this script"}
              </button>
            </>
          )}
        </div>
      )}

      {isSubmitter && request.status === "Submitted" && (
        <p className="text-xs text-muted">You submitted this request, so you cannot approve or run it yourself (separation of duties).</p>
      )}

      {dryRun && (
        <div className="card p-5 text-sm">
          <div className="mb-2 font-medium">Dry-run preview <span className="text-muted">— {dryRun.fidelityTier}</span></div>
          {dryRun.error ? (
            <div className="font-mono text-xs text-rose-600 dark:text-rose-400">{dryRun.error}</div>
          ) : (
            <>
              <p className="text-muted">{dryRun.rowsAffected} row(s) would change · {dryRun.rowChanges.length} captured — rolled back, nothing committed.</p>
              {dryRun.rowChanges.slice(0, 20).map((c, i) => (
                <div key={i} className="mt-1 font-mono text-xs">
                  {c.tableName} · {c.operation} · [{c.rowKey}]
                  {c.changedColumns.length > 0 && <> · changed: {c.changedColumns.join(", ")}</>}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {(execution || request.executionId) && (
        <div className="rounded-lg border border-border bg-surface p-5 text-sm">
          <div className="mb-1 font-medium">Execution</div>
          {execution ? (
            <p className="text-muted">
              {execution.status} · {execution.rowsAffected} row(s) affected · {execution.rowChangesCaptured} captured ·{" "}
              <span className="font-mono text-xs">{execution.fidelityTier}</span>
            </p>
          ) : (
            <p className="text-muted">This request has been executed.</p>
          )}
          {(execution?.id || request.executionId) && (
            <Link href={`/audit?exec=${execution?.id ?? request.executionId}`} className="mt-2 inline-block text-primary">
              View before/after audit →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
