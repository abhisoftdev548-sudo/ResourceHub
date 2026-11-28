import { Link } from "react-router-dom";
import { Compass, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary">
          <Compass className="h-10 w-10" strokeWidth={1.5} />
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-primary">404 — Page not found</p>
        <h1 className="mt-3 text-balance text-4xl font-bold tracking-tight">You've wandered off the syllabus</h1>
        <p className="mt-4 max-w-md text-balance text-muted-foreground">
          The page you're looking for doesn't exist or may have been moved. Let's get you back to your resources.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link to="/">
              <Home className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/resources">
              <ArrowLeft className="h-4 w-4" />
              Browse Resources
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
