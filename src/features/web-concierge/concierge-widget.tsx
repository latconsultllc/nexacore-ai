"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { MessageCircleMore, X, Send, PhoneCall, Users, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

interface LandingPageContext {
  id: string;
  organizationId: string;
  campaignId?: string;
  conciergeOpeningMessage: string;
}

// The widget is rendered once by the shared (marketing) layout, so it can't
// read landing-page data via props/React context from whichever /lp/[slug]
// page happens to be mounted below it — it looks the page up by pathname
// instead, via the public /api/landing-pages/[slug] route.
function useLandingPageContext(pathname: string): LandingPageContext | undefined {
  const [ctx, setCtx] = useState<LandingPageContext | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const match = pathname.match(/^\/lp\/([^/]+)/);
      if (!match) {
        if (!cancelled) setCtx(undefined);
        return;
      }
      try {
        const res = await fetch(`/api/landing-pages/${match[1]}`);
        const data = res.ok ? await res.json() : undefined;
        if (!cancelled) setCtx(data);
      } catch {
        if (!cancelled) setCtx(undefined);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [pathname]);
  return ctx;
}

interface ChatMessage {
  role: "visitor" | "assistant";
  content: string;
}

interface Cta {
  type: string;
  label: string;
}

const CTA_ICON: Record<string, typeof PhoneCall> = {
  call_ai: PhoneCall,
  speak_to_person: Users,
  book_walkthrough: CalendarClock,
};

function getVisitorId(): string {
  if (typeof window === "undefined") return "server";
  const key = "nexacore_visitor_id";
  let value = window.localStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    window.localStorage.setItem(key, value);
  }
  return value;
}

const DEFAULT_GREETING =
  "Hi, I'm the NexaCore AI concierge. Tell me a bit about your business and what's happening with missed calls or after-hours coverage, and I'll show you how NexaCore can help.";

export function ConciergeWidget() {
  const pathname = usePathname();
  const landingPage = useLandingPageContext(pathname);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: DEFAULT_GREETING },
  ]);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Swap the greeting to the campaign-specific opener once the landing page
  // context resolves — only while the visitor hasn't sent a message yet, so
  // this never rewrites an in-progress conversation.
  useEffect(() => {
    async function applyGreeting() {
      if (landingPage?.conciergeOpeningMessage && !hasInteracted) {
        setMessages([{ role: "assistant", content: landingPage.conciergeOpeningMessage }]);
      }
    }
    void applyGreeting();
  }, [landingPage, hasInteracted]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [ctas, setCtas] = useState<Cta[]>([]);
  const [demoPhone, setDemoPhone] = useState<string | undefined>();
  const [organizationId, setOrganizationId] = useState<string | undefined>();
  const [leadId, setLeadId] = useState<string | undefined>();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setHasInteracted(true);
    setMessages((prev) => [...prev, { role: "visitor", content: trimmed }]);
    setInput("");
    setLoading(true);
    setCtas([]);

    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          visitorId: getVisitorId(),
          message: trimmed,
          landingPage: pathname,
          campaignId: landingPage?.campaignId,
          landingPageId: landingPage?.id,
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      setConversationId(data.conversationId);
      setCtas(data.ctas ?? []);
      setDemoPhone(data.demoPhone);
      setOrganizationId(data.organizationId);
      setLeadId(data.leadId);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry — something went wrong on my end. You can also reach the team directly using the options below.",
        },
      ]);
      setCtas([
        { type: "speak_to_person", label: "Speak to a Person" },
        { type: "book_walkthrough", label: "Book a Walkthrough" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <button
          id="nexa-concierge-trigger"
          className={cn(
            "fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-accent px-5 py-3.5 text-sm font-medium text-accent-foreground shadow-lg shadow-accent/20 transition-transform hover:scale-105",
            open && "hidden"
          )}
        >
          <MessageCircleMore className="h-4 w-4" />
          Talk to NexaCore AI
        </button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in sm:bg-transparent" />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex h-[85vh] flex-col rounded-t-2xl border border-border-subtle bg-surface shadow-2xl outline-none",
            "sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[640px] sm:w-[400px] sm:rounded-2xl"
          )}
        >
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-sm font-semibold text-foreground">
                NexaCore AI
              </DialogPrimitive.Title>
              <p className="text-xs text-muted">Ask about coverage, pricing, or run a live demo</p>
            </div>
            <DialogPrimitive.Close className="rounded-sm text-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
            <div className="flex flex-col gap-3">
              {messages.map((msg, i) => (
                <div key={i} className={cn("flex", msg.role === "visitor" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm",
                      msg.role === "visitor"
                        ? "rounded-br-sm bg-accent text-accent-foreground"
                        : "rounded-bl-sm bg-surface-raised text-foreground"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-surface-raised px-4 py-3">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
                  </div>
                </div>
              )}
              {ctas.length > 0 && (
                <div className="flex flex-col gap-2 pt-1">
                  {ctas.map((cta) => (
                    <CtaButton
                      key={cta.type}
                      cta={cta}
                      demoPhone={demoPhone}
                      organizationId={organizationId}
                      leadId={leadId}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-border-subtle p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message…"
              className="h-11 flex-1 rounded-full border border-border-subtle bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              disabled={loading}
            />
            <Button type="submit" size="icon" variant="primary" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function CtaButton({
  cta,
  demoPhone,
  organizationId,
  leadId,
}: {
  cta: Cta;
  demoPhone?: string;
  organizationId?: string;
  leadId?: string;
}) {
  const Icon = CTA_ICON[cta.type] ?? PhoneCall;

  if (cta.type === "call_ai") {
    return (
      <a
        href={demoPhone ? `tel:${demoPhone}` : "/demo"}
        className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-raised px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="flex-1">{cta.label}</span>
        {demoPhone && <span className="text-xs text-muted">{demoPhone}</span>}
      </a>
    );
  }

  if (cta.type === "book_walkthrough") {
    const params = new URLSearchParams();
    if (organizationId) params.set("org", organizationId);
    if (leadId) params.set("leadId", leadId);
    return (
      <a
        href={`/demo?${params.toString()}#walkthrough`}
        className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-raised px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="flex-1">{cta.label}</span>
      </a>
    );
  }

  return (
    <Link
      href="/contact"
      className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-raised px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{cta.label}</span>
    </Link>
  );
}
