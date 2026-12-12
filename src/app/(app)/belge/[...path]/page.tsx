import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Download, FileText, Mail, User } from "lucide-react";
import { getDocument, siblingsByMail } from "@/lib/queries";
import { FileBadge, fileKind } from "@/components/file-badge";
import { BackButton } from "@/components/back-button";
import { SpreadsheetPreview, isSpreadsheet } from "@/components/spreadsheet-preview";
import { formatDate, shortSender } from "@/components/doc-list";
import { isTextLike, mimeOf } from "@/lib/mime";

export const dynamic = "force-dynamic";

function decodePath(parts: string[]): string {
  return parts
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    })
    .join("/");
}

export async function generateMetadata({ params }: { params: Promise<{ path: string[] }> }): Promise<Metadata> {
  const { path } = await params;
  const rel = decodePath(path);
  const found = getDocument(rel);
  return { title: found ? found.doc.attachment || found.doc.name : "Belge" };
}

function fileUrl(rel: string, download = false) {
  const base = "/api/file/" + rel.split("/").map(encodeURIComponent).join("/");
  return download ? `${base}?indir=1` : base;
}

function Preview({ rel, ext, text }: { rel: string; ext: string; text: string | null }) {
  const url = fileUrl(rel);
  const mime = mimeOf(ext);

  if (mime.startsWith("image/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className="mx-auto max-h-[70vh] w-auto rounded-lg object-contain" />
    );
  }
  if (mime.startsWith("video/")) {
    return <video controls src={url} className="max-h-[70vh] w-full rounded-lg bg-black" />;
  }
  if (mime.startsWith("audio/")) {
    return <audio controls src={url} className="w-full" />;
  }
  if (mime === "application/pdf") {
    return <iframe src={url} title="PDF önizleme" className="h-[72vh] w-full rounded-lg border border-line bg-white" />;
  }
  if (isSpreadsheet(ext)) {
    return <SpreadsheetPreview rel={rel} fallbackText={text} />;
  }
  if (text && text.trim().length > 0) {
    const shown = text.slice(0, 30_000);
    return (
      <div>
        <pre className="max-h-[65vh] overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-white p-4 text-[13px] leading-relaxed text-slate-700">
          {shown}
        </pre>
        {text.length > shown.length && (
          <p className="mt-2 text-xs text-muted">Metnin tamamı aramada kullanılabilir; önizleme ilk 30.000 karakterle sınırlı.</p>
        )}
        <p className="mt-2 text-xs text-muted">
          Bu dosya tarayıcıda doğrudan görüntülenemez; metin içeriği yukarıda gösteriliyor. Orjinali için indir.
        </p>
      </div>
    );
  }
  if (isTextLike(ext)) {
    return <iframe src={url} title="Metin önizleme" className="h-[60vh] w-full rounded-lg border border-line bg-white" />;
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-slate-50 p-10 text-center">
      <FileText className="h-10 w-10 text-slate-300" />
      <p className="text-sm text-muted">Bu dosya türü tarayıcıda önizlenemiyor.</p>
      <a
        href={fileUrl(rel, true)}
        className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white transition duration-150 hover:bg-brand-2 active:scale-[0.97]"
      >
        <Download className="h-3.5 w-3.5" /> İndir
      </a>
    </div>
  );
}

export default async function DocumentPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const rel = decodePath(path);
  const found = getDocument(rel);
  if (!found) notFound();
  const { doc, mail } = found;

  const kind = fileKind(doc.ext, doc.type_name);
  const siblings = doc.mail_hash ? siblingsByMail(doc.mail_hash, doc.path) : [];

  const meta: { label: string; value: React.ReactNode }[] = [
    { label: "Tarih", value: formatDate(doc.doc_date) },
    { label: "Gönderen", value: doc.sender ? shortSender(doc.sender) : "—" },
    { label: "Konu", value: doc.subject || "—" },
    { label: "Ek adı", value: doc.attachment || doc.name },
    { label: "Grup", value: doc.group_name.replaceAll("_", " ") },
    { label: "Tür", value: doc.type_name || doc.ext.replace(".", "").toUpperCase() },
    { label: "Boyut", value: doc.size_kb > 1024 ? `${(doc.size_kb / 1024).toFixed(1)} MB` : `${doc.size_kb} KB` },
    { label: "Yıl", value: doc.year ?? "—" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <BackButton />
        <span className="hidden h-4 w-px bg-line sm:block" />
        <nav className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
          <Link
            href="/"
            className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 transition hover:bg-slate-200"
          >
            Arşiv
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />
          <Link
            href={`/grup/${encodeURIComponent(doc.group_name)}`}
            className="max-w-[20ch] truncate rounded-md bg-brand/10 px-2 py-0.5 font-medium text-brand transition hover:bg-brand/15"
          >
            {doc.group_name.replaceAll("_", " ")}
          </Link>
          {doc.type_name && (
            <>
              <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />
              <Link
                href={`/grup/${encodeURIComponent(doc.group_name)}?tur=${encodeURIComponent(doc.type_name)}`}
                className="rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-700 transition hover:bg-amber-200"
              >
                {doc.type_name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />
          <span className="max-w-[32ch] truncate rounded-md border border-line bg-slate-50 px-2 py-0.5 text-slate-400">
            {doc.name}
          </span>
        </nav>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <FileBadge ext={doc.ext} typeName={doc.type_name} />
            <span className="text-xs text-muted">{formatDate(doc.doc_date)}</span>
          </div>
          <h1 className="mt-1.5 break-words text-lg font-semibold leading-snug tracking-tight sm:text-xl">
            {doc.attachment || doc.name}
          </h1>
          {doc.subject && <p className="mt-0.5 text-sm text-muted">Konu: {doc.subject}</p>}
        </div>
        <a
          href={fileUrl(doc.path, true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white shadow-sm transition duration-150 hover:bg-brand-2 active:scale-[0.97]"
        >
          <Download className="h-3.5 w-3.5" /> İndir
        </a>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0 rounded-xl border border-line bg-surface p-3 shadow-sm sm:p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Önizleme</h2>
          <Preview rel={doc.path} ext={doc.ext} text={doc.text} />
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
              <kind.Icon className="h-3.5 w-3.5" /> Belge bilgisi
            </h2>
            <dl className="space-y-2 text-sm">
              {meta.map((m) => (
                <div key={m.label} className="flex gap-3">
                  <dt className="w-20 shrink-0 text-xs text-muted">{m.label}</dt>
                  <dd className="min-w-0 flex-1 break-words text-[13px] text-slate-700">{m.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {mail && mail.body && (
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                <Mail className="h-3.5 w-3.5" /> Mail içeriği
              </h2>
              {mail.sender && (
                <p className="mb-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <User className="h-3 w-3 shrink-0" />
                  <span className="min-w-0 truncate" title={mail.sender}>
                    {mail.sender}
                  </span>
                </p>
              )}
              <details open>
                <summary className="cursor-pointer text-xs text-brand hover:underline">İçeriği göster / gizle</summary>
                <div className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-[13px] leading-relaxed text-slate-700">
                  {mail.body.slice(0, 20_000)}
                </div>
              </details>
            </div>
          )}

          {siblings.length > 0 && (
            <div className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                Aynı maildeki diğer ekler ({siblings.length})
              </h2>
              <ul className="max-h-64 space-y-1 overflow-y-auto">
                {siblings.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={"/belge/" + s.path.split("/").map(encodeURIComponent).join("/")}
                      className="flex items-center gap-2 rounded-md px-2 py-1 text-[13px] text-slate-600 hover:bg-slate-50 hover:text-brand"
                    >
                      <FileBadge ext={s.ext} typeName={s.type_name} />
                      <span className="truncate">{s.attachment || s.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
