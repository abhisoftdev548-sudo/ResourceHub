import { compareValues, valuesEqual } from "./values.js";

export type Filter = Record<string, unknown>;
export type Document = Record<string, unknown>;

/** Resolves a dot-notation path. When the current value is an array, fans out
 * to each element so `{"a.b": x}` matches nested array-of-documents like MongoDB. */
export function resolvePath(doc: unknown, path: string): unknown[] {
  const parts = path.split(".");
  let current: unknown[] = [doc];
  for (const part of parts) {
    const next: unknown[] = [];
    for (const node of current) {
      if (node === null || node === undefined) continue;
      if (Array.isArray(node)) {
        // Numeric index addressing (e.g. "items.0.name")
        if (/^\d+$/.test(part)) {
          const idx = Number(part);
          if (idx < node.length) next.push(node[idx]);
        }
        for (const el of node) {
          if (el !== null && typeof el === "object" && !Array.isArray(el) && part in (el as Document)) {
            next.push((el as Document)[part]);
          }
        }
      } else if (typeof node === "object" && part in (node as Document)) {
        next.push((node as Document)[part]);
      }
    }
    current = next;
    if (current.length === 0) break;
  }
  return current;
}

function isOperatorObject(v: unknown): v is Record<string, unknown> {
  return (
    v !== null &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.keys(v).some((k) => k.startsWith("$"))
  );
}

function compileRegex(pattern: unknown, options?: string): RegExp | null {
  try {
    if (pattern instanceof RegExp) return pattern;
    if (typeof pattern === "string") return new RegExp(pattern, options ?? "");
  } catch {
    return null;
  }
  return null;
}

/** Matches a single resolved field value against a scalar condition (with array fan-out). */
function matchScalar(value: unknown, condition: unknown): boolean {
  if (Array.isArray(value)) {
    if (valuesEqual(value, condition)) return true;
    return value.some((el) => matchScalar(el, condition));
  }
  return valuesEqual(value, condition);
}

function matchOperatorValue(value: unknown, op: string, arg: unknown): boolean {
  switch (op) {
    case "$eq":
      return matchScalar(value, arg);
    case "$ne":
      return !matchScalar(value, arg);
    case "$gt":
      return someValue(value, (v) => compareValues(v, arg) > 0);
    case "$gte":
      return someValue(value, (v) => compareValues(v, arg) >= 0);
    case "$lt":
      return someValue(value, (v) => compareValues(v, arg) < 0);
    case "$lte":
      return someValue(value, (v) => compareValues(v, arg) <= 0);
    case "$in":
      return Array.isArray(arg) && arg.some((a) => matchScalar(value, a));
    case "$nin":
      return Array.isArray(arg) && !arg.some((a) => matchScalar(value, a));
    case "$exists":
      return Boolean(arg) ? value !== undefined : value === undefined;
    case "$regex": {
      const options = (arg as { $options?: string }) && typeof arg === "object" && "$options" in (arg as object)
        ? String((arg as { $options?: unknown }).$options)
        : undefined;
      const re = compileRegex(arg, options);
      return re !== null && someValue(value, (v) => typeof v === "string" && re.test(v));
    }
    case "$options":
      return true; // handled together with $regex
    case "$all":
      return (
        Array.isArray(arg) &&
        arg.every((a) => matchScalar(value, a)) &&
        Array.isArray(value)
      );
    case "$size":
      return Array.isArray(value) && value.length === Number(arg);
    case "$elemMatch": {
      if (!Array.isArray(value) || !arg || typeof arg !== "object") return false;
      return value.some((el) => {
        if (el !== null && typeof el === "object" && !Array.isArray(el)) {
          return matchFilter(el as Document, arg as Filter);
        }
        // scalar element: treat condition operators against the element
        return Object.entries(arg as Filter).every(([k, v]) =>
          k.startsWith("$") ? matchOperatorValue(el, k, v) : matchScalar(el, v),
        );
      });
    }
    case "$not": {
      if (isOperatorObject(arg)) {
        return !matchOperatorSet(value, arg);
      }
      const re = compileRegex(arg);
      return re === null ? true : !someValue(value, (v) => typeof v === "string" && re.test(v));
    }
    case "$mod": {
      const [divisor, remainder] = arg as [number, number];
      return someValue(value, (v) => typeof v === "number" && v % divisor === remainder);
    }
    case "$type":
      return true; // permissive: type filters are not needed by the application
    default:
      throw new Error(`Unsupported query operator: ${op}`);
  }
}

function someValue(value: unknown, pred: (v: unknown) => boolean): boolean {
  if (Array.isArray(value)) {
    return value.some((el) => pred(el)) || pred(value);
  }
  return pred(value);
}

function matchOperatorSet(value: unknown, ops: Record<string, unknown>): boolean {
  // $regex may carry a sibling $options key
  if ("$options" in ops && "$regex" in ops) {
    const { $options, $regex, ...rest } = ops;
    const re = compileRegex($regex, typeof $options === "string" ? $options : undefined);
    const ok = re !== null && someValue(value, (v) => typeof v === "string" && re.test(v));
    if (!ok) return false;
    return Object.entries(rest).every(([op, arg]) => matchOperatorValue(value, op, arg));
  }
  return Object.entries(ops).every(([op, arg]) => matchOperatorValue(value, op, arg));
}

/** Evaluates a MongoDB filter against a document. */
export function matchFilter(doc: Document, filter: Filter): boolean {
  for (const [key, condition] of Object.entries(filter)) {
    if (key === "$and") {
      if (!Array.isArray(condition) || !condition.every((f) => matchFilter(doc, f as Filter))) return false;
      continue;
    }
    if (key === "$or") {
      if (!Array.isArray(condition) || !condition.some((f) => matchFilter(doc, f as Filter))) return false;
      continue;
    }
    if (key === "$nor") {
      if (!Array.isArray(condition) || condition.some((f) => matchFilter(doc, f as Filter))) return false;
      continue;
    }
    if (key === "$where") continue; // unsupported JS predicates: permissive

    const values = resolvePath(doc, key);

    if (condition instanceof RegExp) {
      if (!values.some((v) => typeof v === "string" && condition.test(v))) return false;
      continue;
    }

    if (isOperatorObject(condition)) {
      // A field matches if ANY resolved value satisfies ALL operators on it.
      // (MongoDB: operators apply to the field value as a whole; arrays fan out.)
      const candidates = values.length > 0 ? values : [undefined];
      const ok = candidates.some((v) => matchOperatorSet(v, condition));
      if (!ok) return false;
      continue;
    }

    // Implicit equality (with array-exact semantics preserved by matchScalar)
    const ok = values.length > 0 ? values.some((v) => matchScalar(v, condition)) : valuesEqual(undefined, condition);
    if (!ok) return false;
  }
  return true;
}

/** Builds a comparator from a MongoDB sort spec ({field: 1|-1, ...}). */
export function buildComparator(sortSpec: Record<string, 1 | -1 | "asc" | "desc">) {
  const entries = Object.entries(sortSpec ?? {});
  return (a: Document, b: Document): number => {
    for (const [key, dir] of entries) {
      const mult = dir === -1 || dir === "desc" ? -1 : 1;
      const va = resolvePath(a, key);
      const vb = resolvePath(b, key);
      // MongoDB sorts arrays by their minimum (asc) / maximum (desc) element.
      const ea = va.length > 0 ? va.reduce((m, v) => (compareValues(v, m) < 0 ? v : m)) : undefined;
      const eb = vb.length > 0 ? vb.reduce((m, v) => (compareValues(v, m) < 0 ? v : m)) : undefined;
      let c = compareValues(ea, eb);
      if (c !== 0) return mult * (c < 0 ? -1 : 1);
    }
    return 0;
  };
}

/** Applies a projection spec (inclusion or exclusion) to a document. */
export function projectDoc(doc: Document, projection?: Record<string, unknown>): Document {
  if (!projection || Object.keys(projection).length === 0) {
    return clone(doc);
  }
  const entries = Object.entries(projection).filter(([k]) => k !== "_id" || projection._id !== undefined);
  const isInclusion = entries.some(([k, v]) => k !== "_id" && (v === 1 || v === true));
  const out: Document = {};

  if (isInclusion) {
    for (const [key, val] of entries) {
      if (val === 0 || val === false) continue;
      const values = resolvePath(doc, key);
      if (values.length === 0) continue;
      setPath(out, key, values.length === 1 ? clone(values[0]) : values.map(clone));
    }
    if (projection._id !== 0 && projection._id !== false && "_id" in doc) {
      out._id = clone(doc._id);
    }
  } else {
    Object.assign(out, clone(doc));
    for (const [key, val] of entries) {
      if (val === 0 || val === false) deletePath(out, key);
    }
    if (projection._id === 0 || projection._id === false) delete out._id;
  }
  return out;
}

function clone<T>(v: T): T {
  if (v === null || typeof v !== "object") return v;
  // BSON value objects (ObjectId, Long, Decimal128, Binary, RegExp, …) are
  // immutable — return them as-is instead of shallow-copying internals.
  if ("_bsontype" in (v as object)) return v;
  if (v instanceof RegExp) return v;
  if (Array.isArray(v)) return v.map(clone) as unknown as T;
  if (v instanceof Date) return new Date(v.getTime()) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) out[k] = clone(val);
  return out as T;
}

function setPath(target: Document, path: string, value: unknown) {
  const parts = path.split(".");
  let node = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (node[p] === undefined || node[p] === null || typeof node[p] !== "object") node[p] = {};
    node = node[p] as Document;
  }
  node[parts[parts.length - 1]] = value;
}

function deletePath(target: Document, path: string) {
  const parts = path.split(".");
  let node: Document | undefined = target;
  for (let i = 0; i < parts.length - 1; i++) {
    node = node?.[parts[i]] as Document | undefined;
    if (!node || typeof node !== "object") return;
  }
  if (node) delete node[parts[parts.length - 1]];
}

export { clone, setPath, deletePath };
