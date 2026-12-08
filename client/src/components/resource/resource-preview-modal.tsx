import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { fetchResourcePreviewUrl, openResource } from "@/lib/resource-access";
import type { Resource } from "@/lib/types";
import { toast } from "sonner";

interface ResourcePreviewModalProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResourcePreviewModal({ resource, open, onOpenChange }: ResourcePreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !resource) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setPreviewUrl(null);

    void fetchResourcePreviewUrl(resource, controller.signal)
      .then(setPreviewUrl)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const message = cause instanceof Error ? cause.message : "Please try again.";
        setError(message);
        toast.error("Could not preview resource", { description: message });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, resource]);

  async function handleDownload() {
    if (!resource) return;

    setDownloading(true);
    try {
      await openResource(resource);
    } catch (cause) {
      toast.error("Could not download resource", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="grid h-[85vh] max-h-[calc(100vh-2rem)] max-w-5xl grid-rows-[auto,minmax(0,1fr),auto] overflow-hidden"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="truncate pr-6">{resource?.title ?? "Resource preview"}</DialogTitle>
          <DialogDescription>Preview this file in Google Drive or download it to your device.</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 items-center justify-center overflow-auto rounded-lg border bg-muted/40">
          {loading ? (
            <p className="p-6 text-sm text-muted-foreground" role="status">Loading preview…</p>
          ) : error ? (
            <p className="p-6 text-center text-sm text-destructive" role="alert">{error}</p>
          ) : previewUrl ? (
            <iframe
              title={`${resource?.title ?? "Resource"} preview`}
              src={previewUrl}
              className="h-full min-h-[50vh] w-full bg-white"
              allow="autoplay"
            />
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Google Drive is preparing the preview. If this file type isn’t supported, use Download.
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button disabled={!resource || downloading} onClick={() => void handleDownload()}>
            <Download className="h-4 w-4" />
            {downloading ? "Downloading…" : "Download"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
