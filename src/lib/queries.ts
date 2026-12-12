import { db } from "./db";
import { ftsQuery, snippet, tokenize } from "./normalize";

export interface DocRow {
  id: number;
  path: string;
  name: string;
  ext: string;
  group_name: string;
  type_name: string | null;
  size_kb: number;
  doc_date: string | null;
  year: number | null;
  subject: string | null;
  sender: string | null;
  attachment: string | null;
  snippet?: string;
}

export interface SearchParams {
  q?: string;
  group?: string;
  year?: number;
  type?: string;
  page?: number;
  per?: number;
}

function buildWhere(p: SearchParams, exclude?: "group" | "year" | "type") {
  const where: string[] = [];
  const params: (string | number)[] = [];
  const fq = ftsQuery(p.q ?? "");
  if (fq) {
    where.push("d.id IN (SELECT rowid FROM documents_fts WHERE documents_fts MATCH ?)");
    params.push(fq);
  }
  if (p.group && exclude !== "group") {
    where.push("d.group_name = ?");
    params.push(p.group);
  }
  if (p.year && exclude !== "year") {
    where.push("d.year = ?");
    params.push(p.year);
  }
  if (p.type && exclude !== "type") {
    where.push("d.type_name = ?");
    params.push(p.type);
  }
  return { sql: where.length ? "WHERE " + where.join(" AND ") : "", params };
}

export function searchDocs(p: SearchParams) {
  const d = db();
  const per = Math.min(Math.max(p.per ?? 24, 1), 100);
  const page = Math.max(p.page ?? 1, 1);
  const w = buildWhere(p);

  let total = (d.prepare(`SELECT COUNT(*) c FROM documents d ${w.sql}`).get(...w.params) as { c: number }).c;

  // FTS sonuç vermediyse LIKE ile kısmi eşleşme dene (ör. çok kısa sorgular)
  let likeFallback = false;
  if (total === 0 && p.q && tokenize(p.q).length > 0) {
    const tokens = tokenize(p.q);
    const likeConds = tokens.map(() => "(d.name LIKE ? OR d.subject LIKE ? OR d.attachment LIKE ? OR d.text LIKE ?)").join(" AND ");
    const likeParams: string[] = [];
    for (const t of tokens) {
      const pat = `%${t}%`;
      likeParams.push(pat, pat, pat, pat);
    }
    const base = w.sql ? w.sql + " AND " + likeConds : "WHERE " + likeConds;
    total = (d.prepare(`SELECT COUNT(*) c FROM documents d ${base}`).get(...w.params, ...likeParams) as { c: number }).c;
    likeFallback = true;
    const rows = d
      .prepare(`SELECT d.* FROM documents d ${base} ORDER BY d.doc_date DESC, d.id DESC LIMIT ? OFFSET ?`)
      .all(...w.params, ...likeParams, per, (page - 1) * per) as DocRow[];
    return { rows, total, page, pages: Math.max(1, Math.ceil(total / per)), per, likeFallback };
  }

  const rows = d
    .prepare(`SELECT d.* FROM documents d ${w.sql} ORDER BY d.doc_date DESC, d.id DESC LIMIT ? OFFSET ?`)
    .all(...w.params, per, (page - 1) * per) as DocRow[];

  if (p.q) {
    for (const r of rows) {
      const text = (d.prepare("SELECT text FROM documents WHERE id = ?").get(r.id) as { text: string | null }).text ?? "";
      r.snippet = snippet(text || r.subject || r.name, p.q);
    }
  }
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / per)), per, likeFallback };
}

export function facets(p: SearchParams) {
  const d = db();
  const g = buildWhere(p, "group");
  const y = buildWhere(p, "year");
  const t = buildWhere(p, "type");
  const groups = d
    .prepare(`SELECT group_name as name, COUNT(*) c FROM documents d ${g.sql} GROUP BY group_name ORDER BY c DESC`)
    .all(...g.params) as { name: string; c: number }[];
  const years = d
    .prepare(`SELECT year as name, COUNT(*) c FROM documents d ${y.sql ? y.sql + " AND d.year IS NOT NULL" : "WHERE d.year IS NOT NULL"} GROUP BY year ORDER BY year DESC`)
    .all(...y.params) as { name: number; c: number }[];
  const types = d
    .prepare(`SELECT type_name as name, COUNT(*) c FROM documents d ${t.sql ? t.sql + " AND d.type_name IS NOT NULL" : "WHERE d.type_name IS NOT NULL"} GROUP BY type_name ORDER BY c DESC`)
    .all(...t.params) as { name: string; c: number }[];
  return { groups, years, types };
}

export function getDocument(relPath: string) {
  const d = db();
  const doc = d.prepare("SELECT * FROM documents WHERE path = ?").get(relPath) as (DocRow & { text: string | null; mail_hash: string | null }) | undefined;
  if (!doc) return null;
  let mail: { date: string | null; sender: string | null; subject: string | null; body: string | null } | null = null;
  if (doc.mail_hash) {
    mail =
      (d.prepare("SELECT date, sender, subject, body FROM mails WHERE hash = ?").get(doc.mail_hash) as {
        date: string | null;
        sender: string | null;
        subject: string | null;
        body: string | null;
      }) ?? null;
  }
  return { doc, mail };
}

export function listGroups() {
  return db()
    .prepare("SELECT group_name as name, COUNT(*) c, SUM(size_kb) kb FROM documents GROUP BY group_name ORDER BY c DESC")
    .all() as { name: string; c: number; kb: number }[];
}

export function listYears() {
  return db()
    .prepare("SELECT year, COUNT(*) c FROM documents WHERE year IS NOT NULL GROUP BY year ORDER BY year DESC")
    .all() as { year: number; c: number }[];
}

export type TypeNode = { name: string; c: number };
export type GroupNode = { name: string; c: number; types: TypeNode[] };
export type YearNode = { year: number; c: number; groups: GroupNode[] };

/** Sidebar hiyerarşisi: yıl (azalan) -> konu -> belge türü */
export function yearTree(): YearNode[] {
  const d = db();
  const rows = d
    .prepare(
      `SELECT year, group_name, COALESCE(type_name, 'Diger') AS type_name, COUNT(*) c
       FROM documents WHERE year IS NOT NULL
       GROUP BY year, group_name, type_name`,
    )
    .all() as { year: number; group_name: string; type_name: string; c: number }[];
  const byYear = new Map<number, Map<string, Map<string, number>>>();
  for (const r of rows) {
    if (!byYear.has(r.year)) byYear.set(r.year, new Map());
    const g = byYear.get(r.year)!;
    if (!g.has(r.group_name)) g.set(r.group_name, new Map());
    g.get(r.group_name)!.set(r.type_name, r.c);
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, groups]) => {
      const gs: GroupNode[] = [...groups.entries()]
        .map(([name, types]) => ({
          name,
          c: [...types.values()].reduce((x, y) => x + y, 0),
          types: [...types.entries()].map(([t, c]) => ({ name: t, c })).sort((a, b) => b.c - a.c),
        }))
        .sort((a, b) => b.c - a.c);
      return { year, c: gs.reduce((x, g) => x + g.c, 0), groups: gs };
    });
}

export function listTypes() {
  return db()
    .prepare("SELECT type_name as name, COUNT(*) c FROM documents WHERE type_name IS NOT NULL GROUP BY type_name ORDER BY c DESC")
    .all() as { name: string; c: number }[];
}

export function stats() {
  const d = db();
  const row = d.prepare("SELECT COUNT(*) c, COALESCE(SUM(size_kb),0) kb FROM documents").get() as { c: number; kb: number };
  const groups = (d.prepare("SELECT COUNT(DISTINCT group_name) c FROM documents").get() as { c: number }).c;
  const years = (d.prepare("SELECT COUNT(DISTINCT year) c FROM documents WHERE year IS NOT NULL").get() as { c: number }).c;
  const first = d.prepare("SELECT MIN(doc_date) a, MAX(doc_date) b FROM documents WHERE doc_date IS NOT NULL").get() as { a: string | null; b: string | null };
  return { total: row.c, sizeKb: row.kb, groups, years, first: first.a, last: first.b };
}

export function latestDocs(limit = 8) {
  return db()
    .prepare("SELECT id, path, name, ext, group_name, type_name, doc_date, subject, sender FROM documents ORDER BY doc_date DESC, id DESC LIMIT ?")
    .all(limit) as DocRow[];
}

export function siblingsByMail(hash: string, excludePath: string, limit = 30) {
  return db()
    .prepare("SELECT id, path, name, ext, group_name, type_name FROM documents WHERE mail_hash = ? AND path != ? ORDER BY name LIMIT ?")
    .all(hash, excludePath, limit) as DocRow[];
}
