import { useState } from "react";
import { motion } from "motion/react";
import { MessageCircleHeart } from "lucide-react";
import { ContactModal } from "@/components/contact/contact-modal";

/**
 * Floating contact button — accessible on every page for every visitor
 * (authenticated or not).
 */
export function FloatingContact() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1, type: "spring", stiffness: 260, damping: 20 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 sm:bottom-5 sm:right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-highlight text-highlight-foreground shadow-md transition-[filter] hover:brightness-95 sm:h-14 sm:w-14"
        aria-label="Contact developer"
      >
        <MessageCircleHeart className="h-6 w-6" />
      </motion.button>

      <ContactModal open={open} onOpenChange={setOpen} />
    </>
  );
}
