/**
 * Türkçe karakterleri ASCII'ye katlayıp küçük harfe indirir.
 * Hem indeksleme hem arama sorgusu aynı fonksiyondan geçer.
 */
export function fold(input: string | null | undefined): string {
  if (!input) return "";
  let s = input.replace(/ı/g, "i").replace(/İ/g, "I");
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return s.toLowerCase();
}

/** Arama sorgusunu FTS5 için güvenli token listesine çevirir. */
export function tokenize(query: string): string[] {
  return fold(query)
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 12);
}

/** Token listesini FTS5 MATCH ifadesine dönüştürür (her token prefix olarak). */
export function ftsQuery(query: string): string {
  return tokenize(query)
    .map((t) => `${t}*`)
    .join(" AND ");
}

/** Kısa bir metin parçasında arama terimini vurgulamak için bağlam bulur. */
export function snippet(text: string, query: string, radius = 140): string {
  if (!text) return "";
  const tokens = tokenize(query);
  if (tokens.length === 0) return text.slice(0, radius * 2);
  const folded = fold(text);
  for (const t of tokens) {
    const i = folded.indexOf(t);
    if (i >= 0) {
      const start = Math.max(0, i - radius);
      const end = Math.min(text.length, i + t.length + radius);
      return (start > 0 ? "…" : "") + text.slice(start, end).replace(/\s+/g, " ") + (end < text.length ? "…" : "");
    }
  }
  return text.slice(0, radius * 2);
}
