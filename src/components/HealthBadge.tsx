"use client";

import { useEffect, useState } from "react";
import { api, API_BASE } from "@/lib/api";

type Status = "checking" | "up" | "down";

/** Small live indicator of backend reachability, polled every 10s. */
export default function HealthBadge() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let active = true;
    const check = async () => {
      const ok = await api.health().catch(() => false);
      if (active) setStatus(ok ? "up" : "down");
    };
    check();
    const timer = setInterval(check, 10_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const color =
    status === "up"
      ? "bg-emerald-500"
      : status === "down"
        ? "bg-rose-500"
        : "bg-amber-400";
  const label =
    status === "up" ? "API online" : status === "down" ? "API offline" : "…";

  return (
    <span
      className="inline-flex items-center gap-2 text-xs text-muted"
      title={API_BASE}
    >
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}
