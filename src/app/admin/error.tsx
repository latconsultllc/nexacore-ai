"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

// Admin-scoped error boundary — same purpose as src/app/error.tsx but
// stays inside the admin chrome context and points back at the Command
// Center instead of the marketing homepage.
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin-error]", error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <AlertTriangle className="h-6 w-6 text-danger" />
      <h1 className="text-lg font-semibold text-foreground">We couldn&apos;t load this page</h1>
      <p className="max-w-sm text-sm text-muted">
        Try again, or contact NexaCore support if this keeps happening.
      </p>
      <div className="flex items-center gap-3">
        <Button onClick={reset} variant="secondary" size="sm">
          Try again
        </Button>
        <Button asChild size="sm">
          <Link href="/admin">Back to Command Center</Link>
        </Button>
      </div>
    </div>
  );
}
