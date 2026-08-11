import type {
  ConciergeCta,
  ConciergeTurnInput,
  ConciergeTurnOutput,
  LLMProvider,
} from "./types";
import type { ConciergeKnownFacts } from "@/lib/schemas/concierge";
import type { GrowthQueryInput, GrowthQueryOutput } from "./growth-assistant-types";

// MockLLMProvider is a deterministic, heuristic stand-in for a real LLM.
// It exists so the signature "Talk to NexaCore AI" flow (see docs/architecture.md)
// works end to end in Demo Mode with zero API keys configured. Swap in a real
// LLMProvider by setting LLM_PROVIDER=openai|anthropic and LLM_API_KEY.

const CA_PROVINCES: Record<string, string> = {
  ontario: "Ontario",
  ont: "Ontario",
  "british columbia": "British Columbia",
  bc: "British Columbia",
  alberta: "Alberta",
  ab: "Alberta",
  quebec: "Quebec",
  qc: "Quebec",
  manitoba: "Manitoba",
  saskatchewan: "Saskatchewan",
  "nova scotia": "Nova Scotia",
  "new brunswick": "New Brunswick",
  newfoundland: "Newfoundland and Labrador",
  "prince edward island": "Prince Edward Island",
};

const US_STATES: Record<string, string> = {
  "north carolina": "North Carolina",
  nc: "North Carolina",
  california: "California",
  ca: "California",
  texas: "Texas",
  tx: "Texas",
  florida: "Florida",
  fl: "Florida",
  "new york": "New York",
  ny: "New York",
  georgia: "Georgia",
  ohio: "Ohio",
  illinois: "Illinois",
  michigan: "Michigan",
  arizona: "Arizona",
  virginia: "Virginia",
  colorado: "Colorado",
  washington: "Washington",
};

const INDUSTRY_KEYWORDS: Record<string, RegExp> = {
  plumbing: /plumb(ing|er|ers)/i,
  HVAC: /hvac|heating\s*(and|&)\s*air|air\s*conditioning|furnace|heat\s*pump/i,
  electrical: /electric(al|ian)/i,
  roofing: /roof(ing|er)?/i,
  "garage door": /garage\s*door/i,
  restoration: /restoration|water\s*damage|fire\s*damage|mold\s*remediation/i,
  landscaping: /landscap(ing|er)|lawn\s*care/i,
  "pest control": /pest\s*control|exterminator/i,
  cleaning: /cleaning\s*(company|service)|janitorial/i,
  "general contracting": /general\s*contract(or|ing)|construction\s*company/i,
  "appliance repair": /appliance\s*repair/i,
  "pool services": /pool\s*(service|company|maintenance)/i,
  locksmith: /locksmith/i,
  handyman: /handyman/i,
};

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const TRUCK_RE = /(\d+)[\s-]*truck/i;
const CREW_RE = /(\d+)[\s-]*(technicians?|employees?|crew|guys|team\s*members?)/i;
const MISSED_CALLS_RE =
  /(\d+)\s*(missed\s*calls|calls?\s*(a|per|every)\s*week|calls?\/week)/i;

function extractFacts(
  message: string,
  existing: ConciergeKnownFacts
): ConciergeKnownFacts {
  const facts: ConciergeKnownFacts = { ...existing };
  const lower = message.toLowerCase();

  if (!facts.industry) {
    for (const [industry, re] of Object.entries(INDUSTRY_KEYWORDS)) {
      if (re.test(message)) {
        facts.industry = industry;
        break;
      }
    }
  }

  if (!facts.regionOrProvince) {
    for (const [key, canonical] of Object.entries(CA_PROVINCES)) {
      if (new RegExp(`\\b${key}\\b`, "i").test(lower)) {
        facts.regionOrProvince = canonical;
        facts.country = "CA";
        break;
      }
    }
  }
  if (!facts.regionOrProvince) {
    for (const [key, canonical] of Object.entries(US_STATES)) {
      if (new RegExp(`\\b${key}\\b`, "i").test(lower)) {
        facts.regionOrProvince = canonical;
        facts.country = "US";
        break;
      }
    }
  }

  const truckMatch = message.match(TRUCK_RE);
  if (truckMatch) facts.truckCount = parseInt(truckMatch[1], 10);

  const crewMatch = message.match(CREW_RE);
  if (!facts.teamSize && crewMatch) facts.teamSize = crewMatch[0];

  const missedMatch = message.match(MISSED_CALLS_RE);
  if (missedMatch) facts.missedCallVolume = `${missedMatch[1]}/week`;

  const emailMatch = message.match(EMAIL_RE);
  if (emailMatch) facts.email = emailMatch[0];

  const phoneMatch = message.match(PHONE_RE);
  if (phoneMatch) facts.phone = phoneMatch[0].trim();

  const nameMatch = message.match(
    /\b(?:my name is|i'm|i am|this is)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/
  );
  if (nameMatch && !facts.firstName) {
    const parts = nameMatch[1].split(/\s+/);
    facts.firstName = parts[0];
    if (parts[1]) facts.lastName = parts[1];
  }

  const bizMatch = message.match(
    /([A-Z][\w&' -]{1,40}\s(?:Plumbing|HVAC|Electric|Electrical|Roofing|Cleaning|Landscaping|Pest Control|Restoration|Contracting|Services|Inc|LLC|Ltd|Co\.?))/
  );
  if (bizMatch && !facts.businessName) {
    facts.businessName = bizMatch[1].trim();
  }

  // Free-form "Name, Company, phone, email" info dump — common when the
  // assistant has just asked for contact details.
  if (message.includes(",") && (emailMatch || phoneMatch)) {
    const tokens = message.split(",").map((t) => t.trim());
    for (const token of tokens) {
      if (EMAIL_RE.test(token) || PHONE_RE.test(token)) continue;
      if (
        !facts.businessName &&
        /(plumbing|hvac|electric|roofing|cleaning|landscap|pest|restoration|contract|services|inc\.?|llc|ltd|co\.?)/i.test(
          token
        )
      ) {
        facts.businessName = token;
      } else if (!facts.firstName && /^[A-Za-z][A-Za-z\s.'-]{1,40}$/.test(token)) {
        const parts = token.split(/\s+/);
        facts.firstName = parts[0];
        if (parts[1]) facts.lastName = parts[1];
      }
    }
  }

  return facts;
}

function hasAskedTimingQuestion(
  history: ConciergeTurnInput["history"]
): boolean {
  return history.some(
    (turn) =>
      turn.role === "assistant" && /after\s*hours/i.test(turn.content) && /\?/.test(turn.content)
  );
}

function isTimingAnswer(message: string): boolean {
  return /after\s*hours|night|weekend|evening|late|closed|busy|daytime|business hours|both/i.test(
    message
  );
}

function wantsHuman(message: string): boolean {
  return /\b(human|person|agent|representative|someone|real person)\b/i.test(
    message
  );
}

function wantsVoiceDemo(message: string): boolean {
  return /\b(call|voice|hear it|phone demo|try (it|the ai))\b/i.test(message);
}

function wantsWalkthrough(message: string): boolean {
  return /\b(walkthrough|demo call|schedule a (call|demo)|book a (time|demo|call)|talk to sales)\b/i.test(
    message
  );
}

function asksPricing(message: string): boolean {
  return /\b(price|pricing|cost|how much)\b/i.test(message);
}

const THREE_CTAS: ConciergeCta[] = [
  { type: "call_ai", label: "Call the AI Receptionist" },
  { type: "speak_to_person", label: "Speak to a Person" },
  { type: "book_walkthrough", label: "Book a Walkthrough" },
];

export class MockLLMProvider implements LLMProvider {
  name = "mock";

  async runConciergeTurn(
    input: ConciergeTurnInput
  ): Promise<ConciergeTurnOutput> {
    const { visitorMessage, history, knownFacts } = input;
    const updatedFacts = extractFacts(visitorMessage, knownFacts);
    const ctas: ConciergeCta[] = [];
    let qualificationQuestionAsked = false;
    let reply: string;

    if (wantsHuman(visitorMessage)) {
      reply =
        "Of course — I can connect you with our team right now, or take your info and have someone call you back.";
      ctas.push(
        { type: "speak_to_person", label: "Speak to a Person" },
        { type: "book_walkthrough", label: "Book a Walkthrough" }
      );
    } else if (wantsVoiceDemo(visitorMessage)) {
      reply =
        "You can experience the AI receptionist right now — it works exactly like it would for your own customers.";
      ctas.push({ type: "call_ai", label: "Call the AI Receptionist" });
    } else if (wantsWalkthrough(visitorMessage)) {
      reply =
        "Happy to set that up. Pick a time that works and I'll get a NexaCore walkthrough on the calendar — I'll bring over everything you've already told me so you won't have to repeat yourself.";
      ctas.push({ type: "book_walkthrough", label: "Book a Walkthrough" });
    } else if (asksPricing(visitorMessage)) {
      reply =
        "NexaCore is priced around the AI Receptionist, AI Front Desk, and AI Growth System tiers, scoped to call volume and the channels you want covered. I don't want to guess at a number for your setup — a quick walkthrough gets you an exact quote.";
      ctas.push({ type: "book_walkthrough", label: "Book a Walkthrough" });
    } else if (
      hasAskedTimingQuestion(history) &&
      isTimingAnswer(visitorMessage)
    ) {
      const busy = /busy|daytime|business hours/i.test(visitorMessage);
      const after = /after\s*hours|night|weekend|evening|late|closed/i.test(
        visitorMessage
      );
      if (busy && after) {
        reply =
          "That's the exact combination NexaCore is built for — overflow coverage when your office is slammed, and full coverage once everyone goes home. You can experience that workflow right now.";
      } else if (after) {
        reply =
          "That's exactly where the after-hours receptionist is useful. You can experience that workflow right now.";
      } else {
        reply =
          "Got it — overflow during your busiest hours is one of the most common reasons teams bring NexaCore on. You can experience that workflow right now.";
      }
      ctas.push(...THREE_CTAS);
    } else if (
      (updatedFacts.email || updatedFacts.phone) &&
      !(knownFacts.email || knownFacts.phone)
    ) {
      const firstName = updatedFacts.firstName ? `, ${updatedFacts.firstName}` : "";
      reply = `Thanks${firstName} — you're all set. Try the AI Receptionist, grab a human, or book a walkthrough whenever you're ready.`;
      ctas.push(...THREE_CTAS);
    } else if (
      updatedFacts.industry &&
      (updatedFacts.truckCount || updatedFacts.missedCallVolume || updatedFacts.teamSize) &&
      !hasAskedTimingQuestion(history)
    ) {
      const sizeContext = updatedFacts.truckCount
        ? `a ${updatedFacts.truckCount}-truck operation`
        : updatedFacts.teamSize
          ? `a team of your size`
          : "a business like yours";
      reply = `That's a strong use case for NexaCore. The receptionist can act as overflow during busy hours and handle calls completely after hours — qualifying ${updatedFacts.industry} inquiries, booking appointments, sending confirmations, and escalating urgent situations based on your rules. For ${sizeContext}${updatedFacts.missedCallVolume ? ` missing about ${updatedFacts.missedCallVolume}` : ""}, that adds up fast.\n\nAre most of those missed calls happening after hours, when your office is busy during the day, or both?`;
      qualificationQuestionAsked = true;
    } else if (history.length === 0) {
      reply =
        "Hi, I'm the NexaCore AI concierge. Tell me a bit about your business and what's happening with missed calls or after-hours coverage, and I'll show you how NexaCore can help.";
    } else if (!updatedFacts.email && !updatedFacts.phone && history.length >= 3) {
      reply =
        "So I can have the right person follow up with specifics for your business, what's the best name, company, and phone or email to reach you?";
    } else {
      reply =
        "Tell me more about what's happening — is it missed calls, slow follow-up, or something else that's costing you jobs right now?";
    }

    return { reply, updatedFacts, ctas, qualificationQuestionAsked };
  }

  // Heuristic stand-in for the Growth AI — matches simple keyword patterns
  // in the question and reads the answer straight out of the real context
  // object, so it never has to invent anything even without a real model.
  async runGrowthQuery(input: GrowthQueryInput): Promise<GrowthQueryOutput> {
    const q = input.question.toLowerCase();
    const ctx = input.context as Record<string, unknown>;
    const num = (key: string): number | undefined =>
      typeof ctx[key] === "number" ? (ctx[key] as number) : undefined;

    if (/best|top|convert/i.test(q) && /channel|source/i.test(q)) {
      const best = ctx.bestAcquisitionSource as string | undefined;
      return best
        ? { answer: `Your best-converting source right now is ${best.replace(/_/g, " ")}.`, citedNumbers: {} }
        : { answer: "There isn't enough attributed lead data yet to determine a best-converting source.", citedNumbers: {} };
    }
    if (/pipeline/i.test(q) && /google\s*ads|campaign/i.test(q)) {
      const value = num("googleAdsPipelineValue");
      return value !== undefined
        ? { answer: `Google Ads campaigns have generated an estimated $${value.toLocaleString()} in pipeline.`, citedNumbers: { googleAdsPipelineValue: value } }
        : { answer: "I don't see any Google Ads campaign data in this account yet.", citedNumbers: {} };
    }
    if (/drop|down|worse/i.test(q) && /booking|lead/i.test(q)) {
      return { answer: "I don't have enough historical trend data in this context to explain a change — check the Analytics page for week-over-week comparisons.", citedNumbers: {} };
    }
    if (/estimate/i.test(q) && /follow.?up/i.test(q)) {
      const count = num("unfollowedEstimatesCount");
      return count !== undefined
        ? { answer: `${count} estimate${count === 1 ? "" : "s"} ${count === 1 ? "hasn't" : "haven't"} been followed up on — see the Follow-Ups page.`, citedNumbers: { unfollowedEstimatesCount: count } }
        : { answer: "I don't see any unfollowed estimates in this context.", citedNumbers: {} };
    }
    if (/reactivat/i.test(q)) {
      const count = num("staleLeadsCount");
      return count !== undefined
        ? { answer: `There are ${count} leads that have gone quiet and could be worth reactivating this month.`, citedNumbers: { staleLeadsCount: count } }
        : { answer: "I don't see any stale leads flagged for reactivation in this context.", citedNumbers: {} };
    }

    return {
      answer: "I can only answer from your real account data, and I'm not confident I have what's needed to answer that precisely — try asking about your pipeline, best lead source, or unfollowed estimates.",
      citedNumbers: {},
    };
  }
}
