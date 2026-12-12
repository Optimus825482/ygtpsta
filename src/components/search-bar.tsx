"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

export function SearchBar({
  defaultValue = "",
  group,
  size = "md",
  placeholder = "Belge adı, konu, gönderen veya içerik ara…",
}: {
  defaultValue?: string;
  group?: string;
  size?: "md" | "lg";
  placeholder?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    if (group) params.set("grup", group);
    router.push(`/ara${params.size ? `?${params.toString()}` : ""}`);
  }

  return (
    <form onSubmit={onSubmit} className="w-full" role="search">
      <div
        className={`flex items-center gap-2 rounded-xl border border-line bg-surface shadow-sm focus-within:border-brand/40 focus-within:ring-2 focus-within:ring-brand/10 ${
          size === "lg" ? "px-4 py-3" : "px-3 py-2"
        }`}
      >
        <Search className={`shrink-0 text-muted ${size === "lg" ? "h-5 w-5" : "h-4 w-4"}`} />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          aria-label="Ara"
          className={`w-full bg-transparent text-foreground outline-none placeholder:text-muted ${size === "lg" ? "text-base" : "text-sm"}`}
        />
        {value && (
          <button type="button" onClick={() => setValue("")} className="text-xs text-muted hover:text-foreground">
            temizle
          </button>
        )}
        <button
          type="submit"
          className={`shrink-0 rounded-lg bg-brand font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97] ${
            size === "lg" ? "px-4 py-1.5 text-sm" : "px-3 py-1 text-xs"
          }`}
        >
          Ara
        </button>
      </div>
    </form>
  );
}

