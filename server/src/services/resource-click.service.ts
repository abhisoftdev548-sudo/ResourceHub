import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import type { Types } from "mongoose";
import { ResourceClick } from "../models/ResourceClick.js";
import { Resource } from "../models/Resource.js";
import type { ResourceWithCategory } from "./resource.service.js";
import { hashToken } from "../auth/tokens.js";
import { isProd } from "../config/env.js";

const COOKIE_NAME = "rh_visitor";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getVisitorId(req: Request, res: Response): string {
  const cookie = req.cookies?.[COOKIE_NAME];
  if (typeof cookie === "string" && UUID_PATTERN.test(cookie)) return cookie;
  const visitorId = randomUUID();
  res.cookie(COOKIE_NAME, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return visitorId;
}

export const resourceClickService = {
  async record(resource: ResourceWithCategory, req: Request, res: Response): Promise<void> {
    const event: Record<string, unknown> = {
      resourceId: resource._id,
      resourceTitle: resource.title,
      visitorHash: hashToken(getVisitorId(req, res)),
    };
    if (req.user) {
      event.userId = req.user.sub;
      event.userName = req.user.name;
      event.userEmail = req.user.email;
      event.userRole = req.user.role;
    }
    await ResourceClick.create(event);
  },

  async adminSummary() {
    const [totalClicks, recentClicks, resources, counts] = await Promise.all([
      ResourceClick.countDocuments(),
      ResourceClick.find()
        .sort({ clickedAt: -1 })
        .limit(30)
        .select("resourceTitle clickedAt userName userEmail userRole")
        .lean(),
      Resource.find().select("title").lean<{ _id: Types.ObjectId; title: string }[]>(),
      ResourceClick.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $group: { _id: "$resourceId", count: { $sum: 1 } } },
      ]),
    ]);
    const countById = new Map(counts.map((entry) => [String(entry._id), entry.count]));
    const clicksByResource = resources
      .map((resource) => ({
        resourceId: String(resource._id),
        title: resource.title,
        clickCount: countById.get(String(resource._id)) ?? 0,
      }))
      .sort((a, b) => b.clickCount - a.clickCount || a.title.localeCompare(b.title))
      .slice(0, 20);
    return { totalClicks, recentClicks, clicksByResource };
  },

  async list(page: number, limit: number) {
    const [items, total] = await Promise.all([
      ResourceClick.find()
        .sort({ clickedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("resourceTitle clickedAt userName userEmail userRole")
        .lean(),
      ResourceClick.countDocuments(),
    ]);
    return {
      items,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },
};
