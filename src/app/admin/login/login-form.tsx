"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "magic-link" | "password";
type Status = "idle" | "sending" | "sent" | "error";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("magic-link");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/admin/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setStatus("error");
      setErrorMessage("We couldn't send that link. Check the email address and try again.");
      return;
    }
    setStatus("sent");
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setStatus("error");
      setErrorMessage("Incorrect email or password.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  if (status === "sent") {
    return (
      <div className="rounded-lg border border-border-subtle bg-surface p-5 text-center">
        <Mail className="mx-auto h-5 w-5 text-accent" />
        <p className="mt-3 text-sm font-medium text-foreground">Check your email</p>
        <p className="mt-1 text-sm text-muted">
          We sent a sign-in link to <span className="text-foreground">{email}</span>.
        </p>
        <button
          onClick={() => setStatus("idle")}
          className="mt-4 text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={mode === "magic-link" ? sendMagicLink : signInWithPassword} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourcompany.com"
          />
        </div>

        {mode === "password" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}

        {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}

        <Button type="submit" disabled={status === "sending"} className="mt-1 w-full">
          {status === "sending" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "magic-link" ? (
            <Mail className="h-4 w-4" />
          ) : (
            <KeyRound className="h-4 w-4" />
          )}
          {mode === "magic-link" ? "Send sign-in link" : "Sign in"}
        </Button>
      </form>

      <button
        onClick={() => {
          setMode(mode === "magic-link" ? "password" : "magic-link");
          setStatus("idle");
          setErrorMessage(null);
        }}
        className="text-center text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
      >
        {mode === "magic-link" ? "Sign in with a password instead" : "Email me a sign-in link instead"}
      </button>
    </div>
  );
}
