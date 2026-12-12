"use client";

import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, Loader2, RefreshCw } from "lucide-react";
import { InstallAppCard } from "@/components/install-app";

export function SettingsClient({ initialStatus }: { initialStatus: string }) {
  // --- şifre ---
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwState, setPwState] = useState<{ kind: "idle" | "ok" | "err"; msg?: string }>({ kind: "idle" });
  const [pwLoading, setPwLoading] = useState(false);

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (next !== confirm) {
      setPwState({ kind: "err", msg: "Yeni şifreler eşleşmiyor." });
      return;
    }
    setPwLoading(true);
    setPwState({ kind: "idle" });
    try {
      const res = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, next }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setPwState({ kind: "err", msg: data.error || "Şifre değiştirilemedi." });
      } else {
        setPwState({ kind: "ok", msg: "Şifre güncellendi." });
        setCurrent("");
        setNext("");
        setConfirm("");
      }
    } catch {
      setPwState({ kind: "err", msg: "Sunucuya ulaşılamadı." });
    } finally {
      setPwLoading(false);
    }
  }

  // --- indeksleme ---
  const [status, setStatus] = useState(initialStatus);
  const [indexing, setIndexing] = useState(initialStatus.startsWith("calisiyor"));
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!indexing) return;
    const t = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/reindex");
        const data = (await res.json()) as { status?: string; indexing?: boolean };
        setStatus(data.status ?? "");
        if (!data.indexing) setIndexing(false);
      } catch {
        /* geçici hata */
      }
    }, 2500);
    return () => clearInterval(t);
  }, [indexing]);

  async function startReindex() {
    setStarting(true);
    try {
      const res = await fetch("/api/admin/reindex", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { started?: boolean; status?: string };
      if (data.status) setStatus(data.status);
      if (res.ok && data.started) setIndexing(true);
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <InstallAppCard />

      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <KeyRound className="h-3.5 w-3.5" /> Şifre değiştir
        </h2>
        <p className="mb-4 text-xs text-muted">
          Başlangıç şifresi ortam değişkeninden (APP_PASSWORD, varsayılan 123456Aa) alınır; burada değiştirince veritabanında saklanır.
        </p>
        <form onSubmit={changePassword} className="grid max-w-xl gap-3 sm:grid-cols-3">
          <input
            type="password"
            required
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="Mevcut şifre"
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/10"
          />
          <input
            type="password"
            required
            minLength={6}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="Yeni şifre"
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/10"
          />
          <input
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Yeni şifre (tekrar)"
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand/50 focus:ring-2 focus:ring-brand/10"
          />
          <div className="flex items-center gap-3 sm:col-span-3">
            <button
              type="submit"
              disabled={pwLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97] disabled:opacity-50"
            >
              {pwLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Şifreyi güncelle
            </button>
            {pwState.kind !== "idle" && (
              <p className={`text-xs ${pwState.kind === "ok" ? "text-emerald-600" : "text-rose-600"}`}>{pwState.msg}</p>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
        <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <RefreshCw className="h-3.5 w-3.5" /> Belge indeksi
        </h2>
        <p className="mb-4 text-xs text-muted">
          Belgeler klasörünü yeniden tarar, metinleri çıkarır ve arama indeksini günceller. Yeni belge yükledikten sonra çalıştırın.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={startReindex}
            disabled={indexing || starting}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97] disabled:opacity-50"
          >
            {indexing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {indexing ? "İndeksleniyor…" : "Yeniden indeksle"}
          </button>
          <p className="text-xs text-muted">{status || "durum bilinmiyor"}</p>
        </div>
      </section>
    </>
  );
}

