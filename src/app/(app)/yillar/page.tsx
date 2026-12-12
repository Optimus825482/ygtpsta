import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { listYears } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Yıllar" };

export default function YearsPage() {
  const years = listYears();
  const max = Math.max(1, ...years.map((y) => y.c));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-brand/10 p-2.5 text-brand">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Yıllar</h1>
          <p className="text-sm text-muted">Belgelerin yıla göre dağılımı</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {years.map((y) => (
          <Link
            key={y.year}
            href={`/ara?yil=${y.year}`}
            className="group rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight text-foreground group-hover:text-brand">{y.year}</span>
              <span className="text-xs text-muted">{y.c.toLocaleString("tr-TR")} belge</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round((y.c / max) * 100)}%` }} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
