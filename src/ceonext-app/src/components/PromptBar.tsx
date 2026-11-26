import { useRef, useState, type KeyboardEvent, type FormEvent } from "react";
import { ArrowUp, Paperclip, X, Loader2 } from "lucide-react";
import { uploadAttachment } from "../useRunStream";
import type { Attachment } from "../api";

export default function PromptBar({
  placeholder,
  onSubmit,
  autoFocus,
  allowAttachments,
}: {
  placeholder: string;
  onSubmit: (text: string, attachments?: Attachment[]) => void;
  autoFocus?: boolean;
  /** Only the initial goal (POST /api/runs) accepts attachments — replies
   * and the Calendar prompt bar don't, so this defaults off and those
   * callers just never pass it. */
  allowAttachments?: boolean;
}) {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function grow() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }

  function submit() {
    const text = value.trim();
    if (!text) return;
    onSubmit(text, attachments.length ? attachments : undefined);
    setValue("");
    setAttachments([]);
    requestAnimationFrame(grow);
  }

  async function handleFiles(files: FileList) {
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await Promise.all(Array.from(files).map(uploadAttachment));
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError((err as Error).message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submit();
  }

  return (
    <form className="prompt-form" onSubmit={handleSubmit}>
      {allowAttachments && attachments.length > 0 && (
        <div className="prompt-attachments">
          {attachments.map((a, i) => (
            <span className="prompt-attachment-chip" key={`${a.filename}-${i}`}>
              {a.filename}
              <button type="button" onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))} aria-label={`Remove ${a.filename}`}>
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
      {uploadError && <p className="calendar-form-error" style={{ margin: "0 0 6px" }}>{uploadError}</p>}
      <div className="prompt-box">
        {allowAttachments && (
          <>
            <button
              type="button"
              className="prompt-attach-btn"
              title="Attach files"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? <Loader2 size={18} className="spin" /> : <Paperclip size={18} strokeWidth={2} />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </>
        )}
        <textarea
          ref={taRef}
          rows={1}
          aria-label="Task description"
          placeholder={placeholder}
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => {
            setValue(e.target.value);
            grow();
          }}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className="prompt-send" title="Send" disabled={!value.trim()}>
          <span className="prompt-send-icon">
            <ArrowUp size={20} strokeWidth={2.4} />
          </span>
        </button>
      </div>
    </form>
  );
}
