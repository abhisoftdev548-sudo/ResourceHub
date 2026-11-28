import { createApp } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env, isProd } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { ensureAdminAccount } from "./scripts/ensureAdmin.js";

async function main() {
  await connectDatabase();

  // Guarantees an administrator account exists (from env, safe to re-run).
  await ensureAdminAccount();

  const app = createApp();
  app.listen(env.PORT, "0.0.0.0", () => {
    logger.info(`API server listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down...`);
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  logger.error("Fatal startup error:", err);
  process.exit(isProd ? 1 : 1);
});
