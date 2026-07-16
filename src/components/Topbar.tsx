"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useTenant } from "@/lib/tenant";
import HealthBadge from "./HealthBadge";

export default function Topbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { tenants, selectedTenant, setSelectedTenantId } = useTenant();

  return (
    <header className="sticky top-0 z-10 flex items-center gap-4 border-b border-border bg-surface/80 px-6 py-3 backdrop-blur">
      {/* Tenant selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted">Tenant</span>
        <select
          value={selectedTenant?.id ?? ""}
          onChange={(e) => setSelectedTenantId(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium"
        >
          {tenants.length === 0 && <option value="">—</option>}
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        {selectedTenant && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              selectedTenant.executionMode === "Workflow"
                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200"
                : "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200"
            }`}
          >
            {selectedTenant.executionMode} mode
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-4">
        <HealthBadge />
        {user && (
          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{user.displayName}</div>
              <div className="text-[10px] text-muted">{user.roles.join(", ") || "no roles"}</div>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-xs font-semibold text-white">
              {user.displayName.slice(0, 2).toUpperCase()}
            </span>
            <button
              onClick={() => { logout(); router.replace("/login"); }}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-background"
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
