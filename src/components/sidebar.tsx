"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import type { YearNode } from "@/lib/queries";

const NAV = [
  { href: "/", label: "Ana Sayfa", Icon: Home },
  { href: "/ara", label: "Arama", Icon: Search },
  { href: "/yillar", label: "Yıllar", Icon: CalendarDays },
];

function YearTree({ tree, onNavigate }: { tree: YearNode[]; onNavigate?: () => void }) {
  const [openYears, setOpenYears] = useState<Set<number>>(new Set());
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());

  function toggleYear(year: number) {
    setOpenYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }
  function toggleGroup(key: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="space-y-0.5">
      {tree.map((y) => {
        const yearOpen = openYears.has(y.year);
        return (
          <div key={y.year}>
            <button
              onClick={() => toggleYear(y.year)}
              aria-expanded={yearOpen}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] transition ${
                yearOpen ? "bg-white/5 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <ChevronRight className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${yearOpen ? "rotate-90" : ""}`} />
              <span className="min-w-0 flex-1 truncate text-left font-medium">{y.year}</span>
              <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">{y.c}</span>
            </button>

            {yearOpen && (
              <div className="ml-[13px] mt-0.5 space-y-0.5 border-l border-white/10 pl-2">
                {y.groups.map((g) => {
                  const key = `${y.year}:${g.name}`;
                  const groupOpen = openGroups.has(key);
                  return (
                    <div key={g.name}>
                      <button
                        onClick={() => toggleGroup(key)}
                        aria-expanded={groupOpen}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1 text-[12.5px] transition ${
                          groupOpen ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <ChevronRight
                          className={`h-3 w-3 shrink-0 transition-transform duration-150 ${groupOpen ? "rotate-90" : ""}`}
                        />
                        <span className="min-w-0 flex-1 truncate text-left">{g.name.replaceAll("_", " ")}</span>
                        <span className="shrink-0 text-[10px] text-slate-500">{g.c}</span>
                      </button>

                      {groupOpen && (
                        <div className="mb-1 ml-[11px] space-y-px border-l border-white/10 pl-2">
                          {g.types.map((t) => (
                            <Link
                              key={t.name}
                              href={`/ara?yil=${y.year}&grup=${encodeURIComponent(g.name)}&tur=${encodeURIComponent(t.name)}`}
                              onClick={onNavigate}
                              className="flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[12px] text-slate-400 transition hover:bg-white/5 hover:text-white"
                            >
                              <span className="truncate">{t.name}</span>
                              <span className="shrink-0 text-[10px] text-slate-500">{t.c}</span>
                            </Link>
                          ))}
                          <Link
                            href={`/ara?yil=${y.year}&grup=${encodeURIComponent(g.name)}`}
                            onClick={onNavigate}
                            className="block rounded-md px-2 py-1 text-[11px] text-accent hover:bg-white/5 hover:underline"
                          >
                            Tümünü gör →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
                <Link
                  href={`/ara?yil=${y.year}`}
                  onClick={onNavigate}
                  className="block rounded-md px-2 py-1 text-[11px] text-accent hover:bg-white/5 hover:underline"
                >
                  {y.year} yılının tümü →
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function NavContent({ tree, onNavigate }: { tree: YearNode[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Link href="/" onClick={onNavigate}>
          <Logo />
        </Link>
      </div>

      <nav className="px-3">
        {NAV.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
              isActive(href) ? "bg-white/10 font-medium text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Arşiv · Yıl → Konu → Tür</p>
        <YearTree tree={tree} onNavigate={onNavigate} />
      </div>

      <div className="border-t border-white/10 p-3">
        <Link
          href="/ayarlar"
          onClick={onNavigate}
          className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <Settings className="h-4 w-4" /> Ayarlar
        </Link>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Çıkış yap
        </button>
      </div>
    </div>
  );
}

export function Sidebar({ tree }: { tree: YearNode[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* masaüstü */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 bg-brand lg:block">
        <NavContent tree={tree} />
      </aside>

      {/* mobil üst bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-brand px-4 py-3 lg:hidden">
        <Link href="/">
          <Logo size={30} />
        </Link>
        <button aria-label="Menü" onClick={() => setOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10">
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* mobil çekmece */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="animate-overlay absolute inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <div className="animate-drawer absolute inset-y-0 left-0 w-72 max-w-[85%] bg-brand shadow-xl">
            <button
              aria-label="Kapat"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg p-2 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent tree={tree} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
