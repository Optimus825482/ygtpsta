import type { Metadata } from "next";
import { Archive, Settings } from "lucide-react";
import { stats } from "@/lib/queries";
import { dataDir, indexStatus } from "@/lib/indexer";
import { dbPath } from "@/lib/db";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ayarlar" };

export default function SettingsPage() {
  const s = stats();
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-brand/10 p-2.5 text-brand">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Ayarlar</h1>
          <p className="text-sm text-muted">Şifre, indeksleme ve sistem bilgileri</p>
        </div>
      </div>

      <SettingsClient initialStatus={indexStatus()} />

      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Archive className="h-3.5 w-3.5" /> Tüm belgeleri indir
        </h2>
        <p className="mb-4 text-xs text-muted">
          Arşivdeki tüm belgeleri klasör yapısı korunarak tek bir ZIP dosyası olarak indir. Boyut yaklaşık{" "}
          <strong className="text-foreground">{(s.sizeKb / 1024 / 1024).toFixed(1)} GB</strong>. RAR formatı oluşturulamaz
          (tescilli format); ZIP her platformda açılır.
        </p>
        <a
          href="/api/archive/zip"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97]"
        >
          <Archive className="h-3.5 w-3.5" /> ZIP olarak indir
        </a>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Sistem bilgisi</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {[
            ["Belge sayısı", s.total.toLocaleString("tr-TR")],
            ["Grup sayısı", String(s.groups)],
            ["Yıl sayısı", String(s.years)],
            ["Toplam boyut", `${(s.sizeKb / 1024 / 1024).toFixed(2)} GB`],
            ["Tarih aralığı", s.first && s.last ? `${s.first.slice(0, 10)} → ${s.last.slice(0, 10)}` : "—"],
            ["Belge klasörü", dataDir()],
            ["Veritabanı", dbPath()],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-28 shrink-0 text-xs text-muted">{k}</dt>
              <dd className="min-w-0 break-all text-[13px] text-slate-700">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
