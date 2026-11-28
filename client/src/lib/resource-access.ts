import { ApiError, getAccessToken } from "./api";
import type { ApiFailure, Resource } from "./types";

export async function openResource(resource: Resource): Promise<void> {
  const externalTab = resource.deliveryType === "link" ? window.open("about:blank", "_blank") : null;
  if (externalTab) externalTab.opener = null;

  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    const response = await fetch(`/api/resources/${resource._id}/open`, {
      headers,
      credentials: "include",
    });

    if (!response.ok) {
      const payload = (await response.json()) as ApiFailure;
      const failure = payload.error ?? { code: "ERROR", message: "Could not open this resource." };
      throw new ApiError(response.status, failure);
    }

    if (response.headers.get("content-type")?.includes("application/json")) {
      const payload = (await response.json()) as { success: true; data: { url: string } };
      const destination = new URL(payload.data.url);
      if (!["http:", "https:"].includes(destination.protocol)) {
        throw new ApiError(502, { code: "INVALID_DESTINATION", message: "This resource has an invalid destination." });
      }
      if (externalTab) externalTab.location.replace(destination.toString());
      else window.location.assign(destination.toString());
      return;
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = resource.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim() || "resource";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (error) {
    externalTab?.close();
    throw error;
  }
}
