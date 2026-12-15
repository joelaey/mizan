"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  Database,
  FileText,
  FlaskConical,
  Menu,
  Scale,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { USE_MOCK } from "@/lib/api";
import { useBackendHealth } from "@/lib/api/hooks";
import { useSession } from "@/lib/state/session";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/data", label: "Data & Model", icon: Database },
  { href: "/audit", label: "Audit", icon: Scale },
  { href: "/debias", label: "Debias Lab", icon: SlidersHorizontal },
  { href: "/maqashid", label: "Maqashid Lens", icon: BookOpen },
  { href: "/whatif", label: "Simulasi What-If", icon: FlaskConical },
  { href: "/laporan", label: "Laporan", icon: ClipboardList },
  { href: "/transparansi", label: "Transparansi", icon: FileText },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 p-3" aria-label="Navigasi utama">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { modelId } = useSession();
  const healthQuery = useBackendHealth();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
          >
            <Menu className="size-5" />
          </Button>
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            Mizan
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {USE_MOCK ? (
            <Badge variant="outline" className="hidden text-xs sm:inline-flex">
              Mode Mock
            </Badge>
          ) : healthQuery.isSuccess ? (
            <Badge
              variant="outline"
              className="hidden border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 sm:inline-flex dark:text-emerald-300"
            >
              Backend Aktif
            </Badge>
          ) : healthQuery.isError ? (
            <Badge
              variant="outline"
              className="hidden border-red-500/30 bg-red-500/10 text-xs text-red-700 sm:inline-flex dark:text-red-300"
            >
              Backend Offline
            </Badge>
          ) : null}
          {modelId && (
            <Badge
              variant="secondary"
              className="max-w-[180px] truncate sm:max-w-xs"
              title={`Model aktif: ${modelId}`}
            >
              Model aktif: {modelId}
            </Badge>
          )}
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:block">
          <NavList />
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col border-r border-sidebar-border bg-sidebar">
              <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
                <span className="text-base font-semibold tracking-tight">
                  Mizan
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu navigasi"
                >
                  <X className="size-5" />
                </Button>
              </div>
              <NavList onNavigate={() => setMobileMenuOpen(false)} />
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
