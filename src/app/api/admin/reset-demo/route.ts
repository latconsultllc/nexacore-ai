import { NextResponse } from "next/server";
import { resetDemoStore } from "@/lib/demo-data/store";

// Resets the in-memory demo store back to its seeded state — lets NexaCore
// reuse the same demo workspace for multiple prospect presentations without
// carrying over records from a prior run. Only meaningful for demo orgs;
// there's nothing here to scope to a specific org since the whole
// process-wide store is one shared seed, matching every other route in this
// build.
export async function POST() {
  resetDemoStore();
  return NextResponse.json({ success: true });
}
