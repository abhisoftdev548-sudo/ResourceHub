/**
 * Integration test for the embedded MongoDB engine: boots the engine, connects
 * real Mongoose, and exercises the exact operations the application uses.
 */
import { EmbeddedMongoServer } from "../src/db/embedded/server.js";
import mongoose from "mongoose";

async function main() {
  const server = new EmbeddedMongoServer(27019, null);
  await server.listen();
  console.log("embedded server listening on 27019");

  await mongoose.connect("mongodb://127.0.0.1:27019/resourcehub", { serverSelectionTimeoutMS: 5000 });
  console.log("mongoose connected ✔");

  const TestSchema = new mongoose.Schema(
    {
      name: { type: String, required: true },
      email: { type: String, unique: true },
      tags: [String],
      count: { type: Number, default: 0 },
      meta: { verified: Boolean },
    },
    { timestamps: true },
  );
  const Test = mongoose.model("TestDoc", TestSchema);

  // autoIndex → createIndexes
  await Test.init();
  console.log("Test.init (createIndexes) ✔");

  // insert
  const a = await Test.create({ name: "Alice", email: "alice@example.com", tags: ["x", "y"], meta: { verified: true } });
  await Test.create({ name: "Bob", email: "bob@example.com", tags: ["y", "z"], count: 2 });
  await Test.create({ name: "Carol", email: "carol@example.com", tags: ["x"] });
  console.log("create x3 ✔", String(a._id));

  // duplicate key
  let dupCaught = false;
  try {
    await Test.create({ name: "Alice2", email: "alice@example.com" });
  } catch (e) {
    dupCaught = String((e as Error).message).includes("duplicate") || (e as { code?: number }).code === 11000;
    console.log("dup error message:", (e as Error).message.slice(0, 80));
  }
  if (!dupCaught) throw new Error("duplicate key was NOT enforced");
  console.log("duplicate key enforcement ✔");

  // find + sort + skip + limit + lean
  const found = await Test.find({ count: { $gte: 0 } }).sort({ name: -1 }).skip(1).limit(1).lean();
  if (found.length !== 1 || found[0].name !== "Bob") throw new Error(`sort/skip/limit wrong: ${JSON.stringify(found)}`);
  console.log("find + sort + skip + limit ✔");

  // findOne with regex + $in
  const f2 = await Test.findOne({ name: { $regex: "^al", $options: "i" }, tags: { $in: ["x"] } });
  if (!f2 || f2.name !== "Alice") throw new Error("regex/$in match failed");
  console.log("regex + $in ✔");

  // dot notation + operators
  const f3 = await Test.find({ "meta.verified": true, count: { $lt: 5 } });
  if (f3.length !== 1) throw new Error(`dot-notation match failed: ${f3.length}`);
  console.log("dot notation ✔");

  // countDocuments (aggregate $match + $group)
  const n = await Test.countDocuments({ tags: "y" });
  if (n !== 2) throw new Error(`countDocuments wrong: ${n}`);
  console.log("countDocuments ✔");

  // updateOne with $set/$inc/$push
  await Test.updateOne({ name: "Bob" }, { $set: { meta: { verified: true } }, $inc: { count: 3 }, $push: { tags: "w" } });
  const bob = await Test.findOne({ name: "Bob" }).lean();
  if (!bob || bob.count !== 5 || (bob.tags as string[]).length !== 3) throw new Error(`update ops wrong: ${JSON.stringify(bob)}`);
  console.log("update operators ✔");

  // findOneAndUpdate (findAndModify)
  const updated = await Test.findOneAndUpdate({ name: "Carol" }, { $set: { count: 10 } }, { new: true });
  if (!updated || updated.count !== 10) throw new Error("findOneAndUpdate failed");
  console.log("findOneAndUpdate ✔");

  // upsert
  const up = await Test.findOneAndUpdate(
    { name: "Dave" },
    { $set: { email: "dave@example.com" }, $setOnInsert: { tags: ["new"] } },
    { upsert: true, new: true },
  );
  if (!up || up.name !== "Dave" || (up.tags as string[])[0] !== "new") throw new Error(`upsert failed: ${JSON.stringify(up)}`);
  console.log("upsert + $setOnInsert ✔");

  // aggregate
  const agg = await Test.aggregate<{ _id: string; total: number }>([
    { $match: { count: { $gt: 0 } } },
    { $group: { _id: "$name", total: { $sum: "$count" } } },
    { $sort: { total: -1 } },
  ]);
  if (agg.length < 2 || agg[0].total < agg[1].total) throw new Error(`aggregate wrong: ${JSON.stringify(agg)}`);
  console.log("aggregate $match/$group/$sort ✔");

  // distinct
  const tags = await Test.distinct("tags");
  if (!tags.includes("x") || !tags.includes("w")) throw new Error(`distinct wrong: ${JSON.stringify(tags)}`);
  console.log("distinct ✔");

  // deleteOne / deleteMany
  await Test.deleteOne({ name: "Dave" });
  const del = await Test.deleteMany({ count: { $gte: 5 } });
  if (del.deletedCount < 1) throw new Error("deleteMany failed");
  console.log("deleteOne/deleteMany ✔");

  const remaining = await Test.countDocuments();
  console.log("remaining docs:", remaining);

  await mongoose.disconnect();
  await server.close();
  console.log("\nALL EMBEDDED-ENGINE TESTS PASSED ✔");
  process.exit(0);
}

main().catch((e) => {
  console.error("TEST FAILED:", e);
  process.exit(1);
});
