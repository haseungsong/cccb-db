import { NextResponse } from "next/server";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

type Item = {
  id: string;
  current_role?: string;
  profile_summary?: string;
  recent_activity?: string;
  collaboration_notes?: string;
  enrichment_sources?: string | string[];
  network_clues?: string;
  interests?: string;
};

export async function POST(request: Request) {
  const actor = await getOptionalActorContext();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = (await request.json()) as Item[];
  if (!Array.isArray(items)) return NextResponse.json({ error: "array required" }, { status: 400 });
  const supabase = createSupabaseAdminClient();
  let done = 0;
  let failed = 0;
  for (const item of items.slice(0, 500)) {
    if (!item.id) { failed += 1; continue; }
    const { error } = await supabase
      .from("contacts")
      .update({
        profile_summary: item.profile_summary ?? null,
        current_role: item.current_role ?? null,
        recent_activity: item.recent_activity ?? null,
        collaboration_notes: item.collaboration_notes ?? null,
        enrichment_sources: Array.isArray(item.enrichment_sources)
          ? item.enrichment_sources.join(" ")
          : item.enrichment_sources ?? null,
        network_clues: item.network_clues ?? null,
        interests: item.interests ?? null,
        enriched_at: new Date().toISOString(),
      })
      .eq("id", item.id);
    if (error) failed += 1; else done += 1;
  }
  return NextResponse.json({ done, failed });
}
