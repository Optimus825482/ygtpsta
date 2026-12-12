import fs from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/indexer";

const SPREADSHEET_EXTS = new Set([".xls", ".xlsx", ".xlsm", ".xlsb", ".csv"]);
const MAX_ROWS = 200;
const MAX_COLS = 40;
const MAX_SHEETS = 10;
const MAX_BYTES = 25 * 1024 * 1024;

export function isSpreadsheet(ext: string): boolean {
  return SPREADSHEET_EXTS.has(ext.toLowerCase());
}

function fmtSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/**
 * XLS/XLSX/CSV dosyalarını tablo olarak gösterir.
 * Dosya okunamaz/çok büyükse verilen metin önizlemesine düşer.
 */
export async function SpreadsheetPreview({ rel, fallbackText }: { rel: string; fallbackText: string | null }) {
  const fallback =
    fallbackText && fallbackText.trim() ? (
      <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-white p-4 text-[13px] leading-relaxed text-slate-700">
        {fallbackText.slice(0, 30_000)}
      </pre>
    ) : null;

  try {
    const base = path.resolve(dataDir());
    const full = path.resolve(base, ...rel.split("/"));
    if (!full.startsWith(base + path.sep)) return fallback;
    const st = await fs.stat(full);
    if (st.size > MAX_BYTES) {
      return (
        <div className="space-y-3">
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Dosya büyük ({fmtSize(st.size)}) olduğu için tablo önizlemesi atlandı; metin özeti gösteriliyor.
          </p>
          {fallback}
        </div>
      );
    }

    const mod = await import("xlsx");
    const XLSX = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof mod;
    const wb = XLSX.read(await fs.readFile(full), { type: "buffer" });

    const sheets = wb.SheetNames.slice(0, MAX_SHEETS).map((name) => {
      const ws = wb.Sheets[name];
      const ref = ws?.["!ref"];
      if (!ws || !ref) return { name, rows: [] as string[][], totalRows: 0, totalCols: 0, truncated: false };
      const range = XLSX.utils.decode_range(ref);
      const totalRows = range.e.r - range.s.r + 1;
      const totalCols = range.e.c - range.s.c + 1;
      const clamped = {
        s: range.s,
        e: {
          r: Math.min(range.e.r, range.s.r + MAX_ROWS - 1),
          c: Math.min(range.e.c, range.s.c + MAX_COLS - 1),
        },
      };
      const rows = XLSX.utils.sheet_to_json<string[]>(ws, {
        header: 1,
        raw: false,
        defval: "",
        blankrows: false,
        range: XLSX.utils.encode_range(clamped),
      }) as unknown as string[][];
      return {
        name,
        rows: rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? "")) : [String(r ?? "")])),
        totalRows,
        totalCols,
        truncated: totalRows > MAX_ROWS || totalCols > MAX_COLS,
      };
    });

    if (sheets.length === 0) return fallback;

    return (
      <div className="space-y-3">
        {wb.SheetNames.length > MAX_SHEETS && (
          <p className="text-xs text-muted">
            Toplam {wb.SheetNames.length} sayfa var; ilk {MAX_SHEETS} sayfa gösteriliyor.
          </p>
        )}
        {sheets.map((s, i) => (
          <details key={s.name} open={i === 0} className="group overflow-hidden rounded-lg border border-line bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <span className="flex min-w-0 items-center gap-2">
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="truncate">{s.name}</span>
              </span>
              <span className="shrink-0 text-[11px] font-normal text-muted">
                {s.totalRows.toLocaleString("tr-TR")} satır × {s.totalCols} sütun
                {s.truncated ? ` · ilk ${MAX_ROWS}/${MAX_COLS} gösteriliyor` : ""}
              </span>
            </summary>
            {s.rows.length === 0 ? (
              <p className="p-4 text-xs text-muted">Boş sayfa.</p>
            ) : (
              <div className="max-h-[60vh] overflow-auto">
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {s.rows.map((row, ri) => (
                      <tr key={ri} className={ri % 2 ? "bg-slate-50/60" : "bg-white"}>
                        <th className="sticky left-0 z-10 border-b border-r border-line bg-slate-100 px-2 py-1 text-right text-[10px] font-normal text-muted">
                          {ri + 1}
                        </th>
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            title={cell}
                            className="max-w-[22rem] overflow-hidden text-ellipsis whitespace-nowrap border-b border-r border-line px-2 py-1 align-top text-slate-700"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        ))}
      </div>
    );
  } catch {
    return fallback;
  }
}
