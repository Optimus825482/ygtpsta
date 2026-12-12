import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { dataDir } from "@/lib/indexer";
import { isPreviewable, mimeOf } from "@/lib/mime";
import { hasSession } from "@/lib/auth";

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  if (!(await hasSession())) return new Response("Yetkisiz", { status: 401 });
  const { path: parts } = await ctx.params;
  const base = path.resolve(dataDir());
  const full = path.resolve(base, ...parts);
  if (!full.startsWith(base + path.sep)) return new Response("Yasak", { status: 403 });

  let st: Awaited<ReturnType<typeof fsp.stat>>;
  try {
    st = await fsp.stat(full);
  } catch {
    return new Response("Bulunamadı", { status: 404 });
  }
  if (!st.isFile()) return new Response("Bulunamadı", { status: 404 });

  const ext = path.extname(full).toLowerCase();
  const mime = mimeOf(ext);
  const inline = !req.nextUrl.searchParams.has("indir") && isPreviewable(ext);
  const filename = encodeURIComponent(path.basename(full));
  const headers = new Headers({
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
    "Cache-Control": "private, max-age=3600",
  });

  const range = req.headers.get("range");
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    if (m) {
      let start = m[1] ? parseInt(m[1], 10) : 0;
      let end = m[2] ? parseInt(m[2], 10) : st.size - 1;
      if (Number.isNaN(start)) start = 0;
      if (Number.isNaN(end) || end >= st.size) end = st.size - 1;
      if (start > end || start >= st.size) {
        return new Response("Aralık geçersiz", { status: 416, headers: { "Content-Range": `bytes */${st.size}` } });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${st.size}`);
      headers.set("Content-Length", String(end - start + 1));
      const stream = Readable.toWeb(fs.createReadStream(full, { start, end })) as unknown as ReadableStream<Uint8Array>;
      return new Response(stream, { status: 206, headers });
    }
  }

  headers.set("Content-Length", String(st.size));
  const stream = Readable.toWeb(fs.createReadStream(full)) as unknown as ReadableStream<Uint8Array>;
  return new Response(stream, { status: 200, headers });
}
