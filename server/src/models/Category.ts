import { Schema, model, type HydratedDocument, type Types } from "mongoose";

/**
 * Resource categories (e.g. "Notes", "Previous Year Questions").
 * The slug is used for shareable category URLs.
 */
export interface CategoryDoc {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  icon: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<CategoryDoc>(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: [2, "Category name must be at least 2 characters"],
      maxlength: [60, "Category name must be at most 60 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, "Description must be at most 300 characters"],
      default: "",
    },
    icon: {
      type: String,
      trim: true,
      maxlength: 64,
      default: "folder",
    },
  },
  {
    timestamps: true,
  },
);

export type CategoryHydrated = HydratedDocument<CategoryDoc>;
export const Category = model<CategoryDoc>("Category", categorySchema);
