import { api, ApiError, getAccessToken } from "./api";
import { toDriveDownloadUrl } from "./drive-link";
import type { ApiFailure, Resource } from "./types";

export function isDriveResource(resource: Resource): boolean {
  return resource.deliveryType === "drive" || toDriveDownloadUrl(resource.url) !== null;
}

async function fetchResourceResponse(resource: Resource, signal?: AbortSignal): Promise<Response> {
  const headers = new Headers();
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`/api/resources/${resource._id}/open`, {
    headers,
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    const payload = (await response.json()) as ApiFailure;
    const failure = payload.error ?? { code: "ERROR", message: "Could not open this resource." };
    throw new ApiError(response.status, failure);
  }

  return response;
}

export async function fetchResourcePreviewUrl(resource: Resource, signal?: AbortSignal): Promise<string> {
  if (!isDriveResource(resource)) {
    throw new ApiError(400, { code: "INVALID_RESOURCE_TYPE", message: "This resource is not a Google Drive file." });
  }

  const payload = await api<{ success: true; data: { url: string } }>(`/resources/${resource._id}/preview`, { signal });
  const destination = new URL(payload.data.url);
  if (
    destination.protocol !== "https:" ||
    !["drive.google.com", "docs.google.com"].includes(destination.hostname) ||
    destination.username ||
    destination.password
  ) {
    throw new ApiError(502, { code: "INVALID_DESTINATION", message: "This resource has an invalid preview destination." });
  }
  return destination.toString();
}

export function downloadResourceFile(blob: Blob, title: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim() || "resource";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function openResource(resource: Resource): Promise<void> {
  const externalTab = isDriveResource(resource) ? null : window.open("about:blank", "_blank");
  if (externalTab) externalTab.opener = null;

  try {
    const response = await fetchResourceResponse(resource);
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

    downloadResourceFile(await response.blob(), resource.title);
  } catch (error) {
    externalTab?.close();
    throw error;
  }
}
