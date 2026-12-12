import {
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType,
  FileVideo,
  Presentation,
  type LucideIcon,
} from "lucide-react";

const TYPES: Record<string, { label: string; color: string; Icon: LucideIcon }> = {
  PDF: { label: "PDF", color: "bg-rose-100 text-rose-700", Icon: FileText },
  Excel: { label: "Excel", color: "bg-emerald-100 text-emerald-700", Icon: FileSpreadsheet },
  Word: { label: "Word", color: "bg-blue-100 text-blue-700", Icon: FileType },
  PowerPoint: { label: "Sunum", color: "bg-orange-100 text-orange-700", Icon: Presentation },
  Resimler: { label: "GÃ¶rsel", color: "bg-violet-100 text-violet-700", Icon: FileImage },
  Video_Ses: { label: "Video/Ses", color: "bg-pink-100 text-pink-700", Icon: FileVideo },
  Arsivler: { label: "ArÅŸiv", color: "bg-amber-100 text-amber-700", Icon: FileArchive },
  Cizim_DWG: { label: "Ã‡izim", color: "bg-cyan-100 text-cyan-700", Icon: FileType },
  Fontlar: { label: "Font", color: "bg-slate-100 text-slate-700", Icon: FileType },
  Metin: { label: "Metin", color: "bg-slate-100 text-slate-700", Icon: FileText },
  Web: { label: "Web", color: "bg-slate-100 text-slate-700", Icon: FileText },
};

const EXT_FALLBACK: Record<string, keyof typeof TYPES> = {
  ".pdf": "PDF",
  ".xls": "Excel",
  ".xlsx": "Excel",
  ".xlsm": "Excel",
  ".xlsb": "Excel",
  ".csv": "Excel",
  ".doc": "Word",
  ".docx": "Word",
  ".ppt": "PowerPoint",
  ".pptx": "PowerPoint",
  ".png": "Resimler",
  ".jpg": "Resimler",
  ".jpeg": "Resimler",
  ".gif": "Resimler",
  ".mp4": "Video_Ses",
  ".mov": "Video_Ses",
  ".wav": "Video_Ses",
  ".mp3": "Video_Ses",
  ".zip": "Arsivler",
  ".rar": "Arsivler",
  ".dwg": "Cizim_DWG",
};

export function fileKind(ext: string, typeName?: string | null) {
  const key = (typeName && TYPES[typeName] ? typeName : EXT_FALLBACK[ext.toLowerCase()]) || "";
  const t = TYPES[key] ?? { label: ext.replace(".", "").toUpperCase() || "Dosya", color: "bg-slate-100 text-slate-600", Icon: FileText };
  return t;
}

export function FileBadge({ ext, typeName }: { ext: string; typeName?: string | null }) {
  const t = fileKind(ext, typeName);
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${t.color}`}>
      <t.Icon className="h-3 w-3" />
      {t.label}
    </span>
  );
}

