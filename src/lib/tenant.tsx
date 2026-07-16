"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "./api";
import { useAuth } from "./auth";
import type { Tenant } from "./types";

const SELECTED_KEY = "era_tenant";

interface TenantContextValue {
  tenants: Tenant[];
  selectedTenant: Tenant | null;
  setSelectedTenantId: (id: string) => void;
  refresh: () => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const list = await api.listTenants().catch(() => []);
    setTenants(list);
    setSelectedId((current) => {
      const stored = typeof window !== "undefined" ? localStorage.getItem(SELECTED_KEY) : null;
      const pick = current || stored || list[0]?.id || null;
      return list.some((t) => t.id === pick) ? pick : list[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    if (user) refresh();
    else {
      setTenants([]);
      setSelectedId(null);
    }
  }, [user, refresh]);

  const setSelectedTenantId = useCallback((id: string) => {
    setSelectedId(id);
    localStorage.setItem(SELECTED_KEY, id);
  }, []);

  const selectedTenant = useMemo(
    () => tenants.find((t) => t.id === selectedId) ?? null,
    [tenants, selectedId],
  );

  const value = useMemo(
    () => ({ tenants, selectedTenant, setSelectedTenantId, refresh }),
    [tenants, selectedTenant, setSelectedTenantId, refresh],
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error("useTenant must be used within a TenantProvider");
  return ctx;
}
