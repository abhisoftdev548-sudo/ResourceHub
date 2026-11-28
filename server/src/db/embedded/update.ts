import { ObjectId } from "bson";
import { compareValues } from "./values.js";
import { resolvePath, matchFilter, type Document, type Filter, clone, setPath, deletePath } from "./query.js";

export type UpdateSpec = Record<string, unknown>;

function isUpdateOperatorDoc(u: UpdateSpec): boolean {
  return Object.keys(u).some((k) => k.startsWith("$"));
}

function parentAndKey(doc: Document, path: string): { parent: Document; key: string } {
  const parts = path.split(".");
  let node: Document = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (node[p] === undefined || node[p] === null || typeof node[p] !== "object" || Array.isArray(node[p])) {
      node[p] = {};
    }
    node = node[p] as Document;
  }
  return { parent: node, key: parts[parts.length - 1] };
}

/**
 * Applies an update document (operator or replacement) to `doc` in place.
 * `isInsert` enables $setOnInsert semantics for upserts.
 * Returns true when the document was modified.
 */
export function applyUpdate(doc: Document, update: UpdateSpec, isInsert = false): boolean {
  if (!isUpdateOperatorDoc(update)) {
    // Replacement document: preserve _id
    const id = doc._id;
    for (const key of Object.keys(doc)) delete doc[key];
    Object.assign(doc, clone(update));
    if (id !== undefined) doc._id = id;
    return true;
  }

  let modified = false;
  for (const [op, spec] of Object.entries(update)) {
    if (spec === null || typeof spec !== "object" || Array.isArray(spec)) {
      throw new Error(`Invalid value for update operator ${op}`);
    }
    switch (op) {
      case "$set":
        for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          const current = parent[key];
          if (compareValues(current, value) !== 0) {
            parent[key] = clone(value);
            modified = true;
          }
        }
        break;
      case "$setOnInsert":
        if (isInsert) {
          for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
            const { parent, key } = parentAndKey(doc, path);
            parent[key] = clone(value);
            modified = true;
          }
        }
        break;
      case "$unset":
        for (const path of Object.keys(spec as Record<string, unknown>)) {
          deletePath(doc, path);
          modified = true;
        }
        break;
      case "$inc":
        for (const [path, by] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          const current = typeof parent[key] === "number" ? (parent[key] as number) : 0;
          parent[key] = current + Number(by);
          modified = true;
        }
        break;
      case "$mul":
        for (const [path, by] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          const current = typeof parent[key] === "number" ? (parent[key] as number) : 0;
          parent[key] = current * Number(by);
          modified = true;
        }
        break;
      case "$rename":
        for (const [from, to] of Object.entries(spec as Record<string, string>)) {
          const values = resolvePath(doc, from);
          if (values.length > 0) {
            deletePath(doc, from);
            setPath(doc, to, values[0]);
            modified = true;
          }
        }
        break;
      case "$min":
        for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (parent[key] === undefined || compareValues(value, parent[key]) < 0) {
            parent[key] = clone(value);
            modified = true;
          }
        }
        break;
      case "$max":
        for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (parent[key] === undefined || compareValues(value, parent[key]) > 0) {
            parent[key] = clone(value);
            modified = true;
          }
        }
        break;
      case "$currentDate":
        for (const [path, _spec] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          parent[key] = new Date();
          modified = true;
        }
        break;
      case "$push":
        for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (!Array.isArray(parent[key])) parent[key] = parent[key] === undefined ? [] : [parent[key]];
          const arr = parent[key] as unknown[];
          const pushSpec = value as Record<string, unknown>;
          if (pushSpec && typeof pushSpec === "object" && !Array.isArray(pushSpec) && "$each" in pushSpec) {
            const items = pushSpec.$each as unknown[];
            for (const item of items) arr.push(clone(item));
            if (typeof pushSpec.$slice === "number") {
              const n = pushSpec.$slice;
              parent[key] = n >= 0 ? arr.slice(0, n) : arr.slice(n);
            }
            if (pushSpec.$sort) {
              const sortSpec = pushSpec.$sort as Record<string, 1 | -1>;
              arr.sort((a, b) => {
                for (const [k, dir] of Object.entries(sortSpec)) {
                  const va = (a as Document)?.[k];
                  const vb = (b as Document)?.[k];
                  const c = compareValues(va, vb);
                  if (c !== 0) return dir === -1 ? -c : c;
                }
                return 0;
              });
            }
          } else {
            arr.push(clone(value));
          }
          modified = true;
        }
        break;
      case "$addToSet":
        for (const [path, value] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (!Array.isArray(parent[key])) parent[key] = parent[key] === undefined ? [] : [parent[key]];
          const arr = parent[key] as unknown[];
          const items =
            value && typeof value === "object" && !Array.isArray(value) && "$each" in (value as object)
              ? ((value as Record<string, unknown>).$each as unknown[])
              : [value];
          for (const item of items) {
            if (!arr.some((el) => compareValues(el, item) === 0)) {
              arr.push(clone(item));
              modified = true;
            }
          }
        }
        break;
      case "$pull":
        for (const [path, condition] of Object.entries(spec as Record<string, unknown>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (!Array.isArray(parent[key])) continue;
          const before = (parent[key] as unknown[]).length;
          const matcher =
            condition !== null && typeof condition === "object" && !Array.isArray(condition) && !(condition instanceof RegExp)
              ? (el: unknown) => {
                  if (el !== null && typeof el === "object" && !Array.isArray(el)) {
                    return matchFilter(el as Document, condition as Filter);
                  }
                  return compareValues(el, condition) === 0;
                }
              : condition instanceof RegExp
                ? (el: unknown) => typeof el === "string" && condition.test(el)
                : (el: unknown) => compareValues(el, condition) === 0;
          parent[key] = (parent[key] as unknown[]).filter((el) => !matcher(el));
          if ((parent[key] as unknown[]).length !== before) modified = true;
        }
        break;
      case "$pullAll":
        for (const [path, values] of Object.entries(spec as Record<string, unknown[]>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (!Array.isArray(parent[key])) continue;
          const before = (parent[key] as unknown[]).length;
          parent[key] = (parent[key] as unknown[]).filter(
            (el) => !values.some((v) => compareValues(el, v) === 0),
          );
          if ((parent[key] as unknown[]).length !== before) modified = true;
        }
        break;
      case "$pop":
        for (const [path, dir] of Object.entries(spec as Record<string, number>)) {
          const { parent, key } = parentAndKey(doc, path);
          if (!Array.isArray(parent[key]) || (parent[key] as unknown[]).length === 0) continue;
          const arr = parent[key] as unknown[];
          if (dir === 1) arr.pop();
          else arr.shift();
          modified = true;
        }
        break;
      case "$bit":
        // Rarely used; acknowledged but unsupported.
        break;
      default:
        throw new Error(`Unsupported update operator: ${op}`);
    }
  }
  return modified;
}

/** Builds a base document for an upsert from equality conditions in the filter. */
export function buildUpsertBase(filter: Filter): Document {
  const doc: Document = { _id: new ObjectId() };
  for (const [key, condition] of Object.entries(filter)) {
    if (key.startsWith("$") || key.includes("$")) continue;
    if (
      condition !== null &&
      typeof condition === "object" &&
      !(condition instanceof RegExp) &&
      !Array.isArray(condition) &&
      Object.keys(condition).some((k) => k.startsWith("$"))
    ) {
      const ops = condition as Record<string, unknown>;
      if ("$eq" in ops) setPath(doc, key, clone(ops.$eq));
      continue;
    }
    if (condition instanceof RegExp) continue;
    setPath(doc, key, clone(condition));
  }
  return doc;
}
