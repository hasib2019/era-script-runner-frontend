import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { AuthProvider } from "@/lib/auth";
import { TenantProvider } from "@/lib/tenant";

export const metadata: Metadata = {
  title: "ERA Script Runner",
  description:
    "Multi-tenant database change control — author, approve, and run SQL/PL-SQL with before/after audit.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>
          <TenantProvider>
            <AppShell>{children}</AppShell>
          </TenantProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
