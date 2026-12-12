"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function IndexingBanner({ initialStatus }: { initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [indexing, setIndexing] = useState(initialStatus.startsWith("calisiyor"));
  const router = useRouter();

  useEffect(() => {
    if (!indexing) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/reindex");
        const data = (await res.json()) as { status?: string; indexing?: boolean };
        setStatus(data.status ?? "");
        if (!data.indexing) {
          setIndexing(false);
          router.refresh();
        }
      } catch {
        /* geçici hata */
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [indexing, router]);

  if (!indexing) return null;
  const progress = status.match(/(\d+)\/(\d+)/);
  const pct = progress ? Math.round((parseInt(progress[1], 10) / Math.max(1, parseInt(progress[2], 10))) * 100) : null;

  return (
    <div className="mb-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">Belgeler indeksleniyor…</p>
        <p className="truncate text-xs text-amber-700">
          {progress ? `${progress[1]} / ${progress[2]} dosya` : status}
          {pct !== null ? ` · %${pct}` : ""} · Bu sayfa otomatik güncellenir.
        </p>
        {pct !== null && (
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200">
            <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
