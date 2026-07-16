"use client";

import Link from "next/link";
import { useRequireAuth, useAuth } from "@/lib/auth";
import { Perm } from "@/lib/types";

const CARDS = [
  {
    href: "/requests",
    title: "Script requests",
    perm: Perm.ScriptsSubmit,
    body: "Submit a script for approval, then execute it with before/after audit capture.",
  },
  {
    href: "/audit",
    title: "Audit",
    perm: Perm.AuditRead,
    body: "Review every execution's captured before/after row images and script blob.",
  },
  {
    href: "/connections",
    title: "Connections",
    perm: Perm.ConnectionsRead,
    body: "Register target databases, test connectivity, and probe capabilities.",
  },
  {
    href: "/analyze",
    title: "Analyze a script",
    perm: Perm.ScriptsAuthor,
    body: "Classify statements and flag risky patterns with an advisory risk tier.",
  },
  {
    href: "/tenants",
    title: "Tenants",
    perm: Perm.ConnectionsRead,
    body: "Switch a tenant between Workflow (approval) and Manual (assigned runner) execution.",
  },
  {
    href: "/users",
    title: "Users & roles",
    perm: Perm.UsersManage,
    body: "Onboard users, assign roles, and watch the bootstrap latch close.",
  },
];

const ROADMAP = [
  { phase: "0", label: "Foundation — provider abstraction, registry, API", done: true },
  { phase: "1", label: "Identity + PeopleHub + RBAC + bootstrap latch + advisory validation", done: true },
  { phase: "2", label: "True MVP — submit → approve → execute → before/after audit", done: true },
  { phase: "2.5", label: "Multi-tenant + Workflow/Manual execution modes", done: true },
  { phase: "3", label: "High-fidelity + cascade before/after capture", done: false },
  { phase: "4", label: "Full approval workflow + DDL safety", done: false },
];

export default function Home() {
  const { ready } = useRequireAuth();
  const { user, hasPermission } = useAuth();

  if (!ready || !user) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const cards = CARDS.filter((c) => hasPermission(c.perm));

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-2xl font-semibold">Welcome, {user.displayName}</h1>
        <p className="mt-2 text-sm text-muted">
          Roles: {user.roles.join(", ") || "none"} · {user.permissions.length} permission(s)
        </p>
      </section>

      {cards.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="rounded-lg border border-border bg-surface p-5 transition-shadow hover:shadow-md"
            >
              <h2 className="font-semibold">{card.title}</h2>
              <p className="mt-1 text-sm text-muted">{card.body}</p>
            </Link>
          ))}
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Delivery roadmap
        </h2>
        <ol className="space-y-2">
          {ROADMAP.map((item) => (
            <li
              key={item.phase}
              className="flex items-center gap-3 rounded-md border border-border bg-surface px-4 py-2.5 text-sm"
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  item.done ? "bg-emerald-500 text-white" : "bg-border text-muted"
                }`}
              >
                {item.done ? "✓" : item.phase}
              </span>
              <span className={item.done ? "" : "text-muted"}>
                Phase {item.phase}: {item.label}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
