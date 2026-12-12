import Link from "next/link";
import { CalendarDays, Clock, Files, FolderOpen, HardDrive } from "lucide-react";
import { ensureIndexStarted, indexStatus } from "@/lib/indexer";
import { latestDocs, listGroups, listYears, stats } from "@/lib/queries";
import { SearchBar } from "@/components/search-bar";
import { DocList } from "@/components/doc-list";
import { IndexingBanner } from "@/components/indexing-banner";

export const dynamic = "force-dynamic";

function fmtSize(kb: number) {
  const mb = kb / 1024;
  if (mb > 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(0)} MB`;
}

export default async function HomePage() {
  ensureIndexStarted();
  const s = stats();
  const groups = listGroups();
  const years = listYears();
  const latest = latestDocs(8);
  const status = indexStatus();

  const cards = [
    { label: "Belge", value: s.total.toLocaleString("tr-TR"), Icon: Files },
    { label: "Grup", value: String(s.groups), Icon: FolderOpen },
    { label: "Yıl", value: String(years.length), Icon: CalendarDays },
    { label: "Boyut", value: fmtSize(s.sizeKb), Icon: HardDrive },
  ];

  return (
    <div className="space-y-6">
      <IndexingBanner initialStatus={status} />

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand-2 p-6 text-white shadow-lg sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Merit Arşiv</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Mail ekleri belge arşivi</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-300">
          Belgelerde tam metin arama yap, önizle, hangi tarihte hangi mailden geldiğini gör.
        </p>
        <div className="mt-5 max-w-2xl">
          <SearchBar size="lg" />
        </div>
        {years.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Hızlı yıl filtresi:</span>
            {years.slice(0, 10).map((y) => (
              <Link
                key={y.year}
                href={`/ara?yil=${y.year}`}
                className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-slate-200 transition hover:border-accent/50 hover:text-white"
              >
                {y.year} <span className="text-slate-400">({y.c})</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-xl border border-line bg-surface p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
              <Icon className="h-4 w-4 text-brand/60" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Gruplar</h2>
          <Link href="/ara" className="text-xs font-medium text-brand hover:underline">
            tüm filtreler →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {groups.slice(0, 12).map((g) => (
            <Link
              key={g.name}
              href={`/grup/${encodeURIComponent(g.name)}`}
              className="group rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <FolderOpen className="h-4 w-4 text-accent" />
                <span className="text-xs text-muted">{g.c}</span>
              </div>
              <p className="mt-2 truncate text-sm font-medium text-foreground group-hover:text-brand">
                {g.name.replaceAll("_", " ")}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{fmtSize(g.kb)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted">
            <Clock className="h-4 w-4" /> En yeni belgeler
          </h2>
        </div>
        <DocList docs={latest} />
      </section>
    </div>
  );
}
