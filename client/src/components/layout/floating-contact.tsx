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
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-primary/90"
        aria-label="Contact developer"
      >
        <MessageCircleHeart className="h-6 w-6" />
      </motion.button>

      <ContactModal open={open} onOpenChange={setOpen} />
    </>
  );
}
