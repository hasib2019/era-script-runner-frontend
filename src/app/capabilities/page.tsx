"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { DialectDescriptor } from "@/lib/types";

function Yes() {
  return <span className="text-emerald-600 dark:text-emerald-400">yes</span>;
}
function No() {
  return <span className="text-muted">no</span>;
}

export default function CapabilitiesPage() {
  const { ready } = useRequireAuth();
  const [rows, setRows] = useState<DialectDescriptor[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready) api.capabilities().then(setRows).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [ready]);

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Engine capabilities</h1>
        <p className="mt-1 text-sm text-muted">
          Per-engine capability &amp; fidelity matrix — honest about where before/after capture is full
          vs statement-only. Adding an engine is a new provider behind the same abstraction.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300">{error}</div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5">Engine</th>
              <th className="px-4 py-2.5">Execute</th>
              <th className="px-4 py-2.5">Transactional DDL</th>
              <th className="px-4 py-2.5">Row capture</th>
              <th className="px-4 py-2.5">Row key</th>
              <th className="px-4 py-2.5">Capture fidelity</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.dialect} className="border-b border-border last:border-0">
                <td className="px-4 py-2.5 font-medium">{d.dialect}</td>
                <td className="px-4 py-2.5">{d.supportsExecution ? <Yes /> : <No />}</td>
                <td className="px-4 py-2.5">{d.supportsTransactionalDdl ? <Yes /> : <No />}</td>
                <td className="px-4 py-2.5">{d.supportsRowKeyCapture ? <Yes /> : <No />}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-muted">{d.rowKeyMechanism}</td>
                <td className="px-4 py-2.5 text-xs text-muted">{d.captureFidelity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
