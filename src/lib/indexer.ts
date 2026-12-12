import fs from "node:fs/promises";
import path from "node:path";
import { db, getSetting, setSetting } from "./db";
import { fold } from "./normalize";
import { csvToObjects } from "./csv";

export function dataDir(): string {
  return process.env.DATA_DIR || path.join(process.cwd(), "data", "belgeler");
}

let running = false;

export function indexStatus(): string {
  return getSetting("index_status") ?? "bos";
}

export function isIndexing(): boolean {
  return running;
}

const SKIP_NAMES = new Set(["rapor.txt", "mailler.jsonl", "gruplama_indeksi.csv", ".gitkeep"]);
const TEXT_EXTS = new Set([".pdf", ".docx", ".xlsx", ".xlsm", ".pptx", ".txt", ".md", ".html", ".htm", ".csv"]);
const MAX_TEXT = 150_000;
const MAX_EXTRACT_BYTES = 50 * 1024 * 1024;
const EXTRACT_TIMEOUT_MS = 30_000;

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(fallback), ms);
    p.then((v) => {
      clearTimeout(t);
      resolve(v);
    }).catch(() => {
      clearTimeout(t);
      resolve(fallback);
    });
  });
}

async function walk(dir: string, base: string, out: string[]): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    const rel = path.relative(base, full).split(path.sep).join("/");
    if (e.isDirectory()) {
      if (e.name === "_Rapor" || e.name.startsWith(".") || e.name === "node_modules") continue;
      await walk(full, base, out);
    } else if (e.isFile()) {
      if (SKIP_NAMES.has(e.name) || e.name.endsWith(".db") || e.name.endsWith(".db-wal") || e.name.endsWith(".db-shm")) continue;
      out.push(rel);
    }
  }
}

function stripXml(xml: string): string {
  return xml
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function extractText(full: string, ext: string): Promise<string> {
  try {
    switch (ext) {
      case ".pdf": {
        const { extractText: extract, getDocumentProxy } = await import("unpdf");
        const buf = await fs.readFile(full);
        // verbosity: 0 -> pdf.js'in font/uyarı loglarını sustur (bozuk fontlu PDF'lerde log doluyordu)
        const pdf = await getDocumentProxy(new Uint8Array(buf), { verbosity: 0 });
        const { text } = await extract(pdf, { mergePages: true });
        return String(text ?? "").slice(0, MAX_TEXT);
      }
      case ".docx": {
        const mod = await import("mammoth");
        const mammoth = (mod as unknown as { default?: typeof mod }).default ?? mod;
        const res = await mammoth.extractRawText({ path: full });
        return res.value.slice(0, MAX_TEXT);
      }
      case ".xlsx":
      case ".xlsm":
      case ".xls":
      case ".xlsb": {
        const mod = await import("xlsx");
        const XLSX = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof mod;
        const buf = await fs.readFile(full);
        const wb = XLSX.read(buf, { type: "buffer", sheetRows: 3000 });
        const parts: string[] = [];
        for (const name of wb.SheetNames.slice(0, 20)) {
          const ws = wb.Sheets[name];
          if (!ws) continue;
          parts.push(`[${name}] ` + String(XLSX.utils.sheet_to_csv(ws)).slice(0, 20_000));
        }
        return parts.join("\n").slice(0, MAX_TEXT);
      }
      case ".pptx": {
        const JSZip = (await import("jszip")).default;
        const buf = await fs.readFile(full);
        const zip = await JSZip.loadAsync(buf);
        const slides = Object.keys(zip.files)
          .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
          .sort((a, b) => {
            const na = parseInt(a.match(/slide(\d+)/)?.[1] ?? "0", 10);
            const nb = parseInt(b.match(/slide(\d+)/)?.[1] ?? "0", 10);
            return na - nb;
          });
        const parts: string[] = [];
        for (const s of slides.slice(0, 40)) {
          const xml = await zip.files[s].async("string");
          parts.push(stripXml(xml));
        }
        return parts.join("\n").slice(0, MAX_TEXT);
      }
      case ".txt":
      case ".md":
      case ".csv": {
        const t = await fs.readFile(full, "utf8");
        return t.slice(0, MAX_TEXT);
      }
      case ".html":
      case ".htm": {
        const t = await fs.readFile(full, "utf8");
        return stripXml(t).slice(0, MAX_TEXT);
      }
      default:
        return "";
    }
  } catch {
    return "";
  }
}

function parseName(name: string): { date: string; subject: string; attachment: string; hash: string } {
  const res = { date: "", subject: "", attachment: "", hash: "" };
  const m = name.match(/^(\d{4})-(\d{2})-(\d{2})_(\d{4})_(.*?)_([0-9a-f]{6,8})(?:__|$)/i);
  if (m) {
    res.date = `${m[1]}-${m[2]}-${m[3]} ${m[4].slice(0, 2)}:${m[4].slice(2)}`;
    res.subject = m[5].trim();
    res.hash = m[6].toLowerCase();
    res.attachment = name.replace(/^.*?__/, "");
  } else {
    res.attachment = name;
    const d = name.match(/^(\d{4}-\d{2}-\d{2})/);
    if (d) res.date = d[1];
  }
  return res;
}

function yearOf(date: string | null | undefined): number | null {
  if (!date) return null;
  const m = String(date).match(/(\d{4})/);
  const y = m ? parseInt(m[1], 10) : NaN;
  return Number.isFinite(y) && y >= 1990 && y <= 2100 ? y : null;
}

/** klasör adı → tür etiketi (grup klasörünün altındaki ilk klasör) */
function splitRel(rel: string): { group: string; type: string | null } {
  const parts = rel.split("/");
  const group = parts[0] ?? "Diger";
  let type: string | null = null;
  if (parts.length > 2) type = parts[1];
  return { group, type };
}

export async function runIndex(): Promise<{ ok: boolean; message: string }> {
  if (running) return { ok: false, message: "Indeksleme zaten calisiyor." };
  const lock = getSetting("index_lock");
  if (lock && Date.now() - Number(lock) < 5 * 60_000) return { ok: false, message: "Indeksleme zaten calisiyor." };
  running = true;
  setSetting("index_lock", String(Date.now()));
  const d = db();
  try {
    const base = dataDir();
    setSetting("index_status", "calisiyor: baslatiliyor");
    const files: string[] = [];
    try {
      await walk(base, base, files);
    } catch {
      setSetting("index_status", "hata: belge klasoru bulunamadi");
      return { ok: false, message: `Belge klasoru bulunamadi: ${base}` };
    }
    files.sort();

    // --- EML indeksi (mailler.jsonl) ---
    let mailCount = 0;
    try {
      const raw = await fs.readFile(path.join(base, "mailler.jsonl"), "utf8");
      const insMail = d.prepare(
        "INSERT INTO mails(hash, date, sender, subject, body) VALUES(?,?,?,?,?) ON CONFLICT(hash) DO UPDATE SET date=excluded.date, sender=excluded.sender, subject=excluded.subject, body=excluded.body",
      );
      d.prepare("DELETE FROM mails").run();
      const tx = d.transaction((lines: string[]) => {
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const o = JSON.parse(line) as { hash?: string; date?: string; sender?: string; subject?: string; body?: string };
            if (!o.hash) continue;
            insMail.run(o.hash, o.date ?? null, o.sender ?? null, o.subject ?? null, (o.body ?? "").slice(0, 200_000));
            mailCount++;
          } catch {
            /* bozuk satırı atla */
          }
        }
      });
      const lines = raw.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 2000) tx(lines.slice(i, i + 2000));
    } catch {
      /* mailler.jsonl yoksa sorun değil */
    }

    // --- gruplama_indeksi.csv (varsa ek metadata) ---
    const metaByName = new Map<string, Record<string, string>>();
    try {
      const csv = await fs.readFile(path.join(base, "gruplama_indeksi.csv"), "utf8");
      for (const row of csvToObjects(csv)) {
        const key = (row.Path || row.path || "").split(/[\\/]/).pop();
        if (key) metaByName.set(key.toLowerCase(), row);
      }
    } catch {
      /* yoksa sorun değil */
    }

    const mailByHash = new Map<string, { date: string | null; sender: string | null; subject: string | null }>();
    for (const m of d.prepare("SELECT hash, date, sender, subject FROM mails").all() as {
      hash: string;
      date: string | null;
      sender: string | null;
      subject: string | null;
    }[]) {
      mailByHash.set(m.hash, m);
    }

    // --- artimli indeks: mevcut kayitlar ---
    const existing = new Map<string, { id: number; size_kb: number }>();
    for (const r of d.prepare("SELECT id, path, size_kb FROM documents").all() as { id: number; path: string; size_kb: number }[]) {
      existing.set(r.path, { id: r.id, size_kb: r.size_kb });
    }

    const upsertDoc = d.prepare(
      `INSERT INTO documents(path, name, ext, group_name, type_name, size_kb, doc_date, year, subject, sender, attachment, text, mail_hash, indexed_at)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(path) DO UPDATE SET
         name=excluded.name, ext=excluded.ext, group_name=excluded.group_name, type_name=excluded.type_name,
         size_kb=excluded.size_kb, doc_date=excluded.doc_date, year=excluded.year, subject=excluded.subject,
         sender=excluded.sender, attachment=excluded.attachment, text=excluded.text, mail_hash=excluded.mail_hash,
         indexed_at=excluded.indexed_at`,
    );
    const getId = d.prepare("SELECT id FROM documents WHERE path = ?");
    const delFts = d.prepare("DELETE FROM documents_fts WHERE rowid = ?");
    const insFts = d.prepare("INSERT INTO documents_fts(rowid, name, subject, sender, attachment, text) VALUES(?,?,?,?,?,?)");

    let i = 0;
    let processed = 0;
    for (const rel of files) {
      i++;
      if (i % 25 === 0) {
        setSetting("index_status", `calisiyor: ${i}/${files.length} (yeni: ${processed}) - ${path.basename(rel)}`);
        // kilit kalp atışı: süreç ölürse 5 dk içinde kilit kendiliğinden düşer
        setSetting("index_lock", String(Date.now()));
        await new Promise((r) => setImmediate(r));
      }
      const full = path.join(/*turbopackIgnore: true*/ base, ...rel.split("/"));
      const name = path.basename(rel);
      const ext = path.extname(name).toLowerCase();
      const { group, type } = splitRel(rel);
      let size = 0;
      try {
        size = (await fs.stat(full)).size;
      } catch {
        continue;
      }
      const sizeKb = Math.round(size / 1024);
      // dosya degismemisse atla (hazir DB sunucuya yuklendiginde de calisir)
      const prev = existing.get(rel);
      if (prev && prev.size_kb === sizeKb) continue;

      const parsed = parseName(name);
      const meta = metaByName.get(name.toLowerCase());
      const mail = parsed.hash ? mailByHash.get(parsed.hash) : undefined;

      let date: string | null = parsed.date || null;
      let subject: string | null = parsed.subject || null;
      let sender: string | null = null;
      if (meta) {
        if (meta.Date) date = meta.Date;
        if (meta.Subject) subject = meta.Subject;
        if (meta.Sender) sender = meta.Sender;
      }
      if (mail) {
        if (mail.date) date = mail.date;
        if (mail.subject) subject = mail.subject;
        if (mail.sender) sender = mail.sender;
      }
      const attachment = meta?.Attachment || parsed.attachment || name;
      let text = "";
      if (TEXT_EXTS.has(ext) && size <= MAX_EXTRACT_BYTES) {
        text = await withTimeout(extractText(full, ext), EXTRACT_TIMEOUT_MS, "");
      }

      upsertDoc.run(
        rel,
        name,
        ext,
        group,
        type,
        sizeKb,
        date,
        yearOf(date),
        subject,
        sender,
        attachment,
        text,
        parsed.hash || null,
        new Date().toISOString(),
      );
      const id = (getId.get(rel) as { id: number }).id;
      delFts.run(id);
      insFts.run(id, fold(name), fold(subject), fold(sender), fold(attachment), fold(text));
      processed++;
    }

    // silinmis dosyalarin kayitlarini temizle
    const current = new Set(files);
    const delDoc = d.prepare("DELETE FROM documents WHERE id = ?");
    for (const [p2, r2] of existing) {
      if (!current.has(p2)) {
        delFts.run(r2.id);
        delDoc.run(r2.id);
      }
    }

    setSetting("index_status", `tamam: ${files.length} belge (${processed} yeni/guncel), ${mailCount} mail`);
    setSetting("indexed_at", new Date().toISOString());
    return { ok: true, message: `Indekslendi: ${files.length} belge (${processed} yeni), ${mailCount} mail.` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    setSetting("index_status", `hata: ${msg}`);
    return { ok: false, message: msg };
  } finally {
    running = false;
    setSetting("index_lock", "");
  }
}

/** İlk açılışta veritabanı boşsa indekslemeyi arka planda başlatır. */
export function ensureIndexStarted(): void {
  const d = db();
  // ölü bir çalışmadan kalan donuk durumu temizle
  const st = getSetting("index_status") ?? "";
  const lock = getSetting("index_lock");
  if (st.startsWith("calisiyor") && !running && (!lock || Date.now() - Number(lock) > 5 * 60_000)) {
    setSetting("index_status", "iptal: onceki calisma tamamlanmadi - yeniden indeksle");
    setSetting("index_lock", "");
  }
  const count = (d.prepare("SELECT COUNT(*) c FROM documents").get() as { c: number }).c;
  if (count === 0 && !running) {
    void runIndex();
  }
}

