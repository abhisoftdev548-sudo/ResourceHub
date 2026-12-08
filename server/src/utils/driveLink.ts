const DRIVE_FILE_ID = /^[a-zA-Z0-9_-]+$/;

function parseDriveFile(value: string): { id: string; type: string | null } | null {
  try {
    const url = new URL(value);
    if (
      (url.protocol !== "https:" && url.protocol !== "http:") ||
      !["drive.google.com", "docs.google.com"].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    const match = url.pathname.match(
      /^\/(file|document|spreadsheets|presentation)\/(?:(?:u\/\d+)\/)?d\/([^/]+)/,
    );
    const idPath = url.pathname === "/open" || url.pathname === "/uc";
    const id = match?.[2] ?? (idPath ? url.searchParams.get("id") : null);
    if (!id || !DRIVE_FILE_ID.test(id)) return null;
    return { id, type: match?.[1] ?? null };
  } catch {
    return null;
  }
}

export function toDrivePreviewUrl(value: string): string | null {
  const file = parseDriveFile(value);
  if (!file) return null;

  const type = file.type ?? "file";
  const host = type === "file" ? "drive.google.com" : "docs.google.com";
  return `https://${host}/${type}/d/${encodeURIComponent(file.id)}/preview`;
}

export function toDriveDownloadUrl(value: string): string | null {
  const file = parseDriveFile(value);
  if (!file) return null;

  if (file.type === "document") {
    return `https://docs.google.com/document/d/${encodeURIComponent(file.id)}/export?format=docx`;
  }
  if (file.type === "spreadsheets") {
    return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(file.id)}/export?format=xlsx`;
  }
  if (file.type === "presentation") {
    return `https://docs.google.com/presentation/d/${encodeURIComponent(file.id)}/export?format=pptx`;
  }

  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(file.id)}`;
}
