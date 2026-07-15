"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import {
  DIALECTS,
  Perm,
  type DatabaseDialect,
  type RiskSeverity,
  type RiskTier,
  type ScriptAnalysis,
  type SqlStatementKind,
} from "@/lib/types";

const SAMPLE = `-- Mixed risk sample
UPDATE accounts SET balance = balance + 100 WHERE id = 42;
DELETE FROM sessions;
DROP TABLE temp_import;`;

const TIER_STYLE: Record<RiskTier, string> = {
  None: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  Low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  Medium: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  High: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  Critical: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
};

const SEVERITY_STYLE: Record<RiskSeverity, string> = {
  Info: "text-slate-500",
  Low: "text-emerald-600 dark:text-emerald-400",
  Medium: "text-amber-600 dark:text-amber-400",
  High: "text-orange-600 dark:text-orange-400",
  Critical: "text-rose-600 dark:text-rose-400",
};

const KIND_LABEL: Record<SqlStatementKind, string> = {
  Unknown: "Unknown",
  Query: "SELECT",
  Dml: "DML",
  Ddl: "DDL",
  Dcl: "DCL",
  Tcl: "TCL",
  PlSqlBlock: "PL/SQL",
};

export default function AnalyzePage() {
  const { ready } = useRequireAuth(Perm.ScriptsAuthor);
  const [dialect, setDialect] = useState<DatabaseDialect>("Oracle");
  const [script, setScript] = useState(SAMPLE);
  const [result, setResult] = useState<ScriptAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  const analyze = async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await api.analyze(dialect, script));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Analyze a script</h1>
        <p className="mt-1 text-sm text-muted">
          Advisory static analysis — classifies statements and flags risky patterns. It cannot see
          dynamically-built SQL, so it never replaces the database privilege box.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm">
          Dialect{" "}
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as DatabaseDialect)}
            className="ml-1 rounded border border-border bg-surface px-2 py-1"
          >
            {DIALECTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <button
          onClick={analyze}
          disabled={busy || !script.trim()}
          className="rounded bg-primary px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "Analyzing…" : "Analyze"}
        </button>
        {result && (
          <span className={`rounded px-2 py-1 text-xs font-semibold ${TIER_STYLE[result.overallRisk]}`}>
            Overall risk: {result.overallRisk}
          </span>
        )}
      </div>

      <textarea
        value={script}
        onChange={(e) => setScript(e.target.value)}
        spellCheck={false}
        rows={12}
        className="w-full rounded-lg border border-border bg-surface p-4 font-mono text-sm"
        placeholder="Paste SQL / PL-SQL here…"
      />

      {error && (
        <div className="rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-4 text-sm text-muted">
            <span>{result.statementCount} statement(s)</span>
            <span className="font-mono text-xs">hash {result.contentHash.slice(0, 16)}…</span>
          </div>

          {result.flags.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-border bg-surface p-4 text-sm">
              {result.flags.map((f, i) => (
                <li key={i}>
                  <span className={`font-medium ${SEVERITY_STYLE[f.severity]}`}>[{f.severity}]</span>{" "}
                  {f.message}
                </li>
              ))}
            </ul>
          )}

          <ol className="space-y-3">
            {result.statements.map((s) => (
              <li key={s.index} className="overflow-hidden rounded-lg border border-border bg-surface">
                <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs">
                  <span className="font-medium text-muted">#{s.index + 1}</span>
                  <span className="rounded bg-border px-1.5 py-0.5 font-medium">{KIND_LABEL[s.kind]}</span>
                  {s.flags.map((f, i) => (
                    <span key={i} className={`font-medium ${SEVERITY_STYLE[f.severity]}`} title={f.message}>
                      {f.code}
                    </span>
                  ))}
                </div>
                <pre className="overflow-x-auto p-3 font-mono text-sm whitespace-pre-wrap">{s.preview}</pre>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
