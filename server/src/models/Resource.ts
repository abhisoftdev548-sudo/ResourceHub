import { Schema, model, type HydratedDocument, type Types } from "mongoose";

export const RESOURCE_TYPES = [
  "notes",
  "question-paper",
  "syllabus",
  "assignment",
  "practical",
  "reference",
  "video",
  "tool",
  "link",
  "other",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];
export type ResourceDeliveryType = "drive" | "link";

/**
 * A resource points to a shared Google Drive file; the hub indexes and
 * organizes the files but never stores them itself.
 */
export interface ResourceDoc {
  _id: Types.ObjectId;
  title: string;
  description: string;
  url: string;
  resourceType: ResourceType;
  deliveryType: ResourceDeliveryType;
  isSpecial: boolean;
  categoryId: Types.ObjectId;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new Schema<ResourceDoc>(
  {
    title: {
      type: String,
      required: [true, "Resource title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [140, "Title must be at most 140 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [600, "Description must be at most 600 characters"],
      default: "",
    },
    url: {
      type: String,
      required: [true, "Resource URL is required"],
      trim: true,
      validate: {
        validator(value: string) {
          try {
            const parsed = new URL(value);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        message: "Please provide a valid http(s) URL",
      },
    },
    resourceType: {
      type: String,
      enum: RESOURCE_TYPES,
      default: "link",
    },
    deliveryType: {
      type: String,
      enum: ["drive", "link"],
      default: "drive",
    },
    isSpecial: {
      type: Boolean,
      default: false,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

resourceSchema.index({ title: "text", description: "text" });
resourceSchema.index({ categoryId: 1, createdAt: -1 });
resourceSchema.index({ createdAt: -1 });

export type ResourceHydrated = HydratedDocument<ResourceDoc>;
export const Resource = model<ResourceDoc>("Resource", resourceSchema);
