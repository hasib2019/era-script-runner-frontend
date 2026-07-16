"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Perm } from "@/lib/types";

type IconName =
  | "dashboard" | "requests" | "audit" | "connections" | "analyze" | "users" | "tenants";

function Icon({ name }: { name: IconName }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "dashboard":
      return <svg {...common}><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>;
    case "requests":
      return <svg {...common}><path d="M8 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2" /><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M9 12l2 2 4-4" /></svg>;
    case "audit":
      return <svg {...common}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg>;
    case "connections":
      return <svg {...common}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></svg>;
    case "analyze":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>;
    case "users":
      return <svg {...common}><circle cx="9" cy="8" r="3.5" /><path d="M3 20a6 6 0 0 1 12 0" /><path d="M16 4a3.5 3.5 0 0 1 0 7" /><path d="M18 20a6 6 0 0 0-3-5" /></svg>;
    case "tenants":
      return <svg {...common}><path d="M3 21h18" /><path d="M5 21V7l7-4 7 4v14" /><path d="M9 9h2M9 13h2M13 9h2M13 13h2" /></svg>;
  }
}

const GROUPS: { heading: string; links: { href: string; label: string; icon: IconName; perm: string | null }[] }[] = [
  {
    heading: "Overview",
    links: [
      { href: "/", label: "Dashboard", icon: "dashboard", perm: null },
      { href: "/requests", label: "Requests", icon: "requests", perm: null },
      { href: "/audit", label: "Audit", icon: "audit", perm: Perm.AuditRead },
    ],
  },
  {
    heading: "Author",
    links: [
      { href: "/analyze", label: "Analyze", icon: "analyze", perm: Perm.ScriptsAuthor },
      { href: "/connections", label: "Connections", icon: "connections", perm: Perm.ConnectionsRead },
      { href: "/capabilities", label: "Engines", icon: "connections", perm: null },
    ],
  },
  {
    heading: "Administration",
    links: [
      { href: "/users", label: "Users", icon: "users", perm: Perm.UsersManage },
      { href: "/tenants", label: "Tenants", icon: "tenants", perm: null },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { hasPermission } = useAuth();

  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-sidebar text-sidebar-fg md:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-sm font-bold text-white">ERA</span>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">Script Runner</div>
          <div className="text-[10px] text-sidebar-muted">Database change control</div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 px-3 py-4">
        {GROUPS.map((group) => {
          const links = group.links.filter((l) => !l.perm || hasPermission(l.perm));
          if (links.length === 0) return null;
          return (
            <div key={group.heading}>
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">{group.heading}</div>
              <div className="space-y-0.5">
                {links.map((link) => {
                  const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active ? "bg-primary text-white" : "text-sidebar-fg hover:bg-sidebar-2 hover:text-white"
                      }`}
                    >
                      <Icon name={link.icon} />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="px-5 py-4 text-[10px] text-sidebar-muted">Phase 2 · multi-tenant</div>
    </aside>
  );
}
