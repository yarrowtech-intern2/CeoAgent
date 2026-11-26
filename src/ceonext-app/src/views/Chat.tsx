import { useState } from "react";
import { Wrench, ChevronDown, Check, X } from "lucide-react";
import PromptBar from "../components/PromptBar";
import { useRunStream, replyToRun, cancelRun } from "../useRunStream";
import type { RunEvent } from "../api";

function TextBubble({ event }: { event: Extract<RunEvent, { type: "text" }> }) {
  const isUser = event.source === "user";
  return (
    <div
      className={`rounded-md px-4 py-3.5 text-[13.5px] leading-relaxed ${
        isUser ? "bg-accent-soft self-end max-w-[80%]" : "bg-panel shadow-[var(--shadow-float)]"
      }`}
    >
      <pre className="whitespace-pre-wrap break-words m-0 font-sans">{event.text}</pre>
    </div>
  );
}

function ToolCard({
  event,
  result,
}: {
  event: Extract<RunEvent, { type: "tool_use" }>;
  result?: Extract<RunEvent, { type: "tool_result" }>;
}) {
  const [open, setOpen] = useState(false);
  const status = !result ? "running" : result.isError ? "error" : "success";
  let inputPreview = "";
  try {
    inputPreview = JSON.stringify(event.input, null, 2);
  } catch {
    inputPreview = String(event.input);
  }

  return (
    <div className="tool-card">
      <button type="button" className="tool-card-head" onClick={() => setOpen((o) => !o)}>
        <span className={`tool-card-status ${status}`} />
        <Wrench size={13} strokeWidth={2} />
        <span className="tool-card-name">{event.name}</span>
        {status === "running" && <span className="tool-card-hint">running…</span>}
        <ChevronDown size={14} className={`tool-card-chevron${open ? " open" : ""}`} />
      </button>
      {open && (
        <div className="tool-card-body">
          <div className="tool-card-label">Input</div>
          <pre>{inputPreview}</pre>
          {result && (
            <>
              <div className="tool-card-label">{result.isError ? "Error" : "Output"}</div>
              <pre className={result.isError ? "tool-card-error-text" : ""}>{result.text}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function DoneDivider({ event }: { event: Extract<RunEvent, { type: "done" }> }) {
  return (
    <div className={`turn-divider ${event.status}`}>
      {event.status === "success" ? <Check size={12} strokeWidth={2.5} /> : <X size={12} strokeWidth={2.5} />}
      {event.status === "success" ? "Done" : "Error"}
      {event.costUsd ? ` · $${event.costUsd.toFixed(4)}` : ""}
    </div>
  );
}

export default function Chat({ runId }: { runId: string }) {
  const { run, loading } = useRunStream(runId);
  const [cancelling, setCancelling] = useState(false);

  async function sendReply(message: string) {
    await replyToRun(runId, message).catch((err) => alert(err.message || "Failed to send reply"));
  }

  async function handleStop() {
    setCancelling(true);
    try {
      await cancelRun(runId);
    } catch (err) {
      alert((err as Error).message || "Failed to stop the run");
      setCancelling(false);
    }
  }

  const resultsByToolId = new Map<string, Extract<RunEvent, { type: "tool_result" }>>();
  for (const ev of run?.events || []) {
    if (ev.type === "tool_result") resultsByToolId.set(ev.toolUseId, ev);
  }

  return (
    <div className="workspace no-rail">
      <div className="transcript">
        {run && (
          <div className="run-row-meta" style={{ justifyContent: "center" }}>
            <span className={`status-pill ${run.status}`}>{run.status === "running" && <span className="run-spinner" />}{run.status}</span>
            <span>{run.goal}</span>
          </div>
        )}
        {loading && !run ? (
          <div className="p-10 text-center text-text-faint text-[13px]">Loading…</div>
        ) : run?.events?.length ? (
          run.events.map((ev, i) => {
            if (ev.type === "tool_result") return null;
            if (ev.type === "tool_use") return <ToolCard key={ev.toolUseId} event={ev} result={resultsByToolId.get(ev.toolUseId)} />;
            if (ev.type === "done") return <DoneDivider key={i} event={ev} />;
            if (ev.type === "text" && ev.text) return <TextBubble key={i} event={ev} />;
            return null;
          })
        ) : (
          <div className="card-empty" style={{ textAlign: "center" }}>
            No messages yet.
          </div>
        )}
      </div>

      {run && run.status === "running" && (
        <div className="chat-stop-bar">
          <span className="chat-stop-status">
            <span className="run-spinner" />
            Agent is working…
          </span>
          <button type="button" className="chat-stop-btn" disabled={cancelling} onClick={handleStop}>
            {cancelling ? "Stopping…" : "Stop"}
          </button>
        </div>
      )}
      {run && run.status !== "running" && run.sessionId && (
        <div className="transcript-reply">
          <PromptBar placeholder="Reply…" onSubmit={sendReply} />
        </div>
      )}
      {run && run.status !== "running" && !run.sessionId && (
        <div className="chat-stop-bar muted">This conversation can't be continued — start a new one from Home.</div>
      )}
    </div>
  );
}
