import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  page,
  pages,
  base,
  params,
}: {
  page: number;
  pages: number;
  base: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("sayfa", String(p));
    const qs = sp.toString();
    return `${base}${qs ? `?${qs}` : ""}`;
  };
  const prev = Math.max(1, page - 1);
  const next = Math.min(pages, page + 1);
  return (
    <nav className="mt-5 flex items-center justify-between text-sm">
      <Link
        href={href(prev)}
        aria-disabled={page <= 1}
        className={`inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 ${
          page <= 1 ? "pointer-events-none opacity-40" : "hover:border-brand/40"
        }`}
      >
        <ChevronLeft className="h-4 w-4" /> Önceki
      </Link>
      <span className="text-xs text-muted">
        Sayfa {page} / {pages}
      </span>
      <Link
        href={href(next)}
        aria-disabled={page >= pages}
        className={`inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 ${
          page >= pages ? "pointer-events-none opacity-40" : "hover:border-brand/40"
        }`}
      >
        Sonraki <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}
