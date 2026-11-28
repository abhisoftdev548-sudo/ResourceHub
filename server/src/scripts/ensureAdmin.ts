import { User } from "../models/User.js";
import { hashPassword } from "../auth/password.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

/**
 * Ensures the administrator account defined in environment variables exists.
 * Idempotent — safe to run on every boot.
 */
export async function ensureAdminAccount(): Promise<void> {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    return;
  }
  await User.create({
    name: env.ADMIN_NAME,
    email,
    password: await hashPassword(env.ADMIN_PASSWORD),
    role: "admin",
  });
  logger.info(`Created administrator account: ${email}`);
}
