import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env, isProd } from "./env.js";
import { EmbeddedMongoServer } from "../db/embedded/server.js";
import { logger } from "../utils/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let embeddedServer: EmbeddedMongoServer | null = null;

/**
 * Connects Mongoose to MongoDB.
 *
 * - When MONGODB_URI is set (production / real deployments) it connects there.
 * - In development, if no MongoDB is reachable, it boots the embedded
 *   MongoDB-compatible engine (server/src/db/embedded) so the full app runs
 *   without an external database. The application code never knows the
 *   difference — it is standard Mongoose either way.
 */
export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);

  if (env.MONGODB_URI) {
    try {
      await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
      logger.info(`Connected to MongoDB at ${redact(env.MONGODB_URI)}`);
      return;
    } catch (err) {
      if (isProd) throw err;
      logger.warn(`MongoDB at ${redact(env.MONGODB_URI)} is unreachable (${(err as Error).message}).`);
    }
  }

  if (isProd) {
    throw new Error("MONGODB_URI must be set and reachable in production.");
  }

  const dataDir = env.EMBEDDED_DB_DIR ?? path.resolve(__dirname, "../../data");
  const persistPath = path.join(dataDir, "embedded-db.json");
  const port = Number(process.env.EMBEDDED_DB_PORT ?? 27017);

  // If a dev server (or a previous run) already has a database on the
  // default port, just use it — keeps `npm run seed` usable while the app runs.
  try {
    await mongoose.connect(`mongodb://127.0.0.1:${port}/resourcehub`, { serverSelectionTimeoutMS: 1500 });
    logger.info(`Connected to existing database on mongodb://127.0.0.1:${port}`);
    return;
  } catch {
    // No server there — start our own embedded engine.
  }

  embeddedServer = new EmbeddedMongoServer(port, persistPath);
  await embeddedServer.listen();
  logger.info(`Started embedded dev database on mongodb://127.0.0.1:${port} (persisted to ${persistPath})`);

  await mongoose.connect(`mongodb://127.0.0.1:${port}/resourcehub`, {
    serverSelectionTimeoutMS: 8000,
  });
  logger.info("Mongoose connected to the embedded dev database");
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (embeddedServer) {
    await embeddedServer.close();
    embeddedServer = null;
  }
}

export function isUsingEmbeddedDatabase(): boolean {
  return embeddedServer !== null;
}

function redact(uri: string): string {
  return uri.replace(/\/\/([^@]+)@/, "//***@");
}
