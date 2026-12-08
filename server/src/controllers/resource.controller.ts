import type { Request, Response } from "express";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { resourceService } from "../services/resource.service.js";
import type { listQuerySchema } from "../validators/schemas.js";
import type { z } from "zod";
import { ApiError } from "../utils/apiError.js";
import { toDriveDownloadUrl, toDrivePreviewUrl } from "../utils/driveLink.js";
import { logger } from "../utils/logger.js";
import { resourceClickService } from "../services/resource-click.service.js";

type ListQuery = z.infer<typeof listQuerySchema>;
const MAX_DOWNLOAD_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function isTrustedDownloadHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "drive.google.com" ||
    host === "docs.google.com" ||
    host === "drive.usercontent.google.com" ||
    host.endsWith(".googleusercontent.com")
  );
}

async function fetchDriveFile(sourceUrl: string): Promise<globalThis.Response> {
  let currentUrl = sourceUrl;

  for (let redirects = 0; redirects <= MAX_DOWNLOAD_REDIRECTS; redirects += 1) {
    let response: globalThis.Response;
    try {
      response = await fetch(currentUrl, { redirect: "manual" });
    } catch {
      throw new ApiError(502, "Google Drive could not be reached. Please try again.", "DRIVE_UNAVAILABLE");
    }

    if (!REDIRECT_STATUSES.has(response.status)) return response;

    await response.body?.cancel();
    const location = response.headers.get("location");
    if (!location || redirects === MAX_DOWNLOAD_REDIRECTS) {
      throw new ApiError(502, "Google Drive returned an invalid download redirect.", "DRIVE_REDIRECT_FAILED");
    }

    let destination: URL;
    try {
      destination = new URL(location, currentUrl);
    } catch {
      throw new ApiError(502, "Google Drive returned an invalid download redirect.", "DRIVE_REDIRECT_FAILED");
    }
    if (
      destination.protocol !== "https:" ||
      destination.username ||
      destination.password ||
      destination.port ||
      !isTrustedDownloadHost(destination.hostname)
    ) {
      throw new ApiError(502, "Google Drive returned an unsafe download redirect.", "DRIVE_REDIRECT_BLOCKED");
    }
    currentUrl = destination.toString();
  }

  throw new ApiError(502, "Google Drive download had too many redirects.", "DRIVE_REDIRECT_FAILED");
}

function queryOf(req: Request): ListQuery {
  return (req as Request & { validatedQuery?: ListQuery }).validatedQuery ?? (req.query as unknown as ListQuery);
}

export const resourceController = {
  async list(req: Request, res: Response) {
    const result = await resourceService.list(queryOf(req), Boolean(req.user));
    res.json({ success: true, data: result });
  },

  async listByCategory(req: Request, res: Response) {
    const result = await resourceService.listByCategorySlug(req.params.slug, queryOf(req), Boolean(req.user));
    res.json({ success: true, data: result });
  },

  async getById(req: Request, res: Response) {
    const resource = await resourceService.getById(req.params.id, Boolean(req.user));
    res.json({ success: true, data: { resource } });
  },

  async open(req: Request, res: Response) {
    const resource = await resourceService.getById(req.params.id, Boolean(req.user));
    await resourceClickService.record(resource, req, res);
    const downloadUrl = toDriveDownloadUrl(resource.url);
    if (resource.deliveryType === "link" && !downloadUrl) {
      res.json({ success: true, data: { url: resource.url } });
      return;
    }

    if (!downloadUrl) {
      throw ApiError.badRequest("This resource does not have a valid Google Drive download link");
    }

    const upstream = await fetchDriveFile(downloadUrl);
    if (!upstream.ok) {
      await upstream.body?.cancel();
      if (upstream.status === 403) {
        throw ApiError.forbidden("Google Drive denied access. Set sharing to anyone with the link.");
      }
      if (upstream.status === 404) throw ApiError.notFound("The Google Drive file could not be found.");
      throw new ApiError(502, "Google Drive could not provide this file for download.", "DRIVE_DOWNLOAD_FAILED");
    }
    if (!upstream.body) {
      throw new ApiError(502, "Google Drive returned an empty download.", "DRIVE_DOWNLOAD_FAILED");
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    const contentDisposition = upstream.headers.get("content-disposition");
    if (/^text\/html\b/i.test(contentType) && !contentDisposition) {
      await upstream.body.cancel();
      throw ApiError.forbidden("Google Drive returned a page instead of a file. Check its sharing permissions.");
    }

    const safeTitle =
      resource.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 120) || "resource";
    res.setHeader("Content-Type", contentType);
    res.setHeader(
      "Content-Disposition",
      contentDisposition && /^(attachment|inline)(?:;|$)/i.test(contentDisposition)
        ? contentDisposition.replace(/^inline/i, "attachment")
        : `attachment; filename="${safeTitle}"`,
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");

    try {
      await pipeline(Readable.fromWeb(upstream.body), res);
    } catch (error) {
      if (res.headersSent || res.destroyed) {
        logger.error("Google Drive download stream failed after response began", error);
        if (!res.destroyed) res.destroy(error instanceof Error ? error : undefined);
        return;
      }
      throw new ApiError(502, "Google Drive download was interrupted. Please try again.", "DRIVE_DOWNLOAD_FAILED");
    }
  },

  async preview(req: Request, res: Response) {
    const resource = await resourceService.getById(req.params.id, Boolean(req.user));
    const previewUrl = toDrivePreviewUrl(resource.url);
    if (!previewUrl) {
      throw ApiError.badRequest("This resource does not have a valid Google Drive preview link.");
    }

    await resourceClickService.record(resource, req, res);
    res.json({ success: true, data: { url: previewUrl } });
  },

  async download(req: Request, res: Response) {
    return resourceController.open(req, res);
  },

  async create(req: Request, res: Response) {
    if (!req.user) return res.status(401).json({ success: false });
    const resource = await resourceService.create(req.body, req.user.sub);
    res.status(201).json({ success: true, message: "Resource added", data: { resource } });
  },

  async update(req: Request, res: Response) {
    const resource = await resourceService.update(req.params.id, req.body);
    res.json({ success: true, message: "Resource updated", data: { resource } });
  },

  async remove(req: Request, res: Response) {
    await resourceService.remove(req.params.id);
    res.json({ success: true, message: "Resource deleted" });
  },
};
