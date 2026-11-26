// Thin wrapper around the SAME authenticated /api/* endpoints ceopro and
// ceounik already use — no new backend routes, nothing here changes how
// those endpoints behave.

export class AuthError extends Error {}

export async function fetchJSON<T = unknown>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(opts?.headers || {}) },
    ...opts,
  });
  if (res.status === 401) throw new AuthError("authentication required");
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.error) || `${res.status} ${res.statusText}`);
  return data as T;
}

export interface Tenant {
  userId?: string;
  name?: string;
  email?: string;
  orgName?: string;
}

export interface Department {
  key: string;
  label: string;
  icon: string;
  tagline: string;
  color: { light: string; dark: string };
}

export type RunEvent =
  | { type: "text"; source: string; text: string; ts: string }
  | { type: "tool_use"; source: string; name: string; input: unknown; toolUseId: string; ts: string }
  | { type: "tool_result"; toolUseId: string; text: string; isError: boolean; ts: string }
  | { type: "done"; status: "success" | "error"; summary?: string; error?: string; costUsd: number; ts: string };

/** Already-extracted text content (not raw bytes) — the shape /api/uploads
 * returns, and the exact shape POST /api/runs's `attachments` array expects
 * back. */
export interface Attachment {
  filename: string;
  text: string;
  truncated?: boolean;
  path?: string;
}

export interface RunSummary {
  id: string;
  goal: string;
  agentKey: string;
  status: "running" | "success" | "error" | string;
  createdAt: string;
  finishedAt?: string;
  costUsd?: number;
  summary?: string;
  archived: boolean;
  pinned: boolean;
  projectId?: string;
}

export interface RunDetail extends RunSummary {
  events: RunEvent[];
  sessionId?: string;
}

export interface UiThemeInfo {
  uiTheme: string;
  themes: string[];
}

export interface Lead {
  id: string;
  name: string;
  company?: string;
  stage: string;
  value?: number;
  currency?: string;
  owner?: string;
}

export interface PlaybookItem {
  id: string;
  type: string;
  platform?: string;
  link?: string;
  details?: string;
  done?: boolean;
}

export interface PortfolioProject {
  id: string;
  name: string;
}

export type Recurrence =
  | { type: "once"; date: string }
  | { type: "daily"; startDate: string; endDate?: string }
  | { type: "weekly"; weekdays: number[]; startDate: string; endDate?: string };

export interface Schedule {
  id: string;
  label: string;
  goal: string;
  agentKey: string;
  time: string;
  recurrence: Recurrence;
  enabled: boolean;
}

export interface MemoryEntry {
  id: string;
  title: string;
  content: string;
  source: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  agentKey: string;
  createdAt: string;
}

export interface FileEntry {
  name: string;
  /** Virtual path segment to navigate into this entry with — NOT always the
   * same as `name`: at the top level, `name` is a human label ("Agent
   * Files") but `path` is the real root key ("workspace") the API expects. */
  path: string;
  type: "dir" | "file";
  size: number | null;
  modifiedAt: string | null;
}

export interface Account {
  key: string;
  label: string;
  connected: boolean;
  connectUrl?: string;
  configHint?: string;
  signupUrl?: string;
}

export interface ToolEntry {
  key: string;
  label: string;
  examplePrompt: string;
}

export interface AnalyticsData {
  totals: {
    totalRuns: number;
    successRuns: number;
    errorRuns: number;
    runningRuns: number;
    totalCostUsd: number;
    totalDocuments: number;
    totalLinearTasks: number;
  };
  runsByDay: { date: string; count: number }[];
  runsByDepartment: { key: string; label: string; count: number }[];
  recentErrors: { id: string; goal: string; agentKey: string; createdAt: string; error: string }[];
}

export interface SettingsField {
  envVar: string;
  label: string;
  group: string;
  isSet: boolean;
  masked: string | null;
}
