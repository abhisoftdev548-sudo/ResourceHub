import type { Request, Response } from "express";
import { settingsService } from "../services/settings.service.js";

export const settingsController = {
  async getPublic(_req: Request, res: Response) {
    const settings = await settingsService.getPublicSettings();
    res.json({ success: true, data: settings });
  },

  async updateRestrictedResourceMessage(req: Request, res: Response) {
    const settings = await settingsService.updateRestrictedResourceMessage(
      req.body.restrictedResourceMessage,
    );
    res.json({ success: true, message: "Settings updated", data: settings });
  },
};
