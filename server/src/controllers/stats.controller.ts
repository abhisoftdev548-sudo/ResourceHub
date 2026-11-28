import type { Request, Response } from "express";
import { statsService } from "../services/stats.service.js";
import { resourceClickService } from "../services/resource-click.service.js";

export const statsController = {
  async overview(_req: Request, res: Response) {
    const stats = await statsService.overview();
    res.json({ success: true, data: stats });
  },

  async adminStats(_req: Request, res: Response) {
    const stats = await statsService.adminStats();
    res.json({ success: true, data: stats });
  },

  async adminClicks(req: Request, res: Response) {
    const query = (req as Request & { validatedQuery?: { page: number; limit: number } }).validatedQuery;
    const result = await resourceClickService.list(query?.page ?? 1, query?.limit ?? 25);
    res.json({ success: true, data: result });
  },
};
