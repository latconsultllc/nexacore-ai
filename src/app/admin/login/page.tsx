import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/admin";
  const error = typeof params.error === "string" ? params.error : undefined;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            <span className="font-display text-lg font-medium">NexaCore</span>
          </div>
          <h1 className="font-display text-2xl font-medium tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Your AI Client Acquisition Command Center</p>
        </div>

        {error === "auth_failed" && (
          <p className="mb-4 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            That sign-in link didn&apos;t work — it may have expired. Request a new one below.
          </p>
        )}

        <LoginForm next={next} />
      </div>
    </div>
  );
}
