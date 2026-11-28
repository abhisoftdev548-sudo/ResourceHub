import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { MousePointerClick } from "lucide-react";
import { api } from "@/lib/api";
import type { Paginated } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/utils";

interface ClickActivity {
  _id: string;
  resourceTitle: string;
  clickedAt: string;
  userName?: string;
  userEmail?: string;
  userRole?: "student" | "admin";
}

export function AdminClicksPage() {
  const [page, setPage] = useState(1);
  const query = `page=${page}&limit=25`;
  const { data, isLoading } = useQuery({
    queryKey: ["admin-clicks", query],
    queryFn: () => api<{ success: true; data: Paginated<ClickActivity> }>(`/admin/clicks?${query}`),
    placeholderData: keepPreviousData,
  });

  const activity = data?.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
          <MousePointerClick className="h-7 w-7 text-primary" />
          Click analytics
        </h1>
        <p className="mt-1 text-muted-foreground">
          Resource opens and the associated signed-in account, when available.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Click history</CardTitle>
          <CardDescription>
            Anonymous visitors are represented by a browser token only; IP addresses and browser details are not stored.
            {activity ? ` ${activity.total} total clicks.` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
              ))}
            </div>
          ) : activity?.items.length ? (
            <>
              <ul className="divide-y">
                {activity.items.map((click) => (
                  <li key={click._id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{click.resourceTitle}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {click.userEmail
                          ? `${click.userName ?? "Account"} · ${click.userEmail}`
                          : "Anonymous visitor"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {click.userRole ? <Badge variant="secondary">{click.userRole}</Badge> : null}
                      <span className="text-xs text-muted-foreground">{timeAgo(click.clickedAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {activity.page} of {activity.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= activity.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={MousePointerClick}
              title="No resource clicks yet"
              description="Click activity will appear here as visitors open resources."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
