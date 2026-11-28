import { Schema, model, type HydratedDocument, type Types } from "mongoose";

/**
 * User accounts. Passwords are stored as bcrypt hashes produced by the
 * authentication service; refresh-token sessions live in RefreshToken.
 */
export interface UserDoc {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: "student" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name must be at most 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        const plain = ret as Record<string, unknown>;
        delete plain.password;
        return plain;
      },
    },
  },
);

userSchema.index({ role: 1 });

export type UserHydrated = HydratedDocument<UserDoc>;
export const User = model<UserDoc>("User", userSchema);
