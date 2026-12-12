"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  FolderOpen,
  Home,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from "lucide-react";
import { Logo } from "./logo";

type Group = { name: string; c: number };
type Year = { year: number; c: number };

const NAV = [
  { href: "/", label: "Ana Sayfa", Icon: Home },
  { href: "/ara", label: "Arama", Icon: Search },
  { href: "/yillar", label: "Yıllar", Icon: CalendarDays },
];

function NavContent({ groups, years, onNavigate }: { groups: Group[]; years: Year[]; onNavigate?: () => void }) {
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
        <p className="mb-2 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <FolderOpen className="h-3 w-3" /> Gruplar
        </p>
        {groups.slice(0, 16).map((g) => (
          <Link
            key={g.name}
            href={`/grup/${encodeURIComponent(g.name)}`}
            onClick={onNavigate}
            className="flex items-center justify-between rounded-lg px-3 py-1.5 text-[13px] text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <span className="truncate">{g.name.replaceAll("_", " ")}</span>
            <span className="ml-2 shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">{g.c}</span>
          </Link>
        ))}

        <p className="mb-2 mt-5 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <CalendarDays className="h-3 w-3" /> Yıllar
        </p>
        <div className="flex flex-wrap gap-1.5 px-3">
          {years.slice(0, 12).map((y) => (
            <Link
              key={y.year}
              href={`/ara?yil=${y.year}`}
              onClick={onNavigate}
              className="rounded-md bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {y.year}
            </Link>
          ))}
        </div>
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

export function Sidebar({ groups, years }: { groups: Group[]; years: Year[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* masaüstü */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 bg-brand lg:block">
        <NavContent groups={groups} years={years} />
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
            <NavContent groups={groups} years={years} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
