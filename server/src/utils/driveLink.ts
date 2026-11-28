const DRIVE_FILE_ID = /^[a-zA-Z0-9_-]+$/;

export function toDriveDownloadUrl(value: string): string | null {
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

    if (match?.[1] === "document") {
      return `https://docs.google.com/document/d/${id}/export?format=docx`;
    }
    if (match?.[1] === "spreadsheets") {
      return `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`;
    }
    if (match?.[1] === "presentation") {
      return `https://docs.google.com/presentation/d/${id}/export?format=pptx`;
    }

    return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
  } catch {
    return null;
  }
}
