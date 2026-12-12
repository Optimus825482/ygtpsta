"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm transition duration-150 hover:border-brand/30 hover:text-brand active:scale-[0.97]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Geri
    </button>
  );
}
