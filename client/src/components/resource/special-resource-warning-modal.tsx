import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Check, LockKeyhole } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface SpecialResourceWarningModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SettingsResponse {
  success: true;
  data: { restrictedResourceMessage: string };
}

/** Shown when a guest taps a members-only resource. It is the main sign-up moment. */
export function SpecialResourceWarningModal({ open, onOpenChange }: SpecialResourceWarningModalProps) {
  const { data: settingsData } = useQuery({
    queryKey: ["hub-settings"],
    queryFn: () => api<SettingsResponse>("/settings"),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader className="gap-2 pr-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-highlight text-highlight-foreground">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <DialogTitle className="mt-2 text-xl leading-tight">This one is for members</DialogTitle>
          <DialogDescription>
            {settingsData?.data.restrictedResourceMessage ??
              "Create a free account to open or download special resources."}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 text-sm">
          {["Open and download special resources", "Get your own dashboard with the latest additions", "Takes under a minute"].map(
            (item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                {item}
              </li>
            ),
          )}
        </ul>

        <div className="flex flex-col gap-2">
          <Button size="lg" variant="highlight" asChild>
            <Link to="/register" onClick={() => onOpenChange(false)}>
              Create free account
            </Link>
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" asChild>
              <Link to="/login" onClick={() => onOpenChange(false)}>
                I have an account
              </Link>
            </Button>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
