import { compareValues } from "./values.js";
import { matchFilter, projectDoc, resolvePath, clone, setPath, type Document, type Filter } from "./query.js";

type Stage = Record<string, unknown>;

/** Evaluates a simple aggregate expression against a document. */
export function evaluateExpression(expr: unknown, doc: Document): unknown {
  if (expr === null || typeof expr !== "object" || Array.isArray(expr) || expr instanceof Date) {
    return expr;
  }
  const entries = Object.entries(expr as Record<string, unknown>);
  if (entries.length === 1) {
    const [op, arg] = entries[0];
    if (op.startsWith("$")) {
      switch (op) {
        case "$sum":
          return arg; // handled by accumulators; literal fallback
        case "$toLower":
          return String(evaluateExpression(arg, doc)).toLowerCase();
        case "$toUpper":
          return String(evaluateExpression(arg, doc)).toUpperCase();
        case "$concat":
          return (arg as unknown[]).map((a) => String(evaluateExpression(a, doc))).join("");
        case "$literal":
          return arg;
        case "$size":
          return Array.isArray(evaluateExpression(arg, doc)) ? (evaluateExpression(arg, doc) as unknown[]).length : 0;
        case "$add":
        case "$multiply": {
          const nums = (arg as unknown[]).map((a) => Number(evaluateExpression(a, doc)));
          return op === "$add" ? nums.reduce((s, n) => s + n, 0) : nums.reduce((s, n) => s * n, 1);
        }
        case "$subtract": {
          const [a, b] = (arg as unknown[]).map((x) => Number(evaluateExpression(x, doc)));
          return a - b;
        }
        case "$divide": {
          const [a, b] = (arg as unknown[]).map((x) => Number(evaluateExpression(x, doc)));
          return a / b;
        }
        case "$ifNull": {
          const [a, b] = arg as [unknown, unknown];
          const v = evaluateExpression(a, doc);
          return v === null || v === undefined ? evaluateExpression(b, doc) : v;
        }
        case "$cond": {
          const [test, thenE, elseE] = arg as [unknown, unknown, unknown];
          return evaluateExpression(test, doc) ? evaluateExpression(thenE, doc) : evaluateExpression(elseE, doc);
        }
        case "$eq":
        case "$ne":
        case "$gt":
        case "$gte":
        case "$lt":
        case "$lte": {
          const [a, b] = (arg as unknown[]).map((x) => evaluateExpression(x, doc));
          const c = compareValues(a, b);
          switch (op) {
            case "$eq": return c === 0;
            case "$ne": return c !== 0;
            case "$gt": return c > 0;
            case "$gte": return c >= 0;
            case "$lt": return c < 0;
            case "$lte": return c <= 0;
          }
          return false;
        }
        default:
          return evaluateExpression(arg, doc);
      }
    }
  }
  // Object literal with field references
  const out: Document = {};
  for (const [k, v] of entries) out[k] = evaluateExpression(v, doc);
  return out;
}

function resolveValue(expr: unknown, doc: Document): unknown {
  if (typeof expr === "string" && expr.startsWith("$")) {
    const values = resolvePath(doc, expr.slice(1));
    return values.length > 0 ? values[0] : null;
  }
  return evaluateExpression(expr, doc);
}

function groupBy(docs: Document[], idExpr: unknown): Map<string, { id: unknown; docs: Document[] }> {
  const groups = new Map<string, { id: unknown; docs: Document[] }>();
  for (const doc of docs) {
    const id = resolveValue(idExpr, doc);
    const key = JSON.stringify(id ?? null);
    let g = groups.get(key);
    if (!g) {
      g = { id, docs: [] };
      groups.set(key, g);
    }
    g.docs.push(doc);
  }
  return groups;
}

function accumulate(op: string, arg: unknown, docs: Document[]): unknown {
  switch (op) {
    case "$sum": {
      if (arg === 1) return docs.length;
      let total = 0;
      for (const d of docs) {
        const v = resolveValue(arg, d);
        if (typeof v === "number") total += v;
        else if (typeof v === "bigint") total += Number(v);
        else if (v && typeof v === "object" && "toNumber" in (v as object)) total += (v as { toNumber(): number }).toNumber();
      }
      return total;
    }
    case "$avg": {
      if (arg === 1) return docs.length ? 1 : 0;
      let total = 0;
      let count = 0;
      for (const d of docs) {
        const v = resolveValue(arg, d);
        if (typeof v === "number") {
          total += v;
          count += 1;
        }
      }
      return count > 0 ? total / count : null;
    }
    case "$min":
    case "$max": {
      let best: unknown = null;
      for (const d of docs) {
        const v = resolveValue(arg, d);
        if (v === null || v === undefined) continue;
        if (best === null || (op === "$min" ? compareValues(v, best) < 0 : compareValues(v, best) > 0)) best = v;
      }
      return best;
    }
    case "$first":
      return docs.length > 0 ? resolveValue(arg, docs[0]) : null;
    case "$last":
      return docs.length > 0 ? resolveValue(arg, docs[docs.length - 1]) : null;
    case "$push":
      return docs.map((d) => resolveValue(arg, d));
    case "$addToSet": {
      const set: unknown[] = [];
      for (const d of docs) {
        const v = resolveValue(arg, d);
        if (!set.some((el) => compareValues(el, v) === 0)) set.push(v);
      }
      return set;
    }
    default:
      throw new Error(`Unsupported accumulator: ${op}`);
  }
}

/** Executes an aggregation pipeline over an array of documents. */
export function runPipeline(docs: Document[], pipeline: Stage[]): Document[] {
  let current = docs;
  for (const stage of pipeline) {
    const [name, spec] = Object.entries(stage)[0];
    switch (name) {
      case "$match":
        current = current.filter((d) => matchFilter(d, spec as Filter));
        break;
      case "$group": {
        const gspec = spec as { _id: unknown } & Record<string, unknown>;
        const groups = groupBy(current, gspec._id);
        const out: Document[] = [];
        for (const g of groups.values()) {
          const row: Document = { _id: g.id };
          for (const [field, acc] of Object.entries(gspec)) {
            if (field === "_id") continue;
            const accEntries = Object.entries(acc as Record<string, unknown>);
            if (accEntries.length === 0) continue;
            const [op, arg] = accEntries[0];
            row[field] = accumulate(op, arg, g.docs);
          }
          out.push(row);
        }
        current = out;
        break;
      }
      case "$sort": {
        const entries = Object.entries(spec as Record<string, 1 | -1>);
        current = [...current].sort((a, b) => {
          for (const [k, dir] of entries) {
            const va = resolveValue(`$${k}`, a);
            const vb = resolveValue(`$${k}`, b);
            const c = compareValues(va, vb);
            if (c !== 0) return dir === -1 ? -c : c;
          }
          return 0;
        });
        break;
      }
      case "$skip":
        current = current.slice(Number(spec));
        break;
      case "$limit":
        current = current.slice(0, Number(spec));
        break;
      case "$count": {
        const field = String(spec);
        current = [{ [field]: current.length }];
        break;
      }
      case "$project":
        current = current.map((d) => {
          const out = projectDoc(d, {});
          const specObj = spec as Record<string, unknown>;
          const isInclusion = Object.entries(specObj).some(([k, v]) => k !== "_id" && (v === 1 || v === true));
          const projected: Document = {};
          for (const [k, v] of Object.entries(specObj)) {
            if (v === 0 || v === false) continue;
            if (k === "_id") {
              if (v === 0 || v === false) continue;
              if (v === 1 || v === true) {
                if ("_id" in d) projected._id = d._id;
                continue;
              }
            }
            projected[k] = resolveValue(v, d);
          }
          if (!isInclusion && !("_id" in specObj)) {
            // exclusion projection: keep all other fields
            const merged = { ...out, ...projected };
            return merged;
          }
          return projected;
        });
        break;
      case "$addFields":
      case "$set": {
        current = current.map((d) => {
          const next = clone(d);
          for (const [k, v] of Object.entries(spec as Record<string, unknown>)) {
            setPath(next, k, resolveValue(v, d));
          }
          return next;
        });
        break;
      }
      case "$unset": {
        const fields = Array.isArray(spec) ? (spec as string[]) : Object.keys(spec as Record<string, unknown>);
        current = current.map((d) => {
          const next = clone(d);
          for (const f of fields) delete next[f];
          return next;
        });
        break;
      }
      case "$unwind": {
        const path = typeof spec === "string" ? spec : String((spec as { path: string }).path);
        const fieldName = path.startsWith("$") ? path.slice(1) : path;
        const out: Document[] = [];
        for (const d of current) {
          const values = resolvePath(d, fieldName);
          const arr = values.length > 0 ? values[0] : undefined;
          if (Array.isArray(arr)) {
            for (const el of arr) {
              const next = clone(d);
              setPath(next, fieldName, el);
              out.push(next);
            }
          } else {
            out.push(d);
          }
        }
        current = out;
        break;
      }
      case "$replaceRoot":
      case "$replaceWith": {
        const newRoot = name === "$replaceWith" ? spec : (spec as { newRoot: unknown }).newRoot;
        current = current.map((d) => resolveValue(newRoot, d) as Document);
        break;
      }
      case "$lookup": {
        const lspec = spec as {
          from: string;
          localField?: string;
          foreignField?: string;
          as: string;
          let?: Record<string, unknown>;
          pipeline?: Stage[];
        };
        const target = lookupTable.get(lspec.from) ?? [];
        current = current.map((d) => {
          const next = clone(d);
          let matches: Document[];
          if (lspec.localField && lspec.foreignField) {
            const localVal = resolveValue(`$${lspec.localField}`, d);
            matches = target.filter((t) => {
              const foreignVal = resolveValue(`$${lspec.foreignField}`, t);
              return compareValues(foreignVal, localVal) === 0;
            });
          } else {
            matches = target;
          }
          if (lspec.pipeline) matches = runPipeline(matches, lspec.pipeline);
          next[lspec.as] = matches.map(clone);
          return next;
        });
        break;
      }
      default:
        throw new Error(`Unsupported aggregation stage: ${name}`);
    }
  }
  return current;
}

/** Collections available to $lookup, registered by the database engine. */
export const lookupTable = new Map<string, Document[]>();
