import type { Request, Response } from "express";
import { statsService } from "../services/stats.service.js";

export const statsController = {
  async overview(_req: Request, res: Response) {
    const stats = await statsService.overview();
    res.json({ success: true, data: stats });
  },

  async adminStats(_req: Request, res: Response) {
    const stats = await statsService.adminStats();
    res.json({ success: true, data: stats });
  },
};
