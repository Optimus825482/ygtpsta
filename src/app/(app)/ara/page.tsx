import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { facets, searchDocs } from "@/lib/queries";
import { SearchBar } from "@/components/search-bar";
import { DocList } from "@/components/doc-list";
import { Pagination } from "@/components/pagination";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Arama" };

type SP = Record<string, string | string[] | undefined>;

function one(sp: SP, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

function buildHref(base: string, params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== 0) sp.set(k, String(v));
  }
  const qs = sp.toString();
  return `${base}${qs ? `?${qs}` : ""}`;
}

function FacetGroup({
  title,
  items,
  activeValue,
  current,
  paramKey,
  base,
}: {
  title: string;
  items: { name: string | number; c: number }[];
  activeValue?: string;
  current: Record<string, string | number | undefined>;
  paramKey: string;
  base: string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <ul className="space-y-0.5">
        {items.slice(0, 12).map((it) => {
          const value = String(it.name);
          const active = String(activeValue ?? "") === value;
          const nextParams = { ...current, [paramKey]: active ? undefined : value, sayfa: undefined };
          return (
            <li key={value}>
              <Link
                href={buildHref(base, nextParams)}
                className={`flex items-center justify-between rounded-md px-2 py-1 text-[13px] transition ${
                  active ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">{value.replaceAll("_", " ")}</span>
                <span className={`ml-2 text-[10px] ${active ? "text-white/70" : "text-muted"}`}>{it.c}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp, "q");
  const grup = one(sp, "grup");
  const tur = one(sp, "tur");
  const yilRaw = one(sp, "yil");
  const yil = yilRaw ? parseInt(yilRaw, 10) : undefined;
  const sayfa = Math.max(1, parseInt(one(sp, "sayfa") || "1", 10) || 1);

  const params = { q, group: grup, year: Number.isFinite(yil) ? yil : undefined, type: tur, page: sayfa };
  const result = searchDocs(params);
  const f = facets(params);
  const current = { q, grup, yil: yilRaw || undefined, tur: tur || undefined };

  const activeChips = [
    q && { key: "q", label: `"${q}"` },
    grup && { key: "grup", label: grup.replaceAll("_", " ") },
    yilRaw && { key: "yil", label: yilRaw },
    tur && { key: "tur", label: tur },
  ].filter(Boolean) as { key: string; label: string }[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Arama</h1>
        <p className="mt-0.5 text-sm text-muted">Belge adı, konu, gönderen ve belge içeriğinde arar.</p>
      </div>

      <SearchBar defaultValue={q} group={grup || undefined} />

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((c) => (
            <Link
              key={c.key}
              href={buildHref("/ara", { ...current, [c.key]: undefined, sayfa: undefined })}
              className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs text-white hover:bg-brand-2"
            >
              {c.label} <X className="h-3 w-3" />
            </Link>
          ))}
          <Link href="/ara" className="text-xs text-muted hover:text-foreground hover:underline">
            tümünü temizle
          </Link>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_250px]">
        <div className="min-w-0">
          <p className="mb-2 text-xs text-muted">
            <strong className="text-foreground">{result.total.toLocaleString("tr-TR")}</strong> belge bulundu
            {q ? ` · "${q}"` : ""}
            {result.likeFallback ? " · kısmi eşleşme" : ""}
          </p>
          <DocList docs={result.rows} />
          <Pagination page={result.page} pages={result.pages} base="/ara" params={current as Record<string, string | undefined>} />
        </div>

        <aside className="space-y-5 rounded-xl border border-line bg-surface p-4 shadow-sm lg:sticky lg:top-4 lg:self-start">
          <FacetGroup title="Grup" items={f.groups} activeValue={grup} current={current} paramKey="grup" base="/ara" />
          <FacetGroup title="Yıl" items={f.years} activeValue={yilRaw} current={current} paramKey="yil" base="/ara" />
          <FacetGroup title="Dosya türü" items={f.types} activeValue={tur} current={current} paramKey="tur" base="/ara" />
        </aside>
      </div>
    </div>
  );
}
