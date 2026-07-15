"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import HealthBadge from "./HealthBadge";
import { useAuth } from "@/lib/auth";
import { Perm } from "@/lib/types";

const LINKS = [
  { href: "/", label: "Dashboard", perm: null },
  { href: "/connections", label: "Connections", perm: Perm.ConnectionsRead },
  { href: "/analyze", label: "Analyze", perm: Perm.ScriptsAuthor },
  { href: "/users", label: "Users", perm: Perm.UsersManage },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, hasPermission } = useAuth();

  const visibleLinks = LINKS.filter((l) => !l.perm || hasPermission(l.perm));

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded bg-primary text-xs font-bold text-white">
            ERA
          </span>
          <span>Script Runner</span>
          <span className="rounded bg-border px-1.5 py-0.5 text-[10px] font-medium text-muted">
            Phase 1
          </span>
        </Link>

        {user && (
          <nav className="flex items-center gap-1 text-sm">
            {visibleLinks.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded px-3 py-1.5 transition-colors ${
                    active ? "bg-primary text-white" : "text-muted hover:bg-border"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-4">
          <HealthBadge />
          {user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted">
                {user.displayName}
                {user.isBootstrap && (
                  <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                    bootstrap
                  </span>
                )}
              </span>
              <button
                onClick={() => {
                  logout();
                  router.replace("/login");
                }}
                className="rounded border border-border px-3 py-1 text-xs font-medium hover:bg-border"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded bg-primary px-3 py-1.5 text-sm font-medium text-white"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
