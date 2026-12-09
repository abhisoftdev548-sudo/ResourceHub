import { Link } from "react-router-dom";
import { Check, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const perks = [
  "Open and download special resources",
  "Your own dashboard with the latest additions",
  "Free, and it takes under a minute",
];

/** Dark pine panel: the one high-contrast block on the page, reserved for the sign-up ask. Hidden when signed in. */
export function SignupCta() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isAuthenticated || isLoading) return null;

  return (
    <section className="pb-16 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative grid overflow-hidden rounded-2xl bg-[hsl(171_63%_14%)] text-[hsl(75_20%_97%)] md:grid-cols-[1.2fr,0.8fr]">
          <div className="p-7 sm:p-12">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(41_52%_56%)] text-[hsl(171_63%_9%)]">
              <LockKeyhole className="h-[18px] w-[18px]" />
            </span>
            <h2 className="mt-6 max-w-md text-balance text-3xl font-medium sm:text-4xl sm:leading-[1.1]">
              Some resources are for members only
            </h2>
            <p className="mt-3 max-w-md text-[hsl(75_20%_97%/0.72)]">
              You can browse everything without an account. Create one, free, to open the special resources too.
            </p>
          </div>

          <div className="flex flex-col justify-center gap-6 border-t border-white/10 p-7 sm:p-12 md:border-l md:border-t-0">
            <ul className="space-y-3">
              {perks.map((perk) => (
                <li key={perk} className="flex items-start gap-3 text-[0.95rem]">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(41_52%_62%)]" />
                  {perk}
                </li>
              ))}
            </ul>
            <div className="space-y-3">
              <Button size="lg" variant="highlight" asChild className="w-full">
                <Link to="/register">Create free account</Link>
              </Button>
              <p className="text-center text-sm text-[hsl(75_20%_97%/0.72)]">
                Already a member?{" "}
                <Link to="/login" className="font-medium text-[hsl(75_20%_97%)] underline underline-offset-4">
                  Log in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
