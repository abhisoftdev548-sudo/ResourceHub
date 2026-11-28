import { User, type UserDoc } from "../models/User.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { hashPassword, verifyPassword } from "../auth/password.js";
import {
  signAccessToken,
  generateRefreshToken,
  hashToken,
  type AccessTokenPayload,
} from "../auth/tokens.js";
import { ApiError } from "../utils/apiError.js";
import { env } from "../config/env.js";

export interface AuthResult {
  user: UserDoc;
  accessToken: string;
  refreshToken: string;
  refreshMaxAgeMs: number;
}

function toPayload(user: UserDoc): AccessTokenPayload {
  return {
    sub: String(user._id),
    role: user.role as "student" | "admin",
    name: user.name,
    email: user.email,
  };
}

const refreshMaxAgeMs = () => env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

export const authService = {
  async register(input: { name: string; email: string; password: string }, userAgent: string): Promise<AuthResult> {
    const existing = await User.findOne({ email: input.email });
    if (existing) {
      throw ApiError.conflict("An account with that email already exists");
    }
    const passwordHash = await hashPassword(input.password);
    const user = await User.create({
      name: input.name,
      email: input.email,
      password: passwordHash,
      role: "student",
    });
    return this.issueSession(user.toObject() as UserDoc, userAgent);
  },

  async login(input: { email: string; password: string }, userAgent: string): Promise<AuthResult> {
    const user = await User.findOne({ email: input.email }).select("+password");
    if (!user || !(await verifyPassword(input.password, user.password))) {
      throw ApiError.unauthorized("Invalid email or password");
    }
    return this.issueSession(user.toObject() as UserDoc, userAgent);
  },

  async issueSession(user: UserDoc, userAgent: string): Promise<AuthResult> {
    const accessToken = signAccessToken(toPayload(user));
    const refreshToken = generateRefreshToken();
    await RefreshToken.create({
      user: user._id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + refreshMaxAgeMs()),
      userAgent: userAgent.slice(0, 250),
    });
    return { user, accessToken, refreshToken, refreshMaxAgeMs: refreshMaxAgeMs() };
  },

  async refresh(rawToken: string | undefined, userAgent: string): Promise<AuthResult> {
    if (!rawToken) throw ApiError.unauthorized("Session expired. Please log in again.");
    const tokenHash = hashToken(rawToken);
    const stored = await RefreshToken.findOne({ tokenHash });
    if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
      throw ApiError.unauthorized("Session expired. Please log in again.");
    }
    const user = await User.findById(stored.user);
    if (!user) throw ApiError.unauthorized("Session expired. Please log in again.");

    // Rotate: revoke the used token and issue a fresh one.
    stored.revokedAt = new Date();
    await stored.save();
    return this.issueSession(user.toObject() as UserDoc, userAgent);
  },

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    await RefreshToken.updateOne({ tokenHash: hashToken(rawToken) }, { $set: { revokedAt: new Date() } });
  },

  async me(userId: string): Promise<UserDoc> {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound("Account not found");
    return user.toObject() as UserDoc;
  },

  async updatePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await User.findById(userId).select("+password");
    if (!user) throw ApiError.notFound("Account not found");
    if (!(await verifyPassword(currentPassword, user.password))) {
      throw ApiError.badRequest("Your current password is incorrect");
    }
    user.password = await hashPassword(newPassword);
    await user.save();
    // Invalidate other sessions after a password change.
    await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  },
};
