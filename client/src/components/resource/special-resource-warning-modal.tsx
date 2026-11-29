import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SpecialResourceWarningModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SettingsResponse {
  success: true;
  data: { restrictedResourceMessage: string };
}

export function SpecialResourceWarningModal({ open, onOpenChange }: SpecialResourceWarningModalProps) {
  const { data: settingsData } = useQuery({
    queryKey: ["hub-settings"],
    queryFn: () => api<SettingsResponse>("/settings"),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <DialogTitle>Sign in to access this resource</DialogTitle>
          <DialogDescription>
            {settingsData?.data.restrictedResourceMessage ??
              "This special resource is available only to signed-in users. Create an account or log in to open or download it."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button asChild>
            <Link to="/login" onClick={() => onOpenChange(false)}>
              Log in
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/register" onClick={() => onOpenChange(false)}>
              Create account
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
