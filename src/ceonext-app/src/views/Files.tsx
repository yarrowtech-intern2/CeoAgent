import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Folder, ChevronRight, Upload, FolderPlus, Download, Trash2, X, ArrowUp, ArrowDown, Home as HomeIcon } from "lucide-react";
import { fetchJSON, type FileEntry } from "../api";
import { ModuleShell, EmptyState, LoadingState, TableWrap, th, td, trHover } from "../components/ui";
import { formatBytes } from "../format";
import { fileIconFor, isPreviewable } from "../fileIcon";

type SortKey = "name" | "size";

function NewFolderModal({ onCreate, onClose }: { onCreate: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Name is required.");
    setSubmitting(true);
    setError(null);
    try {
      await onCreate(name.trim());
      onClose();
    } catch (err) {
      setError((err as Error).message || "Failed to create folder.");
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="calendar-modal calendar-add-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="New folder">
        <button type="button" className="profile-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2 className="calendar-modal-title">New folder</h2>
        <form className="calendar-form" onSubmit={handleSubmit}>
          <label className="calendar-form-field">
            <span>Folder name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="New folder" maxLength={80} />
          </label>
          {error && <p className="calendar-form-error">{error}</p>}
          <div className="calendar-modal-actions">
            <button type="submit" className="profile-popover-item" disabled={submitting}>
              {submitting ? "Creating…" : "Create folder"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

function PreviewModal({ entry, onDelete, onClose }: { entry: FileEntry; onDelete: () => void; onClose: () => void }) {
  const rawUrl = `/api/files/raw?path=${encodeURIComponent(entry.path)}`;
  const downloadUrl = `${rawUrl}&download=1`;
  const kind = isPreviewable(entry.name);
  const { Icon, className } = fileIconFor(entry.name);

  return createPortal(
    <div className="profile-modal-backdrop" onClick={onClose}>
      <div className="file-preview-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={entry.name}>
        <div className="file-preview-header">
          <Icon size={18} className={className} />
          <span className="file-preview-name">{entry.name}</span>
          <a href={downloadUrl} className="file-preview-download" title="Download">
            <Download size={17} />
          </a>
          <button type="button" className="file-preview-download danger" title="Delete" onClick={onDelete}>
            <Trash2 size={17} />
          </button>
          <button type="button" className="file-preview-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="file-preview-body">
          {kind === "image" ? (
            <img src={rawUrl} alt={entry.name} />
          ) : kind === "embed" ? (
            <iframe src={rawUrl} title={entry.name} />
          ) : (
            <EmptyState message="No preview available for this file type." icon={<Icon className={className} />} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Files() {
  const [path, setPath] = useState("");
  const [entries, setEntries] = useState<FileEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [previewEntry, setPreviewEntry] = useState<FileEntry | null>(null);
  // The top level's entries are the roots — name is a human label ("Agent
  // Files") but the path segment the API expects is different ("workspace").
  // Remembered here so the breadcrumb's first segment can show the label
  // instead of the raw key.
  const [rootLabels, setRootLabels] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    fetchJSON<{ path: string; entries: FileEntry[] }>(`/api/files/list?path=${encodeURIComponent(path)}`)
      .then((r) => {
        if (!cancelled) {
          setEntries(r.entries);
          setError(null);
          if (!path) setRootLabels(Object.fromEntries(r.entries.map((e) => [e.path, e.name])));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  useEffect(() => load(), [load]);

  const crumbs = path.split("/").filter(Boolean);
  const crumbLabel = (segment: string, i: number) => (i === 0 ? rootLabels[segment] || segment : segment);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const sorted = [...(entries || [])].sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortKey === "size") return ((a.size ?? -1) - (b.size ?? -1)) * dir;
    return a.name.localeCompare(b.name) * dir;
  });

  async function uploadFiles(fileList: FileList) {
    if (!fileList.length) return;
    const form = new FormData();
    form.append("path", path);
    Array.from(fileList).forEach((f) => form.append("files", f));
    setUploading(true);
    setUploadError(null);
    try {
      const res = await fetch("/api/files/upload", { method: "POST", body: form });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Upload failed.");
      }
      load();
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function createFolder(name: string) {
    await fetchJSON("/api/files/mkdir", { method: "POST", body: JSON.stringify({ path, name }) });
    load();
  }

  async function deleteEntry(entry: FileEntry) {
    const what = entry.type === "dir" ? "folder (and everything in it)" : "file";
    if (!confirm(`Delete this ${what}: "${entry.name}"? This can't be undone.`)) return;
    try {
      await fetchJSON(`/api/files/entry?path=${encodeURIComponent(entry.path)}`, { method: "DELETE" });
      if (previewEntry?.path === entry.path) setPreviewEntry(null);
      load();
    } catch (err) {
      alert((err as Error).message || "Failed to delete.");
    }
  }

  function sortIcon(key: SortKey) {
    if (sortKey !== key) return null;
    return sortDir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />;
  }

  return (
    <ModuleShell title="Files" sub="Browse, upload, and preview files across your workspace.">
      <div className="files-toolbar">
        <nav className="files-breadcrumb" aria-label="Breadcrumb">
          <button type="button" onClick={() => setPath("")} className={crumbs.length === 0 ? "current" : ""}>
            <HomeIcon size={14} />
            root
          </button>
          {crumbs.map((c, i) => (
            <span key={i} className="files-breadcrumb-item">
              <ChevronRight size={13} className="files-breadcrumb-sep" />
              <button
                type="button"
                onClick={() => setPath(crumbs.slice(0, i + 1).join("/"))}
                className={i === crumbs.length - 1 ? "current" : ""}
              >
                {crumbLabel(c, i)}
              </button>
            </span>
          ))}
        </nav>
        <div className="files-toolbar-actions">
          <button type="button" className="files-action-btn" onClick={() => setNewFolderOpen(true)}>
            <FolderPlus size={15} strokeWidth={2.2} />
            New folder
          </button>
          <button type="button" className="files-action-btn" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload size={15} strokeWidth={2.2} />
            {uploading ? "Uploading…" : "Upload"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) uploadFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>
      {uploadError && <p className="calendar-form-error" style={{ marginBottom: 10 }}>{uploadError}</p>}

      <div
        className={`files-dropzone${dragOver ? " drag-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
        }}
      >
        {loading ? (
          <LoadingState />
        ) : error ? (
          <EmptyState message={error} />
        ) : sorted.length ? (
          <TableWrap>
            <table className="tw-table w-full border-collapse text-[13px] table-fixed">
              <thead>
                <tr>
                  <th className={`${th} w-[48%] cursor-pointer select-none`} onClick={() => toggleSort("name")}>
                    <span className="files-th-label">Name {sortIcon("name")}</span>
                  </th>
                  <th className={`${th} w-[16%]`}>Type</th>
                  <th className={`${th} w-[20%] cursor-pointer select-none`} onClick={() => toggleSort("size")}>
                    <span className="files-th-label">Size {sortIcon("size")}</span>
                  </th>
                  <th className={`${th} w-[16%]`}></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((e) => {
                  const { Icon, className } = e.type === "dir" ? { Icon: Folder, className: "text-accent" } : fileIconFor(e.name);
                  return (
                    <tr
                      key={e.path}
                      className={trHover}
                      style={{ cursor: "pointer" }}
                      onClick={() => (e.type === "dir" ? setPath(e.path) : setPreviewEntry(e))}
                    >
                      <td className={`${td} truncate font-medium`}>
                        <span className="inline-flex items-center gap-2.5">
                          <Icon size={16} strokeWidth={2} className={className} />
                          {e.name}
                        </span>
                      </td>
                      <td className={`${td} text-text-muted`}>{e.type === "dir" ? "Folder" : "File"}</td>
                      <td className={`${td} text-text-faint`}>{e.type === "dir" ? "—" : formatBytes(e.size)}</td>
                      <td className={td}>
                        <button
                          type="button"
                          className="files-row-delete"
                          title={`Delete ${e.name}`}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            deleteEntry(e);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        ) : (
          <EmptyState message="This folder is empty — drag files here or use Upload." />
        )}
      </div>

      {newFolderOpen && <NewFolderModal onCreate={createFolder} onClose={() => setNewFolderOpen(false)} />}
      {previewEntry && (
        <PreviewModal entry={previewEntry} onDelete={() => deleteEntry(previewEntry)} onClose={() => setPreviewEntry(null)} />
      )}
    </ModuleShell>
  );
}
