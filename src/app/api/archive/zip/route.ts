import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { ZipArchive } from "archiver";
import { dataDir } from "@/lib/indexer";
import { hasSession } from "@/lib/auth";

const SKIP_NAMES = new Set(["rapor.txt", "mailler.jsonl", "gruplama_indeksi.csv", ".gitkeep"]);

async function walk(dir: string, base: string, out: { full: string; rel: string }[]): Promise<void> {
  for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "_Rapor" || e.name.startsWith(".")) continue;
      await walk(full, base, out);
    } else if (e.isFile()) {
      if (SKIP_NAMES.has(e.name) || /\.db(-wal|-shm)?$/.test(e.name)) continue;
      out.push({ full, rel: path.relative(base, full).split(path.sep).join("/") });
    }
  }
}

export async function GET() {
  if (!(await hasSession())) return new Response("Yetkisiz", { status: 401 });

  const base = path.resolve(dataDir());
  if (!fs.existsSync(base)) return new Response("Belge klasörü bulunamadı.", { status: 404 });

  const files: { full: string; rel: string }[] = [];
  await walk(base, base, files);
  if (files.length === 0) return new Response("Arşivlenecek belge yok.", { status: 404 });

  const archive = new ZipArchive({ zlib: { level: 1 } });
  // istemci indirmeyi iptal ederse akış hatası fırlatır; sayfayı düşürmemek için yutuyoruz
  archive.on("error", () => {});
  for (const f of files) archive.file(f.full, { name: f.rel });
  void archive.finalize();

  const stream = Readable.toWeb(archive) as unknown as ReadableStream<Uint8Array>;
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(stream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename*=UTF-8''Merit-Arsiv-${stamp}.zip`,
      "Cache-Control": "no-store",
    },
  });
}
