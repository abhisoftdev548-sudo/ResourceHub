import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { fetchResourcePreviewUrl, openResource } from "@/lib/resource-access";
import { useAuth } from "@/hooks/useAuth";
import type { Resource } from "@/lib/types";
import { toast } from "sonner";

interface ResourcePreviewModalProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Full-screen on phones, large dialog on desktop. Closes only with the close
 * button (see DialogContent), so scrolling or tapping inside the preview can
 * never dismiss it by accident.
 */
export function ResourcePreviewModal({ resource, open, onOpenChange }: ResourcePreviewModalProps) {
  const { isAuthenticated } = useAuth();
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
        setError(cause instanceof Error ? cause.message : "Please try again.");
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
      toast.error("Could not download this file", {
        description: cause instanceof Error ? cause.message : "Please try again.",
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          "grid grid-cols-[minmax(0,1fr)] grid-rows-[auto,minmax(0,1fr),auto] gap-0 overflow-hidden p-0",
          // phone: edge-to-edge sheet
          "max-sm:left-0 max-sm:top-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-screen max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0",
          // desktop: big centred dialog
          "sm:h-[88vh] sm:max-w-5xl",
        ].join(" ")}
      >
        <div className="border-b px-4 py-3 pr-16 sm:px-6">
          <DialogTitle className="truncate text-base sm:text-lg">{resource?.title ?? "Preview"}</DialogTitle>
          <DialogDescription className="sr-only">
            Preview of this file. Use the Download button to save it to your device.
          </DialogDescription>
        </div>

        <div className="relative min-h-0 bg-muted/50">
          {loading ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading preview
            </div>
          ) : error ? (
            <p className="p-6 text-center text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : previewUrl ? (
            <iframe
              title={`${resource?.title ?? "Resource"} preview`}
              src={previewUrl}
              className="absolute inset-0 h-full w-full bg-white"
              allow="autoplay"
            />
          ) : (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No preview is available for this file. Use Download instead.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          {!isAuthenticated ? (
            <p className="text-sm text-muted-foreground">
              Special resources need a free account.{" "}
              <Link
                to="/register"
                onClick={() => onOpenChange(false)}
                className="font-medium text-foreground underline decoration-highlight decoration-2 underline-offset-4"
              >
                Sign up free
              </Link>
            </p>
          ) : (
            <span />
          )}
          <div className="flex gap-2 sm:justify-end">
            <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button className="flex-1 sm:flex-none" disabled={!resource || downloading} onClick={() => void handleDownload()}>
              <Download className="h-4 w-4" />
              {downloading ? "Downloading" : "Download"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
