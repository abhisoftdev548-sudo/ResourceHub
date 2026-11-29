import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardOverview } from "@/lib/types";
import { ResourceCard } from "@/components/resource/resource-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";

interface OverviewResponse {
  success: true;
  data: DashboardOverview;
}

interface SettingsResponse {
  success: true;
  data: { restrictedResourceMessage: string };
}

export function ResourcePreview() {
  const { isAuthenticated } = useAuth();
  const { data: overviewData, isLoading } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: () => api<OverviewResponse>("/dashboard/overview"),
  });
  const resources = overviewData?.data.recent ?? [];
  const hasRestrictedResources = resources.some((resource) => resource.isSpecial);
  const { data: settingsData } = useQuery({
    queryKey: ["hub-settings"],
    queryFn: () => api<SettingsResponse>("/settings"),
    enabled: hasRestrictedResources && !isAuthenticated,
  });

  if (!isLoading && resources.length === 0) return null;

  return (
    <section className="py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">Freshly shared</span>
            <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">Latest resources</h2>
            <p className="mt-3 text-muted-foreground">Recently added resources from across the library.</p>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link to="/resources">
              Browse all resources
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {hasRestrictedResources && !isAuthenticated ? (
          <div
            className="mt-6 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100 sm:flex-row sm:items-center sm:justify-between"
            role="note"
          >
            <p className="flex items-start gap-2 text-sm">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {settingsData?.data.restrictedResourceMessage ??
                  "Special resources are visible, but you need an account to open or download them."}
              </span>
            </p>
            <Button size="sm" asChild className="shrink-0">
              <Link to="/register">Create account</Link>
            </Button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="rounded-2xl border bg-card p-5">
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="mt-4 h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-full" />
                <div className="mt-6 flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((resource, index) => (
              <ResourceCard key={resource._id} resource={resource} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
