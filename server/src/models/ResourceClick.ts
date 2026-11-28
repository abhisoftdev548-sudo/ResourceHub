import { Schema, model, type Types } from "mongoose";

export interface ResourceClickDoc {
  _id: Types.ObjectId;
  resourceId: Types.ObjectId;
  resourceTitle: string;
  clickedAt: Date;
  visitorHash: string;
  userId?: Types.ObjectId;
  userName?: string;
  userEmail?: string;
  userRole?: "student" | "admin";
}

const resourceClickSchema = new Schema<ResourceClickDoc>(
  {
    resourceId: { type: Schema.Types.ObjectId, ref: "Resource", required: true, index: true },
    resourceTitle: { type: String, required: true },
    clickedAt: { type: Date, required: true, default: Date.now, index: true },
    visitorHash: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    userName: { type: String },
    userEmail: { type: String },
    userRole: { type: String, enum: ["student", "admin"] },
  },
  { versionKey: false },
);

resourceClickSchema.index({ clickedAt: -1 });
export const ResourceClick = model<ResourceClickDoc>("ResourceClick", resourceClickSchema);
