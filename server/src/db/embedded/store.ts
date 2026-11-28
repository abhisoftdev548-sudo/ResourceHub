import { EJSON, ObjectId } from "bson";
import fs from "node:fs";
import path from "node:path";
import { resolvePath, matchFilter, type Document, type Filter } from "./query.js";

export interface IndexSpec {
  key: Record<string, 1 | -1>;
  name: string;
  unique?: boolean;
  sparse?: boolean;
}

interface CollectionData {
  name: string;
  docs: Document[];
  indexes: IndexSpec[];
}

interface DatabaseSnapshot {
  version: 1;
  collections: CollectionData[];
}

/** In-memory document store with JSON persistence (used by the embedded engine). */
export class DataStore {
  private collections = new Map<string, CollectionData>();
  private saveTimer: NodeJS.Timeout | null = null;
  readonly persistPath: string | null;

  constructor(persistPath: string | null) {
    this.persistPath = persistPath;
    this.load();
  }

  private load() {
    if (!this.persistPath || !fs.existsSync(this.persistPath)) return;
    try {
      const raw = fs.readFileSync(this.persistPath, "utf8");
      const snapshot = EJSON.parse(raw, { relaxed: false }) as unknown as DatabaseSnapshot;
      for (const col of snapshot.collections ?? []) {
        this.collections.set(col.name, {
          name: col.name,
          docs: col.docs ?? [],
          indexes: col.indexes ?? [],
        });
      }
    } catch (err) {
      console.warn("Embedded store: could not load snapshot, starting empty:", (err as Error).message);
    }
  }

  scheduleSave() {
    if (!this.persistPath) return;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, 250);
  }

  saveNow() {
    if (!this.persistPath) return;
    try {
      const snapshot: DatabaseSnapshot = {
        version: 1,
        collections: [...this.collections.values()],
      };
      const json = EJSON.stringify(snapshot, { relaxed: false });
      fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
      const tmp = `${this.persistPath}.tmp`;
      fs.writeFileSync(tmp, json, "utf8");
      fs.renameSync(tmp, this.persistPath);
    } catch (err) {
      console.warn("Embedded store: persist failed:", (err as Error).message);
    }
  }

  listCollections(): CollectionData[] {
    return [...this.collections.values()];
  }

  getOrCreate(name: string): CollectionData {
    let col = this.collections.get(name);
    if (!col) {
      col = { name, docs: [], indexes: [] };
      this.collections.set(name, col);
    }
    return col;
  }

  has(name: string): boolean {
    return this.collections.has(name);
  }

  drop(name: string): boolean {
    const existed = this.collections.delete(name);
    if (existed) this.scheduleSave();
    return existed;
  }

  find(name: string, filter: Filter): Document[] {
    const col = this.collections.get(name);
    if (!col) return [];
    return col.docs.filter((d) => matchFilter(d, filter));
  }

  insert(name: string, doc: Document): { doc: Document; error: string | null } {
    const col = this.getOrCreate(name);
    if (doc._id === undefined || doc._id === null) doc._id = new ObjectId();
    const id = String(doc._id);

    if (process.env.EMBEDDED_DB_TRACE) {
      console.log("[embedded] store.insert", name, "indexes:", JSON.stringify(col.indexes), "docs:", col.docs.length);
    }

    // Unique index enforcement
    for (const idx of col.indexes) {
      if (!idx.unique) continue;
      const keyPaths = Object.keys(idx.key);
      const allMissing = keyPaths.every((k) => resolvePath(doc, k)[0] === undefined);
      if (allMissing && idx.sparse) continue;
      const dup = col.docs.find((d) => {
        if (String(d._id) === id) return false;
        return keyPaths.every((k) => {
          const a = resolvePath(d, k)[0];
          const b = resolvePath(doc, k)[0];
          return a !== undefined && b !== undefined && String(a) === String(b);
        });
      });
      if (dup) {
        return {
          doc,
          error: `E11000 duplicate key error collection: ${name} index: ${idx.name} dup key: ${JSON.stringify(
            Object.fromEntries(keyPaths.map((k) => [k, resolvePath(doc, k)[0]])),
          )}`,
        };
      }
    }

    col.docs.push(doc);
    this.scheduleSave();
    return { doc, error: null };
  }

  update(name: string, id: string, mutator: (doc: Document) => void): boolean {
    const col = this.collections.get(name);
    if (!col) return false;
    const doc = col.docs.find((d) => String(d._id) === id);
    if (!doc) return false;
    mutator(doc);
    this.scheduleSave();
    return true;
  }

  delete(name: string, predicate: (doc: Document) => boolean): number {
    const col = this.collections.get(name);
    if (!col) return 0;
    const before = col.docs.length;
    col.docs = col.docs.filter((d) => !predicate(d));
    const removed = before - col.docs.length;
    if (removed > 0) this.scheduleSave();
    return removed;
  }

  getIndexes(name: string): IndexSpec[] {
    return this.collections.get(name)?.indexes ?? [];
  }

  createIndex(name: string, spec: IndexSpec): void {
    const col = this.getOrCreate(name);
    const existing = col.indexes.find((i) => i.name === spec.name);
    if (existing) {
      Object.assign(existing, spec);
    } else {
      col.indexes.push(spec);
    }
    this.scheduleSave();
  }

  dropIndexes(name: string, indexName?: string): void {
    const col = this.collections.get(name);
    if (!col) return;
    if (!indexName || indexName === "*") col.indexes = [];
    else col.indexes = col.indexes.filter((i) => i.name !== indexName);
    this.scheduleSave();
  }

  allDocs(name: string): Document[] {
    return this.collections.get(name)?.docs ?? [];
  }
}
