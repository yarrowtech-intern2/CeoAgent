import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { google } from "googleapis";
import { existsSync, mkdirSync } from "node:fs";
import { readDoc, writeDoc, docExists, deleteDoc } from "../storage.js";
import { join } from "node:path";
import { getDataDir } from "../paths.js";
import { getEnvValue } from "../server/settings.js";
import { defineTool } from "../providers/toolAdapter.js";

function tokenFile(): string {
  return join(getDataDir(), "drive-token.json");
}

// drive.file (not the full "drive" scope) — the agent can only see/manage
// files it creates itself through this connection (plus anything a user
// explicitly picks via Google's file picker, which this app doesn't use).
// It can't browse or read the rest of the connected Drive account. Chosen
// deliberately: it's the least-privilege scope that still lets the agent
// create, read back, and organize its own files, and Google doesn't require
// app verification for it the way it does for broader Drive scopes.
const SCOPES = ["https://www.googleapis.com/auth/drive.file"];

function ensureDir() {
  const dir = getDataDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function getOAuthClient() {
  const clientId = getEnvValue("GOOGLE_CLIENT_ID");
  const clientSecret = getEnvValue("GOOGLE_CLIENT_SECRET");
  const redirectUri =
    process.env.GOOGLE_DRIVE_REDIRECT_URI ?? `http://localhost:${process.env.PORT ?? 3000}/auth/drive/callback`;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function isDriveConnected(): boolean {
  return docExists(tokenFile());
}

export function disconnectDrive() {
  const file = tokenFile();
  if (docExists(file)) deleteDoc(file);
}

export function getDriveAuthUrl(state?: string): string {
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

export async function handleDriveCallback(code: string): Promise<void> {
  const client = getOAuthClient();
  const { tokens } = await client.getToken(code);
  ensureDir();
  writeDoc(tokenFile(), tokens);
}

function getAuthedClient() {
  if (!isDriveConnected()) throw new Error("Google Drive is not connected");
  const client = getOAuthClient();
  const file = tokenFile();
  const tokens = readDoc(file)!;
  client.setCredentials(tokens);
  client.on("tokens", (newTokens) => {
    // Persist refreshed access tokens so we don't re-prompt for consent.
    writeDoc(file, { ...tokens, ...newTokens });
  });
  return google.drive({ version: "v3", auth: client });
}

const FOLDER_MIME = "application/vnd.google-apps.folder";
// Native Google Docs/Sheets/Slides have no downloadable bytes of their own —
// files.get(alt:"media") 403s on them. They must be exported to a concrete
// format instead; these are the readable ones this tool's read_drive_file
// falls back to automatically.
const EXPORT_MIME_BY_GOOGLE_TYPE: Record<string, string> = {
  "application/vnd.google-apps.document": "text/plain",
  "application/vnd.google-apps.spreadsheet": "text/csv",
  "application/vnd.google-apps.presentation": "text/plain",
};

const listDriveFilesDef = defineTool(
  "list_drive_files",
  "List files/folders visible to this app in the connected Google Drive — only files this app has created, or that were explicitly shared with it (the connection uses Drive's least-privilege 'app file' scope, not full Drive access). Optionally filter to one folder, or search by name.",
  {
    folderId: z.string().optional().describe("List only direct children of this folder id (from a prior list/create_drive_folder call). Omit to list everything visible."),
    query: z.string().optional().describe("Filter by name, substring match, e.g. 'Q3 report'"),
    maxResults: z.number().int().min(1).max(100).default(25),
  },
  async ({ folderId, query, maxResults }) => {
    const drive = getAuthedClient();
    const clauses = ["trashed = false"];
    if (folderId) clauses.push(`'${folderId}' in parents`);
    if (query) clauses.push(`name contains '${query.replace(/'/g, "\\'")}'`);
    const list = await drive.files.list({
      q: clauses.join(" and "),
      pageSize: maxResults,
      fields: "files(id, name, mimeType, modifiedTime, size, webViewLink)",
    });
    const files = list.data.files ?? [];
    if (!files.length) return { content: [{ type: "text" as const, text: "No files found." }] };
    const lines = files.map((f) => {
      const kind = f.mimeType === FOLDER_MIME ? "[folder]" : `[${f.mimeType}]`;
      const size = f.size ? `, ${f.size} bytes` : "";
      return `- [${f.id}] ${f.name} ${kind}${size}, modified ${f.modifiedTime} — ${f.webViewLink ?? ""}`;
    });
    return { content: [{ type: "text" as const, text: lines.join("\n") }] };
  },
);

const readDriveFileDef = defineTool(
  "read_drive_file",
  "Read a Drive file's text content by its id (from list_drive_files). Native Google Docs/Sheets/Slides are automatically exported to plain text/CSV first, since Drive stores no raw bytes for those.",
  { fileId: z.string() },
  async ({ fileId }) => {
    const drive = getAuthedClient();
    const meta = await drive.files.get({ fileId, fields: "name, mimeType" });
    const mimeType = meta.data.mimeType ?? "";
    const exportMime = EXPORT_MIME_BY_GOOGLE_TYPE[mimeType];
    try {
      const res = exportMime
        ? await drive.files.export({ fileId, mimeType: exportMime }, { responseType: "text" })
        : await drive.files.get({ fileId, alt: "media" }, { responseType: "text" });
      const text = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
      return { content: [{ type: "text" as const, text: `${meta.data.name} (${mimeType}):\n\n${text}` }] };
    } catch (err) {
      return { content: [{ type: "text" as const, text: `Error reading ${meta.data.name}: ${err instanceof Error ? err.message : String(err)}` }], isError: true };
    }
  },
);

const createDriveFolderDef = defineTool(
  "create_drive_folder",
  "Create a folder in the connected Google Drive. Returns its id for use as a parentId on other drive tools.",
  {
    name: z.string(),
    parentId: z.string().optional().describe("Parent folder id to nest inside — omit to create at the top level"),
  },
  async ({ name, parentId }) => {
    const drive = getAuthedClient();
    const folder = await drive.files.create({
      requestBody: { name, mimeType: FOLDER_MIME, parents: parentId ? [parentId] : undefined },
      fields: "id, webViewLink",
    });
    return {
      content: [{ type: "text" as const, text: `Folder created (id: ${folder.data.id}): "${name}" — ${folder.data.webViewLink ?? ""}` }],
    };
  },
);

const uploadDriveFileDef = defineTool(
  "upload_drive_file",
  "Create a new text-based file (e.g. a report, CSV, markdown doc) in the connected Google Drive. For binary files, use a different workflow — this tool only accepts text content.",
  {
    name: z.string(),
    content: z.string().describe("The file's full text content"),
    mimeType: z.string().optional().default("text/plain").describe("e.g. 'text/plain', 'text/csv', 'text/markdown'"),
    parentId: z.string().optional().describe("Folder id to upload into — omit to create at the top level"),
  },
  async ({ name, content, mimeType, parentId }) => {
    const drive = getAuthedClient();
    const file = await drive.files.create({
      requestBody: { name, parents: parentId ? [parentId] : undefined },
      media: { mimeType, body: content },
      fields: "id, webViewLink",
    });
    return {
      content: [{ type: "text" as const, text: `File uploaded (id: ${file.data.id}): "${name}" — ${file.data.webViewLink ?? ""}` }],
    };
  },
);

const shareDriveFileDef = defineTool(
  "share_drive_file",
  "Grant another person access to a Drive file/folder by email. Notifies them and exposes the file to someone outside the organization's own account — only use when explicitly told to share, and with the access level actually requested.",
  {
    fileId: z.string(),
    email: z.string().describe("Email address to share with"),
    role: z.enum(["reader", "commenter", "writer"]).default("reader"),
  },
  async ({ fileId, email, role }) => {
    const drive = getAuthedClient();
    try {
      await drive.permissions.create({
        fileId,
        requestBody: { type: "user", role, emailAddress: email },
        sendNotificationEmail: true,
      });
      return { content: [{ type: "text" as const, text: `Shared ${fileId} with ${email} as ${role}.` }] };
    } catch (err) {
      return { content: [{ type: "text" as const, text: `Error sharing: ${err instanceof Error ? err.message : String(err)}` }], isError: true };
    }
  },
);

const deleteDriveFileDef = defineTool(
  "delete_drive_file",
  "Permanently delete a file/folder this app created in Drive, by id. Irreversible.",
  { fileId: z.string() },
  async ({ fileId }) => {
    const drive = getAuthedClient();
    try {
      await drive.files.delete({ fileId });
      return { content: [{ type: "text" as const, text: `Deleted ${fileId}.` }] };
    } catch (err) {
      return { content: [{ type: "text" as const, text: `Error deleting ${fileId}: ${err instanceof Error ? err.message : String(err)}` }], isError: true };
    }
  },
);

export const DRIVE_TOOLS = [
  "mcp__drive__list_drive_files",
  "mcp__drive__read_drive_file",
  "mcp__drive__create_drive_folder",
  "mcp__drive__upload_drive_file",
  "mcp__drive__share_drive_file",
  "mcp__drive__delete_drive_file",
];

export const DRIVE_TOOL_DEFS = [
  listDriveFilesDef,
  readDriveFileDef,
  createDriveFolderDef,
  uploadDriveFileDef,
  shareDriveFileDef,
  deleteDriveFileDef,
];

export const driveServer = createSdkMcpServer({
  name: "drive",
  version: "1.0.0",
  instructions:
    "Tools for the connected Google Drive account, scoped to files this app itself created (drive.file scope — it cannot see pre-existing files in the user's Drive that weren't created through here). Use create_drive_folder/upload_drive_file to produce real deliverables there instead of just describing them. share_drive_file is irreversible-ish (notifies the recipient and grants real access) — only use it when explicitly told to share, with the exact access level requested.",
  tools: DRIVE_TOOL_DEFS.map((d) => tool(d.name, d.description, d.shape, d.handler)),
});
