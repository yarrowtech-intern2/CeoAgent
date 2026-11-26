import { useEffect, useRef, useState } from "react";
import { fetchJSON, type Attachment, type RunDetail } from "./api";

/** Loads one run and keeps it live via the existing SSE endpoint — same
 * replay/reconnect contract ceopro's own dashboard uses. */
export function useRunStream(runId: string | null) {
  const [run, setRun] = useState<RunDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    sourceRef.current?.close();
    sourceRef.current = null;
    setRun(null);
    if (!runId) return;

    let cancelled = false;
    setLoading(true);
    fetchJSON<RunDetail>(`/api/runs/${runId}`)
      .then((r) => {
        if (!cancelled) setRun(r);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const source = new EventSource(`/api/runs/${runId}/stream?replay=1`);
    sourceRef.current = source;
    source.onmessage = async (ev) => {
      try {
        const r = await fetchJSON<RunDetail>(`/api/runs/${runId}`);
        if (!cancelled) setRun(r);
      } catch {
        /* keep last known state on a transient fetch failure */
      }
      try {
        const parsed = JSON.parse(ev.data);
        if (parsed?.type === "run_finished") {
          source.close();
        }
      } catch {
        /* ignore malformed event payloads */
      }
    };
    source.onerror = () => source.close();

    return () => {
      cancelled = true;
      source.close();
    };
  }, [runId]);

  return { run, loading };
}

export async function startRun(goal: string, attachments?: Attachment[]): Promise<string> {
  const { id } = await fetchJSON<{ id: string }>("/api/runs", { method: "POST", body: JSON.stringify({ goal, attachments }) });
  return id;
}

/** Same as startRun, but goes straight to one specialist (bypassing the CEO
 * router) — used by the Calendar page's prompt bar, which always wants the
 * "calendar" agent specifically rather than whichever one the CEO picks. */
export async function startAgentRun(agentKey: string, goal: string): Promise<string> {
  const { id } = await fetchJSON<{ id: string }>(`/api/agents/${agentKey}/runs`, { method: "POST", body: JSON.stringify({ goal }) });
  return id;
}

export async function replyToRun(id: string, message: string): Promise<void> {
  await fetchJSON(`/api/runs/${id}/reply`, { method: "POST", body: JSON.stringify({ message }) });
}

export async function cancelRun(id: string): Promise<void> {
  await fetchJSON(`/api/runs/${id}/cancel`, { method: "POST" });
}

/** Uploads one file, extracting its text server-side — the resulting object
 * is what POST /api/runs's `attachments` array expects verbatim. Replies
 * (/api/runs/:id/reply) don't accept attachments at all, only the initial
 * goal does — so this is only wired into the Home prompt bar, not Chat's
 * reply box. */
export async function uploadAttachment(file: File): Promise<Attachment> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/uploads", { method: "POST", body: form });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.error || "Upload failed.");
  return data as Attachment;
}
