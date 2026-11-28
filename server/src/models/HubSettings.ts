import { Schema, model } from "mongoose";

export const DEFAULT_RESTRICTED_RESOURCE_MESSAGE =
  "Some resources and features are available only to authorized users. Please create an account or log in to access them.";

interface HubSettingsDoc {
  _id: string;
  restrictedResourceMessage: string;
}

const hubSettingsSchema = new Schema<HubSettingsDoc>(
  {
    _id: { type: String, default: "global" },
    restrictedResourceMessage: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 500,
      default: DEFAULT_RESTRICTED_RESOURCE_MESSAGE,
    },
  },
  { versionKey: false },
);

export const HubSettings = model<HubSettingsDoc>("HubSettings", hubSettingsSchema);
