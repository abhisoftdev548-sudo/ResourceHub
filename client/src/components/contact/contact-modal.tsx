import { MessageSquareHeart } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ContactForm } from "./contact-form";

interface ContactModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Floating contact modal — wraps the shared ContactForm. */
export function ContactModal({ open, onOpenChange }: ContactModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageSquareHeart className="h-5 w-5" />
          </div>
          <DialogTitle className="mt-2">Contact the developer</DialogTitle>
          <DialogDescription>
            Found a bug, have a suggestion, or want to contribute? Drop a message — it goes straight to the
            developer's inbox.
          </DialogDescription>
        </DialogHeader>
        <ContactForm onSent={() => setTimeout(() => onOpenChange(false), 1800)} />
      </DialogContent>
    </Dialog>
  );
}
