import type { Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import { refreshCookieOptions } from "../auth/tokens.js";
import { ApiError } from "../utils/apiError.js";
import type { UserDoc } from "../models/User.js";

const REFRESH_COOKIE = "crh_refresh";

function sendAuthResult(res: Response, status: number, result: Awaited<ReturnType<typeof authService.login>>, message: string) {
  res
    .status(status)
    .cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions(result.refreshMaxAgeMs))
    .json({
      success: true,
      message,
      data: {
        user: sanitizeUser(result.user),
        accessToken: result.accessToken,
      },
    });
}

function sanitizeUser(user: UserDoc) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export const authController = {
  async register(req: Request, res: Response) {
    const result = await authService.register(req.body, req.get("user-agent") ?? "");
    sendAuthResult(res, 201, result, "Welcome to Class Resource Hub!");
  },

  async login(req: Request, res: Response) {
    const result = await authService.login(req.body, req.get("user-agent") ?? "");
    sendAuthResult(res, 200, result, `Welcome back, ${result.user.name}!`);
  },

  async refresh(req: Request, res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    const result = await authService.refresh(raw, req.get("user-agent") ?? "");
    sendAuthResult(res, 200, result, "Session refreshed");
  },

  async logout(req: Request, res: Response) {
    const raw = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    await authService.logout(raw);
    res
      .status(200)
      .clearCookie(REFRESH_COOKIE, { path: "/api/auth" })
      .json({ success: true, message: "Logged out successfully" });
  },

  async me(req: Request, res: Response) {
    if (!req.user) throw ApiError.unauthorized();
    const user = await authService.me(req.user.sub);
    res.json({ success: true, data: { user: sanitizeUser(user) } });
  },

  async changePassword(req: Request, res: Response) {
    if (!req.user) throw ApiError.unauthorized();
    await authService.updatePassword(req.user.sub, req.body.currentPassword, req.body.newPassword);
    res.json({ success: true, message: "Password updated. Please log in again on other devices." });
  },
};
