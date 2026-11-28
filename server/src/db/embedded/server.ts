import net from "node:net";
import { ObjectId, Long, Int32 } from "bson";
import { parseMessage, buildResponse, buildReply, OP_MSG } from "./wire.js";
import { DataStore, type IndexSpec } from "./store.js";
import { matchFilter, buildComparator, projectDoc, clone, type Document, type Filter } from "./query.js";
import { applyUpdate, buildUpsertBase } from "./update.js";
import { runPipeline, lookupTable } from "./aggregate.js";

const EMBEDDED_VERSION = "6.0.14";

type CommandContext = { db: string };

let requestCounter = 1;

function ok(extra: Record<string, unknown> = {}): Document {
  return { ok: 1, ...extra };
}

function fail(message: string, code = 59, codeName = "CommandNotFound"): Document {
  return { ok: 0, errmsg: message, code, codeName };
}

function ns(db: string, coll: string) {
  return `${db}.${coll}`;
}

function cursorResponse(db: string, coll: string, firstBatch: unknown[]) {
  return {
    ok: 1,
    cursor: { id: Long.fromNumber(0), ns: ns(db, coll), firstBatch },
  };
}

function commandName(cmd: Document): string {
  const firstKey = Object.keys(cmd)[0];
  return firstKey ?? "";
}

/** Strips driver-internal fields before command processing. */
function cleanCommand(cmd: Document): Document {
  const out: Document = {};
  for (const [k, v] of Object.entries(cmd)) {
    if (k === "$db" || k === "$clusterTime" || k === "$readPreference" || k === "lsid" || k === "txnNumber" || k === "autocommit" || k === "writeConcern" || k === "apiVersion" || k === "apiStrict" || k === "apiDeprecationErrors" || k === "client" || k === "compression" || k === "helloOk") continue;
    out[k] = v;
  }
  return out;
}

export class EmbeddedMongoServer {
  private server: net.Server;
  private store: DataStore;
  private sockets = new Set<net.Socket>();
  readonly port: number;

  constructor(port: number, persistPath: string | null) {
    this.port = port;
    this.store = new DataStore(persistPath);
    this.server = net.createServer((socket) => this.onConnection(socket));
  }

  private onConnection(socket: net.Socket) {
    socket.setNoDelay(true);
    this.sockets.add(socket);
    let buffer = Buffer.alloc(0);
    if (process.env.EMBEDDED_DB_TRACE) console.log("[embedded] connection open");
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      try {
        for (;;) {
          const parsed = parseMessage(buffer);
          if (!parsed) break;
          buffer = buffer.subarray(parsed.bytesConsumed);
          const { message } = parsed;
          if (process.env.EMBEDDED_DB_TRACE) {
            console.log("[embedded] recv op", message.opCode, Object.keys(message.document).slice(0, 4).join(","));
          }
          if (message.opCode !== OP_MSG && message.opCode !== 2004) {
            if (process.env.EMBEDDED_DB_TRACE) console.log("[embedded] ignoring opcode", message.opCode);
            continue;
          }
          const responseDoc = this.dispatch(message.document);
          const reply =
            message.opCode === 2004
              ? buildReply(message.requestID, requestCounter++, responseDoc as Parameters<typeof buildResponse>[2])
              : buildResponse(message.requestID, requestCounter++, responseDoc as Parameters<typeof buildResponse>[2]);
          socket.write(reply);
        }
      } catch (err) {
        if (process.env.EMBEDDED_DB_TRACE) console.log("[embedded] frame error:", (err as Error).message);
        socket.destroy(err as Error);
      }
    });
    socket.on("error", () => {
      this.sockets.delete(socket);
    });
    socket.on("close", () => {
      this.sockets.delete(socket);
    });
  }

  private dispatch(rawCmd: Document): Document {
    const cmd = cleanCommand(rawCmd);
    const name = commandName(rawCmd);
    const ctx: CommandContext = { db: String(rawCmd.$db ?? "test") };

    try {
      switch (name) {
        case "hello":
        case "isMaster":
        case "ismaster":
          return this.hello();
        case "ping":
          return ok();
        case "buildInfo":
        case "buildinfo":
          return {
            ok: 1,
            version: EMBEDDED_VERSION,
            versionArray: [6, 0, 14, 0],
            bits: 64,
            debug: false,
            gitVersion: "embedded",
            openssl: { running: "none", compiled: "none" },
            modules: [],
            allocator: "tcmalloc",
            javascriptEngine: "mozjs",
            sysInfo: "deprecated",
            storageEngines: ["embedded"],
          };
        case "insert":
          return this.insert(ctx, cmd);
        case "update":
          return this.update(ctx, cmd);
        case "delete":
          return this.delete(ctx, cmd);
        case "find":
          return this.find(ctx, cmd);
        case "findAndModify":
          return this.findAndModify(ctx, cmd);
        case "aggregate":
          return this.aggregate(ctx, cmd);
        case "count":
          return this.count(ctx, cmd);
        case "distinct":
          return this.distinct(ctx, cmd);
        case "create":
          this.store.getOrCreate(String(cmd.create));
          return ok({ ok: 1 });
        case "createIndexes":
          return this.createIndexes(ctx, cmd);
        case "listIndexes":
          return this.listIndexes(ctx, cmd);
        case "dropIndexes":
          this.store.dropIndexes(String(cmd.dropIndexes), cmd.index ? String(cmd.index) : undefined);
          return ok();
        case "drop":
          this.store.drop(String(cmd.drop));
          return ok();
        case "listCollections":
          return this.listCollections(ctx, cmd);
        case "listDatabases":
          return this.listDatabases();
        case "getMore":
          return cursorResponse(ctx.db, String(cmd.collection), []);
        case "killCursors":
          return ok({ cursorsKilled: cmd.cursors ?? [], cursorsNotFound: [], cursorsAlive: [] });
        case "endSessions":
        case "startSession":
        case "commitTransaction":
        case "abortTransaction":
        case "killAllSessions":
        case "refreshSessions":
          return ok();
        case "connectionStatus":
          return { ok: 1, authInfo: { authenticatedUsers: [], authenticatedUserRoles: [] } };
        case "getLog":
          return { ok: 1, totalLinesWritten: 0, log: [] };
        case "getParameter":
          return ok({ ok: 1, featureCompatibilityVersion: { version: "6.0" }, maxBsonObjectSize: 16777216 });
        case "collStats":
        case "dbStats":
          return ok({ ok: 1, size: 0, count: 0 });
        case "explain":
          return ok({ ok: 1, queryPlanner: { namespace: "embedded" } });
        default:
          return fail(`no such command: '${name}'`, 59, "CommandNotFound");
      }
    } catch (err) {
      const message = (err as Error).message ?? "internal error";
      const code = message.startsWith("E11000") ? 11000 : 2;
      return { ok: 0, errmsg: message, code, codeName: code === 11000 ? "DuplicateKey" : "BadValue" };
    }
  }

  private hello(): Document {
    return {
      ok: 1,
      isWritablePrimary: true,
      ismaster: true,
      helloOk: true,
      maxBsonObjectSize: 16777216,
      maxMessageSizeBytes: 48000000,
      maxWriteBatchSize: 100000,
      maxTimeMS: 60000,
      logicalSessionTimeoutMinutes: 30,
      connectionId: Long.fromNumber(1),
      minWireVersion: 0,
      maxWireVersion: 21,
      readOnly: false,
      // No compression negotiated — payloads stay uncompressed.
    };
  }

  private insert(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.insert);
    const docs = (cmd.documents as Document[]) ?? [];
    let n = 0;
    const writeErrors: Document[] = [];
    const ordered = cmd.ordered !== false;

    for (let index = 0; index < docs.length; index++) {
      const prepared = clone(docs[index]);
      if (prepared._id === undefined || prepared._id === null) prepared._id = new ObjectId();
      const { error } = this.store.insert(coll, prepared);
      if (error) {
        writeErrors.push({ index, code: 11000, errmsg: error });
        if (ordered) break;
      } else {
        n += 1;
      }
    }

    this.syncLookup();
    const result: Document = { ok: 1, n };
    if (writeErrors.length > 0) result.writeErrors = writeErrors;
    return result;
  }

  private update(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.update);
    const updates = (cmd.updates as Document[]) ?? [];
    let n = 0;
    let nModified = 0;
    const upserted: Document[] = [];
    const writeErrors: Document[] = [];

    updates.forEach((u, index) => {
      const filter = (u.q ?? {}) as Filter;
      const update = (u.u ?? {}) as Record<string, unknown>;
      const multi = Boolean(u.multi);
      const upsert = Boolean(u.upsert);

      const matches = this.store.find(coll, filter).slice(0, multi ? Infinity : 1);
      if (matches.length > 0) {
        for (const doc of matches) {
          const id = String(doc._id);
          this.store.update(coll, id, (target) => {
            const modified = applyUpdate(target, update, false);
            if (modified) nModified += 1;
          });
          n += 1;
        }
      } else if (upsert) {
        const base = buildUpsertBase(filter);
        applyUpdate(base, update, true);
        const { error } = this.store.insert(coll, base);
        if (error) {
          writeErrors.push({ index, code: 11000, errmsg: error });
        } else {
          upserted.push({ index, _id: base._id });
          n += 1;
        }
      }
    });

    this.syncLookup();
    const result: Document = { ok: 1, n, nModified };
    if (upserted.length > 0) result.upserted = upserted;
    if (writeErrors.length > 0) result.writeErrors = writeErrors;
    return result;
  }

  private delete(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.delete);
    const deletes = (cmd.deletes as Document[]) ?? [];
    let n = 0;
    for (const d of deletes) {
      const filter = (d.q ?? {}) as Filter;
      const limit = Number(d.limit ?? 0);
      const matches = this.store.find(coll, filter);
      const targets = limit === 1 ? matches.slice(0, 1) : matches;
      const ids = new Set(targets.map((t) => String(t._id)));
      n += this.store.delete(coll, (doc) => ids.has(String(doc._id)));
    }
    this.syncLookup();
    return { ok: 1, n };
  }

  private find(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.find);
    const filter = (cmd.filter ?? {}) as Filter;
    const sort = cmd.sort as Record<string, 1 | -1> | undefined;
    const skip = Number(cmd.skip ?? 0);
    const rawLimit = Number(cmd.limit ?? 0);
    const projection = cmd.projection as Record<string, unknown> | undefined;

    let docs = this.store.find(coll, filter);
    if (sort) docs = [...docs].sort(buildComparator(sort));
    if (skip > 0) docs = docs.slice(skip);
    const limit = Math.abs(rawLimit);
    if (limit > 0) docs = docs.slice(0, limit);
    const batch = docs.map((d) => projectDoc(d, projection));
    return cursorResponse(ctx.db, coll, batch);
  }

  private findAndModify(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.findAndModify);
    const filter = (cmd.query ?? {}) as Filter;
    const sort = cmd.sort as Record<string, 1 | -1> | undefined;
    const remove = Boolean(cmd.remove);
    const update = cmd.update as Record<string, unknown> | undefined;
    const upsert = Boolean(cmd.upsert);
    const returnNew = Boolean(cmd.new);
    const projection = cmd.fields as Record<string, unknown> | undefined;

    let docs = this.store.find(coll, filter);
    if (sort) docs = [...docs].sort(buildComparator(sort));
    const target = docs[0];

    if (remove) {
      if (!target) return { ok: 1, value: null, lastErrorObject: { n: 0 } };
      const id = String(target._id);
      this.store.delete(coll, (d) => String(d._id) === id);
      this.syncLookup();
      return { ok: 1, value: projectDoc(target, projection), lastErrorObject: { n: 1 } };
    }

    if (!update) return fail("findAndModify requires update or remove", 2, "BadValue");

    if (!target) {
      if (!upsert) return { ok: 1, value: null, lastErrorObject: { n: 0, updatedExisting: false } };
      const base = buildUpsertBase(filter);
      applyUpdate(base, update, true);
      this.store.insert(coll, base);
      this.syncLookup();
      return {
        ok: 1,
        value: projectDoc(base, projection),
        lastErrorObject: { n: 1, updatedExisting: false, upserted: base._id },
      };
    }

    const id = String(target._id);
    const before = clone(target);
    this.store.update(coll, id, (doc) => {
      applyUpdate(doc, update, false);
    });
    this.syncLookup();
    const after = this.store.find(coll, { _id: target._id } as Filter)[0] ?? target;
    return {
      ok: 1,
      value: projectDoc(returnNew ? after : before, projection),
      lastErrorObject: { n: 1, updatedExisting: true },
    };
  }

  private aggregate(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.aggregate);
    const pipeline = (cmd.pipeline as Document[]) ?? [];
    const docs = coll === "1" ? [] : this.store.allDocs(coll);
    const out = runPipeline(docs.map((d) => clone(d)), pipeline);
    return cursorResponse(ctx.db, coll, out);
  }

  private count(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.count);
    const filter = (cmd.query ?? {}) as Filter;
    const n = this.store.find(coll, filter).length;
    return { ok: 1, n };
  }

  private distinct(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.distinct);
    const key = String(cmd.key);
    const filter = (cmd.query ?? {}) as Filter;
    const values: unknown[] = [];
    for (const doc of this.store.find(coll, filter)) {
      const parts = key.split(".");
      let node: unknown = doc;
      for (const p of parts) {
        if (node === null || node === undefined || typeof node !== "object") {
          node = undefined;
          break;
        }
        node = (node as Document)[p];
      }
      const items = Array.isArray(node) ? node : [node];
      for (const item of items) {
        if (item === undefined) continue;
        if (!values.some((v) => JSON.stringify(v) === JSON.stringify(item))) values.push(item);
      }
    }
    return { ok: 1, values };
  }

  private createIndexes(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.createIndexes);
    const indexes = (cmd.indexes as Document[]) ?? [];
    if (process.env.EMBEDDED_DB_TRACE) {
      console.log("[embedded] createIndexes payload:", JSON.stringify(indexes));
    }
    this.store.getOrCreate(coll);
    let numBefore = this.store.getIndexes(coll).length;
    for (const idx of indexes) {
      const key = (idx.key ?? {}) as Record<string, 1 | -1>;
      const name = String(idx.name ?? Object.keys(key).map((k) => `${k}_${key[k]}`).join("_"));
      const spec: IndexSpec = { key, name, unique: Boolean(idx.unique), sparse: Boolean(idx.sparse) };
      this.store.createIndex(coll, spec);
    }
    return { ok: 1, numIndexesBefore: numBefore, numIndexesAfter: this.store.getIndexes(coll).length, createdCollectionAutomatically: true };
  }

  private listIndexes(ctx: CommandContext, cmd: Document): Document {
    const coll = String(cmd.listIndexes);
    const indexes = this.store.getIndexes(coll);
    const batch = [
      { v: 2, key: { _id: 1 }, name: "_id_", ns: ns(ctx.db, coll) },
      ...indexes.map((i) => ({ v: 2, key: i.key, name: i.name, ns: ns(ctx.db, coll), unique: i.unique, sparse: i.sparse })),
    ];
    return cursorResponse(ctx.db, coll, batch);
  }

  private listCollections(ctx: CommandContext, cmd: Document): Document {
    const nameOnly = Boolean(cmd.nameOnly);
    const batch = this.store.listCollections().map((c) => {
      const base: Document = { name: c.name, type: "collection" };
      if (!nameOnly) {
        base.options = {};
        base.info = { readOnly: false, uuid: new ObjectId() };
      }
      return base;
    });
    return cursorResponse(ctx.db, "$cmd.listCollections", batch);
  }

  private listDatabases(): Document {
    return {
      ok: 1,
      databases: [{ name: "resourcehub", sizeOnDisk: 1, empty: this.store.listCollections().length === 0 }],
      totalSize: 1,
    };
  }

  /** Keeps $lookup sources in sync with the store. */
  private syncLookup() {
    lookupTable.clear();
    for (const col of this.store.listCollections()) {
      lookupTable.set(col.name, col.docs);
    }
  }

  async listen(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(this.port, "127.0.0.1", () => {
        const addr = this.server.address();
        resolve(typeof addr === "object" && addr ? addr.port : this.port);
      });
    });
  }

  async close(): Promise<void> {
    this.store.saveNow();
    for (const socket of this.sockets) socket.destroy();
    return new Promise((resolve) => {
      this.server.close(() => resolve());
    });
  }
}
