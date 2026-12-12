import Link from "next/link";
import { FileBadge } from "./file-badge";
import type { DocRow } from "@/lib/queries";

export function docHref(p: string) {
  return "/belge/" + p.split("/").map(encodeURIComponent).join("/");
}

export function formatDate(d: string | null | undefined) {
  if (!d) return "Tarih yok";
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return String(d);
  const [, y, mo, da, hh, mm] = m;
  return `${da}.${mo}.${y}${hh ? ` ${hh}:${mm}` : ""}`;
}

export function shortSender(s: string | null | undefined) {
  if (!s) return "";
  const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/);
  if (m) return m[1] || m[2];
  return s;
}

export function DocList({ docs }: { docs: DocRow[] }) {
  if (docs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">
        Sonuç bulunamadı.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {docs.map((d) => (
        <li key={d.id} className="group">
          <Link href={docHref(d.path)} className="flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50">
            <div className="mt-0.5">
              <FileBadge ext={d.ext} typeName={d.type_name} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground group-hover:text-brand">{d.attachment || d.name}</p>
              <p className="mt-0.5 truncate text-xs text-muted">
                {formatDate(d.doc_date)} · {d.group_name.replaceAll("_", " ")}
                {d.subject ? ` · ${d.subject}` : ""}
                {d.sender ? ` · ${shortSender(d.sender)}` : ""}
              </p>
              {d.snippet && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{d.snippet}</p>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
