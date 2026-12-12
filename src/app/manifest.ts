import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Merit Arşiv",
    short_name: "Arşiv",
    description: "Mail ekleri belge arşivi: arama, önizleme ve gruplama.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b2545",
    theme_color: "#0b2545",
    lang: "tr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
