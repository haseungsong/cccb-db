import { NextResponse } from "next/server";
import { getOptionalActorContext } from "@/lib/auth/actor";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 300;

type Item = {
  name: string;
  company?: string;
  department?: string;
  job_title?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  country?: string;
  notes?: string;
  owner_name?: string;
};

export async function POST(request: Request) {
  const actor = await getOptionalActorContext();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = (await request.json()) as Item[];
  if (!Array.isArray(items)) return NextResponse.json({ error: "array required" }, { status: 400 });
  const supabase = createSupabaseAdminClient();
  const { data: staff } = await supabase.from("staff_members").select("id, name");
  const staffByName = new Map((staff ?? []).map((row) => [row.name, row.id]));
  let done = 0;
  let updated = 0;
  let failed = 0;
  for (const item of items.slice(0, 1000)) {
    if (!item.name) { failed += 1; continue; }
    const ownerId = item.owner_name ? staffByName.get(item.owner_name) ?? actor.staffMemberId : actor.staffMemberId;
    let existingId: string | null = null;
    if (item.email) {
      const { data } = await supabase.from("contacts").select("id").ilike("email", item.email).limit(1).maybeSingle();
      existingId = data?.id ?? null;
    }
    const payload = {
      name: item.name,
      company: item.company || null,
      department: item.department || null,
      job_title: item.job_title || null,
      email: item.email || null,
      phone: item.phone || null,
      website: item.website || null,
      address: item.address || null,
      city: item.city || null,
      country: item.country || "Brazil",
      notes: item.notes || null,
      owner_staff_id: ownerId,
      primary_source_type: "business_card",
    };
    if (existingId) {
      const { error } = await supabase.from("contacts").update(payload).eq("id", existingId);
      if (error) failed += 1; else updated += 1;
    } else {
      const { error } = await supabase.from("contacts").insert(payload);
      if (error) failed += 1; else done += 1;
    }
  }
  return NextResponse.json({ done, updated, failed });
}
