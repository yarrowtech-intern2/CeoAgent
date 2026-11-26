import {
  Image,
  FileText,
  FileSpreadsheet,
  FileJson,
  FileArchive,
  FileAudio,
  FileVideo,
  FileCode,
  Presentation,
  File as FileIcon,
  type LucideIcon,
} from "lucide-react";

const IMAGE_EXT = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico"]);
const SHEET_EXT = new Set(["xlsx", "xls", "csv"]);
const CODE_EXT = new Set(["js", "jsx", "ts", "tsx", "py", "rb", "go", "rs", "java", "c", "cpp", "sh", "yml", "yaml", "css", "html"]);
const ARCHIVE_EXT = new Set(["zip", "rar", "7z", "tar", "gz"]);
const AUDIO_EXT = new Set(["mp3", "wav", "ogg", "flac"]);
const VIDEO_EXT = new Set(["mp4", "mov", "webm", "avi", "mkv"]);

export function extOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** Icon + a small semantic color (text-* utility, keeps the palette modest —
 * just enough to tell filetypes apart at a glance, not a rainbow). */
export function fileIconFor(name: string): { Icon: LucideIcon; className: string } {
  const ext = extOf(name);
  if (IMAGE_EXT.has(ext)) return { Icon: Image, className: "text-accent" };
  if (ext === "pdf") return { Icon: FileText, className: "text-danger" };
  if (ext === "doc" || ext === "docx") return { Icon: FileText, className: "text-accent" };
  if (SHEET_EXT.has(ext)) return { Icon: FileSpreadsheet, className: "text-success" };
  if (ext === "pptx" || ext === "ppt") return { Icon: Presentation, className: "text-[#e8743b]" };
  if (ext === "json") return { Icon: FileJson, className: "text-text-muted" };
  if (ARCHIVE_EXT.has(ext)) return { Icon: FileArchive, className: "text-text-muted" };
  if (AUDIO_EXT.has(ext)) return { Icon: FileAudio, className: "text-text-muted" };
  if (VIDEO_EXT.has(ext)) return { Icon: FileVideo, className: "text-text-muted" };
  if (CODE_EXT.has(ext)) return { Icon: FileCode, className: "text-text-muted" };
  if (ext === "md" || ext === "txt") return { Icon: FileText, className: "text-text-faint" };
  return { Icon: FileIcon, className: "text-text-faint" };
}

export function isPreviewable(name: string): "image" | "embed" | null {
  const ext = extOf(name);
  if (IMAGE_EXT.has(ext)) return "image";
  if (ext === "pdf" || ext === "txt" || ext === "md" || ext === "csv" || ext === "json" || ext === "html") return "embed";
  return null;
}
