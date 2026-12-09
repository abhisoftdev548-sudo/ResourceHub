import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isDriveResource, openResource } from "@/lib/resource-access";
import type { Resource } from "@/lib/types";
import { ResourcePreviewModal } from "./resource-preview-modal";
import { SpecialResourceWarningModal } from "./special-resource-warning-modal";

interface ResourceActions {
  /** Opens a resource the right way: members-only gate, Drive preview, or external link. */
  open: (resource: Resource) => void;
}

const ResourceActionsContext = createContext<ResourceActions | null>(null);

const OPEN_COUNT_KEY = "crh-guest-opens";
/** After this many opened resources a guest gets one gentle sign-up prompt. */
const NUDGE_AFTER_OPENS = 3;

function bumpGuestOpens(): number {
  try {
    const next = Number(sessionStorage.getItem(OPEN_COUNT_KEY) ?? "0") + 1;
    sessionStorage.setItem(OPEN_COUNT_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

/**
 * One preview modal and one members-only modal for the whole app. Previously
 * every card mounted its own pair, which made long lists heavier than needed.
 */
export function ResourceActionsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [gateOpen, setGateOpen] = useState(false);
  const [previewing, setPreviewing] = useState<Resource | null>(null);

  const nudge = useCallback(() => {
    if (isAuthenticated) return;
    if (bumpGuestOpens() !== NUDGE_AFTER_OPENS) return;
    toast("Finding this useful?", {
      description: "A free account unlocks the special resources too.",
      duration: 9000,
      action: { label: "Sign up", onClick: () => navigate("/register") },
    });
  }, [isAuthenticated, navigate]);

  const open = useCallback(
    (resource: Resource) => {
      if (resource.isSpecial && !isAuthenticated) {
        setGateOpen(true);
        return;
      }
      if (isDriveResource(resource)) {
        setPreviewing(resource);
        nudge();
        return;
      }
      openResource(resource)
        .then(nudge)
        .catch((error: unknown) => {
          toast.error("Could not open this resource", {
            description: error instanceof Error ? error.message : "Please try again.",
          });
        });
    },
    [isAuthenticated, nudge],
  );

  const value = useMemo(() => ({ open }), [open]);

  return (
    <ResourceActionsContext.Provider value={value}>
      {children}
      <SpecialResourceWarningModal open={gateOpen} onOpenChange={setGateOpen} />
      <ResourcePreviewModal
        resource={previewing}
        open={previewing !== null}
        onOpenChange={(next) => {
          if (!next) setPreviewing(null);
        }}
      />
    </ResourceActionsContext.Provider>
  );
}

export function useResourceActions(): ResourceActions {
  const ctx = useContext(ResourceActionsContext);
  if (!ctx) throw new Error("useResourceActions must be used within ResourceActionsProvider");
  return ctx;
}
