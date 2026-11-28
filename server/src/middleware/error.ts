import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import mongoose from "mongoose";
import { ApiError } from "../utils/apiError.js";
import { isProd } from "../config/env.js";
import { logger } from "../utils/logger.js";

interface ErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Centralized error handling — every error in the app funnels through here and
 * is rendered as a consistent JSON envelope.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    const body: ErrorBody = {
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    };
    return res.status(err.status).json(body);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Please check the highlighted fields",
        details: err.flatten().fieldErrors,
      },
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors: Record<string, string> = {};
    for (const [field, issue] of Object.entries(err.errors)) {
      fieldErrors[field] = issue.message;
    }
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Please check the highlighted fields", details: fieldErrors },
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      error: { code: "BAD_REQUEST", message: `Invalid value for ${err.path}` },
    });
  }

  // Mongoose duplicate key (including the embedded engine's E11000 messages)
  const anyErr = err as { code?: number; message?: string };
  if (anyErr?.code === 11000 || (anyErr?.message ?? "").includes("E11000")) {
    return res.status(409).json({
      success: false,
      error: { code: "DUPLICATE_KEY", message: "That value is already in use" },
    });
  }

  if (err instanceof SyntaxError && "body" in (err as object)) {
    return res.status(400).json({
      success: false,
      error: { code: "BAD_REQUEST", message: "Malformed JSON body" },
    });
  }

  logger.error("Unhandled error:", err);
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: isProd ? "Something went wrong on our side" : (anyErr?.message ?? "Internal server error"),
    },
  });
}

/** 404 fallback for unknown API routes. */
export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: { code: "NOT_FOUND", message: "Endpoint not found" },
  });
}
