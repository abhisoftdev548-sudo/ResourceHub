import { DataStore } from "../src/db/embedded/store.js";
import { resolvePath } from "../src/db/embedded/query.js";

const store = new DataStore(null);
store.createIndex("c", { key: { email: 1 }, name: "email_1", unique: true });

store.insert("c", { name: "A", email: "a@x.com" });
const r2 = store.insert("c", { name: "B", email: "a@x.com" });
console.log("dup result:", r2.error);
console.log("resolvePath test:", resolvePath({ email: "a@x.com" }, "email"));

const doc = { name: "B", email: "a@x.com", _id: undefined } as Record<string, unknown>;
console.log("resolvePath on prepared:", resolvePath(doc, "email"), "keys:", Object.keys(doc));
