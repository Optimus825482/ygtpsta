"use client";

import { useEffect } from "react";
import { initInstallCapture } from "@/lib/install";

export function Pwa() {
  useEffect(() => {
    initInstallCapture();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
