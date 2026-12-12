"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone } from "lucide-react";
import { getInstallPrompt, subscribeInstall, type BeforeInstallPromptEvent } from "@/lib/install";

export function InstallAppCard() {
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [android, setAndroid] = useState(false);

  useEffect(() => {
    setReady(true);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setAndroid(/android/i.test(navigator.userAgent));
    setPrompt(getInstallPrompt());
    const unsub = subscribeInstall(() => {
      setPrompt(getInstallPrompt());
      setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    });
    return () => unsub();
  }, []);

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-4 shadow-sm">
      <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
        <Download className="h-3.5 w-3.5" /> Uygulama olarak yükle
      </h2>
      <p className="mb-4 text-xs text-muted">
        Merit Arşiv&apos;i telefonuna veya bilgisayarına uygulama gibi yükleyebilirsin - tarayıcı çubuğu olmadan, tam ekran açılır.
      </p>

      {!ready ? (
        <div className="h-9 w-44 animate-pulse rounded-lg bg-slate-100" />
      ) : installed ? (
        <p className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> Uygulama yüklü - tam ekran modunda çalışıyorsun.
        </p>
      ) : prompt ? (
        <button
          onClick={install}
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97]"
        >
          <Download className="h-3.5 w-3.5" /> Uygulamayı yükle
        </button>
      ) : (
        <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          {ios ? (
            <p className="flex items-start gap-2">
              <Share className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>
                iPhone/iPad: Safari&apos;de alttaki <strong>Paylaş</strong> düğmesine dokun → <strong>Ana Ekrana Ekle</strong>.
              </span>
            </p>
          ) : android ? (
            <p className="flex items-start gap-2">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>
                Android: Chrome menüsü (⋮) → <strong>Uygulamayı yükle</strong> / <strong>Ana ekrana ekle</strong>.
              </span>
            </p>
          ) : (
            <p className="flex items-start gap-2">
              <Download className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>
                Masaüstü: Chrome/Edge adres çubuğunun sağındaki <strong>yükle</strong> simgesine tıkla veya tarayıcı menüsünden{" "}
                <strong>Yükle</strong> seç.
              </span>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
