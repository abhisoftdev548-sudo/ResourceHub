import { ObjectId, Long, Int32, Double, Decimal128, Binary, BSONRegExp, Timestamp } from "bson";

/**
 * BSON canonical type ordering used for comparisons and sorting.
 * null < numbers < strings < objects < arrays < binary < ObjectId < boolean < date.
 */
export type BsonValue = unknown;

const typeRank = (v: unknown): number => {
  if (v === null || v === undefined) return 0;
  if (typeof v === "number" || v instanceof Int32 || v instanceof Double || v instanceof Decimal128 || v instanceof Long) return 1;
  if (typeof v === "string") return 2;
  if (Array.isArray(v)) return 4;
  if (v instanceof Binary) return 5;
  if (v instanceof ObjectId) return 6;
  if (typeof v === "boolean") return 7;
  if (v instanceof Date) return 8;
  if (v instanceof Timestamp) return 9;
  if (v instanceof BSONRegExp || v instanceof RegExp) return 10;
  if (typeof v === "object") return 3;
  return 0;
};

const toNumber = (v: unknown): number | null => {
  if (typeof v === "number") return v;
  if (v instanceof Int32) return v.value;
  if (v instanceof Double) return v.value;
  if (v instanceof Long) return v.toNumber();
  if (v instanceof Decimal128) return Number(v.toString());
  return null;
};

const toDateMs = (v: unknown): number | null => {
  if (v instanceof Date) return v.getTime();
  if (v instanceof Timestamp) return v.getHighBitsUnsigned() * 1000;
  return null;
};

/** BSON-style ordering: negative when a < b, 0 when equal, positive when a > b. */
export function compareValues(a: unknown, b: unknown): number {
  const ra = typeRank(a);
  const rb = typeRank(b);
  if (ra !== rb) return ra - rb;

  if (ra === 0) return 0;
  if (ra === 1) {
    const na = toNumber(a);
    const nb = toNumber(b);
    return (na ?? 0) - (nb ?? 0);
  }
  if (ra === 2) {
    const sa = a as string;
    const sb = b as string;
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  if (ra === 3) {
    // Objects: compare key/value pairs in order
    const oa = a as Record<string, unknown>;
    const ob = b as Record<string, unknown>;
    const ka = Object.keys(oa);
    const kb = Object.keys(ob);
    const len = Math.min(ka.length, kb.length);
    for (let i = 0; i < len; i++) {
      const kc = ka[i] < kb[i] ? -1 : ka[i] > kb[i] ? 1 : 0;
      if (kc !== 0) return kc;
      const vc = compareValues(oa[ka[i]], ob[kb[i]]);
      if (vc !== 0) return vc;
    }
    return ka.length - kb.length;
  }
  if (ra === 4) {
    const aa = a as unknown[];
    const ab = b as unknown[];
    const len = Math.min(aa.length, ab.length);
    for (let i = 0; i < len; i++) {
      const c = compareValues(aa[i], ab[i]);
      if (c !== 0) return c;
    }
    return aa.length - ab.length;
  }
  if (ra === 5) {
    const ba = Buffer.from((a as Binary).buffer).toString("base64");
    const bb = Buffer.from((b as Binary).buffer).toString("base64");
    return ba < bb ? -1 : ba > bb ? 1 : 0;
  }
  if (ra === 6) {
    return (a as ObjectId).toHexString() === (b as ObjectId).toHexString() ? 0 : 1;
  }
  if (ra === 7) {
    return Number(a as boolean) - Number(b as boolean);
  }
  if (ra === 8 || ra === 9) {
    return (toDateMs(a) ?? 0) - (toDateMs(b) ?? 0);
  }
  return 0;
}

/** Deep BSON equality. */
export function valuesEqual(a: unknown, b: unknown): boolean {
  return compareValues(a, b) === 0;
}
