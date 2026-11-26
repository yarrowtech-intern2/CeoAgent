import { randomUUID } from "node:crypto";
import { readDoc, writeDoc, docExists } from "../storage.js";
import { join } from "node:path";
import { getDataDir } from "../paths.js";

export interface ProjectRecord {
  id: string;
  name: string;
  /** Freeform context prepended to every chat started inside this project. */
  instructions: string;
  createdAt: string;
}

function dataFile(): string {
  return join(getDataDir(), "projects.json");
}

const stores = new Map<string, Map<string, ProjectRecord>>();

function getStore(): Map<string, ProjectRecord> {
  const file = dataFile();
  const existing = stores.get(file);
  if (existing) return existing;
  const map = new Map<string, ProjectRecord>();
  if (docExists(file)) {
    const raw: ProjectRecord[] = readDoc(file)!;
    for (const p of raw) map.set(p.id, p);
  }
  stores.set(file, map);
  return map;
}

function persist() {
  writeDoc(dataFile(), [...getStore().values()]);
}

export function createProject(name: string, instructions: string): ProjectRecord {
  const record: ProjectRecord = {
    id: randomUUID(),
    name,
    instructions,
    createdAt: new Date().toISOString(),
  };
  getStore().set(record.id, record);
  persist();
  return record;
}

export function getProject(id: string): ProjectRecord | undefined {
  return getStore().get(id);
}

export function listProjects(): ProjectRecord[] {
  return [...getStore().values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function updateProject(id: string, patch: { name?: string; instructions?: string }): ProjectRecord | undefined {
  const record = getStore().get(id);
  if (!record) return undefined;
  if (patch.name !== undefined) record.name = patch.name;
  if (patch.instructions !== undefined) record.instructions = patch.instructions;
  persist();
  return record;
}

/** Hard delete — the project's chats are not deleted, just unlinked (see
 * server/index.ts, which clears projectId off any run pointing at it). */
export function deleteProject(id: string): boolean {
  const ok = getStore().delete(id);
  if (ok) persist();
  return ok;
}
