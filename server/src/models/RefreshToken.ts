import { Schema, model, type Types } from "mongoose";

/**
 * Rotating refresh tokens for session management. The token itself is only
 * ever delivered inside an httpOnly cookie; this collection stores a SHA-256
 * hash so a database leak cannot be replayed as a session.
 */
export interface RefreshTokenDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  userAgent: string;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<RefreshTokenDoc>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    userAgent: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

export const RefreshToken = model<RefreshTokenDoc>("RefreshToken", refreshTokenSchema);
