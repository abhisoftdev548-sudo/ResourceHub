import { HubSettings, DEFAULT_RESTRICTED_RESOURCE_MESSAGE } from "../models/HubSettings.js";

export const settingsService = {
  async getPublicSettings() {
    const settings = await HubSettings.findById("global")
      .select("restrictedResourceMessage")
      .lean<{ restrictedResourceMessage: string } | null>();
    return {
      restrictedResourceMessage:
        settings?.restrictedResourceMessage ?? DEFAULT_RESTRICTED_RESOURCE_MESSAGE,
    };
  },

  async updateRestrictedResourceMessage(message: string) {
    const settings = await HubSettings.findByIdAndUpdate(
      "global",
      { $set: { restrictedResourceMessage: message } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean<{ restrictedResourceMessage: string }>();
    return { restrictedResourceMessage: settings.restrictedResourceMessage };
  },
};
