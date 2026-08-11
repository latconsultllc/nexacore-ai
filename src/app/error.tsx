"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

// App Router error boundary — catches any uncaught render/render-phase error
// on the public marketing site. Next.js already keeps the raw error message
// out of the response in production; this replaces the default overlay with
// branded, customer-safe copy instead of a generic framework error page.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <AlertTriangle className="h-6 w-6 text-danger" />
      <h1 className="font-display text-xl font-medium tracking-tight">Something went wrong</h1>
      <p className="max-w-sm text-sm text-muted">
        Try again, or head back home. If this keeps happening, contact NexaCore support.
      </p>
      <div className="flex items-center gap-3">
        <Button onClick={reset} variant="secondary">
          Try again
        </Button>
        <Button asChild>
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
