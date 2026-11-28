import { z } from "zod";
import { RESOURCE_TYPES } from "../models/Resource.js";
import { toDriveDownloadUrl } from "../utils/driveLink.js";

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier");

const webUrl = z
  .string()
  .trim()
  .max(2000, "URL is too long")
  .url("Please provide a valid URL")
  .refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Only http(s) URLs are allowed");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Please provide a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please provide a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60),
  description: z.string().trim().max(300).optional().default(""),
  icon: z
    .string()
    .trim()
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Icon must contain only lowercase letters, numbers and dashes")
    .optional()
    .default("folder"),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const resourceCreateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  description: z.string().trim().max(600).optional().default(""),
  url: webUrl,
  resourceType: z.enum(RESOURCE_TYPES).optional().default("link"),
  deliveryType: z.enum(["drive", "link"]).optional().default("drive"),
  isSpecial: z.boolean().optional().default(false),
  categoryId: objectId,
}).superRefine((resource, ctx) => {
  if (resource.deliveryType === "drive" && !toDriveDownloadUrl(resource.url)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["url"],
      message: "Please provide a valid Google Drive file link",
    });
  }
});

export const resourceUpdateSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(600).optional(),
  url: webUrl.optional(),
  resourceType: z.enum(RESOURCE_TYPES).optional(),
  deliveryType: z.enum(["drive", "link"]).optional(),
  isSpecial: z.boolean().optional(),
  categoryId: objectId.optional(),
}).superRefine((resource, ctx) => {
  if (resource.deliveryType === "drive" && resource.url && !toDriveDownloadUrl(resource.url)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["url"],
      message: "Please provide a valid Google Drive file link",
    });
  }
});

export const listQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  type: z.enum(RESOURCE_TYPES).optional(),
  sort: z.enum(["newest", "oldest", "title-asc", "title-desc"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const adminClickQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export const restrictedResourceSettingsSchema = z.object({
  restrictedResourceMessage: z.string().trim().min(10).max(500),
});

export const categorySlugParam = z.object({ slug: z.string().trim().min(1).max(120) });
export const idParam = z.object({ id: objectId });
