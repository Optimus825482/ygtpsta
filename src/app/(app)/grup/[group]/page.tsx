import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen, X } from "lucide-react";
import { facets, searchDocs } from "@/lib/queries";
import { SearchBar } from "@/components/search-bar";
import { DocList } from "@/components/doc-list";
import { Pagination } from "@/components/pagination";

export const dynamic = "force-dynamic";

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

export async function generateMetadata({ params }: { params: Promise<{ group: string }> }): Promise<Metadata> {
  const { group } = await params;
  return { title: decodeURIComponent(group).replaceAll("_", " ") };
}

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ group: string }>;
  searchParams: Promise<SP>;
}) {
  const { group: rawGroup } = await params;
  const group = decodeURIComponent(rawGroup);
  const sp = await searchParams;
  const q = one(sp, "q");
  const tur = one(sp, "tur");
  const sayfa = Math.max(1, parseInt(one(sp, "sayfa") || "1", 10) || 1);

  const result = searchDocs({ q, group, type: tur, page: sayfa });
  const f = facets({ q, group, type: tur });
  const base = `/grup/${encodeURIComponent(group)}`;
  const current = { q: q || undefined, tur: tur || undefined };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-brand/10 p-2.5 text-brand">
          <FolderOpen className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight">{group.replaceAll("_", " ")}</h1>
          <p className="text-sm text-muted">{result.total.toLocaleString("tr-TR")} belge</p>
        </div>
      </div>

      <SearchBar defaultValue={q} group={group} />

      <div className="flex flex-wrap items-center gap-2">
        {f.types.map((t) => {
          const active = tur === t.name;
          return (
            <Link
              key={t.name}
              href={buildHref(base, { ...current, tur: active ? undefined : t.name, sayfa: undefined })}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                active ? "border-brand bg-brand text-white" : "border-line bg-surface text-slate-600 hover:border-brand/40"
              }`}
            >
              {t.name} <span className={active ? "text-white/70" : "text-muted"}>{t.c}</span>
            </Link>
          );
        })}
        {(q || tur) && (
          <Link href={base} className="inline-flex items-center gap-1 text-xs text-muted hover:text-foreground">
            <X className="h-3 w-3" /> filtreleri temizle
          </Link>
        )}
      </div>

      <DocList docs={result.rows} />
      <Pagination page={result.page} pages={result.pages} base={base} params={current as Record<string, string | undefined>} />
    </div>
  );
}
