/**
 * EML arşivinden mail başlıkları + gövde metnini JSONL olarak çıkarır.
 * Kullanım: node scripts/extract-emails.mjs <eml-kok-dizini> <cikti.jsonl>
 */
import fs from "node:fs";
import path from "node:path";
import { simpleParser } from "mailparser";

const root = process.argv[2];
const outFile = process.argv[3];
if (!root || !outFile) {
  console.error("Kullanım: node scripts/extract-emails.mjs <eml-dizini> <cikti.jsonl>");
  process.exit(1);
}

async function* walk(dir) {
  const entries = await fs.promises.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else if (e.isFile() && e.name.toLowerCase().endsWith(".eml")) yield full;
  }
}

function stripHtml(html) {
  return String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h\d|table)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function localDate(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
const out = fs.createWriteStream(outFile, { encoding: "utf8" });

let n = 0;
let ok = 0;
for await (const file of walk(root)) {
  n++;
  const m = path.basename(file, ".eml").match(/_([0-9a-f]{6,8})$/i);
  if (!m) continue;
  try {
    const parsed = await simpleParser(fs.createReadStream(file));
    const body = (parsed.text || (parsed.html ? stripHtml(parsed.html) : "")).slice(0, 100_000);
    const row = {
      hash: m[1].toLowerCase(),
      date: parsed.date ? localDate(parsed.date) : null,
      sender: parsed.from?.text ?? null,
      subject: parsed.subject ?? null,
      body,
    };
    out.write(JSON.stringify(row) + "\n");
    ok++;
  } catch (e) {
    console.error("HATA:", file, e instanceof Error ? e.message : e);
  }
  if (n % 250 === 0) console.log(`${n} eml işlendi, ${ok} mail yazıldı…`);
}
await new Promise((resolve) => out.end(resolve));
console.log(`Bitti: ${n} eml tarandı, ${ok} mail -> ${outFile}`);
