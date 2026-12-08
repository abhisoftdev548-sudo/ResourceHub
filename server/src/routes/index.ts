import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authController } from "../controllers/auth.controller.js";
import { categoryController } from "../controllers/category.controller.js";
import { resourceController } from "../controllers/resource.controller.js";
import { statsController } from "../controllers/stats.controller.js";
import { settingsController } from "../controllers/settings.controller.js";
import { optionalAuth, requireAuth, requireAdmin } from "../middleware/auth.js";
import { validateBody, validateQuery } from "../middleware/validate.js";
import {
  registerSchema,
  loginSchema,
  changePasswordSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  resourceCreateSchema,
  resourceUpdateSchema,
  listQuerySchema,
  adminClickQuerySchema,
  restrictedResourceSettingsSchema,
} from "../validators/schemas.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const apiRouter = Router();

// ── Rate limiting ───────────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many attempts. Please try again in a few minutes." } },
});

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please slow down." } },
});

const resourceAccessLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many resource requests. Please try again later." } },
});

// ── Auth ────────────────────────────────────────────────────────────────────
apiRouter.post("/auth/register", authLimiter, validateBody(registerSchema), asyncHandler(authController.register));
apiRouter.post("/auth/login", authLimiter, validateBody(loginSchema), asyncHandler(authController.login));
apiRouter.post("/auth/refresh", authLimiter, asyncHandler(authController.refresh));
apiRouter.post("/auth/logout", asyncHandler(authController.logout));
apiRouter.get("/auth/me", requireAuth, asyncHandler(authController.me));
apiRouter.post(
  "/auth/change-password",
  authLimiter,
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(authController.changePassword),
);

// ── Public reads ────────────────────────────────────────────────────────────
apiRouter.get("/categories", asyncHandler(categoryController.list));
apiRouter.get("/categories/:slug", asyncHandler(categoryController.getBySlug));
apiRouter.get("/categories/:slug/resources", optionalAuth, validateQuery(listQuerySchema), asyncHandler(resourceController.listByCategory));
apiRouter.get("/resources", optionalAuth, validateQuery(listQuerySchema), asyncHandler(resourceController.list));
apiRouter.get("/resources/:id/open", optionalAuth, resourceAccessLimiter, asyncHandler(resourceController.open));
apiRouter.get("/resources/:id/preview", optionalAuth, resourceAccessLimiter, asyncHandler(resourceController.preview));
apiRouter.get("/resources/:id/download", optionalAuth, resourceAccessLimiter, asyncHandler(resourceController.download));
apiRouter.get("/resources/:id", optionalAuth, asyncHandler(resourceController.getById));
apiRouter.get("/dashboard/overview", asyncHandler(statsController.overview));
apiRouter.get("/settings", asyncHandler(settingsController.getPublic));

// ── Admin writes (server-side role gate on every mutation) ─────────────────
apiRouter.post("/categories", writeLimiter, requireAdmin, validateBody(categoryCreateSchema), asyncHandler(categoryController.create));
apiRouter.patch("/categories/:id", writeLimiter, requireAdmin, validateBody(categoryUpdateSchema), asyncHandler(categoryController.update));
apiRouter.delete("/categories/:id", writeLimiter, requireAdmin, asyncHandler(categoryController.remove));

apiRouter.post("/resources", writeLimiter, requireAdmin, validateBody(resourceCreateSchema), asyncHandler(resourceController.create));
apiRouter.patch("/resources/:id", writeLimiter, requireAdmin, validateBody(resourceUpdateSchema), asyncHandler(resourceController.update));
apiRouter.delete("/resources/:id", writeLimiter, requireAdmin, asyncHandler(resourceController.remove));

apiRouter.get("/admin/stats", requireAdmin, asyncHandler(statsController.adminStats));
apiRouter.get("/admin/clicks", requireAdmin, validateQuery(adminClickQuerySchema), asyncHandler(statsController.adminClicks));
apiRouter.patch(
  "/admin/settings/restricted-resources",
  writeLimiter,
  requireAdmin,
  validateBody(restrictedResourceSettingsSchema),
  asyncHandler(settingsController.updateRestrictedResourceMessage),
);
